# Dream Team desk

Dream Team routes a task to the marketing, sales, or operations specialists it needs. It returns a brief in one CLI call and uses observed outcomes to improve future routes.

## Run locally

Use Node 20 or newer. Node 22 is recommended for concurrent learning writes. The desk works offline and has no npm dependencies.

```bash
npm test
node cli.mjs members
node cli.mjs prompt "Write a short-form video script for a roofing company"
node cli.mjs route "Nobody answers when leads call" --explain
node cli.mjs report
```

`prompt` exits with code `0` when it returns a brief, `2` when the [ethics rail](protocol/ETHICS.md) refuses the task, and `1` for command or runtime errors. The brief names the skills to load in order. A successful route selects at least two members. An explicit full-team request selects the entire catalog.

Each route explains its keyword hits, semantic match, prior, outcome record, and reason for selecting a member. Scores and exploration settings live in [protocol/doctrine.json](protocol/doctrine.json). The local semantic index uses member cards, skill procedures and playbook steps. It excludes the internal board section and research history.

For internal debate, use the selected skills’ voice and decision guidance. Keep outbound work in the actual sender's name. See the [15-member rollout and research checklist](MIGRATION.md) for evidence, weekly research and the before-and-after route comparison.

```bash
node cli.mjs embed reindex
node cli.mjs search semantic "Customers keep reaching voicemail"
node cli.mjs trends scan
node cli.mjs trends list --query "AI"
node cli.mjs fn list
node cli.mjs fn call route --json '{"task":"Write a follow-up email"}'
```

## Founder interviews and guest discovery

Run `node cli.mjs prompt "Prepare a Diary of a CEO podcast interview with Alex Hormozi"`. Steven Bartlett leads the questions. Name known guests in the task to bring their own decision rules into the room. The offline router does not resolve arbitrary video URLs.

Run `npm run research:diary` for an optional network scan of the show's podcast and YouTube feeds. Review [overlaps, prospective members and verification steps](research/diary.md). The scan never adds a member or loads episode text into prompts.

## Record results

```bash
node cli.mjs track --kind video --platform shorts --task "Write a short-form video" --expect views=1000
node cli.mjs measure <id> --actual views=230
node cli.mjs rules list
```

Save the artifact ID alongside the published item. A result at or above target is a win. A result below half the target is a loss by default. A result between those bounds can be measured again. A win means the selected metric reached its target; a win on views or leads does not establish revenue. Record collected cash separately. You can also record a result directly with `feedback` or its alias `outcome`. See the [learning protocol](protocol/LEARNING.md).

A scan collects recent public feed entries and keeps first-seen and source freshness in private storage. Search terms filter collected titles. Open the linked sources, verify claims and check customer demand before acting. The scanner does not guarantee early detection. [Research notes](research/2026-12-09-revenue-desk.md)

To summarize supplied numbers, call the registry without adding estimates to cash:

```bash
node cli.mjs fn call revenue.diagnose --json '{"period":"this month","collected":5000,"invoiced":2000,"pipeline":10000,"cashTarget":10000,"directCashCosts":1500,"stages":[{"name":"inquiries","count":40},{"name":"sales","count":4}]}'
```

These figures are generic examples. Supply comparable cohort counts and the relevant period. The cash target and direct costs should represent cash received or paid in that same period. Cash after those costs is not profit. The command flags incompatible stage counts and preserves unknowns.

## Storage

Live learning defaults to `~/.dream-team`. Set `DREAM_TEAM_HOME` to change it. The SQLite adapter stores private data at `$DREAM_TEAM_HOME/data/desk.db`; the Node 20 fallback uses files under the same private home. `DREAM_TEAM_STORE=sqlite|files` selects an adapter explicitly.

SQLite caches deterministic replay and invalidates it when history, catalog or replay code changes. Histories that need fresh routing, including some redacted public events, bypass the cache. Run `node cli.mjs learn rebuild` to force a fresh replay. On Node with SQLite enabled, `npm run benchmark:learning` measures an isolated synthetic 10,000-outcome replay and removes its temporary data afterward.

The public repo carries code, playbooks, member cards, and the allowlisted JSONL produced by `node cli.mjs export --public`. A clone on another machine can run the same commands and receive published learning when it pulls. Live learning remains local to each machine. See the [daily routine](protocol/DAILY.md) for publishing the anonymized export.

## Extend the desk

- Add a directory with `node cli.mjs member new <id> --name "<Name>" --role "<Role>"`, then fill its card, skill, and research. Run `node cli.mjs member check` to validate the catalog and research ledgers and refresh the semantic index. [Member guide](protocol/MEMBER.md)
- Use `invoke(name, args)` and `list()` from `index.mjs` when integrating from Node. The CLI calls the same registered operations. [Calling contract](protocol/CALLING.md)
- See [GROKBOT.md](GROKBOT.md) for bot instructions and [SETUP-FOR-GROKBOT.md](SETUP-FOR-GROKBOT.md) for setup on a separate machine.

| Path | Purpose |
| --- | --- |
| `cli.mjs`, `index.mjs`, `kernel/` | CLI entry point, library exports, registry, and invoker |
| `catalog.mjs`, `skills/`, `playbooks/` | Catalog of members and playbooks |
| `engine/router.mjs`, `engine/semantic.mjs`, `engine/brief.mjs` | Selection, semantic matching, and briefs |
| `engine/store.mjs`, `engine/storage-*.mjs` | Private persistence, replay, and indexes |
| `engine/artifacts.mjs`, `engine/learn.mjs` | Tracking, feedback, and proposed rules |
| `protocol/` | Calling, learning, ethics, and member rules |
