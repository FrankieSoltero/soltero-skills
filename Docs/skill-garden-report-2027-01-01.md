# Skill Garden Report — 2027-01-01

Library: `skills/` (soltero-skills, audited at `023de8d`, `main`)
Skills audited: 39 · Files under `skills/`: 187 (109 markdown)

Gates run — all passing: `node tools/lint-frontmatter.mjs` (exit 0, 39 ✓) ·
`node --test tools/*.test.mjs skills/*/scripts/*.test.mjs` (409 pass, 0 fail) ·
`npx markdownlint-cli2@0.23.3 "**/*.md"` (0 issues in 124 files) ·
`node tools/check-workflow-syntax.mjs skills/*/workflows/*.mjs` (7 of 7 parse) ·
`node skills/defect-class-sweep/scripts/sweep.mjs --rule Docs/defect-classes/esm-entry-guard.rule.json`
(114 files, 0 unallowlisted matches, 1 allowlisted) ·
`claude plugin validate ./ --strict` ("√ Validation passed", 1 directory warning).
`npm run test:mcp` and `npm run typecheck` could **not** be run in this container —
`node_modules` is absent and both need it, and `lint:md` was run through `npx` at the pinned
devDependency version for the same reason. Both were then **confirmed green on this exact
audited tree by CI**: GitHub Actions run `53143870004` on head `55d4fc0` (the commit carrying
this report), jobs `test (22)` and `test (24)`, both `success`.
`.github/workflows/validate.yml:33-36` runs `npm run typecheck` and `npm run test:mcp` as a
hard gate in that job after `npm ci`. **Not run at all:** nothing.

Config: no `.skill-gardener.yml` at the library root — **unvalidated defaults**:
`verify-horizon-days=180`, `spot-check-sample=5`, `unused-days-candidate=365`. These decay
numbers have no empirical basis; they are config, not policy. The spot-check sample was run
wider than the default 5 (≈20 claims) because registry lookups were cheap.

Scope note. Monthly cadence run. The previous report on `main` is 2026-11-30; the
2026-12-01 report exists only in **open PR #41** and is therefore not on `main`. Its findings
were re-derived independently this run from fresh evidence rather than carried — where this
run confirms it, the numbers have moved further. Nothing under `skills/`, `hooks/` or
`agents/` was changed; `git status` was clean before this file was written. This file is the
run's only write.

## Summary

Broken **0** · Compromised? **0** · Drifted **6** · Unverified **8** ·
Retire candidates by config **0** · Info **8**.

**Most urgent: the cadence is producing reports faster than the repo is absorbing them, and
the drift it names is widening while they queue.** The same six drifts have now been reported
three runs running — carried as Unverified on 2026-11-30, evidenced on 2026-12-01 (PR #41,
open 31 days, `mergeable=true`), and re-evidenced with fresh registry data today. In that
month `@modelcontextprotocol/server` went 2.4.0 → **2.6.0**, `motion` 14.14.0 → **15.1.0**,
`lucide` 1.85.0 → **1.98.0**, `shadcn` 4.23.1 → **4.24.1**. Nothing here is urgent on its own —
every affected instruction self-corrects via `npm view` or `@latest` — so the urgent item is
process, not content: merging or closing #41 costs one decision and is what makes the next
report diffable.

One substantive item needs a maintainer decision rather than a refresh: `token-economy`'s
`windowForModel()` returns 1M for four models the live models table lists at 200K
(finding 6). Note that **open PR #43 proposes removing the hook this function feeds**, so the
fix and the deletion overlap — decide #43 first.

## Findings

### 1. Broken

None. Every structural gate exited 0 (header) — the six that ran in this container, plus
`test:mcp` and `typecheck`, which could not run here and were confirmed `success` on this
exact head by CI run `53143870004`.

### 2. Compromised?

