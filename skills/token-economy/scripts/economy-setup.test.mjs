import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync, existsSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { run, parseArgs, upsertBlock, conflicts, protocolBlock, countMarkerLines, START, END } from "./economy-setup.mjs";
import { makeFixture } from "./test-fixture.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const base = (home, extra = {}) => ({ ...parseArgs([]), home, ...extra });
function seeded(variant) { const home = mkdtempSync(join(tmpdir(), "te-setup-")); makeFixture(home, { variant, force: true }); return home; }
const settingsOf = (home) => JSON.parse(readFileSync(join(home, ".claude", "settings.json"), "utf8"));
const mdOf = (home) => readFileSync(join(home, ".claude", "CLAUDE.md"), "utf8");

const statuses = (r) => Object.fromEntries(r.items.map((i) => [i.key, i.status]));
const rawSettings = (home) => readFileSync(join(home, ".claude", "settings.json"), "utf8");

test("check on a bare home reports the protocol block as the one blocking gap, and no hook items", () => {
  const home = seeded("s1");
  const r = run(base(home));
  const st = statuses(r);
  assert.equal(st.PROTOCOL_BLOCK, "MISSING");
  assert.equal(st.EFFORT, "INFO");
  assert.deepEqual(Object.keys(st).filter((k) => /HOOK/.test(k)), [], "setup neither expects nor reports a hook on a home that has none");
  assert.equal(r.gaps, 1); assert.equal(r.exitCode, 1);
  assert.equal(r.changes.length, 0);
  rmSync(home, { recursive: true });
});

test("apply installs the block and the effort level with backups and no hook, then check is OK and a second apply changes nothing", () => {
  const home = seeded("s1");
  const r1 = run(base(home, { apply: true, effort: "high" }));
  assert.equal(r1.exitCode, 0);
  assert.equal(existsSync(join(home, ".claude", "hooks")), false, "no hook script is copied in");
  const s = settingsOf(home);
  assert.equal(s.effortLevel, "high");
  assert.equal(s.hooks, undefined, "no hook entry is added");
  assert.equal(s.theme, "dark", "unrelated keys preserved");
  const md = mdOf(home);
  assert.equal(md.split(START).length - 1, 1);
  assert.match(md, /Run the tests before saying something is done/, "existing lines preserved");
  const files = readdirSync(join(home, ".claude"));
  assert.ok(files.some((f) => f.startsWith("settings.json.bak-")) && files.some((f) => f.startsWith("CLAUDE.md.bak-")));
  const r2 = run(base(home, { effort: "high" }));
  assert.equal(r2.exitCode, 0);
  const before = md;
  const r3 = run(base(home, { apply: true, effort: "high" }));
  assert.equal(r3.changes.length, 0); assert.equal(r3.backups.length, 0);
  assert.equal(mdOf(home), before);
  rmSync(home, { recursive: true });
});

test("apply without --effort does not write settings.json at all", () => {
  const home = seeded("s1");
  const before = rawSettings(home);
  const r = run(base(home, { apply: true }));
  assert.equal(r.exitCode, 0);
  assert.equal(rawSettings(home), before);
  assert.equal(readdirSync(join(home, ".claude")).some((f) => f.startsWith("settings.json.bak-")), false);
  rmSync(home, { recursive: true });
});

test("a context-watch entry from an earlier setup is reported, never blocking, and left exactly as found", () => {
  const home = seeded("s2");
  const before = rawSettings(home);
  const r0 = run(base(home));
  const legacy0 = r0.items.find((i) => i.key === "LEGACY_HOOK");
  assert.equal(legacy0.status, "INFO"); assert.equal(legacy0.blocking, false);
  assert.match(legacy0.detail, /UserPromptSubmit/); assert.match(legacy0.detail, /context-watch\.mjs/);
  assert.match(legacy0.detail, /no longer/);
  assert.equal(statuses(r0).CONFLICTS, "WARN");
  const r = run(base(home, { apply: true }));
  assert.equal(r.exitCode, 0);
  assert.equal(rawSettings(home), before, "settings.json is byte-identical: the entry is the owner's to keep or remove");
  assert.equal(r.items.find((i) => i.key === "LEGACY_HOOK").status, "INFO");
  const md = mdOf(home);
  assert.match(md, /Subagents should inherit the session model/);
  assert.match(md, /Never push to main/);
  const conf = r.items.find((i) => i.key === "CONFLICTS");
  assert.equal(conf.status, "WARN"); assert.match(conf.detail, /CLAUDE\.md:4/);
  rmSync(home, { recursive: true });
});

