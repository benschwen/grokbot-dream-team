# Member migration and research checks

For the current roster see the [generated catalog](README.md). New additions use [the member contract](protocol/MEMBER.md), [guest review](research/diary.md) and [pre-merge documentation checks](CONTRIBUTING.md#documentation-before-merging). The following counts, route captures and test results describe historical checkpoints.

## Original pilot and rollout

Checked 2026-12-10. The [member contract](protocol/MEMBER.md) defines the file format and the weekly routine. [Hormozi’s skill](skills/hormozi/SKILL.md) and [evidence ledger](skills/hormozi/RESEARCH.md) are the worked example. All 15 members now have dated evidence and a compact board section. See the [rollout](#rollout-to-the-other-14-members) and [routing diff](research/2026-12-10-member-rollout.diff).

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

## Pilot routing acceptance

The [complete before and after diff](research/2026-12-10-route-explain.diff) contains both full CLI captures in one unified diff with all context. The baseline was [96c5022](https://github.com/benschwen/grokbot-dream-team/commit/96c5022bf792e86996aa57a4ac783c61bdb44015). The implementation tested was `bfef1f7`. Each run used an empty, separate data home. The baseline was also reproduced byte for byte from a clean Git archive. SQLite and file storage produced identical post-change explanations.

| Task | Playbook and lead, both runs | Before, in working order | After, in working order |
| --- | --- | --- | --- |
| Nobody answers when leads call | followup · cardone | kennedy → belfort → cardone | kennedy → belfort → cardone |
| Write a short-form video script for a roofing company | short-form · garyvee | garyvee → godin → brunson | garyvee → godin → brunson |
| They say we're too expensive | pricing · hormozi | michalowicz → hormozi → kennedy | michalowicz → hormozi → kennedy |

The diff of mode, lead, order, intents and playbook was empty. Every selected member kept the same pick labels and handoffs. The indexed procedure and card move changed semantic weights. Among selected members, Belfort scored 2.98 → 2.96 on follow-up, Godin 1.43 → 1.45 on short-form and Hormozi 4.54 → 4.52 on pricing. Other candidate scores are in the full diff. The router tests lock the selections without freezing incidental similarity scores.

On Node 26.10.0, `npm test` passed all 60 tests including the original 54. With `DREAM_TEAM_STORE=files`, 53 passed and seven SQLite tests skipped. `member check` passed for 15 members and 24 playbooks. `embed reindex` produced 400 local chunks, down from 401. The default private index was refreshed. The public event file stayed empty. No private history was exported.

## Rollout to the other 14 members

On 2026-12-10 the [pilot](https://github.com/benschwen/grokbot-dream-team/commit/22e80f0) went to main first. The [first seven](https://github.com/benschwen/grokbot-dream-team/compare/22e80f0...f1cc8e5) replaced the stubs. The [next seven](https://github.com/benschwen/grokbot-dream-team/compare/f1cc8e5...84b3aad) replaced the longer legacy procedures. Each member has a separate commit and a real dated check. The 85 new records across 46 distinct evidence URLs comprise 28 voice samples, 22 positions, 33 methods and two contextual claims. With Hormozi the desk has 103 records.

Each linked ledger includes source dates, short excerpts, interpretations and limits. CURRENT means active evidence within the stated scope. A recent publication of an old talk is dated by its release and labeled as a replay. A transcript provider’s upload date does not establish when a speaker took a position. Undated institutional guidance supports a method only. No reversal was inferred from the migration. Unsupported older wording remains in the archive or its pinned Git snapshots.

| Member and ledger | Records | Decision the desk now tests |
| --- | ---: | --- |
| [Torres](skills/torres/RESEARCH.md#evidence) | 5 | Recover a specific customer episode. Test a risky assumption across competing solutions and review AI synthesis against the interview. |
| [Dunford](skills/dunford/RESEARCH.md#evidence) | 5 | Work from the buyer’s real shortlist, including the status quo. Choose a category after explaining the consequence of a difference. |
| [Chen](skills/chen/RESEARCH.md#evidence) | 6 | Compare cohorts on the product’s natural cycle. Check for diverging use and revenue before diagnosing churn. |
| [Goldratt](skills/goldratt/RESEARCH.md#evidence) | 6 | Test whether a local improvement changes system throughput. His voice and position are historical. Later institutional steps are labeled separately. No contemporary personal view is inferred. |
| [Michalowicz](skills/michalowicz/RESEARCH.md#evidence) | 6 | Trace revenue and costs to a job, then check when cash actually arrives and obligations fall due. |
| [Voss](skills/voss/RESEARCH.md#evidence) | 6 | Let the other side correct a summary. Rehearse a boundary and test a trade before conceding price. |
| [Lencioni](skills/lencioni/RESEARCH.md#evidence) | 6 | Surface dissent before recording a decision. Establish what peers agreed to challenge and when to provide help. |
| [Godin](skills/godin/RESEARCH.md#evidence) | 6 | Check viability, voluntary sharing and actual permission. Keep the human owner responsible for AI-assisted choices. |
| [Vaynerchuk](skills/garyvee/RESEARCH.md#evidence) | 6 | Test a specific opening against unpaid performance and qualified replies. Recheck a platform bet before funding it. |
| [Robbins](skills/robbins/RESEARCH.md#evidence) | 6 | Separate a missing resource from hesitation. Turn an accepted commitment into an observable start and a return time. |
| [Cardone](skills/cardone/RESEARCH.md#evidence) | 6 | Assign first response and locate the missed transition. Use observed rates and permission instead of a fixed sequence. |
| [Kennedy](skills/kennedy/RESEARCH.md#evidence) | 7 | Test market, response instruction and cost per sale. A [2026-12-04 listing](https://podimo.com/en/shows/dan-kennedys-magnetic-marketing-podcast-2/episode/30a7690d-81d4-5a38-a6d3-150a8f362c9b) did not verify a new personal stance. That remains UNKNOWN. |
| [Belfort](skills/belfort/RESEARCH.md#evidence) | 7 | Follow the buyer’s answer and qualify fit. The [court record](skills/belfort/RESEARCH.md#record) informs the ethics warning only. Refusal ends outreach. |
| [Brunson](skills/brunson/RESEARCH.md#evidence) | 7 | Build around the main transaction. Test the customer’s alternative and add a rung only for a real next problem. |

### Changes outside the ledgers

- The cards point to the local ledger. Some operating moves, principles and job descriptions changed to remove unsupported promises, pressure and arbitrary targets. The same fixes reached the worksheets and nine playbooks because the prompt uses playbook steps directly. The first three seconds remain a concrete script exercise, with retention to test. The desk makes no universal claim about that duration.
- The [offline prompt](entry/SYSTEM.md) now lists all 15 members in pipeline order. [Rule 4](protocol/ETHICS.md) links the court source. The router’s sales warning points to that boundary. Selection logic, member priors, signals, handoffs, playbook eligibility and scoring are unchanged.
- A [cohort regression test](engine/research.test.mjs) checks the 15 migrated board sections against the active records. New scaffolds can still start empty. [Sales tests](engine/brain.test.mjs) check the stop rule in both prompts and worksheets. Ledger changes still stay outside retrieval.

### Routing and load after rollout

The [full rollout diff](research/2026-12-10-member-rollout.diff) compares `22e80f0` with [`accf0db`](https://github.com/benschwen/grokbot-dream-team/commit/accf0db). Each side reconstructs the complete 89-line CLI capture. The pilot capture matched a fresh archive byte for byte. Every individual member change, the seven-member checkpoint and the final build kept the same mode, lead, order, intents and playbook. Pick labels and handoffs also matched at both checkpoints. Semantic scores, matched text, some descriptions and the sales warning changed. SQLite and file storage produced identical final explanations.

| Task | Lead and playbook throughout | Before → after in working order | Prompt words | Prompt plus selected skills |
| --- | --- | --- | ---: | ---: |
| Nobody answers when leads call | cardone · followup | kennedy, belfort, cardone → same | 591 → 587 | 2,598 → 1,555 |
| Write a short-form video script for a roofing company | garyvee · short-form | garyvee, godin, brunson → same | 503 → 511 | 2,552 → 1,461 |
| They say we're too expensive | hormozi · pricing | michalowicz, hormozi, kennedy → same | 461 → 460 | 1,815 → 1,629 |

Counts use `wc -w` on `prompt` and the files named by its `Open only` line. The seven former stubs gained procedures, so a route that previously opened a stub can grow. The local semantic index fell from 400 to 370 chunks. No route includes the evidence ledger. The separate `brief` and `prompt` checks used a representative task led by each of the 15 members.

On Node 26.10.0 all 62 tests passed. The file adapter passed 55 with seven SQLite skips. One intermediate run timed out in the private-home subprocess test. It passed in isolation and in the complete reruns without any timeout or test changes. `member check` passed for 15 members and 24 playbooks. `embed reindex` succeeded in isolated and default private storage. The public event file remained empty. No live outcomes or private learning were exported.

## Repeat the comparison

Run from the repo root. The script compares the rollout baseline with the working tree, using separate temporary homes for learning. For the original pilot comparison use baseline `96c5022` and run against the pilot checkout. Both public event files must be empty to reproduce this cold start.

```sh
set -e
audit="$(mktemp -d)"
mkdir "$audit/original"
git archive 22e80f0 | tar -x -C "$audit/original"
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

## Checklist for a new member or another review

- [ ] Capture a clean baseline and a representative task the member should win. Identify a nearby job they should defer.
- [ ] Open the existing source leads. Verify speaker, date, context and exact excerpt. Preserve unresolved material as UNVERIFIED. Keep missing facts UNKNOWN. Never insert a fabricated quote or run.
- [ ] Add one useful record at a time. Separate VOICE, POSITION, METHOD and CLAIM. For historical material use the last documented view and distinguish later commentary by others.
- [ ] Distill the first question, default choice, strongest objection, exception, refusal and handoff. Link supported board cues to current records. Without voice evidence use neutral language. Keep the procedure lean and the samples in research.
- [ ] Compare the card, playbook and worksheet with the evidence. Preserve routing settings unless a deliberate, separately tested change is warranted. Keep desk safeguards explicit.
- [ ] For a reversal append the new dated record, mark the old status `SUPERSEDED BY new-slug` and update active references. Append UPDATED or NO UPDATE with sources and scope, then set Last checked to the final run date. The [weekly routine](protocol/MEMBER.md#weekly-check) is manual. No scheduler was installed.
- [ ] Run `npm test`, `node cli.mjs member check` and `node cli.mjs embed reindex`. Compare all three routes. Inspect `brief` and `prompt` for the chosen member, a distinct decision, a truthful outbound identity and no research dump. Review the diff for accidental private data before committing.

For the next weekly pass, start with the last log row and the decision in the rollout table. In particular, seek a dated first-person source before treating a new Kennedy view as established. Keep Goldratt’s historical record distinct from later institutional commentary.
