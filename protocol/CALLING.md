# Calling this desk from another bot

The desk is a function, not a group chat.

## Shell

```bash
node cli.mjs route "book more roofing estimates from inbound leads"
node cli.mjs prompt "book more roofing estimates from inbound leads"
node cli.mjs feedback --loss --revenue 0 --task "book more roofing estimates from inbound leads" --note "Leads were three days old before first contact."
```

Exit `0` means a brief. Exit `2` means ethics block. Do not retry a block with softer wording.

## Node

```js
import { handle } from "./index.mjs";

const run = handle({ task: "Write the guarantee and the price.", mode: "brief" });
if (!run.decision.ok) throw new Error(run.decision.blockReason || run.decision.error);

// run.prompt is what you put in front of the model
// run.decision.ordered is which SKILL.md files to attach

const learned = handle({
  mode: "feedback",
  persist: true,
  task: "Write the guarantee and the price.",
  win: true,
  revenue: 1800,
  note: "Guarantee removed the stall.",
});
```

Pass `overlay` if you keep state somewhere else. When `overlay` is omitted and `persist` is not false, feedback writes `learning/state.json`.

## Contract

Input:

```json
{
  "task": "string, required",
  "mode": "route | brief | prompt | feedback",
  "win": true,
  "revenue": 0,
  "note": "what actually happened",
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
- `decision.reasons[id]`
- `decision.warnings[]`
- `prompt` string, when not blocked
- `lesson.text` after feedback

## Do not

- Do not paste all eight SKILL.md files into every call. That wastes the context and lets the loud skill answer the wrong job.
- Do not cache a route across a material change in the offer. Re-route.
- Do not write customer PII into `state.json`. Notes are about the tactic.
