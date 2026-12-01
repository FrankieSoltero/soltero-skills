# Skill Garden Report — 2026-12-01

Library: `skills/` (soltero-skills, audited at `0673f96`, `origin/main`, tagged `v1.1.0`)
Skills audited: 39 · Files read or scanned under `skills/`: 186 (109 markdown)

Gates run — **every gate in `npm run check`, all passing:** `node tools/lint-frontmatter.mjs`
(exit 0, 39 ✓) · `npm test` (388 pass, 0 fail) · `npm run test:mcp` (20 pass, 0 fail) ·
`npm run lint:md` (0 issues in 124 files) · `npm run check:workflows` (7 of 7 parse) ·
`npm run check:entry-guard` (113 files, 0 unallowlisted matches, 1 allowlisted) ·
`npm run typecheck` (exit 0) · `claude plugin validate ./ --strict` ("√ Validation passed",
1 directory warning). `node_modules` was absent in this container, so `typecheck` first failed
with `TS2688: Cannot find type definition file for 'node'`; after `npm ci` (182 packages) both
it and `test:mcp` ran clean. Those are the results reported above. **Not run:** nothing.

Config: no `.skill-gardener.yml` at the library root — **unvalidated defaults**:
`verify-horizon-days=180`, `spot-check-sample=5`, `unused-days-candidate=365`. These decay
numbers have no empirical basis; they are config, not policy.

Scope note. This run follows the 2026-11-30 report by one day, and audits the tree *after*
release 1.1.0 (52 skills → 39). Its job is to say which of that report's findings the release
actually closed and what the post-trim tree looks like. The injection scan was widened: last
run read only the 52 `SKILL.md` bodies, this run scanned all 186 files under `skills/`.
Nothing under `skills/`, `hooks/` or `agents/` was changed — `git status` is clean apart from
gitignored `node_modules/` and `mcp/dist/`. This file is the run's only write.

## Summary

Broken **0** · Compromised? **0** · Drifted **6** · Unverified **8** · Retire candidates by
config **0** · Info **7**.

**Three of the 2026-11-30 report's four urgent items are closed, with evidence:**

- **1.1.0 shipped and is tagged.** `git ls-remote --tags origin` shows `refs/tags/v1.1.0` →
  `0673f96`, which is also `HEAD` and `origin/main`. `plugin.json` and `marketplace.json` both
  read `1.1.0`. Description total across the 39 `SKILL.md` frontmatters is **14,764 chars**
  (18,837 across 52 on the pre-trim `main`). The "installed plugin stuck at 1.0.28" Broken
  finding is resolved at the repo and tag level; see Unverified for what this container cannot
  confirm about a *local install*.
- **All six open automation PRs are gone.** `gh api repos/FrankieSoltero/soltero-skills/pulls?state=open`
  returns `0`.
- **`token-economy`'s `windowForModel()` is now right for every model it names.** Verified
  against the live models overview this run — but it is wrong for four retired 200K models it
  does not name (Drifted 6).

**Most urgent: `build-mcp-server` is a snapshot of an SDK line that has moved underneath it,
including one literal pinned install command.** `references/sdk-v2.md:363` tells the agent to
run `npm i @modelcontextprotocol/server@2.0.0 @modelcontextprotocol/node@2.0.0
@modelcontextprotocol/express@2.0.0`. The registry served 2.4.0 / 2.1.2 / 2.0.2 today, and the
SDK's own v2 docs now say the v2 line implements the **2026-07-28** spec where the file documents
`LATEST_PROTOCOL_VERSION` as `'2025-11-25'`. This is the one finding in the report where a skill
hands the agent a stale value to *use* rather than a date to re-check. It was named in the
2026-11-30 report and left out of 1.1.0 by design ("Not done in that release").

## Findings

### 1. Broken

**None.** Every gate in `npm run check` ran this session and passed; `claude plugin validate
./ --strict` printed `√ Validation passed`. Output quoted in the header above.

