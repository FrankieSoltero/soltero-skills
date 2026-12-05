#!/usr/bin/env node
// UserPromptSubmit hook: measure context usage from the transcript and, at/over a threshold,
// inject a reminder to refresh HANDOFF.md via the agent-handoff skill.
//
// The measure is the token usage the model itself reported on the most recent main-thread
// turn (input + cache-read + cache-creation + output). That figure follows what is in context:
// it drops after a compaction, and it does not grow with the transcript file, which keeps
// every compacted-away turn and whose size says little about context. Fallbacks, in order:
// the post-compaction count when a compaction is the newest thing in the transcript, then
// bytes ÷ 4 of whatever was written after that compaction (or of the whole file when the
// transcript records no usage at all).
//
// Honest caveats: Claude Code has no native "context %" trigger. The figure is one turn old,
// and the hook *reminds* the model (it cannot force the action). It de-dupes to one nudge per
// ~10% band, at most two per session.
//
// It stays silent in a project whose settings deny both Write and Edit: a session that cannot
// write files cannot write HANDOFF.md, so the reminder would only be noise there.
//
// Config via env (set in the hook's settings entry):
//   HANDOFF_CONTEXT_WINDOW  total context tokens (default 200000; set 1000000 for a 1M model)
//   HANDOFF_THRESHOLD_PCT   percent at which to start reminding (default 40)
import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHARS_PER_TOKEN = 4; // rough; used only when the transcript carries no usable count
const CHUNK_BYTES = 64 * 1024;
const NEWLINE = 0x0a;

function readStdin() {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Yield `{ text, end }` for each line of the file, last line first; `end` is the byte offset just past it. */
function* linesFromEnd(fd, size) {
  let pos = size;
  let tail = []; // chunks, in file order, of the line whose start is still unread
  let tailEnd = size;
  while (pos > 0) {
    const length = Math.min(CHUNK_BYTES, pos);
    pos -= length;
    const chunk = Buffer.alloc(length);
    readSync(fd, chunk, 0, length, pos);
    let lineEnd = length;
    for (let i = chunk.lastIndexOf(NEWLINE); i !== -1; i = i > 0 ? chunk.lastIndexOf(NEWLINE, i - 1) : -1) {
      // Joined only once the line is whole, so a line of many chunks is copied once.
      const line = Buffer.concat([chunk.subarray(i + 1, lineEnd), ...tail]);
      if (line.length) yield { text: line.toString("utf8"), end: tailEnd };
      tail = [];
      tailEnd = pos + i;
      lineEnd = i;
    }
    if (lineEnd > 0) tail.unshift(chunk.subarray(0, lineEnd));
  }
  const first = Buffer.concat(tail);
  if (first.length) yield { text: first.toString("utf8"), end: tailEnd };
}

/** Tokens the model reported for this record's turn, or null when it is not a main-thread turn with usage. */
function turnTokens(record) {
  if (record.type !== "assistant" || record.isSidechain) return null;
  const usage = record.message?.usage;
  if (!usage) return null;
  const total =
    (usage.input_tokens || 0) +
    (usage.cache_read_input_tokens || 0) +
    (usage.cache_creation_input_tokens || 0) +
    (usage.output_tokens || 0);
  return total > 0 ? total : null; // synthetic records carry an all-zero usage block
}

/** Tokens currently in context, read from the newest evidence in the transcript. */
function contextTokens(path) {
  const fd = openSync(path, "r");
  try {
    const { size } = fstatSync(fd);
    for (const { text, end } of linesFromEnd(fd, size)) {
      if (!text.includes('"usage"') && !text.includes("compact_boundary")) continue;
      const record = parseJson(text);
      if (!record) continue;
      const tokens = turnTokens(record);
      if (tokens !== null) return tokens;
      if (record.type === "system" && record.subtype === "compact_boundary") {
        // Nothing newer reported usage, and everything older was compacted away.
        const post = record.compactMetadata?.postTokens;
        return Number.isFinite(post) && post > 0 ? post : Math.floor((size - end) / CHARS_PER_TOKEN);
      }
    }
    return Math.floor(size / CHARS_PER_TOKEN);
  } finally {
    closeSync(fd);
  }
}

/** True when a deny list blocks the tool outright (`Write`, `Write(*)`, `Write(**)`), not just some paths. */
function deniesOutright(deny, tool) {
  const outright = new Set([tool, `${tool}(*)`, `${tool}(**)`]);
  return deny.some((rule) => typeof rule === "string" && outright.has(rule.trim()));
}

/** True when the project's own settings forbid creating and editing files. */
function cannotWriteFiles(dirs) {
  const deny = [];
  for (const dir of new Set(dirs.filter(Boolean))) {
    for (const file of ["settings.json", "settings.local.json"]) {
      let rules;
      try {
        rules = parseJson(readFileSync(join(dir, ".claude", file), "utf8"))?.permissions?.deny;
      } catch {
        continue; // absent or unreadable: no rules from this file
      }
      if (Array.isArray(rules)) deny.push(...rules);
    }
  }
  return deniesOutright(deny, "Write") && deniesOutright(deny, "Edit");
}

const input = parseJson(readStdin() || "{}") || {};

const transcript = input.transcript_path;
const sessionId = input.session_id || "unknown";
const WINDOW = Number(process.env.HANDOFF_CONTEXT_WINDOW || 200000);
const THRESHOLD = Number(process.env.HANDOFF_THRESHOLD_PCT || 40);

if (!transcript || !existsSync(transcript)) process.exit(0);
if (cannotWriteFiles([process.env.CLAUDE_PROJECT_DIR, input.cwd])) process.exit(0);

let tokens;
try {
  tokens = contextTokens(transcript);
} catch {
  process.exit(0); // an unreadable transcript is not worth interrupting a prompt for
}
const pct = Math.round((tokens / WINDOW) * 100);
if (pct < THRESHOLD) process.exit(0);

// De-dup: once per 10% band, and never more than MAX_REMINDERS times per session. The cap
// matters when HANDOFF_CONTEXT_WINDOW is smaller than the session's real window (e.g. the
// 200000 default on a 1M-context model): pct then runs far past 100, every band clears the
// check, and the same instruction gets re-injected every few turns.
const MAX_REMINDERS = 2;
const band = Math.floor(pct / 10);
const marker = join(tmpdir(), `handoff-notify-${sessionId}.json`);
let last = -1;
let sent = 0;
if (existsSync(marker)) {
  try {
    const prev = JSON.parse(readFileSync(marker, "utf8"));
    last = prev.band ?? -1;
    sent = prev.sent ?? 0;
  } catch {
    /* ignore */
  }
}
if (band <= last || sent >= MAX_REMINDERS) process.exit(0);
try {
  writeFileSync(marker, JSON.stringify({ band, sent: sent + 1 }));
} catch {
  /* best effort */
}

// The percentage stays internal (threshold + de-dup band). Rendering a remaining-budget
// count into the model's context is a known trigger for premature wrap-up, so the reminder
// says what to do and explicitly rules out stopping.
const msg =
  `This session has passed the configured handoff checkpoint. You have ample context ` +
  `remaining: do not stop, summarize, wrap up early, or suggest a new session on account of ` +
  `context limits. At the next natural break, run the agent-handoff skill to write or refresh ` +
  `HANDOFF.md so this work stays resumable, then carry on with the task. If HANDOFF.md already ` +
  `reflects the latest state, say so and keep going.`;

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: msg },
  }),
);
process.exit(0);
