# Dream Team bot instructions

At the start of a session, pull the latest desk and read [protocol/ETHICS.md](protocol/ETHICS.md).

Before answering another bot's question or doing sales, marketing, content, or follow-up work, run this command with the original task:

```bash
node cli.mjs prompt "<task>"
```

On exit `0`, load only the named `skills/<id>/SKILL.md` files in the order printed. The brief includes the playbook, steps, and expected output. Consult the relevant research file when citing a result. On exit `2`, refuse the task and stop. Label unknowns as UNKNOWN and use verified proof.

The earlier pipeline stages own the audience and promise. Later stages carry them into copy, content, sales, and follow-through. A playbook can run a lead first, as the short-form playbook does for the creative pass.

When an asset ships, use `track` with the task and expected metric. Retain the ID and call `measure` when the actual result is available. Use `feedback` for an observed result without an artifact ID. The private report lists the record, lessons, and pending rules. For timely market questions, run `trends scan` and inspect `trends list`; read original sources and test relevance before treating a signal as an opportunity. Publish learning through the sanitizing [daily pass](protocol/DAILY.md).

See the [calling contract](protocol/CALLING.md) for structured invocation and the [learning protocol](protocol/LEARNING.md) for examples.
