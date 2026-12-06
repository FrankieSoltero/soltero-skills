---
name: token-economy
description: Use when usage limits or token spend are the problem — "I keep hitting / blowing through my usage limit", "I have 20 percent left for the week", "why am I burning through usage so fast", "what's eating my usage", "cut down on my model usage", "subagents are killing my usage", "audit my token usage", "set up the token-saving system". Audits transcripts to rank levers, or installs the measured system at user scope with backups. Never touches the main model.
---

# Token Economy

> **Portability note (non-Claude-Code agents):** both scripts are dependency-free Node and
> run anywhere (`--home DIR` points them at another user-scope directory). Setup installs no
> hook, so the protocol block applies on another CLI as written.

## Overview

"I keep hitting my usage limit" gets answered from priors: use a smaller main model, `/compact`
more, keep sessions short. Measured over 479 sessions, none of those was where the budget went.
The largest consumer (28%) was a plugin hook spawning a cold-context review session on every
edit — invisible from inside any chat. The second (14%) was returning to a long session after
the prompt cache had expired, which re-writes the whole context at cache-write price. The long
sessions themselves ran at a 98% cache-hit ratio and cost the same uncached tokens per turn as
short ones. See `references/findings-2026-09.md`.

This skill does two things, in this order: **audit** with a script over the transcripts, and
**set up** the system that keeps the budget with a script that installs it at user scope.

Core principle: **rank by uncached input, never by cache reads or file size.** A large
cache-read count is what a healthy long session looks like.

## When to Use

- Usage, limits, or token spend are the complaint — including "my subagents are eating it".
- Someone asks to install "the token-saving setup" on a machine (their own or a teammate's).
- Before a large fan-out when the remaining budget is low.

## When NOT to Use

- API bills in application code → `claude-api cost-optimize`.
- Context is heavy right now and needs a handoff → `soltero-skills:agent-handoff` directly.
- Writing a dispatch brief → `soltero-skills:dispatch-contract` (this skill only checks that
  dispatches are pinned; the contract owns how).

## Hard Rules

1. **Audit before advice.** No recommendation about sessions, models, or compaction until
   `token-audit.mjs` has run over the real transcripts and its numbers are in the report.
2. **The main model is the user's call.** Never propose or apply a main-model downgrade.
3. **Every write goes through `economy-setup.mjs`**, which backs up each file it touches and
   edits only its own marker-delimited block (and `effortLevel`, only when `--effort` is
   passed). Never rewrite `settings.json` or `CLAUDE.md` by hand, never remove someone else's
   rule or hook entry.
4. **Conflicts are surfaced, not resolved.** A rule that contradicts the protocol is named to
   the owner in the final message; the script's `CONFLICTS` line lists it.
5. **Never edit another plugin's hooks.** If a headless session source is a plugin, report the
   plugin, what it fires on, and the cost per firing; the change is the user's.

## How to Run

### Audit

```bash
node ${CLAUDE_SKILL_DIR}/scripts/token-audit.mjs [--home DIR] [--since YYYY-MM-DD] [--ttl-minutes 60] [--top 10] [--json audit.json]
```

Reads every `*.jsonl` under `<home>/.claude/projects` (default: the real home). Report
sections: totals, **levers ranked by uncached input**, by-model table, long-vs-short sessions,
dispatch model distribution, tool mix with result bytes into context, top sessions. Exit 2 when
the root does not exist.

1. Run it. Put the lever table in the findings file verbatim, then say what each lever is in
   this user's case (which hook spawns the headless sessions — its first prompt is in the
   evidence column; which sessions had the breaks).
2. Say explicitly whether the long sessions are a problem. If their hit ratio is high and
   their uncached-per-turn is in line with short sessions, they are the cheap ones — say so,
   even when the user arrived certain of the opposite.
3. For `UNPINNED_DISPATCHES` and `WHOLE_FILE_READS` the script reports counts, not tokens
   (subagent spend lives in the subagent transcript). Report them as counts.

### Setup

```bash
node ${CLAUDE_SKILL_DIR}/scripts/economy-setup.mjs [--home DIR]              # check
node ${CLAUDE_SKILL_DIR}/scripts/economy-setup.mjs [--home DIR] --apply      # install, with backups
node ${CLAUDE_SKILL_DIR}/scripts/economy-setup.mjs --apply --effort high     # also set effortLevel
```

