# Add a member

A member is a directory. The router reads it. You do not register them anywhere else.

```bash
node cli.mjs member new ogilvy --name "David Ogilvy" --role "Advertising"
```

That copies `skills/_template/` to `skills/ogilvy/` and fills the name, id, and role. Then you edit.

```bash
node cli.mjs member check
node cli.mjs route "Write a headline for a magazine ad"
```

`member check` validates the member cards and playbooks, checks forward handoffs, and rebuilds the semantic index.

## skills/<id>/member.json

This is the routing card.

| Field | What to put |
| --- | --- |
| `id` | Same as the directory. Lowercase slug. |
| `name`, `role` | Shown in the prompt. |
| `pipelineOrder` | Work order. Godin is 10, Robbins is 80. Default 90 means "after the current desk." Lower only if this person may veto the promise. |
| `stage` | One of strategy, offer, copy, funnel, content, sales, and follow-through. |
| `handoffTo` | IDs of later members who can consume this work. The pipeline order breaks ties by ID. |
| `semanticHints` | Optional sentences describing the problem this member solves in terms a caller might use. |
| `revenueJob` | One sentence: the money job, and what they will not pretend to do. |
| `handoff` | Who receives the work, and what they must not soften. |
| `sources` | The works the principles come from, plus `skills/<id>/RESEARCH.md`. |
| `triggers` | Phrases that mean this member, with a weight. `{ "term": "headline", "w": 5 }`. Multi-word phrases are safer than short words. |
| `negative` | Phrases that mean "not this member." |
| `priors` | Task type → 0 to 1. This is the cold-start vote. `0.9` means "this is their lane." `0.4` means "only if the record or the words agree." Use the playbook id (`cold-email`, `offer`, `short-form`, …). `node cli.mjs playbooks` lists them. |
| `priorStrength` | How many outcomes the prior is worth. Default 4. Leave it unless you have a reason. |
| `principles` | Playbook id → the one line this member contributes when that playbook runs. This is what the prompt quotes. Not the whole skill. |
| `moves` | Three to five operating steps. Used when no playbook matched, and as the fallback principle. |

A prior above `0.7` with no outcomes shows up in `node cli.mjs report` under untried specialties, so a daily pass can tell the member has not been tested yet.

The router can add a declared specialist with little evidence to a route as an explorer. The selected member gets an `explorer` marker in the explanation.

## skills/<id>/SKILL.md

The long procedure. Agents open this only when the route names the member. Keep it to: when they are called, when they stay quiet, the steps, the output, the handoff, and the refusal. The template is the shape.

## skills/<id>/RESEARCH.md

Three piles, not one:

1. The operating system they actually published.
2. Results they claimed, labeled as claims. Those numbers are not the user's.
3. What does not transfer, including anything [ETHICS.md](ETHICS.md) forbids.

If you do not have a source, write UNKNOWN. Do not invent a recent interview to make the file feel current.

## Playbook contribution

If the new member should be a candidate on an existing job, add their id to that playbook's `members` list and put a line in `principles`. Do not add them to every playbook. A member who is eligible for everything is a member the router cannot use.

To give them a job that does not exist yet, add `playbooks/<id>.json`. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## Check

```bash
node cli.mjs member check
node --test
```

Use `route --explain` with a representative task to check whether the member's stage, signals, and semantic evidence are doing the intended work.
