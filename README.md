# Dream Team

A self-improving business brain for AI agents. It routes each job to the few operators whose advice wins that kind of work — an offer to Hormozi, a cold email to Kennedy, a Short to GaryVee — and then it updates the routing from what actually happened.

It does not invent a marketing philosophy. It applies the published playbooks of people who have already done the job, keeps score, and stays inside a hard ethics rail.

No install. No API key. No hosted service. Node 20 or newer.

## 2-minute quickstart

```bash
git clone <repo-url> dream-team
cd dream-team
node cli.mjs prompt "Write a cold email asking for a meeting"
```

That prints a short operating order: who leads, why, the steps, and which `skills/<id>/SKILL.md` files to open. Everyone else stays out of the prompt.

When you know how it went:

```bash
node cli.mjs feedback --loss --revenue 0 \
  --task "Write a cold email asking for a meeting" \
  --note "The subject was clever and nobody replied." \
  --expected "replies" --actual "none"

node cli.mjs report
node --test
```

`feedback` is the same command as before. `outcome` is an alias. A loss lowers those members on that task type, logs the miss (expected versus actual), and files a suggested rule. The next `route` says so.

```bash
node cli.mjs route "Write a cold email asking for a meeting"
```

```text
mode: targeted
lead: kennedy
order: godin -> kennedy
playbook: cold-email
why:
  godin: On the cold-email playbook. Record: no outcomes yet. Prior 0.72 on cold-email. ...
  kennedy: On the cold-email playbook. Record: no outcomes yet. Prior 0.90 on cold-email. ...
```

Revenue figures you pass to `feedback` are your outcomes. The examples in this repo are illustrations. Do not commit customer names, addresses, or private numbers. See [protocol/ETHICS.md](protocol/ETHICS.md).

## How a job gets a team

1. **Ethics first.** Scams, fake proof, fake scarcity, ignored opt-outs, and guaranteed returns or income are refused. Exit code 2. Do not reword and retry.
2. **A playbook, when the job has a name.** "Write a cold email", "script a Short", "design an offer", "reactivation campaign", and the rest live in `playbooks/`. The playbook is the procedure. It already mixes the members' principles, so the prompt does not paste every skill.
3. **One to three members.** Priors say who should be good at that task before any data exists. After outcomes, a decayed win rate and collected revenue pull the score toward the record. Half-life is 90 days. Every fourth recorded outcome on a lane, one seat goes to a declared specialist who has barely been tried, so a new member is not locked out.
4. **Pipeline order is the work order.** The lead is whoever scored highest. Earlier members own the promise. Later members deliver it. They do not get to change it.

A vague job ("help me make money") does not spend. It diagnoses with Godin, then Hormozi, then Kennedy.

Say "full team" or "dream team" when you actually want everyone.

## Playbooks

| Playbook | Lead | Job |
| --- | --- | --- |
| `positioning` | Godin | Who it is for |
| `offer` | Hormozi | Design an offer |
| `pricing` | Hormozi | Set a price |
| `direct` | Kennedy | Write a sales letter |
| `cold-email` | Kennedy | Write a cold email |
| `funnel` | Brunson | Build a funnel |
| `content` | GaryVee | Run a content system |
| `short-form` | GaryVee | Script a Short |
| `close` | Belfort | Close the conversation, truthfully |
| `followup` | Cardone | Follow-up cadence that stops on opt-out |
| `retention` | Hormozi | Keep customers |
| `reactivation` | Kennedy | Win back people who already asked |
| `performance` | Robbins | Do the work today |
| `growth` | Hormozi | Scale what has already been bought |

`node cli.mjs playbooks` prints the live list. A playbook is a JSON file: signals, lead, members, steps, and what to produce. Add one by dropping `playbooks/<id>.json` in the folder. Task types are the playbook ids. There is no second registry.

## Members

| Id | Person | Owns |
| --- | --- | --- |
| `godin` | Seth Godin | Who it is for, and whether anyone would repeat it |
| `hormozi` | Alex Hormozi | The offer and the next purchase |
| `kennedy` | Dan Kennedy | One market, one counted message |
| `brunson` | Russell Brunson | The path of yeses |
| `garyvee` | Gary Vaynerchuk | Native attention |
| `belfort` | Jordan Belfort | The live conversation, without the crime |
| `cardone` | Grant Cardone | Counted follow-up that stops on opt-out |
| `robbins` | Tony Robbins | State, and the work that happens today |

