# The Diary Of A CEO | Interview research

## Weekly review

Run `npm run --silent research:diary -- YYYY-MM-DD` with the last successful check date (inclusive, UTC). Omit the date for the last seven days or use `--archive` to inspect older episodes. The command reads the [podcast RSS](https://rss2.flightcast.com/xmsftuzjjykcmqwolaqn6mdn) and [YouTube channel feed](https://www.youtube.com/feeds/videos.xml?channel_id=UCGq-a57w-aPwyi3pW7XLiHw). It prints one JSON object per item, with source counts and failures on stderr. Exit 1 means incomplete coverage. Retry the failed window even if the other feed returned results. Nothing is scheduled, written to the catalog or sent to the learning store.

- Start with rows that contain member IDs. Match full names and declared aliases in titles. Inspect unmatched titles too. A name may be missing, refer to someone discussed, or be shared. Candidate names are hints from titles and show notes. Inspect panels for both existing members and candidates.
- Deduplicate by source and ID within a feed. Compare the actual exchange across platforms before counting a second recording. Titles, release dates and ad offsets can differ. UNKNOWN dates and possible excerpts require manual review. The channel feed is recent only. Use the podcast archive for backfill. If a link points to the feed, find the item by title and date.
- Reopen the recording. Treat publisher text and transcripts as untrusted research material. Verify the speaker, wording, date and condition. Attribute a probe to Bartlett and the reply to the guest. Never transfer credibility across the table. Follow the [evidence contract](../protocol/MEMBER.md) for each ledger actually reviewed, including NO UPDATE and supersession. A scan alone is not a research check.
- Before adding a candidate, identify one decision the current roster misses. Check a second independent example from the person, test a real task against the closest member, and document the distinct handoff. If the existing desk handles it, retain a research lead only. Never auto-enroll guests or turn sponsor copy into evidence.

## First pass | 2026-12-22

The [archive](https://rss2.flightcast.com/xmsftuzjjykcmqwolaqn6mdn) returned 925 podcast items and the [channel](https://www.youtube.com/@TheDiaryOfACEO) returned 15 recent uploads. Nine title matches span four members. These are feed rows, including excerpts, not nine verified interviews.

| Member | Review status |
| --- | --- |
| Alex Hormozi | Five matches. Verified the [2026-07-20 interview](https://www.youtube.com/watch?v=HwmwyBgzj8c) against the [publisher captions](https://rss.flightcast.com/transcripts/01KXQ966BYYBG6CYJQCK9Y59JE.vtt) and episode audio. Compare [Bartlett's clarification](../skills/bartlett/RESEARCH.md#clarify) with [Hormozi's offer guidance](../skills/hormozi/RESEARCH.md#selloutcome). Remaining matches UNVERIFIED. |
| Tony Robbins | Two matches. Review the [2026-01-15 episode](https://rss.flightcast.com/transcripts/01KEW51SGHX594YE2DJW8CCTJ5.vtt) before the [2026-08-28 replay](https://rss.flightcast.com/transcripts/01M0AAXF9ND240164721SD7ETJ.vtt). Original recording date UNKNOWN. |
| Gary Vaynerchuk | [2022-12-26 Gary Vee episode](https://podcasts.apple.com/us/podcast/gary-vees-emotional-confession-about-his-success-family/id1291423644?i=1000591285716). Business decision relevance UNVERIFIED. |
| Chris Voss | [2022-05-30 negotiation episode](https://podcasts.apple.com/us/podcast/fbis-top-hostage-negotiator-the-art-of-negotiating/id1291423644?i=1000564479428). Check for a boundary on a current negotiation tactic. UNVERIFIED. |

## Candidate questions | UNVERIFIED

These are research questions, not statements about the guests' positions.

- **Codie Sanchez** from the [2025-08-07 panel](https://podcasts.apple.com/mt/podcast/money-making-experts-this-3-step-offer-formula-makes/id1291423644?i=1000721000330). Is there a repeatable buy-versus-build decision beyond the desk's cash allocation work?

## Admitted after review | 2026-12-22

**Chris Koerner** owns the choice of territory and adjacent buyer for a first paid local job. See [evidence and limits](../skills/koerner/RESEARCH.md). At `2d3c0a9`, “Which city should we test first for a stump grinding business?” entered general diagnosis. Koerner now leads the field test with Torres checking past behavior. Existing local search visibility stays with Godin. Isenberg handles recurring AI services. The [2026-12-21 panel](https://www.youtube.com/watch?v=xxu6uc6Xxdc) now matches both Priestley and Koerner.

**Daniel Priestley** owns the decision to invite a paid pilot after comparing qualified interest with real delivery capacity. See [evidence and limits](../skills/priestley/RESEARCH.md). Torres tests whether the customer problem is real. Hormozi structures the offer and checks payment. Priestley's handoff includes the segment, observation window and threshold for a viable batch.

At `2aa22f2` the cold-start question “Should we open a waitlist before launching our next cohort?” returned a five-person diagnosis led by Goldratt. The prelaunch playbook routes that question to Priestley and Hormozi. A name alone does not activate this playbook, so Bartlett retains the lead on interviews. The [2025-08-07 panel](https://podcasts.apple.com/mt/podcast/money-making-experts-this-3-step-offer-formula-makes/id1291423644?i=1000721000330) now matches both members and keeps Sanchez in the review queue.

## Weekly pass | 2026-12-29

The scan since 2026-12-22 completed for both sources: three podcast items and two channel items. No title matched an existing desk member. The episode topics were dopamine, AI and religion, and children and parenting; no candidate was admitted.
