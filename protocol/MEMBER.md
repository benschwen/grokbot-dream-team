# Add a member

A member is a directory. The router reads it. You do not register them anywhere else.

```bash
node cli.mjs member new ogilvy --name "David Ogilvy" --role "Advertising"
```

That copies `skills/_template/` to `skills/ogilvy/` and fills the name, id, and role. Then edit the card, procedure and evidence ledger. After changing the catalog, refresh the documentation before testing.

```bash
npm run docs:sync
npm run docs:check
node cli.mjs member check
node cli.mjs route "Write a headline for a magazine ad"
```

`member check` validates cards, forward handoffs, playbooks and research structure before rebuilding the semantic index. A new member starts with no evidence and no claimed research run. Use the [rollout and research checklist](../MIGRATION.md) for existing members.

## skills/<id>/member.json

This is the routing card.

| Field | What to put |
| --- | --- |
| `id` | Same as the directory. Lowercase slug. |
| `name`, `role` | Shown in the prompt. |
| `pipelineOrder` | Work order. Godin is 10, Robbins is 80. Default 90 means "after the current desk." Lower only if this person may veto the promise. |
| `stage` | One of strategy, offer, copy, funnel, content, sales, and follow-through. |
| `handoffTo` | IDs of later members who can consume this work. The pipeline order breaks ties by ID. |
| `aliases` | Optional array of distinctive public names for matching interview guests and episode titles. Avoid common words. |
| `semanticHints` | Optional sentences describing the problem this member solves in terms a caller might use. |
| `revenueJob` | One sentence: the money job, and what they will not pretend to do. |
| `handoff` | Who receives the work, and what they must not soften. |
| `sources` | The path `skills/<id>/RESEARCH.md`. Keep source details and quoted language in the ledger. |
| `triggers` | Phrases that mean this member, with a weight. `{ "term": "headline", "w": 5 }`. Multi-word phrases are safer than short words. |
| `negative` | Phrases that mean "not this member." |
| `priors` | Task type → 0 to 1. This is the cold-start vote. `0.9` means "this is their lane." `0.4` means "only if the record or the words agree." Use the playbook id (`cold-email`, `offer`, `short-form`, …). `node cli.mjs playbooks` lists them. |
| `priorStrength` | How many outcomes the prior is worth. Default 4. Leave it unless you have a reason. |
| `principles` | Playbook id → the one line this member contributes when that playbook runs. This is what the prompt quotes. Not the whole skill. |
| `moves` | Three to five operating steps. Used when no playbook matched, and as the fallback principle. |

A prior above `0.7` with no outcomes shows up in `node cli.mjs report` under untried specialties, so a daily pass can tell the member has not been tested yet.

The router can add a declared specialist with little evidence to a route as an explorer. The selected member gets an `explorer` marker in the explanation.

## skills/<id>/SKILL.md

This is the procedure the agent opens only after selection. Write for action. Identify the decision, when to defer, the diagnostic question, competing moves, the evidence that reverses the choice, the refusal, output, measure and handoff. Keep biography, quotes, history and research logs out. Use the [template](../skills/_template/SKILL.md).

Use one `## At the board` section for internal voice and current positions. Fit it in about 100 words. Distill cadence and reasoning into instructions. Show what the member would challenge and what would change the answer. Use a relative link from each cue to its evidence heading, as in [Koerner’s board](../skills/koerner/SKILL.md#at-the-board). Use UNKNOWN for an unsupported voice or stance. Do not invent a signature phrase. Ordinary skill sections inform search. This section and its subheadings are excluded from retrieval, so weekly updates here do not change routing.

Model members freely in internal debate. Separate the simulated discussion from anything meant for a customer. Use the actual sender's identity. Never sign, post or send as a member, attribute a draft to them or imply endorsement. [Ethics rule 6](ETHICS.md) governs every member.

## skills/<id>/RESEARCH.md

Keep the [template's](../skills/_template/RESEARCH.md) one-line modeling notice, `Last checked: UNKNOWN`, `## Evidence` and final `## Research log`. The ledger is for review or a targeted citation check. Never feed the whole file to a route. Place old unsourced material above Evidence, marked UNVERIFIED with its dated provenance. It is a research lead only.

### Add evidence

Append each record immediately before the log. Use a unique lowercase slug that starts with a letter. Here is the field layout. Braces denote fields to replace.

```md
### {slug}

CURRENT | VOICE | [YYYY-MM-DD](https://{source}) | {speaker, work, location and date basis}

> {one short exact excerpt}

{What the excerpt supports, the desk's interpretation and where it stops applying.}
```

Every quote and claim needs its own source URL and date. Open the source, check the speaker, wording and surrounding context, and prefer primary material. Use the publication date. For an undated method, explicitly label the access date and publication date UNKNOWN. Never infer recency from an access date. Identify third-party transcripts and link the original where available. A title, summary or someone else's description cannot establish voice.

| Kind | What it can support |
| --- | --- |
| `VOICE` | A dated sample from the person, its setting and a specific pattern of speech or argument. |
| `METHOD` | A published procedure, decision or trade-off. Label desk adaptations and limits. |
| `POSITION` | A dated view on a specific choice, including the circumstances and exception. |
| `CLAIM` | A report attributed to its claimant. Never treat it as audited, typical or the customer's proof. |

No quote, no evidence entry. Preserve unresolved leads outside Evidence as UNVERIFIED with the missing fact UNKNOWN. If a previously sourced entry becomes doubtful, mark it `UNVERIFIED`, keep its quote and citation and remove active links. For a changed view append a new dated record of the same kind. Change only the earlier status to `SUPERSEDED BY {new-slug}`, explain the change on the new record and update the skill links. Do not mistake different audiences or conditions for a reversal. Only CURRENT records other than CLAIM may inform the skill.

### Weekly check

For interview coverage, run the [Diary guest review](../research/diary.md) once across the desk. Route each lead to its speaker's ledger. Keep host and guest evidence separate. A title match alone cannot change a member.

1. Read the last run and active positions. Check newer public primary sources and reopen any disputed evidence. Keep customer data and live learning out of Git.
2. Add supported records or mark uncertainty. Update only affected board cues. Recheck routing separately if a procedure or card really needs to change.
3. Append one line per actual run under `## Research log`. Use `- YYYY-MM-DD | UPDATED | [scope](https://{source}) and changed IDs` or `- YYYY-MM-DD | NO UPDATE | [scope](https://{source}) and what was checked`. Use NO UPDATE for a failed check too, explicitly recording the failure and leaving facts UNKNOWN. A check is an audit event, never evidence of a position.
4. Set `Last checked:` to the final log date. Keep prior rows intact, including multiple runs on one day. Run `member check` and review the diff. The offline checks catch malformed entries, invalid successors, stale skill links and inconsistent log dates. The reviewer verifies truth, attribution and append-only history.

## Playbook contribution

If the new member should be a candidate on an existing job, add their id to that playbook's `members` list and put a line in `principles`. Do not add them to every playbook. A member who is eligible for everything is a member the router cannot use.

To give them a job that does not exist yet, add `playbooks/<id>.json`. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## Check

Review the generated [README](../README.md) and [offline roster](../entry/SYSTEM.md). Add the decision, a neighboring task that must retain its lead and a worksheet test where appropriate. A custom worksheet belongs in `engine/brief.mjs`. Without it the brief uses the card's moves.

```bash
node cli.mjs member check
node cli.mjs embed reindex
npm run docs:check
node --test
```

Use `route --explain` with a representative task to check whether the member's stage, signals, and semantic evidence are doing the intended work.
