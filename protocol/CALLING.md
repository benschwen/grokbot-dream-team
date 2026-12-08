# Calling this desk from another bot

The desk is a function, not a group chat. Ask it who should work, then do the work, then tell it what happened.

## Shell

```bash
node cli.mjs route "book more estimates from inbound leads"
node cli.mjs prompt "book more estimates from inbound leads"
node cli.mjs feedback --loss --revenue 0 \
  --task "book more estimates from inbound leads" \
  --note "Leads were three days old before first contact." \
  --expected "same-day conversations" --actual "none"
node cli.mjs report
```

`outcome` is an alias of `feedback`.

Exit `0` means a brief. Exit `2` means the ethics rail refused the task. Do not retry a block with softer wording.

`prompt` names one to three members and the playbook steps. Open only the `skills/<id>/SKILL.md` files it lists.

## Node

```js
import { handle } from "./index.mjs";

const run = handle({ task: "Write the guarantee and the price.", mode: "brief" });
if (!run.decision.ok) throw new Error(run.decision.blockReason || run.decision.error);

// run.prompt is what you put in front of the model
// run.decision.ordered is which SKILL.md files to attach
// run.decision.reasons[id] is why that member, including their record

const learned = handle({
  mode: "feedback",
  persist: true,
  task: "Write the guarantee and the price.",
  win: true,
  revenue: 1800,
  note: "Guarantee removed the stall.",
  expected: "a paid yes",
  actual: "a paid yes",
});
```

Pass `overlay` if you keep state somewhere else. When `overlay` is omitted and `persist` is not false, feedback appends `learning/events.jsonl` and rewrites `learning/state.json`.

Pass `home` or `paths` to write the log somewhere other than this repo. The environment variable for the CLI is `DREAM_TEAM_HOME`.

## Contract

Input:

```json
{
  "task": "string, required",
  "mode": "route | brief | prompt | feedback",
  "win": true,
  "revenue": 0,
  "note": "what actually happened",
  "expected": "optional, what you thought would happen",
  "actual": "optional, what happened",
  "skills": ["optional override of who was on the job"]
}
```

`prompt` and `brief` return the same package. `route` returns the decision only.

Output you can rely on:

- `decision.ok` boolean
- `decision.blocked` boolean
- `decision.mode` `targeted` | `diagnose` | `full-team` | `blocked` | `empty`
- `decision.primary` skill id
- `decision.ordered` skill ids in work order
- `decision.reasons[id]` why this member, including their record
- `decision.playbook` the task playbook, or null
- `decision.intents` task types
- `decision.warnings[]`
- `prompt` string, when not blocked
- `lesson.text` after feedback
- `suggestion` after a loss, a pending rule

## Do not

- Do not paste every SKILL.md into the call. The prompt already says which files to open.
- Do not cache a route across a material change in the offer, or across a feedback write. Re-route.
- Do not write customer data into the log. Notes are about the tactic.
- Do not treat `decision.blocked` as a draft you are allowed to soften.
