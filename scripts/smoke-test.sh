#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:?BASE_URL required}"
echo "Smoke target: ${BASE_URL}"

# 1) /healthz must return ok:true
if curl -fsS "${BASE_URL}/healthz" | grep -q '"ok":true'; then
  echo "PASS: /healthz"
else
  echo "FAIL: /healthz" >&2
  exit 1
fi

# 2) Playwright (optional — only if installed)
if command -v npx >/dev/null 2>&1; then
  if BASE_URL="${BASE_URL}" npx playwright test --reporter=line; then
    echo "PASS: playwright"
  else
    echo "FAIL: playwright" >&2
    exit 1
  fi
fi
