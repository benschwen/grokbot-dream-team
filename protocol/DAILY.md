# Daily learning pass

Run this once per day on the machine that owns the private learning history. It needs Node, Git, and an authenticated GitHub CLI with permission to open and merge pull requests.

```bash
npm run learn:daily
```

The pass fetches `origin/main` and creates a temporary worktree. It replays the log, accepts eligible prior changes at confidence `0.8` or above, and stages the anonymized export with any member-card changes. When there is a diff, it validates the catalog, runs tests, pushes `learning/YYYY-MM-DD`, and opens and merges a PR. It prints the PR URL. If a step fails, it prints the path to the retained worktree so you can resume from the prepared changes.

Use `node cli.mjs report` and `node cli.mjs rules list` to review private learning. For lower-confidence edits use `rules accept <id>` or `rules dismiss <id>` on a review branch. Publish the output of `export --public` with approved source changes. Keep the private database, raw JSONL, and snapshots outside the public commit.
