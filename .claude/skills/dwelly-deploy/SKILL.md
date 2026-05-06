---
name: dwelly-deploy
description: Use during Phase 6 (Deploy) — pushes to main, watches Cloud Build, runs Playwright smoke against the new revision, rolls back on failure.
---

# Dwelly Deploy

## Sequence

1. **Verify Phase 5 passed.** Read `state.current_task.review_passed`. If false: refuse, route back to verify.
2. **Open PR.** `gh pr create --base main --head <branch> --fill`. Wait for `gh pr checks --watch` (CI must pass).
3. **Merge.** `gh pr merge --merge --delete-branch`.
4. **Watch Cloud Build.** Poll `gcloud builds list --ongoing --filter="trigger.name=dwelly-vibe-deploy" --limit=1` every 10s until `--ongoing` returns no rows. Then read final status:

   ```bash
   build_id=$(gcloud builds list --filter="trigger.name=dwelly-vibe-deploy" --limit=1 --format='value(id)')
   final=$(gcloud builds describe "$build_id" --format='value(status)')
   [[ "$final" == "SUCCESS" ]] && echo PASS || echo "FAIL: $final"
   ```

   Step 4 passes iff the final echo is `PASS`. Otherwise jump to step 5.

5. **On Cloud Build failure**: read logs via `gcloud builds log <BUILD_ID>`, summarize for user, ask whether to revert the merge commit on `main`. <!-- soft-probe-ok: revert decision requires user judgment about whether the failure is recoverable forward or needs a rollback; the agent must not auto-revert -->
6. **On success**: get new revision name + URL. Run `BASE_URL=$URL bash scripts/smoke-test.sh`.
7. **On smoke failure**: rollback. `gcloud run services update-traffic dwelly-vibe-app --to-revisions=<previous>=100 --region=$REGION`. Tell the user. Ask whether to revert the merge. <!-- soft-probe-ok: same as step 5 — user owns the merge-revert decision -->
8. **On smoke pass**: update `state.deploy.last_revision`, `last_deployed_at`, `current_task.deployed_at`. Archive `current_task` into `history`. Set `phase: iterate` (next user message returns to describe-task).

## Roles + secrets

The Cloud Run service account already has `bigquery.jobUser`, `bigquery.dataViewer`, `secretmanager.secretAccessor`, `cloudsql.client` (granted by `setup-gcp.sh`). Do not re-grant.
