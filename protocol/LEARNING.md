# Learning protocol

## What belongs here

Use observed results for learning. Keep [guest discovery](../research/diary.md) and [dated member evidence](MEMBER.md) outside the private outcome stream. A waitlist registration, a booked job and cash collected measure different things. Define the metric when the test begins.

## Track an expected result

```bash
node cli.mjs track --kind post --platform shorts --task "Write a short-form video" --expect views=1000
node cli.mjs measure <id> --actual views=230
```

Track the item when it ships. Save the ID with the item in the publishing system. Counts and rates use `metric=value` with a nonnegative number and a consistent unit. A measurement at or above the expectation is a win. A result below `--loss-ratio` times the expectation is a loss. The default loss ratio is `0.5`. Between those thresholds, the item stays pending so you can measure it again. Higher values are better by default. Use `--direction lower` for metrics such as acquisition cost. Use `--evaluate-at 2026-12-10T12:00:00Z` to prevent an early measurement from finalizing a result. For lower-is-better metrics, a result at or below target wins and a result above target divided by the loss ratio loses. Retrying the same final measurement returns the recorded result and leaves the outcome count unchanged.

Give a specific note if you know what affected the result. `--members id,id` on `track` or `feedback` attributes the result to the people who owned the work. Record observed results with `feedback` when there is no artifact ID.

```bash
node cli.mjs feedback --loss --task "Write a follow-up email" \
  --expected "same-day replies" --actual "none" --note "The ask took three paragraphs."
node cli.mjs report
```

## Update routing and rules

Each outcome updates task-type records and the stats for every attributed member pair. The router uses those records alongside keyword fit, semantic fit, priors, and lessons. The learned win/loss record decays over time. A missed artifact proposes a rule for its lead. Repeated wins and losses can propose changing a member's task-type prior.

```bash
node cli.mjs rules list
node cli.mjs rules accept <id>
node cli.mjs rules dismiss <id>
node cli.mjs rules auto --threshold 0.8
```

Accepting a proposed prior edit updates its member card and records a generic changelog entry. Lower-scored edits can be reviewed individually. Automatic acceptance defaults to the heuristic score `0.8`, which requires at least four consecutive outcomes. The score is streak / (streak + 1), not a calibrated probability or proof that the selected members caused the outcome. Review context and use comparable baselines or controlled tests where possible; small streaks are vulnerable to noise and selection bias. Start a fresh evidence streak after acceptance. All source changes travel through a PR.

## Replay and export

| Path | Purpose |
| --- | --- |
| `$DREAM_TEAM_HOME/data/desk.db` | Private SQLite history, state, artifact measurements, and indexes |
| `$DREAM_TEAM_HOME/learning/` | Private JSONL and snapshot on the file adapter. Also the import location for older data |
| `learning/events.jsonl` in the repo | Anonymized public outcomes |
| `protocol/doctrine.json` | Routing settings and standing lessons |

Use `node cli.mjs learn rebuild` to replay private history and the public JSONL, without counting your own exported records twice. To migrate a v2 checkout with an existing log, copy its `learning/` contents into the private home before the first SQLite run, then rebuild. Keep the original files until you confirm the outcome count.

`node cli.mjs export --public` writes public JSONL to stdout. It contains hashed event IDs, month-level dates, known member and task-type IDs, and win/loss. Tasks, notes, artifact measurements, revenue, contact details, and URLs stay in private storage. Export to a temporary file before replacing the repo's JSONL so the export can read existing public records.
