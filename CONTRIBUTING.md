# Contributing

Dream Team is a desk, not a group chat. A change should make the next route more right, or the prompt shorter, without weakening the ethics rail.

## Ground rules

- [protocol/ETHICS.md](protocol/ETHICS.md) wins any argument with a member file. Do not import a tactic the ethics file forbids, even if the person is famous for it.
- Do not invent proof, interviews, or numbers. In `RESEARCH.md`, separate what they published, what they claimed, and what does not transfer.
- Do not commit customer names, emails, lead lists, schedules, or private revenue. `feedback` examples in docs stay generic. Keep live learning in the private data home.
- A route needs at least two members. Check stage coverage and score explanations when a change increases the team size.
- `node cli.mjs prompt "<task>"` and `node cli.mjs feedback --win|--loss --revenue <n> --task "<task>" --note "..."` stay compatible.

## Add a member

```bash
node cli.mjs member new <id> --name "<Full name>" --role "<What they decide>"
```

Then edit the three files it creates. The field list, priors, and the playbook keys are in [protocol/MEMBER.md](protocol/MEMBER.md).

```bash
node cli.mjs member check
node cli.mjs route "a task this person should win" --explain
npm run docs:sync
npm run docs:check
node --test
```

There is no central array to edit. `catalog.mjs` reads `skills/<id>/member.json`. Directories starting with `_` are templates and are not registered.

`pipelineOrder` is the work order. Lower runs earlier and can veto the promise. The default `90` puts a new member after the current desk, which is what you want unless they should be allowed to kill a promise.

## Add or edit a playbook

Create `playbooks/<id>.json`:

```json
{
  "id": "cold-email",
  "title": "Write a cold email",
  "label": "Cold email",
  "taskTypes": ["cold-email"],
  "lead": "kennedy",
  "stages": ["strategy", "copy"],
  "members": ["kennedy", "godin"],
  "signals": ["cold email", "cold outreach"],
  "steps": ["One reader, one promise, one ask."],
  "produces": ["Subject", "Body", "The ask", "The opt-out line"]
}
```

`signals` are the words that select this playbook. Phrases should be specific. A short common word ("email", "sale", "control") will steal unrelated jobs.

`members` is the candidate list, not a guarantee they all speak. The router uses the playbook lead, scores, and required stages to choose the members. Put the principle each member contributes on their `member.json` under `principles.<playbook id>`.

Task types are playbook ids. `node cli.mjs playbooks` is the registry.

## Record an outcome

```bash
node cli.mjs feedback --win --revenue 1800 \
  --task "the original task, verbatim" \
  --note "What actually moved, in one sentence."

node cli.mjs feedback --loss --revenue 0 \
  --task "the original task, verbatim" \
  --note "What failed." \
  --expected "replies" --actual "none"
```

`--members kennedy,godin` attributes the result when only some of the routed members owned it. A vague note still moves the weights. A specific note is what the next prompt can use.

A loss files a pending rule. It does not change doctrine until someone accepts it:

```bash
node cli.mjs rules
node cli.mjs rules accept <id>
node cli.mjs rules dismiss <id>
```

## Where learning lives

Live events, snapshots, and SQLite files stay under `DREAM_TEAM_HOME`. The repo's `learning/events.jsonl` contains only sanitized outcomes. Use `learn rebuild` to replay history and `export --public` to prepare the JSONL for review. See [protocol/LEARNING.md](protocol/LEARNING.md).

## Tests

```bash
node --test
```

Add a test when you change who gets a job, what a loss does to the next route, or what the ethics rail refuses. The existing tests in `engine/router.test.mjs` lock the cold-start leads (offer → Hormozi, short-form → GaryVee, and the rest). Do not "fix" those by weakening them.

## Documentation before merging

Run `npm run docs:sync` after changes to names, roles, work order, playbooks or diagnostic settings. Commit the generated sections in [README](README.md) and [the offline prompt](entry/SYSTEM.md) with the change. Edit their source data instead of changing the text between the catalog markers. The test suite runs the read-only drift check.

Review new files, commands, flags and setup steps against [bot instructions](GROKBOT.md), [installation](SETUP-FOR-GROKBOT.md), [calling conventions](protocol/CALLING.md), [member guidance](protocol/MEMBER.md) and the [changelog](CHANGELOG.md). Update the relevant research or demo guide when its workflow changes. Keep dated snapshots intact. Check links and run the documented examples against an isolated data home.

## Pull requests

Say which task types changed, who leads them now, and why. Paste one `route` and, if you touched prompts, confirm `prompt` still names only the routed members and still contains the ethics lines.

Do not add a dependency. The desk is zero-config on purpose.
