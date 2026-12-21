#!/usr/bin/env bash
# Copies the profile README and its cards to the GitLab profile project.
# Run from the repository root after the cards are generated.
#   GITLAB_TOKEN  token with write_repository (skip quietly when empty)
#   GITLAB_URL    target repository (default: the Masykster profile project)
# The token is sent as an Authorization header for this process only: it is never put in a URL or
# written to .git/config. Pushes are ordinary fast-forwards, never forced.
set -euo pipefail

GITLAB_URL="${GITLAB_URL:-https://gitlab.com/Masykster/Masykster.git}"

if [ -z "${GITLAB_TOKEN:-}" ]; then
  echo "::notice::GITLAB_TOKEN is not set; skipping the GitLab mirror."
  exit 0
fi

src="$(pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

auth="$(printf 'oauth2:%s' "$GITLAB_TOKEN" | base64 | tr -d '\n')"
echo "::add-mask::$auth"
g() { git -c "http.extraheader=Authorization: Basic $auth" "$@"; }

g clone --quiet --depth 1 "$GITLAB_URL" "$work/repo"
cd "$work/repo"

# Replace, not merge: a card that no longer exists on GitHub disappears here too.
rm -rf README.md profile/dist/cards
mkdir -p profile/dist
cp "$src/README.md" README.md
cp -r "$src/profile/dist/cards" profile/dist/cards

git add -A
if git diff --cached --quiet; then
  echo "No changes."
  exit 0
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit --quiet -m "chore: mirror from GitHub" -m "Source commit: ${GITHUB_SHA:-local}"

for i in 1 2 3; do
  g push --quiet origin HEAD && { echo "Mirrored."; exit 0; }
  echo "Push failed, rebasing (attempt $i)..."
  g pull --rebase --quiet origin "$(git rev-parse --abbrev-ref HEAD)" || true
done
g push --quiet origin HEAD
echo "Mirrored."
