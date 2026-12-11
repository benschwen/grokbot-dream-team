# Member migration and Hormozi pilot

Checked 2026-12-10. The [member contract](protocol/MEMBER.md) defines the file format and the weekly routine. [Hormozi’s skill](skills/hormozi/SKILL.md) and [evidence ledger](skills/hormozi/RESEARCH.md) are the worked example. The other 14 members have empty ledgers ready for review. Their voice and current positions remain UNKNOWN.

## What changed and why

| Decision | Reason |
| --- | --- |
| Keep three files per member and leave catalog discovery alone | The card owns routing configuration. The selected skill gives the agent the procedure and a compact internal voice. Research holds quotations, dated positions, interpretations, limits and the run history. No new loader, network request or dependency is needed. |
| Keep research out of semantic retrieval | A weekly log would keep growing. Claims, old positions, quotations and even source titles could win a match. The local index also weights terms across the whole corpus, so a research edit could affect unrelated members. Use a direct evidence link for citation checks. |
| Exclude `## At the board` from both semantic and SQLite full-text indexing | Chunks still include operational skill sections, card fields and playbook material. The selected agent reads the actual skill, including the board section. Weekly voice edits leave the semantic signature unchanged. The regression test also verifies that an ordinary procedure edit changes it. |
| Keep human judgment in the research pass | A short excerpt, date, URL, context and interpretation travel together. A reviewer decides what the source supports, whether a view changed and what belongs in the skill. Undated methods explicitly use access dates. Voice and positions require dated material. |
| Check structure off the routing path | `member check` reads the Markdown, checks the notice, dates, records, forward replacements, direct skill references and log, then refreshes the index on success. It cannot authenticate a quote, detect every uncited assertion or prove that history was preserved. Review the Git diff for that. |
| Retain previous work | The pre-migration notes are marked UNVERIFIED with a dated snapshot link. Earlier review dates remain visible. A blank ledger starts at UNKNOWN until a real check under this contract. No checks or historical reversals were backfilled. |
| Separate internal debate and outbound authorship | Model a sourced first-person objection inside the desk. The real sender owns external work. The prompt and [ethics rule 6](protocol/ETHICS.md) apply throughout. The dispatcher and legacy router also catch explicit signing, sending, posting, byline and endorsement requests using catalog identities. Pattern matching cannot establish intent in every phrasing. Review outgoing work. |
| Render worksheets for all 15 members | The seven newer specialists now get distinct task-specific artifacts. The CLI prints one worksheet per selection. The library retains the card moves and the artifact. A future member falls back to moves until a worksheet is useful. None of these worksheets is copied into the agent prompt. |
| Inherit the format through `member new` | The template includes the decision procedure, an UNKNOWN board section, notice, evidence format and both log outcomes. Scaffolding now resolves the member ID inside the card’s research path too. |

## Pilot review