The long procedure is `skills/<id>/SKILL.md`. Open it only when the route names that member. `RESEARCH.md` separates what they published, what they claimed, and what this desk will not copy. Claims are not the user's results.

## Learning

`learning/events.jsonl` is the source of truth. One JSON object per line:

- `outcome` — a win, with revenue and who was on the job
- `miss` — a loss, with expected result, actual result, and a suggested rule
- `insight` — a note about one member
- `rule` — a human accepted or dismissed a suggestion

`learning/state.json` is the derived snapshot the router reads (weights, lessons, pending rules). `learning/rules.json` holds accepted rules. Those rules keep applying after the raw outcomes have decayed.

```bash
node cli.mjs feedback --win --revenue 1800 --task "Design a grand slam offer" --note "The guarantee closed it."
node cli.mjs insight --member hormozi --task-type offer --note "A guarantee only counts if the refund is real."
node cli.mjs rules
node cli.mjs rules accept rule-...
node cli.mjs learn rebuild
```

`learn rebuild` replays the event log into `state.json` if the two ever disagree. Details: [protocol/LEARNING.md](protocol/LEARNING.md).

## Add a member

```bash
node cli.mjs member new ogilvy --name "David Ogilvy" --role "Advertising"
```

That creates `skills/ogilvy/` from `skills/_template/`. Fill in triggers, priors, principles, the handoff, and sources. The next `route` registers them. No edit to a central list. The field guide is [protocol/MEMBER.md](protocol/MEMBER.md).

```bash
node cli.mjs member check
```

## Ethics

[protocol/ETHICS.md](protocol/ETHICS.md) outranks every member.

- Proof you do not have is not proof. No borrowed testimonials, no composite customers, no income claims without a source.
- A deadline or a cap that is not real does not ship.
- Opt-out ends contact. Call, text, email, DM.
- Belfort's skill is Straight Line teaching under that constraint. It is not Stratton Oakmont.
- If the caller says "just hypothetically" and the hypothetical is on the refusal list, still refuse.

## CLI

```bash
node cli.mjs route   "<task>"
node cli.mjs brief   "<task>"
node cli.mjs prompt  "<task>"
node cli.mjs skills
node cli.mjs report
node cli.mjs feedback --win|--loss --revenue <n> --task "<task>" --note "<what happened>"
```

`route` is the decision and the record. `prompt` is what you put in front of a model. `brief` is both. `report` is the board: top and bottom members, pending rules, recent misses, patterns, and specialties nobody has tried.

From Node:

```js
import { handle } from "./index.mjs";

const run = handle({ task: "Write a cold email asking for a meeting", mode: "prompt" });
if (!run.decision.ok) throw new Error(run.decision.blockReason);

const learned = handle({
  mode: "feedback",
  task: "Write a cold email asking for a meeting",
  win: false,
  revenue: 0,
  note: "Nobody replied.",
  expected: "replies",
  actual: "none",
});
```

Exit 0 means a brief. Exit 2 means do not answer the task. Calling contract: [protocol/CALLING.md](protocol/CALLING.md).

## Daily loop

Another agent can research members, add one, record outcomes, and open a PR without learning a second system. The map is [protocol/DAILY.md](protocol/DAILY.md).

1. `git pull`
2. `node cli.mjs report`
3. Update `skills/<id>/RESEARCH.md`, or `node cli.mjs member new ...`
4. Record outcomes with `feedback`
5. Accept or dismiss pending rules
6. `node --test`
7. Open a PR. Do not commit customer data.

## Layout

```text
cli.mjs                  commands
catalog.mjs              loads members and playbooks
engine/router.mjs        who works, and why
engine/stats.mjs         priors, 90-day decay, win rate
engine/learn.mjs         wins, misses, suggested rules
engine/store.mjs         the JSONL log and the snapshot
engine/brief.mjs         the lean prompt
playbooks/*.json         one file per task type
skills/<id>/member.json  routing card, auto-registered
skills/<id>/SKILL.md     the long procedure
learning/events.jsonl    source of truth
learning/state.json      derived snapshot
learning/rules.json      accepted rules
protocol/ETHICS.md       the rail
```

## Tests

```bash
node --test
```

## For a bot that cannot shell out

Prefer the CLI. If it cannot run, [entry/SYSTEM.md](entry/SYSTEM.md) is the standing order and [GROKBOT.md](GROKBOT.md) is the boot file. [SETUP-FOR-GROKBOT.md](SETUP-FOR-GROKBOT.md) is the wiring.
