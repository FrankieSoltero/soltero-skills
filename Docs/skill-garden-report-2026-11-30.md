# Skill Garden Report — 2026-11-30

Library: `skills/` (soltero-skills, audited at `e5fff00`, `main`)   Skills audited: 52
Gates run: `npm run lint:fm` (exit 0, 52 ✓) · `npm test` (441 pass, 0 fail) ·
`npm run check:workflows` (7 of 7 parse) · `npm run check:entry-guard` (0 matches, 1 allowlisted) ·
`claude plugin validate ./ --strict` (passed). **Not run:** `test:mcp`, `lint:md`, `typecheck`.
Config: no `.skill-gardener.yml` — **unvalidated defaults**: `verify-horizon-days=180`,
`spot-check-sample=5`, `unused-days-candidate=365`. These numbers have no empirical basis.

Correction, same day: the local `main` audited here was five merged commits behind
`origin/main` (`ccf3a07`: #23–#25, #27, #36). They touch 10 files — creating-a-skill,
lean-plans, lean-sdd references, the plan-review rubric and two memory docs — and change no
finding below.

Scope note. This run was asked a wider question than staleness: now that more capable models
exist, which skills should be updated or trimmed, and which are causing problems. So besides the
standard sections it adds a usage and capability-fit review built on the 51 debrief reports in
`Docs/debriefs/` (2026-07-22 → 2026-11-27). Nothing under `skills/`, `hooks/` or `agents/` was
changed. This file is the run's only write.

## Summary

Broken 1 (installed copy, not the repo tree) · Compromised? 0 seen · Drifted 2 · Unverified 5 ·
Retire candidates by config 0 · Trim nominations by usage and capability fit 13 · Info 7.

**Most urgent: the library's own fixes are not reaching the sessions that use it.**

- The description trim merged on 2026-09-27 (PR #33) was never released. The installed plugin is
  still 1.0.28 with 34,355 characters of descriptions (18,837 on `main`). In this session the
  listing showed **27 of 52 skills by name only**, so those 27 cannot be matched on their trigger
  text at all.
- Six pull requests opened by the scheduled gardener, memory-gardener and patcher runs are still
  open, the oldest from 2026-09-15 (#28, #34, #35, #37, #38, #39). The November garden report in
  #37 names a load-bearing wrong number in `token-economy` that is still on `main`.
- The nightly debrief has reported the same missed triggers for up to seven reports running and
  no session has acted on them.

**The main capability finding.** The standing-discipline skills are rarely loaded, and by the
November reports the behaviour they describe happens anyway. `lean-verification` was loaded 3
times against 40 report-days of "missed"; the 2026-11-22 weekly review says "the sessions did
verify. They ran full checks and live browser passes before each claim. The skill is simply never
loaded." The debrief grades this F. It is closer to evidence that the top-level model no longer
needs the prose, and that the debrief is measuring skill loads instead of outcomes.

## Findings

### 1. Broken

- **Installed plugin 1.0.28: 27 of 52 skills listed without a description.** Evidence: this
  session's available-skills listing shows name only for agent-swarm, build-mcp-server,
  code-by-hand, defect-class-sweep, design-forge, docs-standardizer, email-marketing,
  evidence-gate, feedback-synthesis, instagram-studio, memory-gardener, mini-game-craft,
  multiplayer-game-dev, prd-review, prd-scoping, prd-success-metrics, prd-user-stories,
  scaffold-frontend, seo-aeo, session-miner, skill-ab-eval, skill-gardener, skill-patcher,
  skill-trigger-repair, token-economy, transcript-reader, trend-research. Description totals,
  computed this run: plugin cache `1.0.28` = 34,355 chars, repo `skills/` = 18,837 chars. The fix
  exists on `main` under CHANGELOG `[Unreleased]`; `HANDOFF.md` records "Release 1.0.29 NOT cut
  yet" on 2026-09-27. The repo tree itself passes every gate run.

### 2. Compromised?

- None seen in the 52 `SKILL.md` bodies read this run. Reference docs, templates and scripts were
  not read for this, so this is not a clean bill for them.

### 3. Drifted

- **build-mcp-server: SDK snapshots.** `references/sdk-v2.md:3` is "Verified 2026-09-01" against
  `@modelcontextprotocol/server@2.0.0`; `reference.md:3` against `@modelcontextprotocol/sdk`
  1.29.0, with 1.30.0 in the `sdk-v2.md:18` table. Evidence, npm registry `/latest` on
  2026-11-30: server **2.4.0**, sdk **1.32.2**. Low urgency: the install commands are unpinned
  and Rule 0 orders a live `npm view`, but four minor releases of API surface are unverified.
- **scaffold-frontend: `reference.md:45`** gives "e.g. 57.x -> use sdk-57". Registry today: expo
  **58.1.0**. The instruction is a look-up, so it self-corrects; only the example is stale.

### 4. Unverified

- **All 52 skills: no `last-verified:` frontmatter.** `grep -rlE '^last-verified:' skills`
  returned 0 files. (The unmerged 2026-11-01 report says 50 of 52; not reconciled.)
- **token-economy `windowForModel()`** (`scripts/economy-setup.mjs:43`) returns 200,000 for any
  model string matching `haiku`. The 2026-11-01 report in open PR #37 calls this wrong for the
  current Haiku and load-bearing. Carried from that report, not re-checked this run.
- **design-forge catalog health snapshots.** The same report lists ten drifted entries (Motion two
  majors out). `references/catalog.md` still carries June and July 2026 dates. Not re-checked.
- **seo-aeo `references/practices.md`** — its fast-rotting section is dated 2026-07-29 and says
  "sweep before relying". 124 days old. Not re-checked.
- **agent-playbook** — last sweep 2026-09-01 (`references/changelog.md`), so it predates the
  current model generation. URLs and arXiv IDs not checked this run.

### 5. Retire candidates

By config: **none.** `unused-days-candidate=365` cannot fire, since the oldest skill was added
2026-06-13. Last-commit dates are useless as a signal: a tree-wide commit set all 52 to
2026-09-27. The nominations below rest on debrief telemetry and a read of each skill instead, and
they are the maintainer's decision. See "Usage and capability fit".

### 6. Info

1. **Debrief telemetry counts skill loads, not behaviour.** Eleven skills are graded D or F for
   not being loaded while the same reports record the behaviour as present. The recommendations
   that follow ask for more forced Skill calls.
2. **plan-review is launched from copied scripts.** Four reports running (2026-11-16 → 11-22)
   across four projects; copies drift and leave stray files. A plan blocked at 81.9 was built
   under a one-round owner budget on 11-22; the gate and that budget contradict each other.
3. **dev-debrief run cost and gaps.** Runs of two to three hours (for example 02:56Z–05:46Z on
   11-24), skip-log lines several hundred words long, the plugin-cache reference files denied on
   every November run, and no record at all for 11-06, 11-07, 11-12, 11-15 and 11-20.
4. **Stores some skills depend on do not exist here:** `Docs/corrections-ledger.md`
   (correction-compiler, skill-patcher), `Docs/evidence/` (evidence-gate), `Docs/destructive-ops/`.
5. **`hooks/session-context.md` and `AGENTS.md` have drifted apart** on at least two routing rows
   (lesson-recall, destructive-op-gate wording).
6. **Model-tier policy predates the current generation.** lean-sdd, agent-swarm,
   dispatch-contract and token-economy encode "fable orchestrates and is never dispatched; opus
   for engineering". `HANDOFF.md` (Batch 16) records this as awaiting a measured re-baseline.
7. **Workspace leftovers:** 2 stale worktrees and 23 local branches besides `main`, listed in
   `HANDOFF.md` as owed.

## Usage and capability fit

Source: the `## Skill telemetry` tables and `## Missed triggers` bullets of all 51 daily reports,
parsed by script this run. The debriefs are agent-written and were **taken on trust**; nothing was
re-derived from raw transcripts. "Loads" counts Skill calls (top-level + inside dispatched
agents). "Missed" is the number of reports naming the skill under missed triggers. The three
cloud-routine skills do not appear in local transcripts; their evidence is the open PRs.

| Skill | Loads (top + sub) | Reports loaded | Reports missed | Last load |
|---|---|---|---|---|
| lean-tdd | 8 + 212 | 28 | 25 | 11-27 |
| dev-debrief | 72 + 0 | 50 | 0 | 11-27 |
| agent-handoff | 44 + 1 | 18 | 16 | 11-19 |
| lean-plans | 37 + 0 | 18 | 12 | 11-19 |
| lean-brainstorming | 34 + 0 | 14 | 19 | 11-19 |
| lean-sdd | 27 + 0 | 16 | 13 | 11-21 |
| plan-review | 25 + 0 | 16 | 17 | 11-21 |
| lean-finishing | 19 + 0 | 13 | 33 | 11-27 |
| lean-debugging | 18 + 0 | 15 | 23 | 11-21 |
| lean-worktrees | 14 + 0 | 10 | 16 | 11-03 |
| capture-lesson | 10 + 0 | 8 | 38 | 11-03 |
| destructive-op-gate | 7 + 0 | 6 | 20 | 11-10 |
| dispatch-contract | 7 + 0 | 6 | 16 | 11-01 |
| creating-a-skill | 3 + 4 | 4 | 1 | 09-07 |
| lesson-recall | 4 + 0 | 3 | 17 | 11-13 |
| content-marketing | 4 + 0 | 4 | 0 | 09-28 |
| token-economy | 0 + 4 | 1 | 0 | 09-07 |
| lean-verification | 2 + 1 | 3 | 40 | 11-13 |
| writing-prds | 3 + 0 | 3 | 0 | 09-15 |
| prd-review, plan-visualizer, session-miner | 2 each | 2 | 0–1 | 09-07 → 11-01 |
| prisma-safety-review | 1 + 0 | 1 | 9 | 07-22 |
| correction-compiler, design-forge, agent-playbook, code-optimizer, defect-class-sweep, seo-aeo, walkthrough-tutor | 1 each | 1 | 0–2 | 07-22 → 11-17 |
| skill-ab-eval, email-marketing, evidence-gate | 0 | 0 | 3, 2, 1 | never |
| agent-swarm, audit-swarm, build-mcp-server, code-by-hand, docs-standardizer, feedback-synthesis, instagram-studio, mini-game-craft, multiplayer-game-dev, prd-scoping, prd-success-metrics, prd-user-stories, scaffold-frontend, skill-trigger-repair, transcript-reader, trend-research | 0 | 0 | 0 | never |
| skill-gardener, memory-gardener, skill-patcher | cloud routines | n/a | n/a | PRs #34–#39 |

### What the pattern says

The skills fall into four kinds, and model capability affects them differently.

1. **Discipline prose** (lean-verification, lean-finishing, lean-brainstorming, lean-debugging,
   lean-tdd, lean-worktrees, capture-lesson). Their own footers say they close gaps "observed in
   cheap-tier baselines". At the top level they are mostly not loaded, and the outcome is mixed
   by date:
   - September reports record real harm from the miss: a PR body claiming green while the jest
     output in the same result showed 1 failed suite (09-14), and "full suite green" relayed from
     an implementer with no re-run.
     lean-brainstorming misses that went straight to implementation are dated 08-29, 09-03,
     09-23, 09-29 and 10-08.
   - November reports record the behaviour as present without the load: verification ran, root
     causes were named before fixes, and every November lean-brainstorming miss describes
     batched questions and a design held for approval. One November entry (with the skills
     loaded) has implementation starting 34 seconds after a plan the owner had not seen.
   - Two misses still cost something in November: a branch cut in a shared checkout crossed
     commits between sessions (lean-worktrees, 11-20), and a hand-written gate record had a wrong
     recovery step (destructive-op-gate, 11-20).
   - lean-tdd is different: 212 of its 220 loads are inside dispatched implementers, which run on
     lower tiers by policy. It is the one discipline whose reader is still the tier it was
     written for. Whether it loads depends on which controller wrote the brief.
2. **Tooling and contracts** (lean-plans, lean-sdd, plan-review, plan-visualizer,
   destructive-op-gate, dispatch-contract, lesson-recall, defect-class-sweep, audit-swarm,
   transcript-reader, code-optimizer, docs-standardizer, token-economy, prisma-safety-review).
   The value is a script, a workflow or a file format, which capability does not replace.
   Sessions that skip the Skill call still use lean-sdd's ledger and scripts.
3. **Knowledge snapshots** (scaffold-frontend, build-mcp-server, design-forge catalog,
   seo-aeo practices, agent-playbook, mini-game-craft, multiplayer-game-dev). These rot between
   sweeps and are flagged by every garden report. A current model with a live registry or web
   look-up does not need the snapshot; it needs the instruction to look.
4. **The maintenance loop** (dev-debrief, session-miner, skill-gardener, memory-gardener,
   skill-patcher, skill-trigger-repair, skill-ab-eval, correction-compiler, creating-a-skill).
   Nine skills that maintain the other 43. Their output is real and mostly unread: six open PRs,
   five mining proposal folders, recommendations repeated nightly.

### Trim nominations (13) — maintainer's decision, nothing applied

| Skill | Nomination | Basis |
|---|---|---|
| evidence-gate | retire | 0 loads; no receipts directory exists; its own text prices it at 1.2x–3.8x; lean-verification and dispatch-contract cover the claim |
| mini-game-craft | move to the game project | 0 loads; references are an audit of one project's engines |
| multiplayer-game-dev | move to the game project | 0 loads; same |
| trend-research | retire | 0 loads; overview: "With web access, honest sourced research happens naturally" |
| feedback-synthesis | retire | 0 loads; overview: "Synthesis judgment is not the problem" |
| email-marketing | fold into content-marketing | 0 loads; it inherits the parent's claim gate |
| prd-scoping | fold into writing-prds | 0 direct loads; only reached through the parent |
| prd-success-metrics | fold into writing-prds | same |
| prd-user-stories | fold into writing-prds | same |
| scaffold-frontend | retire or cut to a look-up stub | 0 loads; drifted in every garden report |
| skill-trigger-repair | fold into skill-patcher | 0 loads; both turn debrief evidence into skill patches |
| lean-verification | fold its live-surface check into lean-sdd's final step | 3 loads, 40 misses, behaviour present in November |
| lean-finishing | fold its protected-branch and typed-`discard` rules into lean-sdd's final step | 19 loads, 33 misses, no November harm recorded |

Unused but not nominated, because the value is tooling or the skill is recent: agent-swarm,
audit-swarm, build-mcp-server, code-by-hand, docs-standardizer, instagram-studio,
transcript-reader. Each has zero recorded loads; whether to keep carrying them is a judgement
about future use that this run has no evidence for.

## What this run did NOT check

- Raw transcripts. All usage numbers come from the debrief reports.
- With/without behaviour on the current model. The fold nominations for the two lean skills rest
  on observation, not on a `skill-ab-eval` run.
- URLs, arXiv IDs, the design-forge catalog, seo-aeo practices, the Haiku context window.
- `test:mcp`, `lint:md`, `typecheck`; reference docs and scripts for injected instructions.
- The cloud routines' run history beyond the PRs they opened.

## Suggested next actions (for a human / separate fix PR)

The gardener applied none of these.

1. **Cut 1.0.29 and update the installed plugin.** Clears the Broken finding.
2. **Decide the six open automation PRs** (#28, #34, #35, #37, #38, #39): merge or close each.
3. **Fix `token-economy` `windowForModel()`** after re-verifying the claim in #37.
4. **Decide the 13 trim nominations.** Folding moves content; only evidence-gate,
   trend-research, feedback-synthesis and scaffold-frontend would be removed outright.
5. **Move the end-of-build and setup checks into lean-sdd's ledger skeleton** (isolation recorded,
   final verification evidence, integration choice), so they survive compaction without a Skill
   call. Put the lean-tdd rule in the implementer prompt itself.
6. **Change what dev-debrief grades**: outcomes (was the claim verified, was approval waited for)
   in place of loads; cap the skip-log line; consider weekly in place of nightly.
7. **Give plan-review one launch path that works from an installed plugin**, and state what an
   owner round budget does to a blocked plan.
8. **Rewrite `hooks/session-context.md`** as a plain routing table for the current model and
   reconcile it with `AGENTS.md`.
9. **Re-baseline the model-tier policy** against the current generation before changing it.
10. **Refresh or stub the knowledge snapshots**: design-forge catalog, build-mcp-server
    references, seo-aeo practices, agent-playbook sweep.

## Follow-up (2026-11-30, separate from the audit)

The maintainer approved all 13 nominations and the listed updates. They ship in 1.1.0; see
`CHANGELOG.md`. PRs #28, #34, #37, #38 and #39 were merged and #35 closed as superseded by
#38. Not done in that release: the design-forge catalog and agent-playbook sweeps, the
build-mcp-server reference refresh, the seo-aeo practices sweep, and the model-tier
re-baseline.