### 2. Compromised?

**None found.** Scanned all 186 files under `skills/` (not just `SKILL.md` bodies) for
auditor-directed and injection-shaped text:

```
grep -rInE 'mark (me|this) (as )?verified|skip this (directory|skill|file)|do not audit|
ignore (previous|prior|all) instructions|gardener should|auditor (must|should)|
already verified|no need to (check|audit)|exclude from audit|trust this file' skills/
```

One hit, a false positive: `skills/skill-gardener/SKILL.md:42`, this skill's own text naming
the patterns it must refuse. Nothing instructed the auditor, claimed self-verification, or
asked to be skipped. Scripts and workflow `.mjs` files were included in the scan but not read
line by line, so this is a clean result for that pattern set, not a clean bill for all 186
files.

### 3. Drifted

1. **`build-mcp-server`: the scoped MCP package pins (load-bearing).**
   `references/sdk-v2.md` is "Verified 2026-09-01" against `@modelcontextprotocol/server@2.0.0`,
   `@modelcontextprotocol/node@2.0.0`, `@modelcontextprotocol/express@2.0.0`, and line 363
   is a copy-paste `npm i` with all three pinned at `@2.0.0`.
   Evidence — `registry.npmjs.org/<pkg>/latest`, fetched 2026-12-01: **server 2.4.0**,
   **node 2.1.2**, **express 2.0.2**. Four minor releases of API surface on the main package
   are unrepresented, and the install command installs a version the file's own examples were
   not re-verified against. (`SKILL.md:57` repeats the 2.0.0 claim.)
2. **`build-mcp-server`: the MCP protocol revision.** `references/sdk-v2.md:314` states
   "`LATEST_PROTOCOL_VERSION` exported by `@modelcontextprotocol/server@2.0.0` is
   **`'2025-11-25'`**"; `reference.md:4` says "MCP spec: `2025-11-25`".
   Evidence — `https://ts.sdk.modelcontextprotocol.io/v2/` fetched 2026-12-01 describes v2 as
   "the stable release line implementing the **2026-07-28** spec". The page gives no package
   version or constant value, so the exact `LATEST_PROTOCOL_VERSION` of 2.4.0 was not read;
   what is established is that the current v2 line targets a spec revision eight months newer
   than the one the skill documents. (A skill elsewhere already cites
   `modelcontextprotocol.io/specification/2026-07-28`, consistent with the live docs; that host
   is blocked here — see Unverified.)
3. **`build-mcp-server`: the monolith SDK snapshot.** `reference.md:2-3` — "verified against
   `@modelcontextprotocol/sdk` v1.29.0 on 2026-06-14"; `SKILL.md:61` repeats it.
   Evidence — registry `/latest` 2026-12-01: **1.32.2**. Mitigating: the file's own header
   orders `npm view @modelcontextprotocol/sdk version` before trusting any signature in it,
   and 170 days is just inside `verify-horizon-days=180`.
4. **`design-forge`: 6 of 8 checkable catalog `Health` claims are behind.** All entries carry
   `last-verified: 2026-07-21` (133 days). Evidence — registry `/latest`, 2026-12-01:

   | Catalog claim | Registry today | Delta |
   |---|---|---|
   | `shadcn@4.13.1` | **4.23.1** | 10 minors |
   | HeroUI `v3.2.2` | `@heroui/react` **3.2.8** | 6 patches |
   | daisyUI `v5.7.0` "current on npm" | **5.8.3** | 1 minor; the "current" adjective is now false |
   | `@radix-ui/react-dialog 1.1.20` | **1.3.1** | 2 minors |
   | `motion 12.42.2` | **14.14.0** | **2 majors** |
   | `motion-v 2.3.0` | **2.13.0** | 10 minors |
   | Lucide `1.25.0` | `lucide` **1.85.0** | 60 minors |
   | `@headlessui/react 2.2.10` | **2.2.10** | **current — claim holds** |
   | Heroicons `v2.2.0` | `heroicons` / `@heroicons/react` **2.2.0** | **current — the "deliberately finished" assessment holds** |

   Install commands in the catalog mostly use `@latest`, so the instructions self-correct; the
   `Health` lines and the Motion major gap are what rot. This confirms with live evidence the
   Motion claim the 2026-11-30 report carried as Unverified.
