#!/bin/sh
set -eu

if [ "$#" -ne 0 ]; then
  printf '%s\n' "Usage: npm run learn:daily" >&2
  exit 1
fi

repo=$(git rev-parse --show-toplevel)
node --input-type=module - "$repo" <<'CHECK_PATH'
import { realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

const [, , repo] = process.argv;
const home = process.env.DREAM_TEAM_HOME || join(homedir(), ".dream-team");
if (!isAbsolute(home)) {
  console.error("Use an absolute path for DREAM_TEAM_HOME during the daily pass.");
  process.exit(1);
}
// Resolve symlinks even when the final private directory has not yet been created.
function canonical(path) {
  let current = resolve(path);
  const missing = [];
  for (;;) {
    try { return join(realpathSync(current), ...missing.reverse()); }
    catch (error) {
      if (error.code !== "ENOENT") throw error;
      const parent = dirname(current);
      if (parent === current) throw error;
      missing.push(basename(current));
      current = parent;
    }
  }
}
const location = relative(canonical(repo), canonical(home));
if (!location || (!location.startsWith(`..${sep}`) && location !== ".." && !isAbsolute(location))) {
  console.error("Point DREAM_TEAM_HOME at a private directory outside the checkout.");
  process.exit(1);
}
CHECK_PATH

branch="learning/$(date -u +%Y-%m-%d-%H%M%S)-$$"
git -C "$repo" fetch origin main
scratch=$(mktemp -d)
worktree="$scratch/review"
git -C "$repo" worktree add --detach "$worktree" origin/main
cleanup() {
  result=$?
  trap - EXIT
  if [ "$result" -eq 0 ]; then
    git -C "$repo" worktree remove "$worktree"
    rmdir "$scratch"
  else
    printf 'Daily pass stopped. Worktree retained at %s\n' "$worktree" >&2
  fi
  exit "$result"
}
trap cleanup EXIT
cd "$worktree"

if ! node cli.mjs trends scan; then
  printf '%s\n' "Trend scan failed. Existing signals remain available." >&2
fi
node cli.mjs learn rebuild >/dev/null
node cli.mjs rules auto
node cli.mjs export --public > "$scratch/public.jsonl"
mv "$scratch/public.jsonl" learning/events.jsonl

if [ -z "$(git status --porcelain)" ]; then
  printf '%s\n' "No public learning changes to publish."
  exit 0
fi

git add -- learning/events.jsonl ':(glob)skills/*/member.json'
if [ -f CHANGELOG.md ]; then git add -- CHANGELOG.md; fi
git diff --cached --check
node cli.mjs member check
npm test
git commit -m "Update anonymized desk learning"
git -c 'credential.helper=!gh auth git-credential' push origin "HEAD:refs/heads/$branch"
pr=$(gh pr create --base main --head "$branch" --title "Update anonymized desk learning" --body-file - <<'PR_BODY'
Publishes anonymized outcome records and any high-confidence member prior changes. The local test suite and member catalog check passed.
PR_BODY
)
gh pr merge "$pr" --squash --match-head-commit "$(git rev-parse HEAD)"
printf '%s\n' "$pr"
