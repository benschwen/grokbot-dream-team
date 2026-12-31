# Dream Team desk

Dream Team selects specialists for a business decision and builds a brief for your agent. The CLI runs locally. Your agent reads the selected procedures and writes the answer. Observed outcomes inform later routes.

<!-- catalog:start -->
**24 members and 28 playbooks.** Use `node cli.mjs members` and `node cli.mjs playbooks` to inspect your checkout.

<details>
<summary>Member procedures, evidence and playbook leads in pipeline order</summary>

| Member | Decision | Playbooks led |
| --- | --- | --- |
| [Seth Godin](skills/godin/SKILL.md) · [evidence](skills/godin/RESEARCH.md) | Marketing | [local-discovery](playbooks/local-discovery.json), [positioning](playbooks/positioning.json) |
| [Teresa Torres](skills/torres/SKILL.md) · [evidence](skills/torres/RESEARCH.md) | Customer discovery | [discovery](playbooks/discovery.json) |
| [April Dunford](skills/dunford/SKILL.md) · [evidence](skills/dunford/RESEARCH.md) | Competitive positioning | Specialist |
| [Chris Koerner](skills/koerner/SKILL.md) · [evidence](skills/koerner/RESEARCH.md) | Local service market tests | [local-test](playbooks/local-test.json) |
| [Andrew Chen](skills/chen/SKILL.md) · [evidence](skills/chen/RESEARCH.md) | Retention and growth | [activation](playbooks/activation.json) |
| [Eliyahu Goldratt](skills/goldratt/SKILL.md) · [evidence](skills/goldratt/RESEARCH.md) | Operations and constraints | [operations](playbooks/operations.json), [revenue-diagnosis](playbooks/revenue-diagnosis.json) |
| [Mike Michalowicz](skills/michalowicz/SKILL.md) · [evidence](skills/michalowicz/RESEARCH.md) | Cash and profitability | [economics](playbooks/economics.json) |
| [Daniel Priestley](skills/priestley/SKILL.md) · [evidence](skills/priestley/RESEARCH.md) | Prelaunch demand and waitlists | [prelaunch](playbooks/prelaunch.json) |
| [Alex Hormozi](skills/hormozi/SKILL.md) · [evidence](skills/hormozi/RESEARCH.md) | Offers | [growth](playbooks/growth.json), [offer](playbooks/offer.json), [pricing](playbooks/pricing.json), [retention](playbooks/retention.json) |
| [Greg Isenberg](skills/isenberg/SKILL.md) · [evidence](skills/isenberg/RESEARCH.md) | AI-Native Services and Agent Teams | Specialist |
| [Liam Ottley](skills/ottley/SKILL.md) · [evidence](skills/ottley/RESEARCH.md) | AI Agency Operations | Specialist |
| [Dan Kennedy](skills/kennedy/SKILL.md) · [evidence](skills/kennedy/RESEARCH.md) | Direct response | [cold-email](playbooks/cold-email.json), [direct](playbooks/direct.json), [reactivation](playbooks/reactivation.json) |
| [Russell Brunson](skills/brunson/SKILL.md) · [evidence](skills/brunson/RESEARCH.md) | Funnels | [agentic-commerce](playbooks/agentic-commerce.json), [funnel](playbooks/funnel.json) |
| [Alex Becker](skills/becker/SKILL.md) · [evidence](skills/becker/RESEARCH.md) | Paid Acquisition and Lean Infrastructure | Specialist |
| [Adley Kinsman](skills/adley/SKILL.md) · [evidence](skills/adley/RESEARCH.md) | Organic brand reach | [brand-reach](playbooks/brand-reach.json) |
| [Steven Bartlett](skills/bartlett/SKILL.md) · [evidence](skills/bartlett/RESEARCH.md) | The Diary Of A CEO · long-form interviews | [interview](playbooks/interview.json) |
| [Maverick Maltin](skills/maverick/SKILL.md) · [evidence](skills/maverick/RESEARCH.md) | TikTok and Short-Form Craft | Specialist |
| [Gary Vaynerchuk](skills/garyvee/SKILL.md) · [evidence](skills/garyvee/RESEARCH.md) | Content | [content](playbooks/content.json), [short-form](playbooks/short-form.json), [trend-research](playbooks/trend-research.json) |
| [Chris Voss](skills/voss/SKILL.md) · [evidence](skills/voss/RESEARCH.md) | Commercial negotiation | [negotiation](playbooks/negotiation.json) |
| [Nick Saraev](skills/saraev/SKILL.md) · [evidence](skills/saraev/RESEARCH.md) | AI Agency Sales | Specialist |
| [Jordan Belfort](skills/belfort/SKILL.md) · [evidence](skills/belfort/RESEARCH.md) | Sales psychology | [close](playbooks/close.json) |
| [Grant Cardone](skills/cardone/SKILL.md) · [evidence](skills/cardone/RESEARCH.md) | Sales | [followup](playbooks/followup.json) |
| [Tony Robbins](skills/robbins/SKILL.md) · [evidence](skills/robbins/RESEARCH.md) | Performance | [performance](playbooks/performance.json) |
| [Patrick Lencioni](skills/lencioni/SKILL.md) · [evidence](skills/lencioni/RESEARCH.md) | Leadership and team execution | [leadership](playbooks/leadership.json) |

