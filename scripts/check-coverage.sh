#!/usr/bin/env bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
BOLD='\033[1m'
RESET='\033[0m'

THRESHOLD="${THRESHOLD:-80}"
SUMMARY="coverage/coverage-summary.json"

if [[ ! -f "$SUMMARY" ]]; then
  echo "coverage-summary.json not found. Run 'npm run test:coverage' first." >&2
  exit 1
fi

statements=$(node -e "const s=require('./$SUMMARY').total.statements.pct; process.stdout.write(String(s));")

if awk -v c="$statements" -v t="$THRESHOLD" 'BEGIN { exit (c+0 < t+0) ? 1 : 0 }'; then
  printf "${GREEN}PASS${RESET}: statements ${BOLD}%s%%${RESET} >= %s%%\n" "$statements" "$THRESHOLD"
  exit 0
else
  printf "${RED}FAIL${RESET}: statements %s%% < threshold %s%%\n" "$statements" "$THRESHOLD" >&2
  exit 1
fi
