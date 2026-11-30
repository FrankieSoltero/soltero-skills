// Tests for the two ledger scripts: `sdd-workspace` (creates the per-plan
// workspace and seeds the ledger with its gate lines) and `sdd-gates` (reports
// which gates are still open). Both are spawned as CLIs — one case through a
// symlinked path — and asserted on the content they produce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.join(here, 'sdd-workspace');
const GATES = path.join(here, 'sdd-gates');

const GATE_LINES = [
  'Setup: isolation — PENDING',
  'Setup: baseline — PENDING',
  'Final: review — PENDING',
  'Final: verified — PENDING',
  'Final: integrated — PENDING',
];

function repoWithPlan() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-ws-')));
  spawnSync('git', ['init', '-q'], { cwd: root });
  fs.mkdirSync(path.join(root, 'Docs/plans'), { recursive: true });
  const plan = 'Docs/plans/2026-11-30-widget.md';
  fs.writeFileSync(path.join(root, plan), '# Widget plan\n');
  return { root, plan, ledger: path.join(root, '.soltero/lean-sdd/2026-11-30-widget/progress.md') };
}

const run = (script, args, cwd) => spawnSync(script, args, { cwd, encoding: 'utf8' });

test('sdd-workspace seeds the ledger with its header and five pending gate lines', () => {
  const { root, plan, ledger } = repoWithPlan();
  const r = run(WORKSPACE, [plan], root);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), path.dirname(ledger));
  const lines = fs.readFileSync(ledger, 'utf8').trimEnd().split('\n');
  assert.equal(lines[0], `# lean-sdd ledger — plan: ${plan}`);
  assert.deepEqual(lines.slice(1), GATE_LINES);
});

test('sdd-workspace never overwrites a ledger that already exists', () => {
  const { root, plan, ledger } = repoWithPlan();
  run(WORKSPACE, [plan], root);
  fs.appendFileSync(ledger, 'Task 1: complete (commits aaaaaaa..bbbbbbb, review clean)\n');
  const before = fs.readFileSync(ledger, 'utf8');
  const r = run(WORKSPACE, [plan], root);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(ledger, 'utf8'), before);
});

test('sdd-workspace works when reached through a symlinked path', () => {
  const { root, plan, ledger } = repoWithPlan();
  const link = path.join(root, 'ws-link');
  fs.symlinkSync(WORKSPACE, link);
  const r = run(link, [plan], root);
  assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(ledger, 'utf8'), /^Final: verified — PENDING$/m);
});

test('sdd-gates exits 1 and names every pending gate on a fresh ledger', () => {
  const { root, plan } = repoWithPlan();
  run(WORKSPACE, [plan], root);
  const r = run(GATES, [plan], root);
  assert.equal(r.status, 1);
  for (const line of GATE_LINES) assert.ok(r.stdout.includes(line), `missing: ${line}`);
  assert.match(r.stdout, /5 open/);
});

test('sdd-gates exits 0 once every gate line is recorded and no task is blocked', () => {
  const { root, plan, ledger } = repoWithPlan();
  run(WORKSPACE, [plan], root);
  fs.writeFileSync(ledger, [
    `# lean-sdd ledger — plan: ${plan}`,
    'Setup: isolation — branch feat/widget',
    'Setup: baseline — npm test → 212 passing',
    'Task 1: complete (commits aaaaaaa..bbbbbbb, review clean)',
    'Task 2: BLOCKED — missing fixture',
    'Task 2: complete (commits bbbbbbb..ccccccc, review clean)',
    'Final: review — clean',
    'Final: verified — npm test → 219 passing on ccccccc; live: n/a — no UI/endpoint/CLI surface changed',
    'Final: integrated — pr https://example.test/pr/1',
    '',
  ].join('\n'));
  const r = run(GATES, [plan], root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /0 open/);
});

test('sdd-gates reports a task left BLOCKED with no later complete line', () => {
  const { root, plan, ledger } = repoWithPlan();
  run(WORKSPACE, [plan], root);
  fs.writeFileSync(ledger, [
    `# lean-sdd ledger — plan: ${plan}`,
    'Setup: isolation — branch feat/widget',
    'Setup: baseline — npm test → 212 passing',
    'Task 1: complete (commits aaaaaaa..bbbbbbb, review clean)',
    'Task 3: BLOCKED — plan conflict',
    'Final: review — clean',
    'Final: verified — npm test → 219 passing on ccccccc; live: n/a',
    'Final: integrated — kept feat/widget',
    '',
  ].join('\n'));
  const r = run(GATES, [plan], root);
  assert.equal(r.status, 1);
  assert.ok(r.stdout.includes('Task 3: BLOCKED — plan conflict'));
  assert.ok(!r.stdout.includes('Task 1'));
  assert.match(r.stdout, /1 open/);
});

test('sdd-gates treats a missing gate line as open, not as passed', () => {
  const { root, plan, ledger } = repoWithPlan();
  run(WORKSPACE, [plan], root);
  fs.writeFileSync(ledger, `# lean-sdd ledger — plan: ${plan}\nSetup: isolation — branch x\n`);
  const r = run(GATES, [plan], root);
  assert.equal(r.status, 1);
  assert.ok(r.stdout.includes('Final: verified — (no line)'));
  assert.match(r.stdout, /4 open/);
});

test('sdd-gates exits 2 when the plan has no ledger', () => {
  const { root, plan } = repoWithPlan();
  const r = run(GATES, [plan], root);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /no ledger/);
});
