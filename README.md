# Soltero Skills

A public [Claude Code](https://code.claude.com) skills library — reusable `SKILL.md` modules
for scaffolding, security/compliance review, AI-agent engineering, and docs/knowledge capture.

Working in this repo with a coding agent other than Claude Code (Codex, Kimi, etc.)? See
[`AGENTS.md`](AGENTS.md) — every `SKILL.md` is plain markdown any file-reading agent can follow;
`AGENTS.md` is the portable routing layer that replaces Claude Code's `Skill`/`Workflow` tools and
session hook.

## Install

```text
/plugin marketplace add FrankieSoltero/soltero-skills
/plugin install soltero-skills@soltero-skills-marketplace
```

Then invoke skills as `soltero-skills:<skill-name>`.

**Many plugins installed?** Claude Code gives the whole skill listing about 1% of the
context window and, when it overflows, keeps every name but drops the descriptions of your
least-used skills — which then rarely trigger on their own. Run `/doctor` to see the
listing's cost; to make room, raise `skillListingBudgetFraction` in `settings.json` (e.g.
`0.02`) or set noisy skills to `"name-only"` in `skillOverrides`. See
[skill descriptions are cut short](https://code.claude.com/docs/en/skills#skill-descriptions-are-cut-short).

## Use from any agent (MCP)

The library also ships as an MCP (Model Context Protocol) server over stdio,
so any MCP-capable agent (Kimi, Cursor, Codex, Gemini, …) can discover and
fetch skills programmatically:

```sh
npx soltero-skills
```

Or point your agent's MCP config at a local checkout:

```json
{
  "mcpServers": {
    "soltero-skills": {
      "command": "node",
      "args": ["/path/to/soltero-skills/mcp/dist/stdio.js"]
    }
  }
}
```

(Build first with `npm run build` when running from a checkout.)

Tools: `list_skills`, `get_skill` (full `SKILL.md` body, `include_files` to
inline bundled reference/templates/workflows files), `search_skills`,
`lint_skill`, `scaffold_skill`. Resources: `skill://<name>` and
`skill://<name>/file/<path>`. Prompts: `route-task(task)` (the `AGENTS.md`
routing rule plus the current skill index) and `use-skill(name)`.

Set `SOLTERO_SKILLS_DIR` to serve a different skills directory;
`SOLTERO_SKILLS_LOG_LEVEL` (or `LOG_LEVEL`) controls stderr logging.

## Skills

| Skill | What it does |
|-------|--------------|
| `creating-a-skill` | The repo's own dev process: test-first, subagent-validated skill authoring. |
| `capture-lesson` | Records a structured lesson in `Docs/mistakes-and-fixes.md` after a fix. |
| `lesson-recall` | Read-only recall: runs a bundled matcher over `Docs/mistakes-and-fixes.md` and auto-memory before new investigation starts, reports ranked prior lessons with recurrence counts, and hands 3+ occurrences to `correction-compiler` instead of re-fixing the same bug. |
| `prisma-safety-review` | Systematic safety pass before a Prisma/DB change merges (atomicity, indexes, pagination, version drift). |
| `agent-handoff` | Writes and refreshes a living `HANDOFF.md` so a fresh session resumes long work with zero further questions. |
| `build-mcp-server` | Builds, hardens, and deploys a production-grade MCP server in TypeScript on the official SDK. |
| `audit-swarm` | Whole-repo security + legal audit via an agent swarm: scout → adaptive finders → 3-skeptic verification → severity-ranked report in `Docs/`. |
| `destructive-op-gate` | Fail-closed gate before any irreversible or multi-record write: resolves the real target from the connection string (not the conversation's description of it), requires a count-only dry run and a verified on-disk rollback artifact, and requires typed human approval only at the top tier. |
| `code-optimizer` | Whole-repo cleanup behind a test gate: tool-grounded dead-code removal, de-dup/shortening, live-file splitting, and project-guideline enforcement — every change verified and revertible. |
| `docs-standardizer` | Whole-repo agent-onboarding docs to one user-scope standard (`~/.claude/docs-standard.json`): bundled inventory of every doc surface and its command/path claims, reconcile → entry doc under budget → required set → index, one commit per category behind a bundled claim verifier. |
| `token-economy` | Usage-limit economy from measured transcripts: a bundled audit ranks the levers by uncached input (hook-spawned headless sessions, cache-TTL breaks, compactions, unpinned dispatches, whole-file reads); a bundled idempotent setup installs the system at user scope (calibrated context-watch hook, effort, marker-delimited protocol block in `~/.claude/CLAUDE.md`) with backups. |
| `walkthrough-tutor` | Interactive, level-calibrated walkthrough of a branch/PR's changes — mental model first, then one layer per turn with comprehension checks, teaching the concepts behind the code. |
| `agent-playbook` | Living, tiered playbook of coding-agent best practices: advisor mode serves source-linked, tier-labeled guidance; update mode runs a research-sweep Workflow (arXiv + lab blogs + OSS → dedupe → deep-read → skeptic tiering). |
| `memory-gardener` | Periodic skeptic-gated curation of persistent memory surfaces: dedupe/merge/distill/prune as discrete itemized edits, with provenance gating and an independent `memory-skeptic` verifier for every destructive change. |
| `correction-compiler` | Turns repeated user corrections (≥2 of the same class) into human-approved deterministic enforcement (hooks/lint/CI), tracked in a structured `Docs/corrections-ledger.md` with Traced-To provenance. |
| `session-miner` | Offline mining of past session transcripts for recurring successful procedures, drafting smallest-artifact-first proposals (CLAUDE.md line → rule → draft skill) — proposals only, reviewed by an independent subagent, never auto-installed. |
| `skill-gardener` | Periodic staleness/lifecycle audit of installed skills: structural validation, freshness spot-checks of external claims with live evidence, usage-informed retirement candidates — report-only, never edits audited skills. |
| `skill-ab-eval` | Measures whether a skill actually helps: paired with/without runs across model tiers, one isolated judge per rubric dimension, a canary scenario that must fail without the skill, and a ship / no-ship / ship-for-tier-X recommendation in `Docs/skill-eval-<skill>-YYYY-MM-DD.md`; never edits the skill. |
| `skill-patcher` | Closed-loop meta-agent that clusters corrections/lessons across sessions and opens a PR patching the guilty skill/ruleset (itemized edits, Traced-To table) — PR review is the gate; never merges its own PRs. Also repairs skills that matched the work and never loaded: a bundled parser over the debrief corpus, phrasing recovered from the cited sessions, proposed description and routing diffs. |
| `defect-class-sweep` | Retires a bug class fixed 3+ times instead of patching another instance: writes the rule and a mechanically detectable wrong pattern first, sweeps the whole repo, fixes every instance in one reviewed batch, and lands a CI-wired `Docs/golden-principles.md` entry — no detector, no sweep. |
| `design-forge` | Living, license-verified catalog of free front-end design sources + apply mode: stack detection → aesthetic-direction Artifact previews with real content → explicit pick → branch-only implementation. |
| `dev-debrief` | Nightly local scan of all sessions → daily work summary + skill telemetry (triggers/missed triggers), Sunday deep pass with evidence-cited skill grades; silent skip on no-coding days; hardened redaction. |
| `transcript-reader` | Verified meeting-transcript extraction: bundled pipeline (deterministic ingest → parallel extractors → reduce → refute-verifiers → completeness critic) with cited items and a correction-fed rule pool. |
| `code-by-hand` | User-invoked navigator/driver mode: you type every line, the agent presents blocks with per-line notes, verifies what you actually typed, and never edits code files itself. |
| `writing-prds` | Dialogue-driven idea → PRD (`Docs/prds/`): hard gate before design/code, blocking questions instead of flagged assumptions, decomposition before drafting, section-by-section approval; hands off to technical design. Carries the user-story, scoping and success-metric rules as references (separate `prd-*` skills until 1.1.0). |
| `prd-review` | 6-dimension PRD grading council (bundled Workflow: rubric-anchored graders, anti-inflation skeptics, regrade-min) gating at ≥95 overall AND ≥80 per dimension — BLOCKED means no design or build. |
| `plan-review` | Implementation-plan grading council (decomposition, verifiability, spec fidelity, concreteness, risk/rollback, consistency) gating execution at ≥85/80 + zero blocking violations — no safe-subset starts, no fix-author self-approval. |
| `lean-brainstorming` | Batched-question requirements exploration with a hard no-code-before-approval gate — one question round, one design message, one combined approval pass (~2 round trips). |
| `lean-plans` | Contract-level implementation plans: exact interfaces, behavior tables, and a dependency/risk-tier table for the executor; code only where exactness is the requirement. |
| `plan-visualizer` | Read-only plan visualization: bundled parser renders a risk-tier-colored dependency graph with derived waves and an integrity panel (table↔block drift, undeclared consumes, same-wave file overlaps, cycles, missing tiers) to `<plan>.viz.md`; reports defects, never repairs or schedules. |
| `lean-sdd` | Pipelined subagent execution: reviewer runs concurrently with the next disjoint implementer, risk-tiered review depth, 3-round fix cap, compaction-proof ledger seeded with setup and finish gates (`scripts/sdd-gates` lists what is still open). Holds the verification-before-claims rules and the branch-integration procedure as its finish step. |
| `lean-tdd` | Failing-test-first discipline: delete code written before its test (stash counts as keeping it), mandatory verify-RED/GREEN, first-run-pass tripwire. |
| `dispatch-contract` | Types both ends of any ad-hoc subagent dispatch outside lean-sdd: a validated brief going out (objective, file-path inputs, tool allowlist, pinned model, return schema), and the parent-side gate that a worker's relayed claim is checked against the diff/test/tool output before it's spoken. |
| `agent-swarm` | Universal swarm spawner: any "spawn a swarm / fan out agents / throw agents at this" request becomes a JSON spec (shape, lanes, pinned tiers, agent ceiling, scaled verify, one synthesis file) gated by a bundled planner and run by one parameterized Workflow — a new purpose is a new spec, never a new skill or script. |
| `lean-debugging` | Root cause before fixes: trace to origin, one change at a time, no symptom patch even as "insurance" (revert is the honest fast exit), three failed fixes → question the architecture. |
| `lean-worktrees` | Isolated-workspace procedure: detect existing isolation, prefer the native worktree tool, guarded gitignore-verified git fallback, clean test baseline. |
| `content-marketing` | Brief-first marketing copy with a claim-trace gate on the agent's own drafting, platform-constraint checks, and a claims-table delivery contract. Covers customer and prospect email (personalization trace, compliance floor, write-never-send). |
| `instagram-studio` | Code project or brief → Instagram Reels, Stories, 4:5 feed video, and carousels rendered locally with Hyperframes, gated by a preflight check, a facts.md claim source, and a claim-traced caption. Measured on Sonnet; not covered on Haiku. |
| `seo-aeo` | Search + answer-engine optimization: basis-labeled recommendations, mechanical audit first, citation baseline→recheck protocol, no promised rankings. |

Roadmap (see `Docs/specs/`): `claude-integration-patterns`, `financial-correctness-review`
(`author-claude-md` shipped as `docs-standardizer`).

## Develop

Every skill is built with `creating-a-skill`. See `CONTRIBUTING.md`.

```text
npm test            # tooling unit tests
npm run lint:fm     # SKILL.md frontmatter lint
npm run validate:plugin
```

## License

MIT — see `LICENSE`.
