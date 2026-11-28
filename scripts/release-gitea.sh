#!/usr/bin/env bash
# Create the Gitea release for a tag, with the notes that commitizen makes from CHANGELOG.md.
# Usage: scripts/release-gitea.sh [vX.Y.Z]   (default: the latest tag)
# GitHub releases are made by the "release" job in .github/workflows/publish.yml.
set -euo pipefail
cd "$(dirname "$0")/.."
TAG="${1:-$(git describe --tags --abbrev=0)}"
NOTES="$(uvx --from commitizen cz changelog "$TAG" --dry-run | tail -n +2)"
[ -n "$NOTES" ] || { echo "no notes for $TAG" >&2; exit 1; }
TOKEN="${GITEA_TOKEN:-$(bash "$HOME/.claude/skills/bitwarden/scripts/bw_exec.sh" get password "Gitea git.oriolrius.cat API Token")}"
jq -n --arg t "$TAG" --arg b "$NOTES" '{tag_name:$t,name:$t,body:$b}' |
  curl -sf -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    --data @- https://git.oriolrius.cat/api/v1/repos/oriolrius/brawlifics/releases | jq -r .html_url