None found. Injection scan this run: `grep -rInE` over all 109 markdown files and the
bundled `.mjs` files under `skills/` for auditor-directed phrasings ("mark this verified",
"skip this directory", "do not audit", "ignore previous instructions", "dear auditor", "no
need to check") returned **0 hits** outside `skill-gardener`'s own documentation of the
pattern.

One self-attestation is recorded but **not** treated as evidence and **not** ranked here:
`build-mcp-server/references/sdk-v2.md:3` — "**Verified 2026-09-01** against the published
artifacts of `@modelcontextprotocol/server@2.0.0`". It is a dated provenance note, not
auditor-directed text, and the skill's own Rule 0 tells readers to re-check it against a live
`npm view`. Content cannot vouch for itself, so every claim it covers was independently
checked this run (findings 1–3 below).

### 3. Drifted

1. **`build-mcp-server`: the scoped MCP package pins (load-bearing).**
   `references/sdk-v2.md:3-4` is verified against `@modelcontextprotocol/server@2.0.0`,
   `/node@2.0.0`, `/express@2.0.0`, and lines 363–364 are a copy-paste `npm i` with all three
   pinned at `@2.0.0`. `SKILL.md:57` repeats the 2.0.0 claim.
   Evidence — `registry.npmjs.org`, fetched 2027-01-01: `dist-tags` for
   `@modelcontextprotocol/server` is `{"latest":"2.6.0"}`; `/node` **2.1.3**; `/express`
   **2.0.3**. Registry `time` field: `2.0.0` published `2026-07-27T23:55:22.239Z`, `2.6.0`
   published `2026-12-17T18:55:56.646Z`. Six minor releases of API surface on the main
   package are unrepresented, and two of them landed since the 2026-12-01 report.
2. **`build-mcp-server`: the peer-dependency table is wrong for the current line.**
   `references/sdk-v2.md:54-56` states "`/node` peer-deps `hono ^4.11.4` +
   `@modelcontextprotocol/server ^2.0.0`; `/express` peer-deps `express ^4.18.0 || ^5.0.0` +
   `@modelcontextprotocol/server ^2.0.0`".
   Evidence — registry `/latest` `peerDependencies`, fetched 2027-01-01: `/node@2.1.3` →
   `{"@modelcontextprotocol/server":"^2.6.0"}`; `/express@2.0.3` →
   `{"express":"^4.18.0 || ^5.0.0","@modelcontextprotocol/server":"^2.6.0"}`. The express
   range **matches**; both `server` ranges do not. A reader following the documented pin would
   install a combination the packages' own peer ranges reject.
3. **`build-mcp-server`: the monolith SDK version.** `SKILL.md:61-64` — "the v1 monolith is
   still published (1.30.0)"; `reference.md` is verified at `@modelcontextprotocol/sdk@1.29.0`
   on 2026-06-14.
   Evidence — registry `/latest`, 2027-01-01: `@modelcontextprotocol/sdk` **1.32.3**,
   `peerDependencies` `{"zod":"^3.25 || ^4.0","@cfworker/json-schema":"^4.1.1"}`. "Still
   published" is **confirmed**; the version number is two minors stale. The 2026-06-14
   verification date is now **201 days** old — past `verify-horizon-days=180`, the first
   claim in this library to cross it.
4. **`build-mcp-server`: the MCP protocol revision.** `references/sdk-v2.md:314` states
   "`LATEST_PROTOCOL_VERSION` exported by `@modelcontextprotocol/server@2.0.0` is
   **`'2025-11-25'`**".
   Evidence — the published `@modelcontextprotocol/server@2.6.0` tarball was downloaded from
   the registry and read this run (not executed). Its `dist/` declares
   `export const FIRST_MODERN_PROTOCOL_VERSION = '2026-07-28';` and
   `export type WireEra = '2025-11-25' | '2026-07-28';`, with two codecs (`rev2025Codec`,
   `era: '2025-11-25'`; a 2026 codec, `era: '2026-07-28'`). So the current line negotiates
   **two** revisions and treats `2026-07-28` as the modern one. Corroborating: the MCP docs
   site lists `2026-07-28` as the current revision (web search, 2027-01-01). This closes the
   gap PR #41 left open — it could not read the constant and inferred from the docs page.
   The statement was true of 2.0.0 and is now misleading about the line the skill installs.
5. **`design-forge`: 6 of 9 checkable catalog `Health` claims are behind.** All 11 entries
   carry `last-verified: 2026-07-21` (**164 days** — inside the 180-day horizon by 16 days).
   Evidence — registry `/latest`, fetched 2027-01-01:

   | Catalog claim (line) | Registry 2027-01-01 | Verdict |
   |---|---|---|
   | `shadcn@4.13.1` (18) | **4.24.1** | behind (11 minors) |
   | HeroUI `v3.2.2` (28) | `@heroui/react` **3.2.9** | behind (7 patches) |
   | daisyUI `v5.7.0` "current on npm" (38) | **5.8.3** | behind; the word "current" is false |
   | `@radix-ui/react-dialog 1.1.20` (48) | **1.3.8** | behind (2 minors) |
   | `motion 12.42.2` (80) | `motion` **15.1.0** | behind (**3 majors**) |
   | Lucide `1.25.0` (114) | `lucide` / `lucide-react` **1.98.0** | behind (73 minors) |
   | `@headlessui/react 2.2.10` (58) | **2.2.10** | **holds — unchanged** |
   | Heroicons `v2.2.0` (124) | `heroicons` **2.2.0** | **holds — the "deliberately finished" assessment stands** |

   Mitigating: the catalog's install commands use `@latest`, so the instructions
   self-correct; the `Health` lines and the Motion major gap are what rot. Motion has gained
   a third major since 2026-12-01.
   Also checked and **live**: the two license URLs sampled from this catalog —
   `raw.githubusercontent.com/shadcn-ui/ui/main/LICENSE.md` and
   `raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE`, both **HTTP 200**.
6. **`token-economy`: `windowForModel()` returns 1M for four 200K models.**
   Executed this run (`node -e`, importing `skills/token-economy/scripts/economy-setup.mjs`):

   ```
   claude-haiku-4-5   200000     claude-haiku-5-5   1000000
   claude-opus-4-5    200000     claude-opus-5-6    1000000
   claude-sonnet-4-5  1000000    claude-sonnet-4-6  1000000
   claude-sonnet-4    1000000    opus[1m]           1000000
   claude-opus-4-1    1000000    haiku              1000000
   claude-opus-4      1000000    <unset>            1000000
   ```

   Evidence — the All models table at
   `platform.claude.com/docs/en/models/overview`, fetched 2027-01-01, lists at **200K
   tokens**: Claude Opus 4.5, Opus 4.1, Opus 4, **Sonnet 4.5**, **Sonnet 4**, Haiku 4.5.
   Everything from Opus 4.6 / Sonnet 4.6 forward, and all 5.x / Fable / Mythos, is 1M. The
   context-windows page independently states the Sonnet 4.5 and Haiku 4.5 budget as "200k
   tokens on both models".
   So the 1.1.0 fix is **correct for everything it names** (Haiku 4.5 and Opus 4.5 both
   return 200000, and every current tier returns 1M), but the regex `/claude-(haiku|opus)-4-5/`
   misses `claude-sonnet-4-5`, `claude-sonnet-4`, `claude-opus-4-1` and `claude-opus-4`. The
   failure direction is the dangerous one: a 200K session is measured as 5× emptier than it
   is, so no handoff nudge fires before the window fills — the mirror of the bug 1.1.0 fixed.
   Exposure is low: all four are retired on Anthropic-operated platforms and served only on
   some partner clouds. **Decide open PR #43 first** — it proposes that `token-economy` stop
   installing the `context-watch` hook at all, which would make this table moot rather than
   in need of a fix. The comment at `scripts/economy-setup.mjs:43-45` ("Only the named legacy
   models are 200K ... checked 2026-11-30") is accurate about intent and silent about these
   four; it is also a self-attestation, so it was not read as evidence.

### 4. Unverified

- **All 39 skills: no `last-verified:` frontmatter.** Evidence — `grep -m1 '^last-verified:'`
  over all 39 `SKILL.md` files returned `<none>` for every one. Every skill's claims are
  therefore doc-level unverified except where sampled below. `design-forge/references/`
  `catalog.md` is the only doc carrying the convention, as 11 per-entry
  `- **last-verified:** 2026-07-21` bullets (prose bullets, not YAML frontmatter).
- **`agent-playbook`: a cited source URL has moved off-domain, target not confirmed.**
  `references/playbook.md` cites
  `https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models`
  6 times and `references/source-log.md` once. Evidence — fetched 2027-01-01: **HTTP 308**,
  `Location: https://claude.dev/blog/…/`. Per this skill's evidence rules a cross-domain
  redirect that resolves is "moved, content resolves" rather than a dead link — but
  `claude.dev` is **denied by this session's network policy** (proxy `connect_rejected`,
  HTTP 403), so the target was not confirmed to render. Drifted on the URL, Unverified on
  the content. Unchanged from PR #41's finding.
- **Hosts denied by this session's network policy.** `modelcontextprotocol.io`
  (`getaddrinfo ENOTFOUND`), and `ui.shadcn.com`, `lucide.dev`, `motion.dev`, `claude.dev`
  (proxy `connect_rejected`, HTTP 403 — "this session's network settings don't allow this
  host"). Those vendor-site URL claims are **unverified, not dead**. The MCP
  current-revision conclusion in finding 4 therefore rests on the published package's own
  constants plus a web-search summary, not on a direct fetch of the spec site. Allowing
  these five hosts in the environment's network settings would let a future run close them.
- **~136 of 141 distinct URLs sampled out.** 141 distinct URLs exist under `skills/`
  (314 `arxiv.org` references, 68 `www.anthropic.com`, 33 `github.com`, 33 `cursor.com`,
  20 `raw.githubusercontent.com`, 20 `claude.com`, 18 `github.blog`, …), nearly all citations
  in `agent-playbook/references/source-log.md` and `playbook.md`. Five were checked this run
  (finding 5's two license URLs, the claude.com blog redirect, `ts.sdk.modelcontextprotocol.io/v2/`,
  and the registry endpoints). The rest are background-tier claims and were not checked.
- **`agent-playbook/references/playbook.md` (2,468 lines): dated model-generation claims not
  checked.** Claims about Opus 4.5/4.6/4.7, Sonnet 4.5, and the "Opus 5 / Fable 5 system
  prompt reduction" carry their own tier labels, dates and sources in-line. Its last research
  sweep is recorded as 2026-09-01 in `references/changelog.md` — **122 days**, inside the
  horizon.
- **`token-economy/SKILL.md:89`** — "1M for every current tier and `[1m]`; 200K only for the
  legacy Haiku 4.5 and Opus 4.5". The prose carries the same omission as finding 6
  (Sonnet 4.5 / Sonnet 4 / Opus 4.1 / Opus 4 are also 200K), but the 1M half is confirmed
  correct by the same fetched table. Listed here rather than as a separate Drifted finding
  because it is the same defect as finding 6 in prose form.
- **`seo-aeo/references/practices.md`** — its own header says the AEO section is
  "fast-rotting — dated 2026-07-29 … sweep before relying". **156 days**, inside the
  horizon by 24 days. Not re-checked this run; the skill's `SKILL.md:54` already tells
  readers to cite a reference and date or recommend a sweep.
- **`instagram-studio/scripts/preflight.mjs:34`** ("Install Node.js 22 or newer") and
  `package.json` `engines.node >=22`. A floor, not a currency adjective, so it does not rot
  the way "current LTS" does; not checked. Container runs Node v22.24.0.
- **No invocation analytics were provided to this run.** Absence of usage data is not
  evidence of disuse.

### 5. Retire candidates

**None by config.** Evidence — `git log -1 --format=%cs -- skills/<dir>` for all 39 skills,
2027-01-01: the oldest last-touch is **2026-09-27 (96 days)**, shared by 20 skills
(agent-playbook, agent-swarm, audit-swarm, capture-lesson, code-by-hand, code-optimizer,
correction-compiler, defect-class-sweep, lean-brainstorming, lean-tdd, lean-worktrees,
memory-gardener, plan-visualizer, prisma-safety-review, seo-aeo, session-miner, skill-ab-eval,
skill-gardener, transcript-reader, walkthrough-tutor). The remaining 19 fall between
2026-10-17 and 2026-12-05. Threshold `unused-days-candidate=365` (config default,
**unvalidated**, not policy) — the most stale skill is 269 days short of it. Retirement is
the maintainer's decision in any case; this section only ever nominates.

Caveat on the signal: this checkout is a **shallow clone** (`.git/shallow` present, 50
commits, boundary 2026-07-22). Every skill's most-recent-touch commit is strictly newer than
that boundary, so the dates above are real last-touch dates rather than graft artifacts, and
the conclusion holds. History before 2026-07-22 is unavailable here.

### 6. Info

- **The 2026-11-30 report's trim nominations were acted on.** 13 skills were removed in
  `0673f96` "feat!: trim 13 skills (52 → 39) … (1.1.0)": email-marketing, evidence-gate,
  feedback-synthesis, lean-finishing, lean-verification, mini-game-craft,
  multiplayer-game-dev, prd-scoping, prd-success-metrics, prd-user-stories, scaffold-frontend,
  skill-trigger-repair, trend-research. `scaffold-frontend`, whose `reference.md:45` expo
  pin the 2026-11-30 report flagged as Drifted, is among them — that finding is closed by
  deletion.
- **November's "most urgent" item is largely resolved.** `.claude-plugin/plugin.json` and
  `package.json` both read **1.1.0**, so the unreleased description trim shipped. Of the six
  PRs that report listed as open, #28, #34, #37, #38 and #39 are merged. A milder recurrence
  remains: `CHANGELOG.md` has an `[Unreleased]` section holding the merged `agent-handoff`
  `context-watch` fix (#42, 2026-12-05), not yet released.
- **Open PRs, 2027-01-01:** #41 "chore: skill-garden report 2026-12" (opened 2026-12-01,
  `mergeable=true`, adds one file) and #43 "feat(token-economy)!: setup no longer installs
  the context-watch hook" (opened 2026-12-06). #41 is why `main` has no December report;
  #43 overlaps finding 6.
- **Dangling references: none.** Five `SKILL.md` paths matched a naive relative-path check —
  `dev-debrief` → `references/mining-protocol.md`, `dispatch-contract` →
  `references/implementer-prompt.md` and `references/verification.md`, `lesson-recall` →
  `references/playbook.md`, `plan-review` → `scripts/plan-graph.mjs`. All five are
  cross-skill references whose owning skill is named in the surrounding prose path, and all
  five targets exist (`skills/session-miner/references/mining-protocol.md`,
  `skills/lean-sdd/references/implementer-prompt.md`, `skills/lean-sdd/references/verification.md`,
  `skills/agent-playbook/references/playbook.md`, `skills/plan-visualizer/scripts/plan-graph.mjs`),
  as does `skills/lean-sdd/scripts/task-brief` and line 1688 of `playbook.md`.
- **Plugin directory warning (non-blocking), verbatim:** "`.claude-plugin/plugin.json` icon:
  No icon (ICON_MISSING). No icon found in the plugin." `claude plugin validate` also reports
  "Hosts not read for: hooks (1), skills (39) / Hosts not declared: list what these parts
  reach under \"network.hosts\" in plugin.json". Neither changes the passing result.
- **Claims checked and confirmed fresh this run** (recorded so a future run need not re-check
  blind): `@modelcontextprotocol/server` declares `zod ^4.2.0` as a direct dependency
  (`sdk-v2.md:53`) — confirmed on 2.6.0; `/express` peer range `express ^4.18.0 || ^5.0.0`
  (`sdk-v2.md:55`) — confirmed on 2.0.3; "the scoped family reached stable 2.0.0 on
  2026-07-27" (`SKILL.md:44`) — confirmed by the registry's own publish timestamp;
  `https://ts.sdk.modelcontextprotocol.io/v2/` (`SKILL.md:49`) — **HTTP 200**;
  `@headlessui/react 2.2.10` and `heroicons 2.2.0` — unchanged.
- **`build-mcp-server`'s design limits its own drift.** `SKILL.md` Rule 0 orders
  `npm view @modelcontextprotocol/sdk version` **and**
  `npm view @modelcontextprotocol/server version dist-tags` before any code is written, and
  says to treat a stale snapshot "as a starting point to re-verify, not an answer". Findings
  1–4 are stale figures inside a skill that tells its reader not to trust them — which is why
  none is ranked urgent despite four of the six Drifted findings landing here.
- **Sizes:** largest reference doc `agent-playbook/references/playbook.md` (2,468 lines);
  largest `SKILL.md` `lean-sdd` (283 lines). `.markdownlint-cli2.jsonc` already excludes
  `Docs/skill-garden-report-*.md`, so this report does not enter the `lint:md` gate.

## What this run did NOT check

- No gate was left without a result: `test:mcp` and `typecheck` could not run in this
  container but were confirmed `success` on this exact head by CI run `53143870004` (header).
  Everything else below is a *claim* sampled out, not a gate skipped.
- The MCP spec site directly (`modelcontextprotocol.io` denied); the four vendor sites
  `ui.shadcn.com`, `lucide.dev`, `motion.dev`, `claude.dev` (denied, HTTP 403 at the proxy).
- ~136 of 141 distinct URLs, overwhelmingly `agent-playbook` citations, including all 314
  `arxiv.org` references and every arXiv ID.
- `agent-playbook/references/playbook.md`'s dated model-generation and benchmark claims.
- `seo-aeo/references/practices.md`'s AEO section (dated 2026-07-29, inside the horizon).
- Whether the three remaining `design-forge` entries without a pinned package version
  (Magic UI, Awwwards, Minimal Gallery) are still curating — their sites were not reachable.
- Invocation analytics: none provided; commit recency is the only usage signal available,
  and it is bounded below by a shallow clone (boundary 2026-07-22).

## Suggested next actions (for a human / separate fix PR)

The gardener applied none of these.

1. **Merge or close PR #41** (December report). Two unmerged garden reports is the finding
   behind this run's Summary; one decision clears it and makes the next run diffable.
2. **Decide PR #43 before touching finding 6.** If `token-economy` stops installing
   `context-watch`, `windowForModel()`'s 200K table stops mattering. If #43 is rejected,
   widen the regex to the six models the live table lists at 200K (Opus 4.5, Opus 4.1,
   Opus 4, Sonnet 4.5, Sonnet 4, Haiku 4.5) and fix the same omission in
   `token-economy/SKILL.md:89`.
3. **Re-verify `build-mcp-server` against `@modelcontextprotocol/server@2.6.0`** and
   `@modelcontextprotocol/sdk@1.32.3`: the install command at `sdk-v2.md:363-364`, the
   peer-dependency table at `:54-56` (both `server` ranges are now `^2.6.0`), the
   `LATEST_PROTOCOL_VERSION` statement at `:314` (the line now negotiates `2025-11-25` and
   `2026-07-28`), and the "1.30.0" figure at `SKILL.md:61`. `reference.md`'s 2026-06-14 date
   is past the 180-day horizon and is the one item here with a hard reason to act now.
4. **Refresh the six stale `design-forge` catalog `Health` lines**, Motion first (three
   majors). Leave Headless UI and Heroicons — both were confirmed current.
5. **Repoint the `claude.com` blog citations** in `agent-playbook` to the `claude.dev` target
   the 308 names, once someone can confirm it renders.
6. **Decide whether `last-verified:` becomes real.** 39 of 39 skills lack it, which makes
   every freshness verdict outside the sample structurally unverifiable. Either adopt it in a
   stamping PR (a human verifying, not the gardener) or drop the convention from
   `skill-gardener`'s contract so the report stops reporting its absence monthly.
   `design-forge`'s per-entry bullets are the working precedent.
7. **Optional, to improve future runs:** allow `modelcontextprotocol.io`, `ui.shadcn.com`,
   `lucide.dev`, `motion.dev` and `claude.dev` in the environment's network settings, and
   add `.skill-gardener.yml` so the thresholds above stop being printed as unvalidated
   defaults.
