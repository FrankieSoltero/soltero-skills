#!/usr/bin/env node
// economy-setup.mjs — check (default) or --apply the token-economy system at user scope.
//
//   node economy-setup.mjs [--home DIR] [--check | --apply] [--effort high] [--json]
//
// Items: PROTOCOL_BLOCK (blocking), EFFORT (info unless --effort given), CONFLICTS (warn),
// LEGACY_HOOK (info, only when found). Every file write is preceded by <file>.bak-<timestamp>.
// Exit 0 = every blocking item OK, 1 = gaps remain, 2 = bad input.
//
// Setup used to install agent-handoff's context-watch hook. It no longer does: the harness
// compacts on its own before a useful reminder threshold is reached, so the hook is left as
// agent-handoff's opt-in. An entry from an earlier setup is reported and never touched.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, realpathSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const HERE = dirname(fileURLToPath(import.meta.url));
export const START = "<!-- token-economy:start -->", END = "<!-- token-economy:end -->";
const RETIRED_FLAGS = ["--window", "--threshold", "--hook-source"];
export const PROTOCOL_SOURCE = resolve(HERE, "..", "references", "protocol.md");

export function parseArgs(argv) {
  const o = { home: homedir(), apply: false, effort: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = argv[i + 1];
    if (a === "--home") o.home = v, i++;
    else if (a === "--apply") o.apply = true;
    else if (a === "--check") o.apply = false;
    else if (a === "--effort") o.effort = v, i++;
    else if (a === "--json") o.json = true;
    else if (RETIRED_FLAGS.includes(a)) throw new Error(`${a} was removed: setup no longer installs the context-watch hook (it is agent-handoff's opt-in; see its reference.md)`);
    else throw new Error(`unknown argument: ${a}`);
  }
  if (o.effort && !["low", "medium", "high", "xhigh", "max"].includes(o.effort)) throw new Error(`--effort must be low|medium|high|xhigh|max`);
  return o;
}