</details>
<!-- catalog:end -->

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

For internal debate, use the selected skills’ voice and decision guidance. Keep outbound work in the actual sender's name. See the [member migration history and research checklist](MIGRATION.md) for evidence, weekly research and the before-and-after route comparison.

```bash
node cli.mjs embed reindex
node cli.mjs search semantic "Customers keep reaching voicemail"
node cli.mjs trends scan
node cli.mjs trends list --query "AI"
node cli.mjs fn list
node cli.mjs fn call route --json '{"task":"Write a follow-up email"}'
```

## Choose the right task

| Question | Starting point |
| --- | --- |
| How can our Reels reach more buyers? | [Adley Kinsman](research/adley.md) tests two openings and tracks qualified inquiries separately from views. |
| Which city should we test first for a stump grinding business? | Koerner and Torres compare territories and design a paid trial. |
| Should we open a waitlist before launching our next cohort? | Priestley and Hormozi compare qualified interest with delivery capacity. |
| How can we improve local SEO? | Godin leads visibility work for an existing business. |
| Who should probe this guest's advice? | Name the show and guests, for example Diary of a CEO with Chris Koerner and Daniel Priestley. |

Use `node cli.mjs brief "<task>"` for worksheets. The [calling guide](protocol/CALLING.md) covers CLI and library use. The [offline instructions](entry/SYSTEM.md) cover a bot without shell access.

## Founder interviews and guest discovery

Run `node cli.mjs prompt "Prepare a Diary of a CEO podcast interview with Alex Hormozi"`. Steven Bartlett leads the questions. Name known guests in the task to bring their own decision rules into the room. The offline router does not resolve arbitrary video URLs.

Run `npm run research:diary` for an optional network scan of the show's podcast and YouTube feeds. Review [overlaps, prospective members and verification steps](research/diary.md). The scan never adds a member or loads episode text into prompts.

## Weekly content research

See [how to reproduce a weekly content review](research/viral/README.md) with public feeds and no paid analytics account.

## Record results

```bash
node cli.mjs track --kind video --platform shorts --task "Write a short-form video" --expect views=1000
node cli.mjs measure <id> --actual views=230
node cli.mjs rules list
```

Save the artifact ID alongside the published item. A result at or above target is a win. A result below half the target is a loss by default. A result between those bounds can be measured again. A win means the selected metric reached its target; a win on views or leads does not establish revenue. Record collected cash separately. You can also record a result directly with `feedback` or its alias `outcome`. See the [learning protocol](protocol/LEARNING.md).

The separate `trends scan` command collects recent public feed entries and keeps first-seen and source freshness in private storage. Search terms filter collected titles. Open the linked sources, verify claims and check customer demand before acting. The scanner does not guarantee early detection. [Research notes](research/2026-12-09-revenue-desk.md)

To summarize supplied numbers, call the registry without adding estimates to cash:

```bash
node cli.mjs fn call revenue.diagnose --json '{"period":"this month","collected":5000,"invoiced":2000,"pipeline":10000,"cashTarget":10000,"directCashCosts":1500,"stages":[{"name":"inquiries","count":40},{"name":"sales","count":4}]}'
```

These figures are generic examples. Supply comparable cohort counts and the relevant period. The cash target and direct costs should represent cash received or paid in that same period. Cash after those costs is not profit. The command flags incompatible stage counts and preserves unknowns.

## Storage

Live learning defaults to `~/.dream-team`. Set `DREAM_TEAM_HOME` to change it. The SQLite adapter stores private data at `$DREAM_TEAM_HOME/data/desk.db`; the Node 20 fallback uses files under the same private home. `DREAM_TEAM_STORE=sqlite|files` selects an adapter explicitly.

SQLite caches deterministic replay and invalidates it when history, catalog or replay code changes. Histories that need fresh routing, including some redacted public events, bypass the cache. Run `node cli.mjs learn rebuild` to force a fresh replay. On Node with SQLite enabled, `npm run benchmark:learning` measures an isolated synthetic 10,000-outcome replay and removes its temporary data afterward.

The public repo carries code, playbooks, member cards, and the allowlisted JSONL produced by `node cli.mjs export --public`. A clone on another machine can run the same commands and receive published learning when it pulls. Live learning remains local to each machine. See the [daily routine](protocol/DAILY.md) for publishing the anonymized export.

## Explorer and maintenance

Run `node demo/server.mjs` and visit http://127.0.0.1:4173 for the local explorer. Local custom tasks return worksheets. Hosted inference and release steps are separate. See [explorer instructions](demo/PRODUCT.md).

After catalog edits, run `npm run docs:sync`, review the generated sections, then run `npm run docs:check`, `node cli.mjs member check` and `npm test`. See [contributing](CONTRIBUTING.md). Weekly research, optional network scans and [daily learning publication](protocol/DAILY.md) are distinct operations.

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
| `scripts/diary.mjs`, `engine/diary.mjs`, `engine/guests.mjs` | Interview discovery and guest matching |
| `scripts/sync-docs.mjs`, `entry/SYSTEM.md` | Catalog documentation and offline roster |
| `protocol/` | Calling, learning, ethics, and member rules |
