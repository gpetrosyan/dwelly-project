Run a Dwelly-specific security review on uncommitted changes, then delegate to the built-in security-review skill.

## Pre-checks (Dwelly-specific)

1. `npm run secrets:check` — leak detection in `dist/client/`.
2. `gitleaks detect --redact --source .` — full repo secret scan.
3. `grep -rn "process.env.DWELLY_API\|process.env.BIGQUERY\|process.env.DATABASE_URL" src/client/ || echo "OK: no server env in client"` — fail if non-empty.
4. `grep -rn "console.log.*token\|console.log.*secret" src/ && echo "FAIL" || echo "OK"` — no obvious secret-logging.

## Then

Invoke the built-in `/security-review` skill on the diff. Combine results into one report.

Block the user from progressing past Phase 5 if any check fails.
