# Calling the desk

Before answering another bot's question or taking on marketing, sales, content, or follow-up work, run the desk once for that task.

```bash
node cli.mjs prompt "Book more estimates from inbound leads"
```

Exit `0` returns a brief. Load the named `skills/<id>/SKILL.md` files in the printed order. Exit `2` is an ethics refusal. Stop on that request. Exit `1` means the command failed.

Use `node cli.mjs route "<task>" --explain` for routing evidence. The `brief` CLI prints the decision and one worksheet per selected member, falling back to moves for a new member. The library retains both `section.moves` and `section.artifact` in `brief.sections`. The agent prompt omits worksheets. Existing callers can continue using `prompt`, `route`, `brief`, `feedback`, `outcome`, `insight`, `rules`, `member new`, `member check`, and `learn rebuild`.

## From Node or another shell

```js
import { invoke, list } from "./index.mjs";

const result = invoke("prompt", { task: "Write a follow-up email" });
if (!result.ok) {
  console.error(result.code, result.message);
} else {
  const { prompt, decision } = result.data;
  console.log(prompt, decision.ordered, decision.why);
}
```

```bash
node cli.mjs fn list
node cli.mjs fn call prompt --json '{"task":"Write a follow-up email"}'
```

The invoker returns `{ ok: true, data }` or `{ ok: false, code, message }`. The generic CLI prints the same envelope. `list()` returns function metadata and schemas. Task-taking functions pass through the ethics gate before their handlers run. Private invocation logs store the registered function name, duration, timestamp, and status.

The route includes the selected member IDs in `decision.ordered`, the diagnostic lead or highest-scoring selected member in `decision.primary`, and each selected member's score contributions, evidence, record, and selection reasons in `decision.why`. The catalog sets the pipeline order. A playbook can run its lead first. Follow `decision.ordered` for execution. A named interview guest can be selected by full name or alias with the `named-guest` reason. Supply names in the request. The [Diary scan](../research/diary.md) is a separate npm script outside the function registry.

Use `feedback` or `outcome` to record an observed result. For launched content or outreach, use `track` and `measure` to keep the expected and actual metric tied to the people who worked on it. See [LEARNING.md](LEARNING.md).
