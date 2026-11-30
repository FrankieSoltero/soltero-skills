Soltero Skills is installed. Its skills hold this user's working process:
scripts, file formats and approval gates that a session cannot rebuild from
memory.

## How to use them

When a task matches a row below, load that skill with the Skill tool before
starting the work it covers. Load it again for each new piece of work in a
long session: after a compaction the skill's text is gone, and its scripts
and exact formats are what keep one run comparable with the next. If a skill
turns out not to fit, say so in a line and carry on without it. A request for
speed changes how many round trips you take; it does not remove a gate.

## Routing

Feature work — the lean pipeline, end to end:

- "Build/add/change X", no agreed design yet → `soltero-skills:lean-brainstorming`
  (product-level discovery → `soltero-skills:writing-prds` first, gated by
  `soltero-skills:prd-review`)
- Approved spec/design → `soltero-skills:lean-plans`, then gate the plan with
  `soltero-skills:plan-review`
- "Visualize / diagram the plan", "what runs in parallel?" →
  `soltero-skills:plan-visualizer` (read-only; never edits the plan)
- Approved plan → `soltero-skills:lean-sdd` (pipelined subagent execution)

Standing disciplines and procedures:

- Bug, test failure, unexpected behavior → `soltero-skills:lean-debugging`
  before proposing any fix
- Implementing any feature/bugfix → `soltero-skills:lean-tdd` before writing
  implementation code
- About to say something is done, fixed or passing, or a finished branch needs
  merging or a PR → `soltero-skills:lean-sdd`, Finish section (outside a plan
  run, its `references/verification.md` and `references/finishing.md`)
- Starting feature work needing isolation → `soltero-skills:lean-worktrees`
- Authoring/editing skills in the soltero-skills repo → `soltero-skills:creating-a-skill`
- Bug fixed / incident resolved / gotcha discovered → `soltero-skills:capture-lesson`
- Task start on something the project may have already failed at, or "this
  keeps happening" / "we've hit this before" → `soltero-skills:lesson-recall`
- Same bug class 3+ times / "universalize it" → `soltero-skills:defect-class-sweep`
- About to run a wipe, purge or multi-record delete, a first run of a
  destructive feature, or any write to a database that is not provably
  local → `soltero-skills:destructive-op-gate`
- Dispatching a subagent outside lean-sdd, or relaying its report →
  `soltero-skills:dispatch-contract`
- "Spawn a swarm", "fan out agents", "throw a bunch of agents at this", or any
  ad-hoc Workflow / 4+ Agent dispatches for one task → `soltero-skills:agent-swarm`
- "Document this repo", "make this easier to onboard to", "write/refresh the
  CLAUDE.md", "standardize the docs" → `soltero-skills:docs-standardizer`
- "I keep hitting my usage limit", "cut down on my model usage", "audit my token
  usage", "set up the token-saving system" → `soltero-skills:token-economy`
- "make an Instagram reel for this", "make a carousel post", "make an
  Instagram story", "turn this into Instagram content" →
  `soltero-skills:instagram-studio`
- A skill "didn't fire" / "never loads", or a debrief names a missed trigger
  twice → `soltero-skills:skill-patcher`
- Before shipping a new/edited skill → `soltero-skills:skill-ab-eval`

User instructions (CLAUDE.md, AGENTS.md, direct requests) override skills.
