#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
GUARDRAILS_REMOTE="${1:-https://github.com/Vibecoding-team/dwelly-vibe-starter.git}"
GUARDRAILS_REF="${GUARDRAILS_REF:-main}"

TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

echo "Fetching template (${GUARDRAILS_REMOTE}@${GUARDRAILS_REF})..."
git clone --depth 1 --branch "$GUARDRAILS_REF" "$GUARDRAILS_REMOTE" "$TMPDIR/template" 2>&1 | tail -1
TEMPLATE="$TMPDIR/template"

sync_dir() {
  local rel="$1"
  if [[ -d "$TEMPLATE/$rel" ]]; then
    echo "Syncing $rel/..."
    rsync -a --out-format="  %n" --delete-after "$TEMPLATE/$rel/" "$REPO_ROOT/$rel/"
  fi
}

sync_dir ".claude"
sync_dir ".husky"
sync_dir ".github/workflows"
sync_dir "scripts"

echo ""
echo "Skipped (project-owned): src/, .dwelly/, package.json, README.md, CLAUDE.md, DEPLOY.md, docs/."
echo ""
echo "Done. Review with: git diff"