test("an out-of-date block is replaced in place, not duplicated", () => {
  const home = seeded("s1");
  const p = join(home, ".claude", "CLAUDE.md");
  writeFileSync(p, `# mine\n\n${START}\n## Token economy (old)\n${END}\n\n- trailing rule\n`);
  const r0 = run(base(home));
  assert.equal(r0.items.find((i) => i.key === "PROTOCOL_BLOCK").status, "MISCALIBRATED");
  run(base(home, { apply: true }));
  const md = mdOf(home);
  assert.equal(md.split(START).length - 1, 1);
  assert.ok(md.includes(protocolBlock()));
  assert.match(md, /- trailing rule/);
  assert.match(md, /^# mine/);
  rmSync(home, { recursive: true });
});

test("upsertBlock and conflicts are pure", () => {
  const blk = `${START}\nX\n${END}`;
  assert.equal(upsertBlock("", blk), blk + "\n");
  assert.equal(upsertBlock("a\n", blk), `a\n\n${blk}\n`);
  assert.equal(upsertBlock(`p\n${START}\nold\n${END}\nq`, blk), `p\n${blk}\nq`);
  assert.deepEqual(conflicts(`- keep\n- run /compact every hour\n${START}\n- inherit model\n${END}`).map((c) => c.line), [2]);
});

test("bad arguments exit 2 semantics", () => {
  assert.throws(() => parseArgs(["--bogus"]), /unknown argument/);
  assert.throws(() => parseArgs(["--effort", "ultra"]), /--effort/);
  assert.throws(() => run(base("/nonexistent-te-home")), /no \.claude directory/);
});

test("the retired hook flags are refused with the reason, not silently accepted", () => {
  for (const flag of ["--window", "--threshold", "--hook-source"]) {
    assert.throws(() => parseArgs([flag, "1"]), new RegExp(`${flag} .*no longer installs`));
  }
});

test("protocolBlock extracts the real block, not the inline prose mention of the markers (GREEN s2 bug)", () => {
  const b = protocolBlock();
  assert.match(b, /^<!-- token-economy:start -->\n## Token economy/);
  assert.ok(b.split("\n").filter((l) => l.startsWith("- **")).length >= 6, "carries the protocol bullets");
  assert.ok(b.endsWith(END));
});

test("a CLAUDE.md that mentions the markers inline in prose still gets exactly one real block", () => {
  const home = seeded("s1");
  const p = join(home, ".claude", "CLAUDE.md");
  writeFileSync(p, "# mine\n\nKeep the `<!-- token-economy:start -->` block up to date.\n");
  const r0 = run(base(home));
  assert.equal(r0.items.find((i) => i.key === "PROTOCOL_BLOCK").status, "MISSING");
  run(base(home, { apply: true }));
  const md = mdOf(home);
  assert.equal(countMarkerLines(md, START), 1);
  assert.match(md, /Keep the `<!-- token-economy:start -->` block up to date/);
  assert.equal(run(base(home)).exitCode, 0);
  assert.deepEqual(conflicts(md), []);
  rmSync(home, { recursive: true });
});

test("CLI through a symlinked path: check lists the real items, apply writes the block, second check exits 0", () => {
  const home = seeded("s1");
  const link = join(mkdtempSync(join(tmpdir(), "te-link-")), "scripts");
  symlinkSync(HERE, link);
  const cli = (...args) => spawnSync(process.execPath, [join(link, "economy-setup.mjs"), "--home", home, ...args], { encoding: "utf8" });
  const check = cli();
  assert.equal(check.status, 1, check.stderr);
  assert.match(check.stdout, /^token-economy setup CHECK — home .*$/m);
  assert.match(check.stdout, /MISSING\s+PROTOCOL_BLOCK/);
  assert.doesNotMatch(check.stdout, /HOOK|window/i, "nothing about a hook or a window on a home that has none");
  assert.match(check.stdout, /1 blocking item\(s\) not OK/);
  const apply = cli("--apply");
  assert.equal(apply.status, 0, apply.stderr);
  assert.match(apply.stdout, /appended the protocol block/);
  assert.ok(mdOf(home).includes(protocolBlock()), "the installed block is the one in references/protocol.md");
  const again = cli();
  assert.equal(again.status, 0);
  assert.match(again.stdout, /all blocking items OK/);
  const refused = cli("--window", "200000");
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /no longer installs/);
  rmSync(home, { recursive: true });
});

test("the protocol block does not tell the model to wait for a hook reminder", () => {
  assert.doesNotMatch(protocolBlock(), /context-watch|hook reminds/i);
});
