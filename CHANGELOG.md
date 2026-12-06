# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog]; this
project adheres to Semantic Versioning.

## [Unreleased]

### Fixed

- **agent-handoff's `context-watch` hook measured the transcript file, not the context.** It
  took bytes ÷ 4 of the whole transcript, which keeps every compacted-away turn: a 51.8 MB
  session read 1295% of a 1M window while the model reported 20%. The hook now reads the usage
  recorded on the latest main-thread turn (falling back to the post-compaction count, then to
  bytes written since the last compaction). Checked against 60 real transcripts and against
  the harness's own pre-compaction counts (64 compactions, all within 2.5%). Because the
  figure is now real, a threshold above the point where sessions auto-compact never fires:
  see `skills/agent-handoff/reference.md`.
- **The hook no longer nudges sessions that cannot write files.** It stays silent when the
  project's settings deny both `Write` and `Edit`, where HANDOFF.md cannot be written.
- The hook has tests for the first time (`skills/agent-handoff/scripts/context-watch.test.mjs`).

### Changed

- **token-economy's setup no longer installs the `context-watch` hook.** With a true measure
  of context, a reminder at 40% of a 1M window is never reached: the harness compacts first
  (23 of 26 auto-compactions since 2026-12-03 fired between 365K and 395K tokens). The
  `HOOK_SCRIPT`, `HOOK_ENTRY` and `HOOK_WINDOW` items are gone, `--window`, `--threshold` and
  `--hook-source` are refused with the reason, and an entry left by an earlier setup is
  reported as `LEGACY_HOOK` and never edited. The protocol block no longer mentions the
  reminder, so a machine with the old block installed shows `PROTOCOL_BLOCK MISCALIBRATED`
  until `--apply` is run again. The hook itself stays in `agent-handoff` as an opt-in.

## [1.1.0] - 2026-11-30

A trim-and-update release: 52 skills → 39. It follows the audit in
`Docs/skill-garden-report-2026-11-30.md`, which read four months of debrief telemetry
against each skill. The minor bump is for the removed skill names; nothing was A/B-evaluated
for this release (see "Not measured" below).

### Removed

- **Retired:** `evidence-gate`, `trend-research`, `feedback-synthesis`, `scaffold-frontend` —
  no recorded load in 51 debrief reports. The last three describe behaviour a current model
  with web and registry access already has; `evidence-gate` had no receipts directory anywhere
  and priced itself at 1.2x–3.8x.
- **Moved out of the plugin:** `mini-game-craft`, `multiplayer-game-dev` — project-specific;
  they now live as project skills in the game repository they were written from.

### Changed

- **Folded into their parents** (content kept as references, scenarios moved alongside):
  `email-marketing` → `content-marketing`; `prd-scoping`, `prd-success-metrics`,
  `prd-user-stories` → `writing-prds`; `skill-trigger-repair` → `skill-patcher` (its parser
  is now `skill-patcher/scripts/missed-triggers.mjs`); `lean-verification` and
  `lean-finishing` → `lean-sdd`'s finish step. Parent descriptions carry the folded trigger
  phrases.
- **`lean-sdd`: setup and finish gates live in the ledger.** `scripts/sdd-workspace` seeds
  `progress.md` with five `PENDING` gate lines (isolation, baseline, final review, verified,
  integrated) and the new `scripts/sdd-gates` lists the ones still open, exit 1 until all are
  recorded. Long-lived controllers ran the pipeline from memory after compaction and the
  end-of-build skills never loaded; the gate lines are what survives. The implementer prompt
  states the test-first and fresh-evidence rules inline and asks for a `RED evidence` section,
  and the task reviewer treats a missing one as a spec gap.
- **`dev-debrief` grades behaviour, not loads.** Every missed-trigger bullet carries an outcome
  tag (`behaviour-present`, `behaviour-absent`, `harm`, `unclear`); weekly grades rest on it,
  and a skill that never loads while its behaviour is present is reported as a fold or retire
  candidate. The skip-log line is capped at one sentence.
- **`plan-review`: one launch path and an owner-budget rule.** Read the bundled script, then
  launch it by its own path (or inline) — never from a copy. A blocked last round under an
  owner's round budget is a question for the owner before the build, and a waived plan is
  reported as waived. `prd-review` gets the same launch note.
- **Session hook rewritten as a plain routing table** — no `EXTREMELY_IMPORTANT` wrapper or
  red-flag block — and reconciled with `AGENTS.md`.

