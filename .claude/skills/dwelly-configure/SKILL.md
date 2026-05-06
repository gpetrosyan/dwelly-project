---
name: dwelly-configure
description: Use during Phase 2 (Configure) — collects GCP project, region, BigQuery dataset, Dwelly API URL/token, and runs the GCP bootstrap script + first smoke test.
---

# Dwelly Configure

Non-technical user. Ask one question at a time. Save every answer to `.env` AND `.dwelly/state.yml.configure.*`.

## Conversation script

1. "What's your Google Cloud project ID? (e.g., `dwelly-crm-data`)" → write to `.env` `PROJECT_ID=…` and `state.configure.gcp_project_id`.
2. "Which region? Default is `europe-west1` (Belgium). Press Enter for default." → `REGION=…`.
3. "What's the BigQuery dataset name?" → `BIGQUERY_DATASET=…`. Verify via `bq ls --project_id=$PROJECT_ID $DATASET`. If 403/404, walk the user through granting `BigQuery Data Viewer`.
4. "What's the Dwelly API base URL?" → `DWELLY_API_BASE_URL=…`.
5. "Paste the Dwelly API token. It will go straight into Google Secret Manager — never written to the repo." Read with `read -rs`. Pipe to `gcloud secrets versions add dwelly-api-token`.
6. Run `bash scripts/setup-gcp.sh` (it's idempotent). Watch for errors.
7. Run `docker compose -f docker-compose.dev.yml up -d`.
8. Wait for healthy: `until curl -fsS localhost:8080/healthz; do sleep 2; done`.
9. Smoke-test the demo route deterministically:

   ```bash
   curl -fsS http://localhost:8080/trpc/agencies.list \
     | node -e 'const j=JSON.parse(require("fs").readFileSync(0)); if (!Array.isArray(j?.result?.data)) { process.exit(1); } console.log("rows:", j.result.data.length);'
   ```

   Exit code 0 + non-zero row count = pass. On non-zero exit: surface the actual response body and the BigQuery error to the user; do NOT advance the phase. After the curl passes, optionally invite the user to open `http://localhost:8080/agencies` in a browser to eyeball the rendered table — but the gate is the curl, not the user's reply.

10. Set `state.configure.smoke_test_passed: true` and `phase: describe-task`.

## On any step failure

Show the error; explain in plain language; propose 2-3 fixes; let user choose; retry. Do not advance until smoke passes.
