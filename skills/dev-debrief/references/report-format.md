# Dev Debrief — Report Contract

`Docs/debriefs/` is a **shared contract**: reports accrete nightly, get diffed by
humans and cadences, and feed `skill-patcher` (weekly recommendations) and
`memory-gardener` (as a gardenable surface). Do not add, rename, reorder, or omit
sections; empty sections say `None observed.` rather than disappearing. One report per
date, `Docs/debriefs/YYYY-MM-DD.md`, and the skip log — nothing else, nowhere else.

## Skip-log line (skip days write this and nothing more)

Append exactly one line to `Docs/debriefs/skip-log.md`:

```markdown
- YYYY-MM-DD — no coding signals in 24h window (<N> sessions scanned: <one clause on what they were>) — skipped: no report, no push.
```

One sentence, 40 words at most. Session ids, mtimes, tool-call counts and the story of
the previous night's run do not belong in it: the log is read as a calendar, and a line
that runs to several hundred words hides the one fact it exists to record. If the run
found something that must not be lost — a transcript root it could not read, an earlier
date with neither a report nor a skip line — add one further clause of 25 words at most
naming it, and put the detail in the next report's Workflow observations.

## Daily lite report — `Docs/debriefs/YYYY-MM-DD.md`

```markdown
# Dev Debrief — YYYY-MM-DD

## What you did

- **<project>** (<n> sessions, <HH:MM>–<HH:MM>): <tasks, outcomes, commits/PRs by
  short hash + message>. One bullet block per project, every project in the window.

## Skill telemetry

| Skill | Project | Session | Trigger kind | Outcome |
|---|---|---|---|---|
| <name> | <project> | <file> (<turn/timestamp>) | user-command | completed-clean |

## Missed triggers

- **<skill>** — not invoked in <session file>; activity at <approx. turn/timestamp>
  matches its description ("<quoted trigger phrase>"). <One sentence of evidence.>
  Outcome: <behaviour-present | behaviour-absent | harm — what went wrong | unclear>.
  Recommendation only — route any fix via creating-a-skill / skill-patcher.

## Workflow observations

- Only observations with concrete transcript evidence (session + moment), and only ones
  that would change what the reader does next. No generic advice; `None observed.` is the
  common, correct value.

## Redactions

- <placeholders applied and their kinds — e.g. "2 x <REDACTED_TOKEN>, 1 x <EMAIL>">,
  grep sweep clean. Never restate what was redacted or where the live values live.
  `None needed.` when the window carried nothing sensitive.
```

**The outcome tag is mandatory on every missed-trigger bullet.** A skill that did not
load is only half an observation; what the reader needs is whether the thing the skill
exists to cause happened anyway.

- `behaviour-present` — the session did what the skill requires without loading it: ran
  the suite fresh before the claim, batched its questions and waited for approval, named
  a root cause before the fix. Say in the evidence sentence what you saw.
- `behaviour-absent` — it did not, and nothing visibly went wrong in the window.
- `harm — <what>` — it did not, and the window shows the cost: a claim that was false, a
  build that started unapproved, commits crossed between sessions, a wrong recovery step.
- `unclear` — the transcript does not show it either way.

For a skill whose product is a script or a file format (`destructive-op-gate`,
`lesson-recall`, `dispatch-contract`, `capture-lesson`, `plan-review`, `lean-sdd`),
`behaviour-present` means that script ran or that format was produced by it. A record
written by hand in the skill's style is `behaviour-absent`: the copy carries the layout
and none of the checks.

Every section, every day, in this order. The telemetry table's trigger-kind and
outcome columns are mandatory per row — one value each from the classification tables
in `scan-protocol.md` (trigger kind: `user-command` | `user-request` | `auto-match` |
`subagent`; outcome: `completed-clean` | `user-corrected` | `aborted` | `unclear`).

## Weekly deep section (Sundays, appended to that day's report)

```markdown
---

## Weekly Deep Review — YYYY-MM-DD to YYYY-MM-DD

<One line: sessions scanned, projects, portfolio size.>

### Per-skill grades

**<skill> — Grade: <A-F>** (or **<skill> — N/A**)
- Opportunities observed; on how many the behaviour was present (loaded or not), absent,
  or harmful; times loaded; friction events (fired-then-corrected) — each citing session
  file + moment.
- N/A entries carry one line of reasoning: zero relevant opportunity observed.

### Improvement recommendations (corrections-ledger-compatible)

### Coverage-gap analysis

- Recurring work this week with no matching installed skill: named new-skill
  candidates (feeds the roadmap / session-miner). One occurrence is not a pattern;
  say so instead of inventing a candidate.
```

### Grading rubric

Grade what happened, not what was loaded. The question is whether the skill's behaviour
was present on its opportunities; whether a Skill call produced it is reported beside the
grade, never as the grade.

- **A** — behaviour present on every relevant opportunity, no friction, output sound.
- **B–C** — behaviour present with friction (user corrections), or absent on a minority
  of opportunities with no harm — cite each.
- **D–F** — behaviour absent on most opportunities, or any `harm` outcome; **F** = absent
  on essentially all of them, or harm more than once.
- **Never loaded, behaviour present.** Grade it on the behaviour (usually A or B) and add
  the line `Loaded: 0 of <N> — behaviour present without it.` That is a signal about the
  skill, not about the sessions: when it holds for five or more opportunities in two
  consecutive weekly reviews, the recommendation is to fold or retire the skill, and never
  to force the load.
- **N/A** — zero relevant opportunity in the window. Never F, never a "fair middle"
  letter. Every A–F entry cites at least one session; a grade with no citation is
  invalid and must become evidence-backed or N/A.
- Every skill in the portfolio appears — graded or N/A. Completeness comes from N/A
  entries, not fabricated letters.

### Recommendation entry template (exact — `skill-patcher` parses this)

Rule-ID-less corrections-ledger form: the `correction-compiler` ledger contract
(`skills/correction-compiler/references/ledger-format.md`) minus the `CC-NNN` heading
ID. Field names, bolding, and order verbatim:

```markdown
## (proposed) — <target skill>: <short imperative title>

- **Category:** <short class, e.g. skill-scope | skill-coverage | skill-quality>
- **Trigger Origin:** <which observations triggered it: dates + one line each>
- **Scope:** <where it applies, e.g. "skills/<name>/SKILL.md trigger behavior">
- **Constraint:** <the recommended behavior, stated precisely>
- **Rationale:** <why, grounded in this week's evidence>
- **Added:** <YYYY-MM-DD — this report's date>
- **Traced-To:** <session files + this report's path/section — pointers must resolve>
- **Enforcement:** none — recommendation only; route via creating-a-skill / skill-patcher
- **Status:** proposed
```

No field may be dropped or renamed ("close enough" breaks the consumer). The debrief
never writes these into `Docs/corrections-ledger.md` itself — they live in the report
as input signal for `skill-patcher`'s monthly pass (Hard Rule 3).