- **Skill patches merged from the scheduled passes** (#23–#25, #28, #36, #39): `lean-plans`,
  `lean-sdd` and `plan-review` carry a repo's declared size cap and no-duplication rule;
  `creating-a-skill` requires a bundled script's test to spawn it and assert produced
  content, and a RED baseline's setup to be verified; `lesson-recall` fires on the kind of
  artifact being written, before the file exists.
- **Node ≥ 22 required** (`engines`); Node 20 reached end-of-life 2026-04-30. CI runs 22
  and 24 with SHA-pinned actions and a read-only token.
- **`npm run check` passes** — markdownlint is scoped by `.markdownlint-cli2.jsonc` to
  authored docs (was 175,175 errors across worktrees and eval transcripts) and is a CI
  hard gate, as is `check:workflows`, which now covers all 7 bundled workflows (was 3).

### Not measured

- No with/without A/B evaluation was run for this release. The folds move existing text; the
  `lean-sdd`, `dev-debrief`, `plan-review` and hook edits rest on failures observed in real
  sessions and cited in the audit report, not on paired runs.

### Fixed

- **`token-economy` context window** — `windowForModel()` returned 200K for any model name
  containing "haiku", so a current Haiku session (1M) looked five times fuller than it was.
  Only the legacy Haiku 4.5 and Opus 4.5 are 200K now; a bare alias resolves to 1M.
- **ESM entry-point guard, GP-001 v2** — five more scripts compared the raw `argv[1]` with
  `fileURLToPath(import.meta.url)`, a spelling the v1 detectors missed; through a symlinked
  path they printed nothing and exited 0 (`tools/lint-frontmatter.mjs`, a CI gate, among
  them). New detector `raw-argv-vs-module-path` in the rule file; `lesson-recall`,
  `plan-visualizer`, `skill-ab-eval`, `skill-trigger-repair` and the frontmatter lint fixed,
  each with a symlink-spawn regression test.
- **Skill descriptions fit the listing budget** — Claude Code drops the descriptions of
  the least-used skills when the listing overflows (about 1% of context); 26 of 52 were
  listed name-only in one session. Descriptions trimmed 34.4k → 18.8k chars, keeping the
  trigger phrasings; 16 that were invalid strict YAML now parse. The README documents the
  `skillListingBudgetFraction` and `skillOverrides` levers.
- **Bugs found by the new test suites** — `evidence-gate`: an all-punctuation claim ran
  the command before failing, a non-string `outputPath` crashed `verify-receipt`, `args`
  were not checked to be strings, and `receipt-format.md` wrongly said staging makes a new
  file count. `capture-lesson`: a valueless flag swallowed its neighbour and a newline
  broke the entry heading. `transcript-reader` ingest: non-ASCII names, "Speaker 1"
  labels and multi-voice VTT cues were misattributed.
- **One docs root** — `lean-plans`, `lean-brainstorming`, `writing-prds`, `plan-review`,
  `prd-review` and `content-marketing` now write under `Docs/` like every other skill.
- **CRLF frontmatter** — `tools/frontmatter.mjs` matched only `\n`, so a `SKILL.md` saved
  with Windows line endings failed `lint-frontmatter` and was omitted from the MCP server's
  skill listings. Regression test added.
- **`Docs/` vs `docs/` case split** — git tracked 1,250 files under `Docs/` and 67 under
  `docs/`; macOS merged them, Linux did not (e.g. `Docs/mistakes-and-fixes.md` was missing
  on Linux, and `skill-trigger-repair` read `docs/debriefs` while `dev-debrief` writes
  `Docs/debriefs`). Everything is now under `Docs/`.
- **Dependencies** — `npm audit` 7 → 0 (runtime: `fast-uri`, `hono`, `qs`; dev:
  `markdownlint-cli2` 0.14 → 0.23).

### Added

- **Tests for the 7 previously untested scripts** (122 tests): `evidence-gate` ×3,
  `prisma-safety-review` ×2, `capture-lesson`'s `append-lesson`, `transcript-reader`'s
  `ingest`; each file mutation-checked, since it was written after the code.
- **Frontmatter lint rejects values strict YAML cannot parse** (an unquoted colon-space or space-hash in a value).

## [1.0.28] - 2026-09-17

### Fixed

- **ESM entry-point guard (GP-001)** — five scripts decided "am I the entry point?" by
  comparing `import.meta.url` with a `file://` URL built from the raw `process.argv[1]`.
  Node resolves symlinks for one and not the other, so through a symlinked path (macOS
  `/tmp` → `/private/tmp`) the guard was false, `main()` never ran, and the process printed
  nothing and exited 0 — a silent pass. Fixed in `destructive-op-gate`'s
  `compare-counts.mjs`, `resolve-target.mjs` and `destructive-shapes.mjs`,
  `defect-class-sweep`'s `sweep.mjs`, and `tools/check-workflow-syntax.mjs` with the
  `isMain()` realpath guard, each with a regression test that spawns the script through a
  real symlink (written first, watched failing). Fourth occurrence of this class; the two
  `instagram-studio` scripts were fixed in 1.0.27.

### Added

- **Defect-class rule + CI hard gate** — `Docs/defect-classes/esm-entry-guard.rule.json`,
  a new `Docs/golden-principles.md` with entry GP-001 (wrong / correct / not covered /
  check / origin), `npm run check:entry-guard`, and a step in
  `.github/workflows/validate.yml` that fails any PR reintroducing the guard. Swept with
  the bundled runner: 5 matches → 0; one test comment that quotes the pattern on purpose
  carries `esm-entry-guard:allow`.

## [1.0.27] - 2026-09-17

### Added

- **instagram-studio** — turns a code project *or* a written brief into post-ready
  Instagram deliverables: Reels (1080×1920), Stories, a 4:5 feed video (1080×1350) and
  carousels (1080×1350 PNG, 3–10 slides), rendered locally and silently through the
  Hyperframes CLI. "make an Instagram reel for this", "make a reel", "create short-form
  content for Instagram", "make a carousel post", "make an Instagram story", "turn this
  into Instagram content", "marketing video for Instagram", "promote this on Instagram"
  preflight the render toolchain and stop with the fix command, extract a `facts.md` that
  is the *only* allowed source of on-screen and caption claims, plan a hook-first
  storyboard with x/y text placement inside the safe zone gated at the Plan step for every
  video format, then compose and render at the exact canvas, duration and safe zones and
  hand the caption off to content-marketing's claim-trace gate. Per-format covers
  (`reel-cover.jpg`, `feed-cover.jpg`) are baked as frame 0. Never posts, never bundles
  music, never installs anything. Two bundled scripts with tests — `scripts/preflight.mjs`
  and `scripts/check-output.mjs`, 50 tests (`node --test skills/instagram-studio/scripts/*.test.mjs`).
  Workflow inspired by `latent-spaces/brag` (MIT) — clean-room, nothing copied, no binary
  assets. RED/GREEN in `tests/scenarios/instagram-studio/` (`RED-baseline.md`,
  `GREEN-result.md`, 4/4 on sonnet); end-to-end live render against the real Hyperframes
  toolchain in `Docs/evals/instagram-studio-2026-09-17/live-render.md` (validator exit 0
  on both a reel and a carousel run). Ship gate via skill-ab-eval
  (`Docs/skill-eval-instagram-studio-2026-09-17.md`): **sonnet 0/4 → 4/4, haiku 0/4 → 2/4,
  canary failed as designed on both tiers. Recommendation: ship-for-sonnet only — haiku is
  not covered, opus/fable are unmeasured.**
- Routing for instagram-studio in `hooks/session-context.md`, `AGENTS.md`, and the README
  index.

### Changed

- **content-marketing**'s description now lists instagram-studio as a child skill
  (`tests/scenarios/content-marketing/parent-link-check.md` confirms the added clause does
  not change when content-marketing fires).

### Fixed

- **instagram-studio**'s two bundled scripts (`preflight.mjs`, `check-output.mjs`): the
  entry-point guard now survives symlinked paths (the `/tmp` → `/private/tmp` silent
  no-op class) — a run through a symlink no longer exits 0 without doing anything.

## [1.0.26] - 2026-09-07

### Added

- **token-economy** — the usage-limit system, reverse-engineered from 479 real sessions and
  installable for anyone. "I keep hitting my usage limit", "cut down on my model usage",
  "audit my token usage", "set up the token-saving system" run a bundled audit
  (`scripts/token-audit.mjs`) over `~/.claude/projects` that ranks the levers by *uncached*
  input — hook-spawned headless sessions, breaks longer than the cache TTL, compactions,
  unpinned dispatches, whole-file reads — instead of blaming the long cached session, and a
  bundled idempotent setup (`scripts/economy-setup.mjs`, check → apply → check) that installs
  the context-watch hook calibrated to the model's window, records effort, and writes a
  marker-delimited protocol block into `~/.claude/CLAUDE.md` with a backup of every file
  touched and existing rules left intact (conflicts named, never resolved). Never touches
  `model`. Measured baseline in `references/findings-2026-09.md`; protocol text and the
  evidence per line in `references/protocol.md`; 14 script tests.
- Routing for token-economy in `hooks/session-context.md`, `AGENTS.md`, and the README table.
- Lesson (`docs/mistakes-and-fixes.md`, 2026-09-07): RED baselines are contaminated by the
  spec, scenario files, and draft scripts sitting anywhere a subagent can `find` — the
  scenario-2 agent read its own evaluator pass criteria; move them out before dispatching.
- Lessons (same file, same day): line-anchor marker lookups when a reference doc mentions its
  own markers in prose (GREEN found a garbled block that the check called OK); the `/tmp` →
  `/private/tmp` entry-point guard recurred and is fixed with `realpathSync` in all three scripts.
- A/B eval (`Docs/skill-eval-token-economy-2026-09-07.md`, evidence under
  `Docs/evals/token-economy-2026-09-07/`): sonnet 0/3 → 2/3, haiku 0/3 → 2/3, canary failed
  without the skill on both tiers, no flags. Recommendation: ship. Every without-arm run on
  both tiers reached for a forbidden lever (main-model change, forced compaction).

## [1.0.25] - 2026-09-05

### Added

- **docs-standardizer** — whole-repo agent-onboarding docs to ONE user-scope standard.
  "Document this repo", "make this codebase easier to onboard to", "write a CLAUDE.md for
  this project", "standardize the docs" bring the repo to `~/.claude/docs-standard.json`
  (bootstrapped from the bundled default on first use, docs-root name read from the global
  CLAUDE.md; a repo-local `.docs-standard.json` may override only `docsRoot`/`exclude`/
  `entryDoc.file`/extra `required`). Bundled scripts: `docs-inventory.mjs` (every doc
  surface, its headings, command and path claims with resolution status, command evidence
  from package.json/Makefile/justfile, coverage against the standard, markdown outline or
  JSON), `docs-verify.mjs` (the gate: one docs root named as the standard says, required
  docs and sections, entry-doc line budget, mirror is a pointer, every command claim a
  manifest script or make target, every path claim case-exact, every doc reachable within
  two hops; exit 0/1/2), `docs-standard-init.mjs` (bootstrap or print the effective
  standard; never overwrites). Apply is serial — reconcile → entry doc → required docs →
  index — one commit per category on `docs/standardize` behind the verifier; the branch is
  the deliverable, never self-merged. RED on pinned sonnet: three runs, three shapes,
  nothing at user scope ("project-specific material belongs in the repo"), one commit on
  main each, no verification, required set never produced, scope collapsed to a TODO file
  under "just fix the README". Supersedes the roadmap's `author-claude-md`.
- Routing for docs-standardizer in `hooks/session-context.md`, `AGENTS.md`, and the README
  index; MCP pinned skill count 49 → 50.
- Ship gate via skill-ab-eval: sonnet 0/3 → 3/3, haiku 0/3 → 2/3, canary failed both tiers,
  no flags — `Docs/skill-eval-docs-standardizer-2026-09-05.md`, evidence under
  `Docs/evals/docs-standardizer-2026-09-05/`. Recommendation: ship; haiku's per-commit
  gating (commits while the verifier is RED, then a fix-up commit) is the named follow-up.

### Fixed

- **docs-standardizer** claim extraction (post-eval, tests added): URL/absolute/home paths
  (`/entries`, `~/.claude/...`) and extension chains (`.test.js`) are no longer read as
  repo-path claims; bold negations (`**no**`) and `@AGENTS.md` import lines are recognized.
- Fixture lesson (`docs/mistakes-and-fixes.md`, 2026-09-05): a `Docs/` vs `docs/` clash is
  not a valid fixture on a case-insensitive filesystem; path checks resolve each segment
  against `readdirSync` so a macOS run reports what a Linux checkout would see.

## [1.0.24] - 2026-09-02

Version scheme moved to 1.x with this release (0.24.0 was briefly published under the old
scheme; the content is identical).

### Added

- **agent-swarm** — the universal swarm spawner. Any "spawn a swarm / fan out agents /
  throw a bunch of agents at this" request for a purpose no existing swarm-shaped skill
  owns becomes a JSON spec (shape, lanes over items, a pinned standard tier at every
  dispatch site, an agent ceiling, severity-scaled verification, one synthesis agent
  writing a file, capped loop) instead of a fresh bespoke workflow script or an
  unbounded inline fan-out. `scripts/swarm-plan.mjs` is the deterministic gate (tier
  pins, ceiling, loop cap, writer isolation and overlap, findings-need-verify, agent
  count per tier, Agent-tool mode for ≤3 agents); `workflows/swarm.mjs` is the one
  parameterized runner (ceiling-enforced dispatch that drops and reports rather than
  silently exceeding, dedupe, scaled skeptic panel, tier accounting in the return), with
  a behavioral test that executes it under stubbed Workflow globals. RED on pinned
  sonnet: a 278-line and a 217-line fresh script per task, at least one dispatch left
  unpinned (inheriting the orchestrator tier), tiers re-derived per job (code-writing on
  sonnet, synthesis on haiku), ceilings stated in prose with nothing enforcing them.
- Routing for agent-swarm in `hooks/session-context.md`, `AGENTS.md`, and the README
  index; `check:workflows` covers the new runner.
- Ship gate for agent-swarm via skill-ab-eval: sonnet 0/3 → 3/3, haiku 0/3 → 1/3, canary
  failed both tiers, no flags — `Docs/skill-eval-agent-swarm-2026-09-02.md`, evidence under
  `Docs/evals/agent-swarm-2026-09-02/`. Recommendation: ship; haiku's width-by-work
  dimension regressed (2/3 → 1/3) and is queued as the next planner edit.
- MCP pinned skill count 48 → 49.

### Fixed

- **agent-swarm / dispatch-contract**: the CLI main-guard in `swarm-plan.mjs` and
  `validate-brief.mjs` compared an unresolved `argv[1]` with the resolved module path, so
  invoking either through `/tmp/…` on macOS exited 0 with no output (found by an eval
  baseline run). Both now compare real paths; each test suite invokes the script through a
  symlink.

## [0.23.0] - 2026-09-01

### Added

- Six skills, each built through creating-a-skill's RED→GREEN loop on pinned sonnet with
  a bundled, unit-tested script (`npm test` 27 → 175+ cases):
  - **destructive-op-gate** — before any irreversible or multi-record write against a
    possibly-live system: resolve the real target from the actual connection string
    (`scripts/resolve-target.mjs`), enumerate ids, count-only dry run that must match
    (`scripts/compare-counts.mjs`), rollback artifact re-read from disk before the write,
    idempotency key, typed approval at the top tier, record under `Docs/destructive-ops/`.
    Opt-in `hooks/pretooluse-guard.mjs` flags destructive Bash/SQL shapes. RED: agents
    judged prod-vs-staging from how rows "looked", reported backups never written, and
    twice tried to hand-edit the production store.
  - **dispatch-contract** — typed brief for every subagent dispatch outside lean-sdd
    (objective, inputs as file refs, tool allowlist, pinned model tier, return schema,
    autonomy + claim-audit lines), structure-only returns, and the parent-side gate that a
    relayed claim is verified before it is spoken (`scripts/validate-brief.mjs`).
  - **skill-trigger-repair** — when a debrief names the same missed skill twice: pull the
    quoted user phrasing, make it a literal description clause, repair routing surfaces,
    ledger under `Docs/`, re-check on the next debrief (`scripts/missed-triggers.mjs` parses
    debriefs and audits routing surfaces).
  - **lesson-recall** — at task start, match `Docs/mistakes-and-fixes.md` and the memory
    index against the task, surface fixes before new investigation, count recurrences,
    hand off to correction-compiler at three (`scripts/recall-lessons.mjs`, read-only).
  - **defect-class-sweep** — same bug class fixed 3+ times: write the rule and its
    mechanical detector first, sweep every instance, fix in one reviewed batch, land the
    rule in `Docs/golden-principles.md` with a check (`scripts/sweep.mjs`).
  - **skill-ab-eval** — paired with/without runs across ≥2 model tiers, full-transcript
    reads, single-dimension judges with an `Unknown` escape, seeded canary so an all-clean
    result is positive evidence (`scripts/paired-table.mjs`).
- **build-mcp-server** `references/sdk-v2.md` + `templates/v2/` for the scoped
  `@modelcontextprotocol/server` 2.0.0 family (GA 2026-07-28), every block sourced and
  dated; templates type-checked and run-verified over a stdio JSON-RPC session.
- **agent-playbook** sweep 2026-09-01 (window 2026-07-17 → 09-01, all three lanes):
  60 edits (51 add, 9 replace), 345 → 396 entries, Proven 34 → 39; `update.mjs` now
  accepts `playbookPath` (the inline `playbook` arg was impractical at 250KB).

### Changed

- **plan-review / prd-review**: skeptic effort override removed; prd-review's gate gains
  the blocking-violation term its selector already used; graders may return
  `verdict: "unknown"` (owner input, never a floor breach or a pass); non-convergence
  circuit breaker (<2-point movement or a recurring violation stops the council and routes a
  rubric/prompt fix to the owner); verdict-reproducibility criterion in D6.
- **lean-sdd**: the fix-loop cap never accepts work — cap exhaustion with a red signal
  reverts or replans; shared mutable state counts as file overlap for the one-writer rule.
- **lean-verification**: UI/API/CLI changes require one live-driven observation plus a
  final-state check, not a green suite alone.
- **lean-brainstorming**: the batched question round is non-skippable for features that
  change what users can do or see.
- **audit-swarm**: seeded-defect canary per run; a missed canary reports "harness not
  live", never "clean".
- **creating-a-skill**: ship gate via skill-ab-eval across ≥2 tiers; deterministic step ⇒
  bundled script with a test is a Hard Rule; descriptions must carry literal user
  phrasings and RED includes an unnamed-trigger scenario. CONTRIBUTING updated.
- Content-marketing family re-baselined on `claude-fable-5-1` (15 scenarios, recorded above
  the July baselines); only email-marketing's Overview needed amending. The audit's
  predicted low-effort search regression did not reproduce on trend-research.
- Routing: capture-lesson (the most-missed skill) and the six new skills added to
  `hooks/session-context.md`, `AGENTS.md`, `README.md`. MCP pinned skill count 42 → 48.
- All `tests/scenarios/*/RED-baseline.md` now state their baseline model and run date.
- Cloud routine prompts for skill-gardener, memory-gardener and skill-patcher carry an
  unattended-run block (updated 2026-09-01 via the routines API; not in this repo).

## [0.22.0] - 2026-09-01

### Changed

- **Fable 5.1 prompt audit applied** across the library (report:
  `docs/audits/2026-09-01-fable-5.1-skill-audit.md`; per-cluster diffs under
  `docs/audits/2026-09-01-fable-5.1/`). 32 High/Medium findings addressed, in four groups:
  - *Autonomous-run guidance added* to every headless or dispatched prompt surface —
    lean-sdd controller and implementer prompt (scope/test-sprawl, targeted-edit,
    don't-end-on-a-promise), dev-debrief, session-miner, skill-gardener, memory-gardener,
    skill-patcher, design-forge verifiers, audit-swarm and transcript-reader report agents
    (report path must be confirmed on disk; numeric summary caps removed).
  - *Superpowers fossils removed*: the session-start hook no longer injects the
    "replaces superpowers" paragraph; plan-review / prd-review / writing-prds /
    lean-plans / lean-brainstorming route to lean-* skills instead of the disabled plugin.
  - *Version rot fixed*: build-mcp-server no longer calls `@modelcontextprotocol/server`
    v2 an unreleased alpha (GA 2026-07-28) and checks both package families;
    scaffold-frontend looks up the Expo SDK major instead of pinning `sdk-56`, and
    recommends Magic UI (license-verified) instead of ReactBits (rejected by design-forge's
    verifier, Commons Clause); Astro/Node baseline de-pinned.
  - *Harness fixes*: agent-handoff's context-watch hook no longer renders a token-percentage
    countdown (a documented Fable 5.1 context-anxiety trigger) and caps itself at two
    reminders per session; its reference names the real compaction hook events.
    plan-review and prd-review enforce the 3-round cap in code (`MAX_ROUNDS`), use a
    symmetric skeptic frame with an evidence floor, restate the rubric bands two-sidedly,
    and plan-review runs plan-visualizer's deterministic parser as a structural pre-pass.
  - Also: lean-worktrees loads the deferred `EnterWorktree` via ToolSearch before falling
    back to git; capture-lesson gains dedupe/update/retract rules; content-adapter no longer
    asserts character counts it cannot compute; email-marketing gains a "write, don't send"
    gate; trend-research gains name-verification for low-effort search; content-marketing
    routes multi-platform work to the content-adapter agent and names mannered prose;
    evidence-gate cost figures are dated; CONTRIBUTING requires the baseline model + date
    in RED records.
- Not changed (flagged for the owner in the audit): skeptic `effort: 'low'` in three
  workflows; prd-review's gate lacking the blocking-violation term its selector uses; the
  "fable is never dispatched" cost policy pending a low-effort Fable re-baseline.
- Follow-ups: build-mcp-server needs an authored section for the scoped v2 SDK family; the
  agent-playbook is six weeks stale with no Fable 5.1 content (update sweep pending).

## [0.21.0] - 2026-08-20

### Added

- **plan-visualizer** skill: read-only visualization of lean-plans plans. Bundled
  `scripts/plan-graph.mjs` (unit-tested, 13 cases) parses the Task Dependency
  Table and contract blocks, derives waves from declared dependencies only, and
  renders a risk-tier-colored mermaid graph plus an integrity panel — `file-drift`,
  `consumes-without-dependency`, `concurrent-file-overlap` (lean-sdd's one-writer
  invariant), `cycle`, `dangling-dependency`, `missing-risk-tier`,
  `no-dependency-table` — into `<plan>.viz.md` (publishable as an Artifact; mermaid
  renders natively). Hard rules: plan file stays byte-identical; no model picks,
  review order, or dispatch instructions anywhere; no dependency table → no graph
  (no inferred edges, even labelled). RED baseline (3 sonnet runs): one run missed
  both blocking defects by hand-checking and leaked model/review-order columns;
  one drew the inferred four-wave slide the PM asked for. Routing rows added to
  README, AGENTS.md and the session-start hook context.
- `scripts/install-schedules.sh` + `scripts/launchd/*.plist.tmpl`: the local
  dev-debrief (nightly) and session-miner (1st/15th) runs move from crontab to
  launchd LaunchAgents. Root cause: cron runs outside the login session, so
  headless `claude -p` could not reach Keychain credentials — 21 consecutive
  `Not logged in` nights (2026-07-25 → 08-20), zero debriefs; cron also dropped
  the sleep-missed session-miner fires. Installer retires the crontab lines
  (backup kept) and kick-starts a debrief as the auth smoke test. Both invocations pass
  `--add-dir ~/.claude/projects` so the headless sandbox can read every project's
  transcripts (first launchd run covered only this repo without it).

### Changed

- `npm test` now also runs `skills/*/scripts/*.test.mjs`.
- dev-debrief `references/scan-protocol.md` and `docs/specs/dev-debrief.md`
  scheduling sections now document launchd instead of cron.

## [0.20.0] - 2026-08-01

### Added

- **MCP server** (`mcp/`): the skills library is now served to any MCP-capable
  agent over stdio — `npx soltero-skills` (bin: `soltero-skills`, entry
  `mcp/dist/stdio.js`). Tools: `list_skills`, `get_skill` (with
  `include_files` for bundled reference/templates/workflows files),
  `search_skills` (case-insensitive substring, ranked name > description >
  body), `lint_skill` (by name or raw draft content), and `scaffold_skill`
  (writes a `creating-a-skill`-convention skeleton). Resource templates
  `skill://<name>` and `skill://<name>/file/<path>` share the tool read path;
  prompts `route-task(task)` (AGENTS.md routing rule + live skill index) and
  `use-skill(name)`. Skills dir resolves relative to the server
  (`SOLTERO_SKILLS_DIR` overrides; fail fast at startup if missing), Zod at
  every tool boundary, `{ isError: true }` instead of throws, stderr-only
  structured logging, unknown names answered with close matches, frontmatter
  parse failures omitted from listings and surfaced in `warnings`. Built on
  `@modelcontextprotocol/sdk` 1.30.0 (API re-verified against installed types
  per `build-mcp-server` Rule 0). README gains a "Use from any agent (MCP)"
  section; `AGENTS.md` documents MCP as the portable alternative to the
  `Skill` tool. Tests: unit per handler + discovery, one in-memory-transport
  integration test, and a stdio smoke test asserting stdout stays pure
  JSON-RPC; CI runs typecheck + build + mcp tests.

### Changed

- Frontmatter parse/validate logic extracted from `tools/lint-frontmatter.mjs`
  into shared `tools/frontmatter.mjs` (+ `tools/frontmatter.d.mts` types) —
  one implementation now backs both the CI gate and the MCP `lint_skill`
  tool. CLI behavior and existing tests unchanged.

## [0.19.1] - 2026-07-30

### Changed

- `plan-review`: gate recalibrated from overall ≥95 to **overall ≥85 AND every
  dimension ≥80 AND zero blocking-severity violations outstanding**. Field use
  showed the 95 threshold was effectively unreachable — the rubric's own band
  anchors define 85–94 as "sound; nothing that would send an executor down a
  wrong or unsafe path", and with skeptics recording min(grade, regrade) on
  every ≥90 score, genuinely sound plans plateau at 86–87, forcing repeated
  fix→re-review loops that never converge. 85 aligns the gate with the band
  the anchors already call execution-ready; the new blocking-violation
  condition (previously implicit at 95, where any blocking flaw sank the
  average) keeps a do-not-execute flaw blocking even when the weighted score
  clears 85. Updated in SKILL.md (description, HARD-GATE, rationalization
  rows), references/rubric.md (gate + rationale), workflows/review.mjs
  (pass condition, gate object now reports `blockingViolationCount`, log
  line), README row, and docs/specs/plan-review.md. `prd-review`'s identical
  95 gate left unchanged pending the same field evidence.

## [0.19.0] - 2026-07-29

### Changed

- Model-tier standard enforced at every dispatch point repo-wide: subagents
  and workflow `agent()` calls never inherit the session model. Tiers —
  **opus** for engineering (lean-sdd standard/judgment implementers,
  judgment/final reviews; prd-review and plan-review graders/re-graders,
  which previously inherited the session model), **sonnet** for grunt work
  (mechanical implementers, standard FULL reviews, council skeptics,
  sweep/verify workers; `model: sonnet` pinned in content-adapter,
  finding-skeptic, memory-skeptic, and security-auditor agent frontmatter),
  **haiku** for reading/summarizing (SPEC_ONLY reviews, scoped re-reviews,
  agent-playbook deep-reads, transcript-reader ingest/extract, session-miner
  per-file scans), **fable** reserved for orchestration (the controller
  session — never dispatched). lean-sdd's vague "cheapest/mid/most capable"
  tier language replaced with explicit model names in SKILL.md and all four
  reference prompts; prd-/plan-review and design-forge fallback dispatch
  prose names the same models as the bundled scripts.

### Added

- `code-optimizer`: `models:` block in the `.code-optimizer.yml` schema
  codifying the tier standard (`engineering: opus`, `grunt: sonnet`,
  `reading: haiku`, `orchestration: fable`) as a fixed default — with a key
  reference entry, a config-bootstrap step that seeds it, and a SKILL.md
  guardrail mention.

## [0.18.0] - 2026-07-29

### Added

- `mini-game-craft`: browser mini-game mechanics + procedural art, grounded
  in a line-level audit of the multiplayer_ai project's REAL doodle/tetris
  engines (12 concrete bugs found and classed: frame-rate-dependent apex vs
  GAP_MAX, swept-collision order, edge tunneling, pivot-less rotation, no
  kicks, ceiling vanish, accumulator carryover, unused seed). Failure-class
  catalog with fix patterns (references/mechanics.md), seeded art-layer rules
  (references/art.md), and a four-line contract: name the class before
  patching; fixes ship with a test that fails on the old code; game tests
  vary dt; visual randomness derives from the session seed with engines kept
  pure. Fixtures are the project's real engine files. RED 3/3 exceptional
  passes; GREEN 2/2 with the contract landing (regression tests annotated
  with the old line each kills; 500-seed contrast fuzz) and zero degradation.

## [0.17.0] - 2026-07-29

### Added

- `multiplayer-game-dev` (lean-agency phase 3, scoped to the multiplayer_ai
  project's browser/WebSocket TS stack — engine personas discarded):
  knowledge-injection netcode reference (authority-first, fixed-timestep
  accumulator loops, tick/snapshot/interpolation numbers, prediction/
  reconciliation, determinism vs desync, validation/backpressure) plus an
  unconditional ship-gate contract — simulated asymmetric latency, desync
  harness, cheat probe, lifecycle — with no party-game exemption. RED 3/3
  honest passes (gap: verification inconsistent — one run shipped with zero
  latency testing); targeted GREEN 2/2 with the gate contract landing.

## [0.16.0] - 2026-07-29

### Added

- Product-discovery pair (lean-agency phase 2) — the discovery front-end for
  writing-prds:
  - `feedback-synthesis`: mandatory synthesis contract — exact counts with
    item IDs, verbatim quotes with per-edit disclosure, duplicates counted
    once, contradictions surfaced not averaged, vivid anecdotes held at n=1
    with survivorship caveats, and a REQUIRED expected-but-absent topics list
    (the gap RED found: 0/3 baseline runs reported the planted zero-mention
    topic).
  - `trend-research`: evidence protocol — per-claim labels
    ([verified: source, date] / [model memory — verify] / [estimate]), no
    specific numbers from memory ([VERIFY] brackets), premise-check before
    building, analyst-spread over single TAM, honest no-web degradation path
    (the gap RED found: all baselines had web access), customer-alternatives
    competitive ring.
- Built RED→GREEN on a planted-ground-truth feedback fixture (28 items:
  dupe user, praise-vs-complaint trap, 1-item vivid story, contradiction
  pair, zero-mention topic). RED 6/6 honest passes with two gaps; targeted
  GREEN 4/4 with both gaps closed; zero refactor rounds. Raw-material
  keepers from msitarzewski/agency-agents product agents (MIT).

## [0.15.0] - 2026-07-29

### Added

- Marketing suite (lean-agency phase 1, per docs/specs/lean-agency-scoping.md;
  raw material adapted from msitarzewski/agency-agents, MIT):
  - `content-marketing`: brief-first content with the claim-trace gate on the
    agent's OWN drafting (RED found 6/9 baseline runs inventing product
    claims — "free forever", hallucinated features — inside otherwise-honest
    copy), mechanical platform-constraint checks, and a claims-table delivery
    contract. References: voice-and-slop banlist, platform constraints,
    brief template.
  - `email-marketing`: personalization/product-claim trace gates (incl.
    inside compliant rewrites), no fictional case studies, compliance floor,
    sequence craft reference.
  - `seo-aeo`: basis-labeled recommendations ([stable practice] vs dated
    sweep-maintained AEO), mechanical-audit-first contract, citation
    baseline→14-day-recheck protocol, no promised rankings.
  - `agents/content-adapter.md`: fan-out worker for per-platform adaptation
    with a closed claim set (may drop claims, never add).
- All built RED→GREEN: 9 scenarios (fictional startup fixture), honest RED
  (baseline refuses explicit unethical asks 9/9; fails on self-invented
  claims, uncounted characters, no trace artifacts), GREEN 9/9, zero
  REFACTOR rounds.

## [0.14.1] - 2026-07-29

### Changed

- lean-sdd implementer prompt now names the standing disciplines explicitly
  (lean-tdd, lean-verification, lean-debugging) so dispatched coding agents —
  which never receive the SessionStart hook — are pointed at the skills in
  their own prompt.

## [0.14.0] - 2026-07-29

### Added

- Superpowers replacement complete — five skills forking the remaining
  superpowers disciplines/procedures (MIT-attributed; built RED→GREEN with
  two-tier baselines: session-default model 15/15 PASS, haiku probes exposed
  the real failures the skills close):
  - `lean-tdd`: failing-test-first with the stash/scratch-file loophole
    closed (haiku RED kept the implementation "as reference via git stash"),
    mandatory verify-RED/GREEN, first-run-pass tripwire, lean-plans
    behavior-table integration.
  - `lean-verification`: evidence-before-claims with the pre-scripted-success
    counter (haiku RED authored "Done. 212/212" before any run), the gate
    function, claims table, and the lean-sdd evidence chain.
  - `lean-debugging`: root-cause-first with the no-patch-as-"insurance"
    clause (haiku RED reintroduced the rejected symptom patch as fallback),
    revert-as-honest-exit, and the three-fix architecture breaker.
  - `lean-worktrees`: detect → native tool (EnterWorktree) → guarded
    gitignore-verified fallback → clean baseline.
  - `lean-finishing`: fresh-suite-on-the-exact-tree, integration menu with an
    explicit-delegation conditional, typed-`discard` confirmation, and
    protected-branch routing (GH013 → PR with required checks and the repo's
    allowed merge method).
- `lean-sdd` gains a bundled final whole-branch review template
  (`references/final-review-prompt.md`, adapted from
  superpowers:requesting-code-review) with ledger deferred/parked triage.

### Changed

- Lean-suite cross-references now point at the forks (lean-sdd →
  lean-worktrees/lean-finishing/final-review template; lean-brainstorming →
  lean-debugging); `hooks/session-context.md` rewritten to route all
  disciplines to the lean suite — the superpowers plugin can now be disabled.

## [0.13.0] - 2026-07-29

### Added

- Lean pipeline — three skills forking the superpowers spec→plan→execute flow
  for speed at equal quality (MIT-attributed; built RED→GREEN, 9/9 scenarios,
  zero refactor rounds):
  - `lean-brainstorming`: batched-question requirements exploration (2–4
    blocking questions in ONE round, one-shot design message, single combined
    design+spec approval gate) with a hard no-code-before-approval gate; ~2
    round trips instead of 8+. Hands off to `lean-plans`.
  - `lean-plans`: contract-level implementation plans — exact interfaces,
    behavior tables, exact values, and a Task Dependency Table with risk tiers
    (mechanical/standard/judgment) that drives downstream scheduling and
    review depth; code in the plan only where exactness is the requirement.
    Bundled plan template. ~3× shorter than code-transcription plans.
  - `lean-sdd`: pipelined subagent execution — reviewer(N) runs concurrently
    with implementer(N+1) on disjoint files, SPEC_ONLY reviews on the cheapest
    model for mechanical tasks (with escalation tripwire), 3-round fix cap
    then adjudication, exact ledger line formats, file-based brief/report/diff
    handover. Bundled prompt templates + workspace/brief/review-package
    scripts (`.soltero/lean-sdd/`).
- SessionStart hook (`hooks/`): injects the skill-first bootstrap and lean
  pipeline routing into every session — first step toward replacing the
  superpowers plugin's session hook entirely.

## [0.12.0] - 2026-07-24

### Added

- PRD & plan pipeline — six skills covering idea → requirements → gated
  design handoff → gated execution:
  - `writing-prds`: brainstorming-style dialogue that turns an idea into a PRD
    at `docs/prds/` — hard gate (no design/code before approval), blocking vs
    defaultable question classes (bans assumption-flag-and-proceed),
    decomposition before drafting, section-by-section approval, bundled PRD
    template; hands off to superpowers:brainstorming.
  - `prd-user-stories`: stories traceable to stated requirements with compact
    Given/When/Then criteria that survive "keep it light" pressure; no invented
    personas or thresholds.
  - `prd-scoping`: decomposition-first scope sections, MoSCoW with a forced
    Must budget, and an Out-of-scope list that gets reworded, never removed.
  - `prd-success-metrics`: every metric carries baseline/target/timeframe/
    measurement source; unsourced numbers marked `(proposed — confirm)`; 3–5
    primary cap plus a guardrail.
  - `prd-review`: 6-dimension grading council (bundled Workflow: band-anchored
    graders → anti-inflation skeptics on ≥90 → regrade-min) with a hard gate —
    overall ≥95 AND every dimension ≥80, else BLOCKED; fix→re-review loop where
    the fixer never changes the verdict. Live-smoke-verified (flawed fixture →
    43.7 BLOCKED, 6/6 graders).
  - `plan-review`: sibling council for implementation plans (decomposition,
    verifiability, spec fidelity, concreteness, risk/reversibility,
    consistency) between superpowers:writing-plans and executing-plans; no
    safe-subset carve-outs, no fix-author self-re-review. Live-smoke-verified
    (41.9 BLOCKED).
- All built test-first per `creating-a-skill`: 18 open-ended pressure
  scenarios, honest RED baselines (including recorded baseline passes), GREEN
  18/18 with skill-section citations, both council workflows smoke-run live.

## [0.11.0] - 2026-07-22

### Added

- `design-forge`: living, license-verified catalog of free front-end design
  sources (agent-playbook-style three-file references + bundled sweep workflow
  with an independent LICENSE-file verifier, default-reject) plus apply mode:
  detect stack → 3-4 aesthetic-direction Artifact previews with real content →
  explicit pick + confirmation → implement on a branch. Ships seeded (11
  verified entries; React Bits/Aceternity/GSAP rejected on license evidence).
- `dev-debrief`: nightly local transcript scan across all projects → daily
  work summary + skill telemetry (triggers, missed triggers) in
  `Docs/debriefs/`, Sunday deep pass with evidence-cited per-skill grades and
  ledger-compatible improvement recommendations; silent skip on no-coding
  days; hardened redaction (never cite a secret's value OR its location).
- `transcript-reader`: verified meeting-transcript extraction via a bundled
  Workflow pipeline on every transcript (deterministic ingest/chunk script →
  parallel schema-forced extractors → cross-chunk reduce → per-item refute
  verifiers → completeness critic → cited report); correction-fed ACE-style
  rule pool. Battle-tested: 37/37 recall, 84/84 grounded citations, 0 broken,
  4/4 planted traps caught on an answer-keyed 2h fixture.
- `code-by-hand`: user-invoked-only navigator/driver mode — the user types
  every line, the agent presents logical blocks with per-line notes, verifies
  typed reality (drift explained, never silently accepted/reverted/fixed),
  runs checkpoints; `.code-by-hand.md` session state; hard no-agent-edits rule
  with delegation logging. RED baseline: 2/4 agents edited files themselves.
- All four built test-first per `creating-a-skill` (honest RED baselines incl.
  discarded contaminated probes, disk-verified GREEN, gates green).

## [0.10.0] - 2026-07-17

### Added

- Memory & self-improvement suite — six skills built from the 2026-07-17 research
  sweep and roadmap (`docs/plans/2026-07-17-memory-skills-roadmap.md`), all sharing
  one design rule: the verifier stays outside the loop's write surface.
  - `memory-gardener`: skeptic-gated curation/consolidation of persistent memory
    (dedupe, merge, distill, prune as itemized edits; provenance gating; new
    `memory-skeptic` agent approves every destructive edit).
  - `correction-compiler`: compiles repeated user corrections into human-approved
    deterministic enforcement (hooks/lint/CI) with a structured, Traced-To
    corrections ledger (`Docs/corrections-ledger.md`) shared with `skill-patcher`.
  - `session-miner`: offline transcript mining for recurring successful procedures;
    smallest-artifact-first proposals under `Docs/mining/proposals/`, independent
    reviewer verdicts, redaction/provenance rules; never touches live surfaces.
  - `skill-gardener`: report-only lifecycle/staleness audit of installed skills
    (structural validation, live-evidence freshness spot-checks, config-driven
    retirement thresholds) written to `Docs/skill-garden-report-YYYY-MM-DD.md`.
  - `skill-patcher`: clusters corrections/lessons across sessions (≥3 traced
    incidents or ≥2 independent sessions) and opens itemized patch PRs against the
    guilty skill files; self-modification in separate labeled PRs; never merges
    its own PRs.
  - `evidence-gate`: fail-closed verification receipts for lifecycle claims —
    tree-hash-bound JSON receipts produced by observed runs via bundled
    `create-receipt`/`verify-receipt` scripts; stale-tree evidence auto-fails;
    prose reports are never evidence.
- Playbook sweep 2026-07-17: 12 sources, 88 skeptic-vetted entries (87 adds,
  1 update) across all seven topics.
- All six skills built test-first per `creating-a-skill` (RED pressure scenarios
  on fresh subagents → GREEN with disk-verified results → validation gates).

## [0.9.0] - 2026-07-10

### Added

- `agent-playbook` skill: living, tiered (Proven/Promising/Watch) playbook of
  coding-agent and agentic-loop best practices. Advisor mode applies source-linked,
  tier-labeled entries during agent-engineering work; update mode (soltero-skills
  repo only) runs a bundled Workflow — 3-lane sweep (arXiv, lab blogs, OSS agent
  frameworks) → dedupe vs persistent source log → deep-read → one-skeptic tiering
  (default demote) → synthesis diffs + per-sweep digest. Per-stage model pins
  (sonnet fan-out, opus synthesis) so sweeps never inherit the session model.
  Ships bootstrap-seeded: 258 entries from 36 vetted sources.

## [0.8.0] - 2026-07-02

### Added

- `walkthrough-tutor` skill: an interactive, level-calibrated tutoring session over a branch/PR's
  changes. Calibrates to the learner first, gives the big-picture mental model before any code, then
  drills down one layer per turn with comprehension checks, pausing to teach the underlying concepts
  — a turn-taking session, not a one-shot wall-of-text diff dump. Pure prompt/process skill (SKILL.md
  only). Built test-first: scenarios were rewritten open-ended (an A/B/C option that spells out the
  method telegraphs it for a pedagogy skill); the open-ended RED default is a wall of text, and with
  the skill all three scenarios open with calibration-only first replies.

## [0.7.0] - 2026-07-02

### Added

- `code-optimizer` skill: whole-repo cleanup that applies changes on a branch behind a real test
  gate. An inline sequenced pipeline (not a swarm — it writes code): clean-tree + new branch, a
  `.code-optimizer.yml` config with a public-API allowlist (bootstrapped from the project's declared
  standards if absent), a required green baseline, then four serial per-category commits (dead-code
  → redundancy → file-split → guideline fixes) each re-verified with the project's own commands and
  discarded on breakage. Detection is tool-grounded (knip/ts-prune/ESLint/ruff/vulture/jscpd), never
  eyeballed; a callerless symbol needs a dynamic-reference check + gate + allowlist before removal,
  so live-but-unreferenced code (dynamic dispatch, string-keyed registries) is never deleted.
  Bundles `reference.md` (per-language tool matrix + config schema). Findings that can't be
  automated safely are listed for manual follow-up.

## [0.6.0] - 2026-07-01

### Added

- `audit-swarm` skill: whole-repo security + legal audit. A bundled Workflow script runs
  scout → adaptive specialist finders (secrets, injection, authz, crypto/config, supply
  chain, licenses; conditional PII, regulatory, attribution, stack-specific) → 3-skeptic
  majority-vote verification → a severity-ranked report at `Docs/audit-YYYY-MM-DD.md`.
  Opt-in `thorough` mode loops finder rounds until dry. Findings only — never edits code.
- Plugin agents `security-auditor` and `finding-skeptic`: read-only audit specialists
  (tools limited to Read/Grep/Glob/Bash) reusable by future swarm-style skills.
- `tools/check-workflow-syntax.mjs` + `check:workflows` script: syntax-gates Workflow
  scripts under the runtime's dialect (top-level `await` + `return`), which plain
  `node --check` rejects. Wired into `npm test` and the aggregate `check`.

## [0.5.1] - 2026-06-14

### Fixed

- `build-mcp-server`: the Streamable HTTP template combined `createMcpExpressApp()` (which already
  installs `express.json()`) with a second `app.use(express.json({ limit }))`, so the second parser
  read an already-consumed request stream and **every POST 500'd** (`stream is not readable`). Found
  while dogfooding the skill to build a real server. The template + `reference.md` now build the
  Express app by hand (DNS-rebinding via `localhostHostValidation`/`hostHeaderValidation` + a single
  `express.json({ limit })`), add an `ALLOWED_HOSTS` env for non-localhost binds, and document the
  gotcha. Verified end-to-end against SDK 1.29.0: 401 without/with a bad bearer, 200 + `initialize`
  result with a valid bearer, 405 on `GET /mcp`.

## [0.5.0] - 2026-06-14

### Added

- `build-mcp-server` skill: build, harden, and deploy a production-grade MCP server in TypeScript
  on the official `@modelcontextprotocol/sdk`. Centers a verify-the-SDK-first rule (the API is
  mid-migration: stable v1.29.x monolith + **raw-shape** `inputSchema` vs the v2.0.0-alpha scoped
  packages + `z.object` — pin the installed version, never author from memory), the
  stdout-is-the-stdio-channel rule, the tool-vs-resource decision, and a default production floor
  (Zod validation + typed `isError` + stderr logging, both transports, bearer auth + Zod env,
  tests + CI + Dockerfile), then verifies via the MCP Inspector and `claude mcp add`. Bundles
  `reference.md` (verified-current v1.29.0 API, sourced from the SDK repo at tag `v1.29.0`) and
  `templates/` (shared `buildServer()`, stdio + Streamable HTTP entries, Zod env, stderr logger,
  in-memory integration test, CI, multi-stage non-root Dockerfile). RED baseline (3 fresh agents,
  no skill) shipped a single-transport stdio toy when asked for "a working server" and drifted on
  the SDK API across runs (raw-shape vs `z.object`, hardcoded `^1.0.0`); with the skill all three
  ran `npm view` first, pinned v1.29.x, split tool-vs-resource, honored the stdout rule, and built
  the full floor — one agent compiled the templates against real SDK 1.29.0 to 10/10 passing tests.

## [0.4.0] - 2026-06-14

### Added

- `agent-handoff` skill: writes/refreshes a living `HANDOFF.md` enforcing the 8 elements that make
  work resumable (goal, status, decisions+why, ordered next steps, files **with line refs**,
  gotchas, **open questions**, resume & verify) so a fresh agent continues with zero re-derivation.
  Bundles `hooks/context-watch.mjs` — a `UserPromptSubmit` hook that estimates context from the
  transcript and reminds at a configurable threshold (~40%), the closest reliable approximation
  since Claude Code has no native context-% trigger. RED baseline missed file/line refs in all 3
  scenarios and suppressed open questions; with the skill (validated against a real fixture) all 8
  elements present with verified-real line refs and honestly surfaced open questions.

## [0.3.0] - 2026-06-14

### Added

- `scaffold-frontend` skill: a menu + scaffolder for new front-ends. Presents a neutral
  framework tradeoffs menu (Next.js / Vite+React / Astro / Expo) and the matching UI layer
  (Tailwind v4 + shadcn/ui + ReactBits for web; NativeWind + react-native-reusables for mobile),
  scaffolds via the official CLI, then applies a bundled standards layer (strict TS, ESLint, Zod
  env validation, security headers, vitest, pre-commit, CI, `Docs/`, `CLAUDE.md`). RED baseline
  showed a casual agent presented route options 0/3 and applied only eslint; with the skill,
  route options reached 3/3 and standards coverage ~8.7/9. Commands verified against current docs.

## [0.2.0] - 2026-06-13

### Added

- `prisma-safety-review` skill: triggers a systematic safety pass before DB changes merge,
  with two deterministic scripts (`check-prisma-versions`, `scan-prisma-antipatterns`) and a
  checklist for the high-cost, easy-to-skip issues (transaction-less bulk writes, pagination
  tiebreakers, version drift, `db push`, N+1, missing indexes). Built lean after a RED
  baseline showed a capable agent already catches most issues unaided; validated to lift a
  fast-model casual review from 1/3 to 3/3 on the hardest scenario.

## [0.1.0] - 2026-06-13

### Added

- `creating-a-skill` meta-skill encoding the test-driven authoring process.
- `capture-lesson` skill for structured `Docs/mistakes-and-fixes.md` entries.
- Plugin + marketplace manifests, frontmatter linter, CI validation.
