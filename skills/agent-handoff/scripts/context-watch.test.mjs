// Tests for ../hooks/context-watch.mjs. Every case spawns the hook as the CLI Claude Code runs
// (JSON on stdin, config in env) and asserts what it printed, not just its exit code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'hooks', 'context-watch.mjs');
const WINDOW = 100000; // tokens; with the 40% threshold the reminder is due at 40,000

let seq = 0;
const scratch = () => mkdtempSync(join(tmpdir(), 'context-watch-test-'));

// --- transcript record builders (the shapes Claude Code writes) ---
const assistant = (usage, extra = {}) =>
  JSON.stringify({
    type: 'assistant',
    isSidechain: false,
    message: { model: 'claude-test', role: 'assistant', content: [{ type: 'text', text: 'ok' }], usage },
    ...extra,
  });
const usage = (input, cacheRead = 0, cacheCreation = 0, output = 0) => ({
  input_tokens: input,
  cache_read_input_tokens: cacheRead,
  cache_creation_input_tokens: cacheCreation,
  output_tokens: output,
});
const filler = (bytes) =>
  JSON.stringify({ type: 'user', message: { role: 'user', content: 'x'.repeat(bytes) } });
const compactBoundary = (meta) =>
  JSON.stringify({ type: 'system', subtype: 'compact_boundary', compactMetadata: meta });

function run({ lines, cwd, env = {}, sessionId, markerDir, hook = HOOK, input } = {}) {
  const dir = scratch();
  const transcript = join(dir, 'session.jsonl');
  if (lines) writeFileSync(transcript, lines.join('\n') + '\n');
  const payload = input ?? {
    session_id: sessionId ?? `s${++seq}`,
    transcript_path: transcript,
    hook_event_name: 'UserPromptSubmit',
    ...(cwd ? { cwd } : {}),
  };
  const res = spawnSync(process.execPath, [hook], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    // A clean env: the session running these tests has its own CLAUDE_PROJECT_DIR.
    env: {
      PATH: process.env.PATH,
      TMPDIR: markerDir ?? dir,
      HANDOFF_CONTEXT_WINDOW: String(WINDOW),
      HANDOFF_THRESHOLD_PCT: '40',
      ...env,
    },
  });
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

function assertReminder(res, why) {
  assert.equal(res.status, 0, res.stderr);
  assert.notEqual(res.stdout, '', why ?? 'expected a reminder, got silence');
  const out = JSON.parse(res.stdout);
  assert.equal(out.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.match(out.hookSpecificOutput.additionalContext, /agent-handoff skill/);
  assert.match(out.hookSpecificOutput.additionalContext, /HANDOFF\.md/);
  return out.hookSpecificOutput.additionalContext;
}

function assertSilent(res, why) {
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.stdout, '', why ?? 'expected silence, got a reminder');
}

function projectDir(settings, file = 'settings.json') {
  const dir = scratch();
  mkdirSync(join(dir, '.claude'));
  writeFileSync(join(dir, '.claude', file), typeof settings === 'string' ? settings : JSON.stringify(settings));
  return dir;
}

// --- the estimate follows recorded usage, not file size ---

test('a large transcript whose recorded usage is under the threshold stays silent', () => {
  // 400 KB on disk is 100% of the window by the old bytes/4 rule; the model reported 10%.
  const res = run({ lines: [filler(400_000), assistant(usage(10, 9_000, 500, 490))] });
  assertSilent(res, 'file size must not drive the estimate when usage is recorded');
});

test('a small transcript whose recorded usage is over the threshold gets the reminder', () => {
  // 1 KB on disk is ~0% by bytes/4; the model reported 50% of the window.
  assertReminder(run({ lines: [filler(600), assistant(usage(10, 45_000, 4_000, 990))] }));
});

test('usage is the sum of input, cache-read, cache-creation and output tokens', () => {
  // No single field reaches the 40,000 checkpoint; together they do (41,000).
  assertReminder(run({ lines: [assistant(usage(1_000, 30_000, 8_000, 2_000))] }));
  assertSilent(run({ lines: [assistant(usage(1_000, 30_000, 0, 0))] }));
  assertSilent(run({ lines: [assistant(usage(0, 0, 8_000, 2_000))] }));
});

test('the most recent main-thread usage wins over earlier, larger ones', () => {
  const res = run({ lines: [assistant(usage(0, 90_000)), filler(500), assistant(usage(0, 12_000))] });
  assertSilent(res, 'an earlier turn at 90% must not outlive a later turn at 12%');
});

test('sidechain and synthetic records are not the session context', () => {
  const sidechain = (u) => assistant(u, { isSidechain: true });
  const synthetic = JSON.stringify({
    type: 'assistant',
    message: { model: '<synthetic>', role: 'assistant', content: [], usage: usage(0, 0, 0, 0) },
  });
  assertReminder(
    run({ lines: [assistant(usage(0, 50_000)), sidechain(usage(0, 1_000)), synthetic] }),
    'a small sidechain turn and a zero-usage synthetic record must not hide the real 50%',
  );
  assertSilent(
    run({ lines: [assistant(usage(0, 5_000)), sidechain(usage(0, 90_000))] }),
    'a subagent at 90% says nothing about the main thread at 5%',
  );
});