The [18 records](skills/hormozi/RESEARCH.md#evidence) cover three voice samples, four positions, eight methods and three self-reports. The ledger identifies transcript providers and distinguishes an excerpt from the desk’s interpretation. The quotations stay there. The skill turns them into actions.

- **Reasoning and voice.** The [July 20 interview](https://singjupost.com/transcript-of-alex-hormozi-interview-the-diary-of-a-ceo-jul-20-2026/) and [November 29 talk](https://moderncreator.app/2026-11-29-alex-hormozi-unfortunately-business-really-is-this-simple) informed the short question, arithmetic check and capacity challenge. Use a concrete buyer decision. Avoid catchphrases, unsupported numeric targets and borrowed authority.
- **Context matters.** A new price calls for segment-specific buyer research and a purchase test. An established offer calls for examining qualification and conversion first. The [launch](skills/hormozi/RESEARCH.md#launch) and [conversion](skills/hormozi/RESEARCH.md#conversion) records cover different cases. No change of mind was inferred.
- **Desk correction.** The [course at 09:46](https://www.acquisition.com/training/money/offer-types?t=586#lesson-video), accessed 2026-12-10, treats the four offer types as optional. The card’s fourth move and the worksheet now allow stopping. Its sources field points to the ledger. No priors, trigger weights, playbooks, member order or scoring coefficients changed.
- **Proof boundary.** The [November 29 description](https://zolotube.com/watch?v=oUmxbNB6BH0) uses valuation language. The older proceeds inference is retired. Launch and portfolio figures remain self-reports. Unresolved outreach prescriptions and AI bundle claims stay in the [archive](skills/hormozi/RESEARCH.md#prior-material-kept-for-verification). The paid-warm-buyer threshold is a desk safeguard.
- **Size.** The skill fell from 807 to 542 words. The pricing prompt grew from 415 to 461 words with the shared voice, authorship and citation instructions. Counting the prompt plus its three named skills with `wc -w`, the pricing pass fell from 2,013 to 1,815 words. These are word counts, not model tokens. The seven short skills gained one neutral challenge each. No route loads the growing ledger.

## Routing acceptance

The [complete before and after diff](research/2026-12-10-route-explain.diff) contains both full CLI captures in one unified diff with all context. The baseline was [96c5022](https://github.com/benschwen/grokbot-dream-team/commit/96c5022bf792e86996aa57a4ac783c61bdb44015). The implementation tested was `bfef1f7`. Each run used an empty, separate data home. The baseline was also reproduced byte for byte from a clean Git archive. SQLite and file storage produced identical post-change explanations.

| Task | Playbook and lead, both runs | Before, in working order | After, in working order |
| --- | --- | --- | --- |
| Nobody answers when leads call | followup · cardone | kennedy → belfort → cardone | kennedy → belfort → cardone |
| Write a short-form video script for a roofing company | short-form · garyvee | garyvee → godin → brunson | garyvee → godin → brunson |
| They say we're too expensive | pricing · hormozi | michalowicz → hormozi → kennedy | michalowicz → hormozi → kennedy |

The diff of mode, lead, order, intents and playbook was empty. Every selected member kept the same pick labels and handoffs. The indexed procedure and card move changed semantic weights. Among selected members, Belfort scored 2.98 → 2.96 on follow-up, Godin 1.43 → 1.45 on short-form and Hormozi 4.54 → 4.52 on pricing. Other candidate scores are in the full diff. The router tests lock the selections without freezing incidental similarity scores.

On Node 26.10.0, `npm test` passed all 60 tests including the original 54. With `DREAM_TEAM_STORE=files`, 53 passed and seven SQLite tests skipped. `member check` passed for 15 members and 24 playbooks. `embed reindex` produced 400 local chunks, down from 401. The default private index was refreshed. The public event file stayed empty. No private history was exported.

### Repeat the comparison

Run from the repo root. The script compares a clean archive of the starting commit with the working tree, with separate temporary homes for learning. Both public event files must be empty to reproduce this cold start.

```sh
set -e
audit="$(mktemp -d)"
mkdir "$audit/original"
git archive 96c5022 | tar -x -C "$audit/original"
capture_routes() (
  cd "$1"
  export DREAM_TEAM_HOME="$audit/$2-home"
  for task in "Nobody answers when leads call" \
    "Write a short-form video script for a roofing company" \
    "They say we're too expensive"
  do
    printf 'node cli.mjs route "%s" --explain\n' "$task"
    node cli.mjs route "$task" --explain
  done
)
capture_routes "$audit/original" before > "$audit/before.txt"
capture_routes "$PWD" after > "$audit/after.txt"
printf 'Route captures in %s\n' "$audit"
diff -U 999 "$audit/before.txt" "$audit/after.txt" || test "$?" = 1
```

Filter each capture with `grep -E '^(mode|lead|order|intents|playbook):'` for the selection comparison. A learned desk can legitimately differ from a cold start.

## Checklist for each remaining member

- [ ] Capture a clean baseline and a representative task the member should win. Identify a nearby job they should defer.
- [ ] Open the existing source leads. Verify speaker, date, context and exact excerpt. Preserve unresolved material as UNVERIFIED. Keep missing facts UNKNOWN. Never insert a fabricated quote or run.
- [ ] Add one useful record at a time. Separate VOICE, POSITION, METHOD and CLAIM. For historical material use the last documented view and distinguish later commentary by others.
- [ ] Distill the first question, default choice, strongest objection, exception, refusal and handoff. Link supported board cues to current records. Without voice evidence use neutral language. Keep the procedure lean and the samples in research.
- [ ] Compare the card, playbook and worksheet with the evidence. Preserve routing settings unless a deliberate, separately tested change is warranted. Keep desk safeguards explicit.
- [ ] For a reversal append the new dated record, mark the old status `SUPERSEDED BY new-slug` and update active references. Append UPDATED or NO UPDATE with sources and scope, then set Last checked to the final run date. The [weekly routine](protocol/MEMBER.md#weekly-check) is manual. No scheduler was installed.
- [ ] Run `npm test`, `node cli.mjs member check` and `node cli.mjs embed reindex`. Compare all three routes. Inspect `brief` and `prompt` for the chosen member, a distinct decision, a truthful outbound identity and no research dump. Review the diff for accidental private data before committing.

### Suggested first questions

These are research prompts for the next pass. Each remains unverified until supported by a record.

| Member | Decision to investigate |
| --- | --- |
| [Torres](skills/torres/RESEARCH.md) | When should a customer story lead to an assumption test? |
| [Dunford](skills/dunford/RESEARCH.md) | When does the status quo outweigh a named competitor? |
| [Chen](skills/chen/RESEARCH.md) | Which cohort difference justifies changing activation? |
| [Goldratt](skills/goldratt/RESEARCH.md) | What distinguishes a local queue from the system constraint? Separate original work from later interpretations. |
| [Michalowicz](skills/michalowicz/RESEARCH.md) | What changes when a profitable job leaves a cash shortfall? |
| [Voss](skills/voss/RESEARCH.md) | When should a negotiator summarize a concern before offering terms? |
| [Lencioni](skills/lencioni/RESEARCH.md) | What distinguishes silence in a meeting from commitment? |
| [Godin](skills/godin/RESEARCH.md) | When should a narrower audience veto reach? |
| [Kennedy](skills/kennedy/RESEARCH.md) | What evidence warrants replacing a working control? |
| [Brunson](skills/brunson/RESEARCH.md) | Which belief must change before the next offer fits? |
| [GaryVee](skills/garyvee/RESEARCH.md) | What makes a format worth repeating beyond view count? |
| [Belfort](skills/belfort/RESEARCH.md) | When does a suitability problem end a sales conversation? Retain the ethics constraints. |
| [Cardone](skills/cardone/RESEARCH.md) | When is a response delay the problem instead of volume? Always honor opt-outs. |
| [Robbins](skills/robbins/RESEARCH.md) | Which observable action would distinguish a commitment from a stated intention? |