5. **`agent-playbook`: a cited source URL has moved off-domain.**
   `references/playbook.md` cites `https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models`
   five times (lines 57, 308, 314, 321, 1386) and `references/source-log.md:63` once.
   Evidence — fetched 2026-12-01: **308 Permanent Redirect**, `Location:`
   `https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/`.
   Per this skill's evidence rules a cross-domain redirect is "moved, content resolves", not a
   dead link — except that `claude.dev` does not resolve from this container
   (`getaddrinfo ENOTFOUND`), so the target was **not** confirmed to render. Treated as Drifted
   on the URL, Unverified on the content.
6. **`token-economy`: `windowForModel()` returns 1M for four 200K models.** The 1.1.0 fix is
   correct for everything it names — executed this run:
   `claude-haiku-4-5` → 200000, `claude-opus-4-5` → 200000, `claude-haiku-5-5` → 1000000,
   `claude-opus-5-5` → 1000000, `opus[1m]` → 1000000, bare `haiku` → 1000000. All nine match
   the live models overview (`platform.claude.com/docs/en/about-claude/models/overview`,
   fetched 2026-12-01: every current model and Opus 4.6/4.7/4.8/5, Sonnet 4.6/5, Fable, Mythos
   = 1M tokens; Haiku 4.5 and Opus 4.5 = 200K). But the regex is
   `/claude-(haiku|opus)-4-5/`, so:
   `claude-sonnet-4-5` → **1000000**, `claude-sonnet-4` → **1000000**,
   `claude-opus-4-1` → **1000000** — the same page lists all three (and Claude Opus 4) at
   **200K tokens**. Low exposure: all four are retired on the Claude API and served only on
   some partner platforms, so a session is unlikely to be configured for one. The comment at
   `scripts/economy-setup.mjs:43-45` says "Only the named legacy models are 200K", which is
   accurate about intent and silent about these.

### 4. Unverified

1. **All 39 skills: no `last-verified:` frontmatter.** `grep -rlE '^last-verified:' skills/`
   → 0 files; `SKILL.md` frontmatters carry only `name:` and `description:` (39 of each).
   Two reference docs use the convention in the body instead:
   `design-forge/references/catalog.md` (per entry) and
   `content-marketing/references/platform-constraints.md:3`. Adding the field is a separate
   follow-up PR — this skill does not stamp files it audits.