// Markers must occupy an entire line by themselves — protocol.md's own prose mentions the
// marker strings inline (describing the format), and a plain indexOf() would match those
// inline mentions instead of the real block, truncating everything installed downstream.
function findMarkerLine(txt, marker) {
  const re = new RegExp(`^${marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m");
  const m = re.exec(txt);
  return m ? m.index : -1;
}

// Number of lines that consist of exactly this marker (prose mentioning the marker inline does not count).
export function countMarkerLines(txt, marker) {
  return txt.split("\n").filter((l) => l.trim() === marker).length;
}

export function protocolBlock(source = PROTOCOL_SOURCE) {
  const txt = readFileSync(source, "utf8");
  const a = findMarkerLine(txt, START), b = findMarkerLine(txt, END);
  if (a < 0 || b < 0 || b < a) throw new Error(`protocol markers not found in ${source}`);
  return txt.slice(a, b + END.length);
}

export function upsertBlock(claudeMd, block) {
  const a = findMarkerLine(claudeMd, START), b = findMarkerLine(claudeMd, END);
  if (a >= 0 && b > a) return claudeMd.slice(0, a) + block + claudeMd.slice(b + END.length);
  const sep = claudeMd.length === 0 ? "" : claudeMd.endsWith("\n\n") ? "" : claudeMd.endsWith("\n") ? "\n" : "\n\n";
  return claudeMd + sep + block + "\n";
}

export function findHookEntries(settings) {
  const out = [];
  for (const [event, groups] of Object.entries(settings.hooks || {})) {
    if (!Array.isArray(groups)) continue;
    groups.forEach((g, gi) => (g.hooks || []).forEach((h, hi) => { if (/context-watch\.mjs/.test(h.command || "")) out.push({ event, gi, hi, hook: h }); }));
  }
  return out;
}

function backup(path) {
  if (!existsSync(path)) return null;
  const b = `${path}.bak-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  copyFileSync(path, b);
  return b;
}

export function conflicts(claudeMd) {
  const a = findMarkerLine(claudeMd, START), b = findMarkerLine(claudeMd, END);
  const outside = a >= 0 && b > a ? claudeMd.slice(0, a) + claudeMd.slice(b + END.length) : claudeMd;
  const hits = [];
  outside.split("\n").forEach((line, i) => {
    const l = line.toLowerCase();
    if ((/inherit/.test(l) && /model/.test(l)) || /\/compact\b/.test(l) || (/compact/.test(l) && /(every|often|regular|hour)/.test(l))) hits.push({ line: i + 1, text: line.trim() });
  });
  return hits;
}

export function run(o) {
  const claudeDir = join(o.home, ".claude");
  const settingsPath = join(claudeDir, "settings.json"), claudeMdPath = join(claudeDir, "CLAUDE.md");
  if (!existsSync(claudeDir)) throw new Error(`no .claude directory under ${o.home}`);
  let settings = {};
  if (existsSync(settingsPath)) { try { settings = JSON.parse(readFileSync(settingsPath, "utf8")); } catch (e) { throw new Error(`settings.json is not valid JSON: ${e.message}`); } }
  const claudeMd = existsSync(claudeMdPath) ? readFileSync(claudeMdPath, "utf8") : "";
  const items = []; const changes = []; const backups = [];
  const item = (key, status, detail, blocking = true) => items.push({ key, status, detail, blocking });

  let settingsChanged = false;

  // EFFORT
  if (o.effort) { if (settings.effortLevel !== o.effort) { if (o.apply) { const was = settings.effortLevel; settings.effortLevel = o.effort; settingsChanged = true; changes.push(`effortLevel ${was ?? "(unset)"} → ${o.effort}`); } item("EFFORT", o.apply ? "OK" : "MISCALIBRATED", `effortLevel ${settings.effortLevel ?? "(unset)"}${o.apply ? "" : ` (would set ${o.effort})`}`); } else item("EFFORT", "OK", `effortLevel ${o.effort}`); }
  else item("EFFORT", settings.effortLevel ? "INFO" : "INFO", `effortLevel ${settings.effortLevel ?? "(unset — Claude Code's default is xhigh; the protocol recommends high; pass --effort high to set it)"}`, false);

  if (settingsChanged) { const b = backup(settingsPath); if (b) backups.push(b); mkdirSync(claudeDir, { recursive: true }); writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n"); }

  // PROTOCOL_BLOCK
  const block = protocolBlock();
  const count = countMarkerLines(claudeMd, START);
  const present = count === 1 && claudeMd.includes(block);
  if (present) item("PROTOCOL_BLOCK", "OK", `${claudeMdPath} carries the current block`);
  else if (o.apply) { const b = backup(claudeMdPath); if (b) backups.push(b); writeFileSync(claudeMdPath, upsertBlock(claudeMd, block)); changes.push(count >= 1 ? `replaced the protocol block in ${claudeMdPath}` : `appended the protocol block to ${claudeMdPath}`); item("PROTOCOL_BLOCK", "OK", count >= 1 ? "updated" : "added"); }
  else item("PROTOCOL_BLOCK", count >= 1 ? "MISCALIBRATED" : "MISSING", count >= 1 ? `block present ${count}× but differs from references/protocol.md` : `no token-economy block in ${claudeMdPath}`);

  // CONFLICTS (never edited)
  const finalMd = existsSync(claudeMdPath) ? readFileSync(claudeMdPath, "utf8") : "";
  const c = conflicts(finalMd);
  item("CONFLICTS", c.length ? "WARN" : "OK", c.length ? c.map((h) => `CLAUDE.md:${h.line} "${h.text}"`).join("; ") + " — contradicts the protocol; left untouched, surface it to the owner" : "no contradicting lines outside the block", false);

  // LEGACY_HOOK (never edited): an entry an earlier setup wrote is the owner's to keep or remove.
  const legacy = findHookEntries(settings);
  if (legacy.length) item("LEGACY_HOOK", "INFO", legacy.map((e) => `${e.event}: "${e.hook.command}"`).join("; ") + " — setup no longer installs or calibrates this hook; left untouched (keep it per agent-handoff/reference.md, or remove the entry)", false);

  const gaps = items.filter((i) => i.blocking && i.status !== "OK");
  return { items, changes, backups, gaps: gaps.length, exitCode: gaps.length ? 1 : 0 };
}

// Entry-point guard that survives /tmp → /private/tmp symlinks on macOS (lesson 2026-09-02).
function isMain() {
  try { return process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch { return false; }
}

if (isMain()) {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  try {
    const r = run(o);
    if (o.json) console.log(JSON.stringify(r, null, 2));
    else {
      console.log(`token-economy setup ${o.apply ? "APPLY" : "CHECK"} — home ${o.home}`);
      for (const i of r.items) console.log(`  ${i.status.padEnd(13)} ${i.key.padEnd(15)} ${i.detail}`);
      if (r.changes.length) console.log(`changes:\n${r.changes.map((c) => `  - ${c}`).join("\n")}`);
      if (r.backups.length) console.log(`backups:\n${r.backups.map((c) => `  - ${c}`).join("\n")}`);
      console.log(r.gaps ? `${r.gaps} blocking item(s) not OK` : "all blocking items OK");
    }
    process.exit(r.exitCode);
  } catch (e) { console.error(e.message); process.exit(2); }
}
