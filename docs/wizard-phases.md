# Wizard Phases

The Dwelly Vibe Starter wizard is a 7-phase state machine driven by the `dwelly-wizard` skill (auto-invoked every conversation). State lives in `.dwelly/state.yml` (committed). Subagents handle the actual work per phase.

## Phase table

| #   | Phase         | Subagent                      | Entry condition                                    | Exit gate                                                                                                   |
| --- | ------------- | ----------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | Bootstrap     | `dwelly-bootstrap`            | `state.yml` missing or `bootstrap.*` not all `ok`. | All tool checks `ok`: Docker Desktop, Claude Code, `gh`, `gcloud`, `git`, Node 24.                          |
| 2   | Configure     | `dwelly-configurator`         | Phase 1 done.                                      | `configure.smoke_test_passed: true`. Local `docker compose up`, `/healthz`, `/agencies` route returns rows. |
| 3   | Describe-task | `dwelly-architect`            | Phase 2 done.                                      | `current_task.design_approved: true`. Plan saved to `.dwelly/tasks/<id>.md`.                                |
| 4   | Build         | `dwelly-builder`              | Phase 3 done.                                      | `current_task.build_complete: true`. New tests green; branch `feature/<task-id>` exists.                    |
| 5   | Verify        | `dwelly-reviewer`             | Phase 4 done.                                      | `current_task.review_passed: true`. All gates green.                                                        |
| 6   | Deploy        | `dwelly-deployer`             | Phase 5 done.                                      | `current_task.deployed_at` set; prod URL responds; Playwright smoke green.                                  |
| 7   | Iterate       | `dwelly-wizard` (no dispatch) | Phase 6 done.                                      | Archive `current_task` → `history`, reset, set `phase: describe-task`.                                      |

## state.yml schema (canonical)

See `.dwelly/state-schema.json` for the JSON-schema. Key fields:

- `version: 1` — schema version.
- `phase` — current phase enum.
- `bootstrap.<tool>` — `ok | missing | error | unknown` per tool.
- `configure.gcp_project_id`, `configure.region`, `configure.bigquery.dataset`, `configure.dwelly_api.{base_url,scopes,token_secret_ref}`, `configure.smoke_test_passed`.
- `current_task.{id,title,description,branch,design_approved,build_complete,review_passed,deployed_at}`.
- `history[]` — completed tasks.
- `deploy.{service_name,service_url,last_revision,last_deployed_at}`.
- `invariants` — coverage_min (80), no_secrets_in_repo (true), all_tests_pass (true).

## Wizard skill behavior

`dwelly-wizard` runs on every user message:

1. Read `.dwelly/state.yml`. Create from template if missing.
2. Validate against `state-schema.json` via `ajv-cli`.
3. Reconcile via `node scripts/hooks/stop-state-sync.mjs`. If drift, demote phase to highest matching reality.
4. Dispatch the matching subagent via Agent tool.
5. After return, re-read state.yml and tell the user the next step.

If the user tries to skip a phase ("deploy now" while in Build), the wizard refuses and explains.

## Resume

If the wizard seems lost, type `/dwelly-resume`. It re-reads state, reconciles drift, dispatches the right subagent.
