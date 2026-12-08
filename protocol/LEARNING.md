# Learning protocol

The members do not fine-tune a model. They append an event the router reads on the next task. The log is inspectable, diffable, and reversible. Nothing here phones home.

## Files

| File | What it is |
| --- | --- |
| `learning/events.jsonl` | Source of truth. One JSON object per line. |
| `learning/state.json` | Snapshot: weights, lessons, outcomes, pending rules, insights. Rebuilt from the log. |
| `learning/rules.json` | Rules someone accepted. They keep applying after raw outcomes decay. |
| `protocol/doctrine.json` | Standing lessons shipped with the desk. Outcomes do not delete them. |

`node cli.mjs learn rebuild` replays the log into the snapshot. On startup the CLI also rebuilds if the outcome counts disagree, and it imports a v1 `state.json` the first time it sees one. An empty log does not wipe a snapshot that still has outcomes.

## What an event is

`outcome` — a win.

`miss` — a loss. Carries `expected` and `actual`. Also carries a `suggestion`: one rule the desk thinks should change.

`insight` — a sentence about one member, from `node cli.mjs insight`.

`rule` — `accept` or `dismiss` of a suggestion. Accept copies it into `rules.json`. Dismiss drops it. Neither deletes the miss.

## How a result moves the weights

The members who were on the job (or the ones you pass with `--members`) each take the win or the loss on every task type the route detected.

- A win adds `+0.35` to that member on that task type, capped at `3`.
- A loss adds `-0.25`, floored at `-2.5`.
- The same result is stored as wins, losses, and revenue. Scoring uses a 90-day half-life, so a miss from last quarter counts less than a miss from yesterday.
- Before any data, `priors` on the member card stand in. A prior is worth 4 outcomes (`priorStrength`) at that prior's win rate, so one unlucky week does not erase a specialist.
- As evidence accumulates, the score blends from "who the words and the prior suggested" toward "who is actually winning this task type."
- Collected revenue is a small lift on top of the win rate, capped so a single large number cannot buy the seat.
- Every fourth recorded outcome on a lane, one seat (never the lead) goes to a declared specialist with fewer than two tries. That is how a new member gets used.

An accepted rule then adds its own delta on that member and task type, and it does not decay.

## Who teaches

The note picks a teacher. The lesson is written in their voice and shown the next time the task looks similar.

| Note mentions | Teacher |
| --- | --- |
| offer, price, guarantee, bonus | Hormozi |
| funnel, webinar, ladder, hook | Brunson |
| follow, dial, speed, activity, nobody replied | Cardone |
| objection, call, think, close, tone | Belfort |
| letter, headline, subject, deadline, direct, email | Kennedy |
| content, tiktok, reel, short, post, organic | GaryVee |
| brand, audience, remarkable, generic | Godin |
| stuck, fear, didn't do, state | Robbins |

A good note names the mechanism. "The guarantee closed it" teaches. "Nice" only moves the weights.

The suggested rule on a miss points at the lead: do not give them the same lane unchanged until the thing the note describes is fixed. Accept it if you want that to survive decay. Dismiss it if the note was a one-off.

```bash
node cli.mjs rules accept <id>
node cli.mjs rules dismiss <id>
```

## What the router will not do

- It will not treat a loss as a reason to invent proof next time.
- It will not keep a lesson that contradicts `protocol/ETHICS.md`. Doctrine and ethics are not "balanced" by fake wins.
- It will not store a customer list. Notes are about the tactic.

## Pairs

When two or more members were on the job, `pairStats` counts the wins and losses of that mix. The report's pattern section is simpler: the same task type missed twice.

## Private logs

A public clone ships an empty log. Run outcomes in a private fork if the notes would identify a customer. `DREAM_TEAM_HOME` points the CLI at a different data directory when you want the code and the log in different places.
