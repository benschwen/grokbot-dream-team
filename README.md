# Dream Team

One revenue desk. Eight skills. A router that decides who works, a prompt the model can run, and a learning file that changes the next decision.

| Skill | Id | Job |
| --- | --- | --- |
| Seth Godin | `godin` | Who it is for, and whether the promise is worth repeating |
| Alex Hormozi | `hormozi` | The offer and the money model |
| Dan Kennedy | `kennedy` | The measurable message |
| Russell Brunson | `brunson` | The path of yeses |
| Gary Vaynerchuk | `garyvee` | Native attention |
| Jordan Belfort | `belfort` | The live conversation, without the crime |
| Grant Cardone | `cardone` | Counted follow-up that stops on opt-out |
| Tony Robbins | `robbins` | State and the work that happens today |

Work order is always:

Godin → Hormozi → Kennedy → Brunson → GaryVee → Belfort → Cardone → Robbins.

The lead skill owns the answer. Earlier skills can veto the promise. Later skills do not get to invent a new one.

## Use it

```bash
node cli.mjs route "Write a grand slam offer and a guarantee"
node cli.mjs brief "Write a grand slam offer and a guarantee"
node cli.mjs prompt "Write a grand slam offer and a guarantee"
node cli.mjs feedback --win --revenue 4200 --task "Write a grand slam offer and a guarantee" --note "The guarantee closed it."
```

Read [GROKBOT.md](GROKBOT.md) before wiring this to a bot. Ethics in [protocol/ETHICS.md](protocol/ETHICS.md) outrank every skill.

## Tests

```bash
node --test framework/engine/router.test.mjs
```

From this directory: `node --test engine/router.test.mjs`.

## What the research is

Each `skills/<id>/RESEARCH.md` separates three things:

- the operating system the person actually published
- results they or their companies have claimed, labeled as claims
- what changed once AI made average output cheap (through 2026)

Nothing in those files is a promise that the same numbers will happen for you.

## Setup for a Grok bot

See [SETUP-FOR-GROKBOT.md](SETUP-FOR-GROKBOT.md).