test('usage is found behind a line larger than one read chunk', () => {
  // 450K of a 1M window = 45%. The trailing 300 KB record is 7.5% by bytes/4.
  const res = run({
    lines: [assistant(usage(0, 450_000)), filler(300_000)],
    env: { HANDOFF_CONTEXT_WINDOW: '1000000' },
  });
  assertReminder(res);
});

// --- compaction resets what is in context ---

test('after a compaction with no turn since, the post-compaction count is used', () => {
  const res = run({
    lines: [
      filler(400_000),
      assistant(usage(0, 90_000)),
      compactBoundary({ trigger: 'auto', preTokens: 90_000, postTokens: 8_000 }),
      filler(2_000),
    ],
  });
  assertSilent(res, 'usage recorded before the compaction is no longer in context');
});

test('a post-compaction count over the threshold still gets the reminder', () => {
  const res = run({
    lines: [assistant(usage(0, 90_000)), compactBoundary({ trigger: 'auto', postTokens: 45_000 })],
  });
  assertReminder(res);
});

test('a compaction record without a count falls back to the bytes written after it', () => {
  const boundary = compactBoundary({ trigger: 'auto' });
  assertSilent(
    run({ lines: [filler(400_000), assistant(usage(0, 90_000)), boundary, filler(2_000)] }),
    'only what follows the compaction counts: 2 KB is ~500 tokens',
  );
  assertReminder(
    run({ lines: [assistant(usage(0, 1_000)), boundary, filler(200_000)] }),
    '200 KB after the compaction is ~50,000 tokens, over the checkpoint',
  );
});

test('a transcript with no usage records falls back to bytes/4 of the whole file', () => {
  assertReminder(run({ lines: [filler(200_000), filler(200_000)] }));
  assertSilent(run({ lines: [filler(2_000)] }));
});

// --- sessions that cannot write files are left alone ---

const OVER = [assistant(usage(0, 60_000))];
const READ_ONLY = { permissions: { deny: ['Bash(git push:*)', 'Write', 'Edit', 'NotebookEdit'] } };

test('silent when the project settings deny both Write and Edit', () => {
  assertReminder(run({ lines: OVER, cwd: scratch() }), 'control: same usage, no deny rules');
  assertSilent(
    run({ lines: OVER, cwd: projectDir(READ_ONLY) }),
    'a session that cannot write files cannot write HANDOFF.md',
  );
});

test('the deny rules are read from settings.local.json too', () => {
  assertSilent(run({ lines: OVER, cwd: projectDir(READ_ONLY, 'settings.local.json') }));
});

test('CLAUDE_PROJECT_DIR locates the settings when cwd is a subfolder', () => {
  const project = projectDir(READ_ONLY);
  const sub = join(project, 'packages', 'app');
  mkdirSync(sub, { recursive: true });
  assertSilent(run({ lines: OVER, cwd: sub, env: { CLAUDE_PROJECT_DIR: project } }));
});

test('wildcard forms of a blanket deny count; scoped ones do not', () => {
  assertSilent(run({ lines: OVER, cwd: projectDir({ permissions: { deny: ['Write(*)', 'Edit(**)'] } }) }));
  assertReminder(
    run({ lines: OVER, cwd: projectDir({ permissions: { deny: ['Write(secrets/**)', 'Edit(.env)'] } }) }),
    'denying some paths leaves HANDOFF.md writable',
  );
});

test('denying only one of Write and Edit still gets the reminder', () => {
  assertReminder(run({ lines: OVER, cwd: projectDir({ permissions: { deny: ['Write'] } }) }));
  assertReminder(run({ lines: OVER, cwd: projectDir({ permissions: { deny: ['Edit'] } }) }));
});

test('unreadable or unrelated settings do not silence the hook', () => {
  assertReminder(run({ lines: OVER, cwd: projectDir('{ not json') }));
  assertReminder(run({ lines: OVER, cwd: projectDir({ permissions: { allow: ['Write', 'Edit'] } }) }));
  assertReminder(run({ lines: OVER, cwd: projectDir({ permissions: { deny: 'Write Edit' } }) }));
});

// --- behaviour kept from before ---

test('the reminder carries no percentage or token count', () => {
  const msg = assertReminder(run({ lines: OVER }));
  assert.doesNotMatch(msg, /\d/, 'a rendered budget figure is a known trigger for early wrap-up');
});

test('one reminder per 10% band, at most two per session', () => {
  const markerDir = scratch();
  const at = (tokens) => run({ lines: [assistant(usage(0, tokens))], sessionId: 'dedupe', markerDir });
  assertReminder(at(41_000), 'first crossing');
  assertSilent(at(43_000), 'same band');
  assertReminder(at(52_000), 'next band');
  assertSilent(at(75_000), 'capped at two per session');
});

test('a missing transcript, empty transcript or empty input exits quietly', () => {
  assertSilent(run({ input: { session_id: 'x', transcript_path: join(scratch(), 'absent.jsonl') } }));
  assertSilent(run({ input: {} }));
  assertSilent(run({ lines: [''] }));
});

test('a malformed line near the end does not stop the scan', () => {
  assertReminder(run({ lines: [assistant(usage(0, 60_000)), '{"type":"assistant","message":{"usage":'] }));
});

test('runs when reached through a symlinked path', () => {
  const link = join(scratch(), 'linked-hooks');
  symlinkSync(dirname(HOOK), link);
  assertReminder(run({ lines: OVER, hook: join(link, 'context-watch.mjs') }));
});
