#!/bin/sh
set -eu

if [ "$#" -ne 0 ]; then
  printf '%s\n' "Usage: npm run learn:daily" >&2
  exit 1
fi

repo=$(git rev-parse --show-toplevel)
case "${DREAM_TEAM_HOME:-}" in
  "") ;;
  /*)
    if [ "$DREAM_TEAM_HOME" = "$repo" ]; then
      printf '%s\n' "Point DREAM_TEAM_HOME at a private directory outside the checkout." >&2
      exit 1
    fi
    ;;
  *)
    printf '%s\n' "Use an absolute path for DREAM_TEAM_HOME during the daily pass." >&2
    exit 1
    ;;
esac

branch="learning/$(date -u +%Y-%m-%d)"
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
git commit -m "Update anonymized desk learning for ${branch#learning/}"
git -c 'credential.helper=!gh auth git-credential' push origin "HEAD:refs/heads/$branch"
pr=$(gh pr create --base main --head "$branch" --title "Update anonymized desk learning" --body-file - <<'PR_BODY'
Publishes anonymized outcome records and any high-confidence member prior changes. The local test suite and member catalog check passed.
PR_BODY
)
gh pr merge "$pr" --squash --match-head-commit "$(git rev-parse HEAD)"
printf '%s\n' "$pr"
