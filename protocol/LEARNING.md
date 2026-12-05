# Learning protocol

The skills do not fine-tune a model. They write a small state file the router reads on the next task. That is deliberate. It is inspectable, git-diffable, and reversible.

## What is stored

`learning/state.json`

- `intentBias` — keys like `offer:hormozi`. A win on a task that the router tagged `offer` nudges every skill that was actually used, by `+0.35`, capped at `3`. A loss nudges `-0.25`, floored at `-2.5`.
- `pairStats` — win/loss counts for a set of skills used together.
- `lessons` — outcome lessons only. Doctrine lives in `catalog.mjs` and is merged at read time so a pull never loses the base.
- `outcomes` — the log. Task, win, revenue, skills, teacher, note, time.

## How a skill teaches another

`applyFeedback` picks a **teacher** from the note:

| Note mentions | Teacher |
| --- | --- |
| offer, price, guarantee, bonus | Hormozi |
| funnel, webinar, ladder, hook | Brunson |
| follow-up, dials, speed, activity | Cardone |
| objection, call, think, close, tone | Belfort |
| letter, headline, deadline, direct | Kennedy |
| content, tiktok, reel, post, organic | GaryVee |
| brand, audience, remarkable, generic | Godin |
| stuck, fear, didn't do, state | Robbins |

The lesson is addressed to the other skills on that job. Its `whenTerms` are the distinctive words from the original task. Next time those words show up, the router adds the lesson's delta to the pupils.

Doctrine lessons already do this for known failure modes (volume before an offer, ads before a control, pressure before a remark worth making). Outcome lessons stack on top. They do not delete doctrine.

## What a good note looks like

Bad: "nice".
Good: "The guarantee closed it. Price was not the issue. Two of seven stalls converted after the proof slide."

The teacher is chosen from those words. Vague notes still move the weights, but they teach the next run almost nothing. Ask for the sentence.

## Cross-skill rule

A win does not mean every skill in the mix was necessary. If the note says the guarantee did it, Hormozi is the teacher even if Cardone dialed. The pupils are told to keep the conditions, not to take credit.

A loss with "nobody answered" teaches Cardone's pupils that the channel or the speed failed, and it does **not** automatically indict the offer.

## Decay

There is no silent decay. Bad lessons are removed by editing `state.json` or by logging a later win that outweighs them up to the cap. If a lesson is wrong, delete that object. Do not "balance" it with fake wins.

## Browser console

The preview desk stores the same overlay in the browser under `dream-team-learning-v1`. That copy does not write this file. The bot's source of truth is git.
