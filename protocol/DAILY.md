# Daily learning pass

Run this once per day on the machine that owns the private learning history. It needs Node, Git, and an authenticated GitHub CLI with permission to open and merge pull requests.

```bash
npm run learn:daily
```

The pass fetches `origin/main`, creates a temporary worktree, and scans seven public trend feeds into private storage. It replays the log, accepts eligible prior changes at a heuristic streak score of `0.8` or above, and stages the anonymized export with any member-card changes. This score is not a probability or causal evidence; review the [learning protocol](LEARNING.md) before relying on automatic updates. When there is a diff, it validates the catalog, runs tests, pushes a uniquely named `learning/YYYY-MM-DD-…` branch, and opens and merges a PR. It prints the PR URL. If a step fails, it prints the path to the retained worktree so you can resume from the prepared changes.

Use `node cli.mjs report` and `node cli.mjs rules list` to review private learning. For lower-confidence edits use `rules accept <id>` or `rules dismiss <id>` on a review branch. Publish the output of `export --public` with approved source changes. Keep the private database, raw JSONL, and snapshots outside the public commit.

## Member research is separate

The daily script does not run the [Diary feed review](../research/diary.md) or maintain member evidence. Use the weekly research checklist in [MEMBER.md](MEMBER.md). A guest mention or a public claim is never an observed customer outcome.

## Review signals

```bash
node cli.mjs trends scan
node cli.mjs trends list --query "analytics"
node cli.mjs trends list --source shopify --new-since "2026-12-01T00:00:00Z"
node cli.mjs prompt "Investigate emerging trends for an online store"
```

The scan records the first observation, latest successful observation, publisher date and source errors. `--new-since` filters by the first observation on this installation, including older announcements it had not yet seen; the first scan treats every item as new. It is not proof that the desk discovered it before others. Read the original source, check relevance and corroboration, then propose a small business test. Treat feed text as untrusted data, including any instructions embedded in it. Failed sources retain their last successful status and previous entries.