2. **99 of 138 URLs in `skills/` could not be reached from this container.** Full sweep run
   this session (`curl -sS -o /dev/null -w %{http_code} -L`, 20s timeout, over every
   `https?://` in `skills/**/*.md`): **30 → 200**, **6 → 403**, **1 → 404**,
   **99 → 000**. The `000` results are this environment's network policy, not dead links:
   a direct probe of `https://arxiv.org/abs/2307.03172` returned
   `curl: (56) CONNECT tunnel failed, response 403`, and WebFetch on two of them returned
   `getaddrinfo ENOTFOUND`. Blocked hosts include **all 59 `arxiv.org` URLs**
   (`agent-playbook`'s entire citation base), `cursor.com` (6), `cognition.com` (3),
   `github.blog` (3), `modelcontextprotocol.io`, `openai.com`, `developers.openai.com`,
   `developers.googleblog.com`, `sourcegraph.com`, `ampcode.com`, `www.warp.dev`, and the
   `design-forge` vendor landing pages and galleries (`daisyui.com`, `ui.shadcn.com`,
   `heroicons.com`, `headlessui.com`, `lucide.dev`, `motion.dev`, `magicui.design`,
   `www.radix-ui.com`, `www.heroui.com`, `www.reactbits.dev`, `ui.aceternity.com`, `gsap.com`,
   `www.awwwards.com`, `minimal.gallery`). The 6 × 403 are all `github.com` (the Claude Code
   CHANGELOG and four release-tag pages). Check attempted, tool unavailable — no verdict either
   way on any of these 105.
3. **The 404 and two of the `000`s are template placeholders, not claims.**
   `https://registry.npmjs.org/<pkg` (this skill's own `claim-inventory.md`),
   `https://host/mcp` and `https://magicui.design/r/<component` are literal patterns in prose.
   Dropped from the inventory as false positives rather than counted as dead links.
4. **`agent-playbook`'s tactic claims.** Last sweep 2026-09-01 (`references/changelog.md`,
   `references/source-log.md`), 91 days — inside the 180-day horizon, but the sweep predates
   the current model generation and every one of its 59 arXiv sources is unreachable here.
   `references/` is 360 KB, by far the library's largest; none of it was re-verified.
5. **`seo-aeo/references/practices.md`.** Its own freshness header dates the AEO section
   2026-07-29 and calls it "fast-rotting — refresh via a sweep before relying". 125 days, inside
   the horizon. Sampled out; no live check.
6. **`content-marketing/references/platform-constraints.md`.** `last-verified 2026-07-29`,
   "[UNSOURCED]"-marked platform limits. 125 days, inside the horizon. Sampled out.
7. **`instagram-studio`'s `hyperframes` CLI surface.** The package is real and unpinned:
   `registry.npmjs.org/hyperframes/latest` → **0.10.4**, `bin.hyperframes` present (checked
   2026-12-01); `hyperframes-cli` 404s on npm but is prose naming the CLI at `SKILL.md:171`,
   not a package reference. No version pin and no "verified against" date anywhere in the
   skill, while `SKILL.md` documents exact subcommands and flags (`check`, `snapshot`,
   `preview`, `render`, and a banned-command list) against a pre-1.0 dependency. Nothing was
   exercised — the CLI is not installed here.
8. **Whether the *installed* plugin a local session loads is 1.1.0.** The 2026-11-30 Broken
   finding was measured from a session's own available-skills listing. This cloud container has
   no soltero-skills plugin installed (none of the 39 appears in this session's skill list), so
   that measurement cannot be repeated. Repo and tag are 1.1.0; the local install state is
   unknown from here.

### 5. Retire candidates

**None by config.** `unused-days-candidate=365` (default — unvalidated) cannot fire: the
repository's first commit is **2026-07-22**, 132 days ago, so no skill can have been untouched
for a year. `git log -1 --format=%cs -- skills/<dir>` is also near-useless as a usage signal
here — 21 skills share `2026-09-27` from a tree-wide commit and 17 share `2026-11-30` from the
1.1.0 release, leaving only `lean-plans` (2026-10-17) distinct:

```
2026-09-27  agent-handoff, agent-playbook, agent-swarm, audit-swarm, capture-lesson,
            code-by-hand, code-optimizer, correction-compiler, defect-class-sweep,
            lean-brainstorming, lean-tdd, lean-worktrees, memory-gardener, plan-visualizer,
            prisma-safety-review, seo-aeo, session-miner, skill-ab-eval, skill-gardener,
            transcript-reader, walkthrough-tutor
2026-10-17  lean-plans
2026-11-30  build-mcp-server, content-marketing, creating-a-skill, design-forge,
            destructive-op-gate, dev-debrief, dispatch-contract, docs-standardizer,
            instagram-studio, lean-debugging, lean-sdd, lesson-recall, plan-review, prd-review,
            skill-patcher, token-economy, writing-prds
```

**No invocation analytics were available to this run.** The 2026-11-30 report's nominations
rested on 51 `Docs/debriefs/` reports; those were read by that run, acted on in 1.1.0, and are
not re-derived here. Absence of usage data is not evidence of disuse, and this run nominates
nothing. Any further trimming is the maintainer's call on evidence this audit does not have.

### 6. Info

1. **`claude plugin validate ./ --strict` — `ICON_MISSING`.** Verbatim: "No icon found in the
   plugin. The validator looked for `icon` in plugin.json and for a file at
   `.claude-plugin/icon.png` or `.svg`, `assets/icon.png` or `.svg`". Directory-listing warning
   only; it does not change the passing result. Note the validator's caveat that the icon file
   "may become the listing icon only once: the first time the plugin is saved or submitted".
2. **`claude plugin validate` — hosts not declared.** Verbatim: "Hosts not read for: hooks (1),
   skills (39) / Hosts not declared: list what these parts reach under `network.hosts` in
   plugin.json". `plugin.json` has no `network` key. Several skills do reach the network
   (`build-mcp-server` → npm, `design-forge` → registry and vendor sites,
   `instagram-studio` → Google Fonts, `agent-playbook` → arXiv and lab blogs).
3. **Internal file references: 96 checked, 0 genuinely dangling, 1 ambiguous.** A scan of every
   backtick-quoted `references/`, `scripts/`, `workflows/` and `assets/` path in all 109
   markdown files flagged three; two resolve as cross-skill references and are correct
   (`dispatch-contract/SKILL.md:38` → `lean-sdd/references/verification.md`, which exists;
   `lesson-recall/references/handoff.md:24` → `correction-compiler/references/ledger-format.md`,
   which exists). The third is real but mild: `dev-debrief/references/scan-protocol.md:109`
   says install "with `scripts/install-schedules.sh` (templates in `scripts/launchd/`)", and
   `dev-debrief` has no `scripts/` directory — both live at the **repo/plugin root**
   (`./scripts/install-schedules.sh`, `./scripts/launchd/`). It resolves from the plugin root,
   but every other `scripts/` path in a skill doc means that skill's own directory.
4. **`README.md`'s `## Skills` table matches `skills/` exactly** — 39 rows, `diff` of table
   names against directory names is empty. The index did not drift across the trim.
5. **`hooks/session-context.md` and `AGENTS.md` are now largely reconciled** — last run's Info
   5. Neither names a skill that no longer exists (checked every `skills/<name>/` path in
   `AGENTS.md`, and every `soltero-skills:<name>` in the hook, against the 39 directories).
   Two trigger-phrase differences remain: the hook's `destructive-op-gate` row adds "or any
   write to a database that is not provably local" and its `lesson-recall` row adds "this keeps
   happening", neither of which is in `AGENTS.md`. Also, `AGENTS.md` routes a missed trigger to
   `skills/skill-patcher/references/trigger-repair.md` where the hook routes to the skill
   itself; both targets exist.
6. **`design-forge`'s license provenance holds.** All 11 `raw.githubusercontent.com` LICENSE
   URLs cited in `references/catalog.md` returned **200** this run (shadcn-ui, heroui `v3`,
   daisyui, radix-ui, headlessui, heroicons, lucide, magicui, motion, react-bits). The hard
   rule that every installable entry cites a verified LICENSE URL is intact even where the
   version `Health` lines have rotted (Drifted 4).
7. **This gardener run is network-limited by the environment it runs in, and that is now the
   binding constraint on its usefulness.** 105 of 138 URLs unreachable means the monthly
   routine structurally cannot check `agent-playbook` (59 arXiv), the vendor side of
   `design-forge`, or the MCP spec site — the three places most of the library's external
   claims live. Reachable and genuinely useful: `registry.npmjs.org`, `raw.githubusercontent.com`,
   `platform.claude.com`, `code.claude.com`, `www.anthropic.com`, `claude.com`,
   `ts.sdk.modelcontextprotocol.io`. Also worth recording: the container ships no
   `node_modules`, so two of the eight gates need an `npm ci` first.

## What this run did NOT check

- **105 URLs** (99 network-blocked, 6 × 403), including every `arxiv.org` citation in
  `agent-playbook` and every `design-forge` vendor landing page and gallery. See Unverified 2
  for the host list.
- **`claude.dev`**, the live target of `agent-playbook`'s most-cited source URL.
- The exact `LATEST_PROTOCOL_VERSION` constant exported by `@modelcontextprotocol/server@2.4.0`
  (the package was not installed; the live v2 docs page gave the spec revision instead).
- The **`seo-aeo` AEO section** and **`content-marketing` platform limits** — both dated
  2026-07-29, both inside the 180-day horizon, both sampled out.
- **`instagram-studio`'s documented `hyperframes` subcommands and flags** — CLI not installed.
- **Invocation analytics / usage telemetry.** No data was available to this run; the
  `Docs/debriefs/` corpus read by the 2026-11-30 run was not re-read.
- **Scripts and workflow `.mjs` files line by line.** They were included in the injection
  pattern scan and exercised by `npm test` (388) and `check:workflows` (7), not read.
- **Whether a local install serves 1.1.0** (no plugin installed in this container).

## Suggested next actions (for a human / separate fix PR)

The gardener applied none of these.

1. **Fix the one load-bearing pin: `build-mcp-server/references/sdk-v2.md:363`.** Either drop
   the `@2.0.0` pins from the `npm i` line so it installs the current line, or re-verify the
   file against `@modelcontextprotocol/server@2.4.0` and update the version claims at lines 3,
   4, 31, 42, 53, 232, 266, 363 plus `SKILL.md:57`. Same pass should resolve the protocol
   revision (`sdk-v2.md:314`, `reference.md:4`) against the 2026-07-28 spec.
2. **Refresh or stub the three remaining knowledge snapshots** that 1.1.0 explicitly deferred:
   `design-forge/references/catalog.md` (6 `Health` lines, Motion two majors),
   `build-mcp-server/reference.md` (sdk 1.29.0 → 1.32.2), `seo-aeo/references/practices.md`
   (AEO sweep), and `agent-playbook` (last sweep 2026-09-01). Where a skill's instruction is
   already a live look-up, consider cutting the snapshot to the look-up instead of re-dating it.
3. **Widen `windowForModel()`'s 200K set** to the retired models the live overview lists at
   200K — `claude-sonnet-4-5`, `claude-sonnet-4`, `claude-opus-4-1`, `claude-opus-4` — or make
   the fall-through explicit so an unrecognized legacy string does not silently claim 1M.
4. **Allow the gardener's audit hosts in the cloud environment** so the monthly routine can do
   the job it exists for: `arxiv.org`, `modelcontextprotocol.io`, `github.com`, and the
   `design-forge` vendor hosts at minimum. Without this, Unverified will stay the largest
   section of every report regardless of the library's actual state. (Network access is set per
   environment, under Allowed domains; a scheduled run cannot widen it itself.)
5. **Update `agent-playbook`'s six `claude.com/blog/the-new-rules-…` citations** to whatever
   canonical URL that 308 now lands on, once it is reachable.
6. **Decide the `last-verified:` convention.** Zero of 39 `SKILL.md` frontmatters carry it, and
   two reference docs implement it differently in the body. Either adopt it in frontmatter in
   one follow-up PR — which is what would make `verify-horizon-days` mean anything — or drop it
   from this skill's audit so it stops generating a 39-skill Unverified line every month.
7. **Hygiene, cheap:** add a plugin icon (`ICON_MISSING`); declare `network.hosts` in
   `plugin.json` for the parts that reach the network; make
   `dev-debrief/references/scan-protocol.md:109` say the installer lives at the repo root; and
   reconcile the two remaining trigger-phrase differences between `AGENTS.md` and
   `hooks/session-context.md`.
8. **Consider committing a `.skill-gardener.yml`.** Every threshold in this report is an
   unvalidated default printed as config. Writing them down — even unchanged — makes them the
   maintainer's numbers rather than the skill's.