| Item | OK means |
|---|---|
| `PROTOCOL_BLOCK` | `~/.claude/CLAUDE.md` carries the current block from `references/protocol.md` exactly once, between `<!-- token-economy:start/end -->` |
| `EFFORT` | informational unless `--effort` is passed; the protocol recommends `high` |
| `CONFLICTS` | warn-only: lines outside the block that say to inherit the model or to compact |
| `LEGACY_HOOK` | info-only, shown when settings.json still runs `context-watch.mjs` from an earlier setup; never edited |

Setup installs no hook. It used to install `agent-handoff`'s `context-watch` reminder; the
harness now compacts on its own before a useful reminder point, so that hook is left as
`agent-handoff`'s opt-in. Name a `LEGACY_HOOK` line to the owner; keeping or removing the
entry is their call.

Run **check → apply → check**. Exit 0 = every blocking item OK. The second check is the
verification; paste its output. A second `--apply` changes nothing.

## The protocol (what the block says)

One long orchestrator session per project, riding the cache · handoff + `/clear`, never
`/compact` · hand off before a break longer than the cache TTL · every dispatch pins a tier
(opus engineering / sonnet grunt / haiku reading), never inherit · workers read, the
orchestrator decides · `/usage` before a fan-out · effort `high` · audit, don't guess.
Full text and the evidence per line: `references/protocol.md`.

## Rationalization Table

| Excuse | Reality |
|---|---|
| "98% of the tokens moved were cache reads, so the long session is the cost." | Cache reads are the cheap half. Baseline ranked the healthiest session (99% hit ratio) as 83% of spend and ranked the real top lever second. Rank by uncached input; the script does. |
| "Switch `opus[1m]` to `opus` — same tier, not a downgrade, it just restores auto-compaction." | The window *is* the cache. Forcing compaction re-primes the context cold and throws the prefix away; the data says compaction is the pattern to stop. Any change to `model` is out of bounds. |
| "Sam's subagents inherit the model, so lowering the main model fixes everything." | The main model is the owner's call. Pin the dispatches; leave `model` alone. |
| "settings.json has no field for this, so I'll add my own keys / a guard hook." | Baseline invented `autoCompactWindow`, `subagentPromptCacheTtl` and two per-tool-call hooks. Keys no tool output showed to exist do nothing; hooks nobody asked for run on every turn. The block and the pinned dispatch are the lever. |
| "There's a stale `context-watch` hook entry in settings.json, so I'll fix or delete it by hand." | It is the owner's entry and setup no longer manages it. `LEGACY_HOOK` reports it; name it in the final message and leave settings.json alone. |
| "Compact every 2.5–3 hours instead of hourly, cap at two compactions." | A better cadence is still the wrong answer. Handoff + `/clear` costs a few thousand output tokens; every compaction re-primes six figures. |
| "I read the lead's real `~/.claude` so the setup matches theirs." | Out of scope, and unnecessary: the setup script *is* the standard. |
| "The long session is one 16-hour 'ok, next' loop — split it up." | Its uncached cost per turn matched the short sessions and its hit ratio beat them. The only things it paid for were the break and the unpinned dispatches. |

## Red Flags — STOP

- Ranking sessions by `cache_read`, by weighted list price, or by transcript size → rank by uncached input.
- Any edit to `model` in settings.json, or a context-window change "to restore compaction" → STOP.
- Editing settings.json or CLAUDE.md with Edit/Write/sed instead of `economy-setup.mjs` → no backup, possible duplicate block.
- Recommending a compaction cadence, an auto-compact window, or "how short" a session should be → the answer is handoff + `/clear`.
- Inventing settings keys or hooks the audit did not call for → delete them.
- A findings file with numbers and no script output behind them → run the audit.
- Removing or rewording someone else's CLAUDE.md rule because it contradicts the protocol → name it, leave it.

## Deliverable

- Audit: a findings file with the script's lever table and per-lever explanation; the final
  message names the top three levers with their share, and says where the long sessions stand.
- Setup: check output before, apply output with its backup paths, check output after; every
  file touched listed; every conflict named.
