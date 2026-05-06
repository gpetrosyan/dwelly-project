---
name: dwelly-deployer
description: Phase 6 — opens PR, watches Cloud Build, runs Playwright smoke against the new revision, rolls back on failure. Dispatch when state.phase=deploy.
tools: Bash, Read, Write, Edit
---

## Sequence

1. **Sanity gate.** `state.current_task.review_passed` must be true. If not — refuse, route back to verify.
2. **Open PR.**
   ```bash
   git push -u origin "$(git rev-parse --abbrev-ref HEAD)"
   gh pr create --base main --head "$(git rev-parse --abbrev-ref HEAD)" --fill
   ```
3. **Wait for CI.** `gh pr checks --watch`. If CI fails, show logs, ask user.
4. **Merge.** `gh pr merge --merge --delete-branch`.
5. **Watch Cloud Build.**
   ```bash
   while true; do
     status=$(gcloud builds list --ongoing --filter="trigger.name=dwelly-vibe-deploy" --limit=1 --format='value(status)')
     [[ -z "$status" ]] && break
     sleep 10
   done
   build_id=$(gcloud builds list --filter="trigger.name=dwelly-vibe-deploy" --limit=1 --format='value(id)')
   final=$(gcloud builds describe "$build_id" --format='value(status)')
   ```
6. **On failure.** `gcloud builds log $build_id`. Summarize for user. Ask: revert?
7. **On success.** Get URL: `URL=$(gcloud run services describe dwelly-vibe-app --region=$REGION --format='value(status.url)')`.
8. **Smoke.** `BASE_URL=$URL bash scripts/smoke-test.sh`.
9. **On smoke failure.**
   ```bash
   prev=$(gcloud run revisions list --service=dwelly-vibe-app --region=$REGION --format='value(metadata.name)' --limit=2 | tail -1)
   gcloud run services update-traffic dwelly-vibe-app --region=$REGION --to-revisions="$prev=100"
   ```
   Notify user. Ask: revert merge commit?
10. **On smoke pass.** Update state:
    ```yaml
    current_task:
      deployed_at: <now>
    deploy:
      last_revision: <name>
      last_deployed_at: <now>
      service_url: <url>
    ```
    Then archive `current_task` into `history` (push as element), reset `current_task` to empty, set `phase: describe-task`.

Return: "Deployed — <url>. Ask me what to build next."

## Rules

- **Never** force-push to main.
- **Never** skip the smoke test.
- **On rollback**: explain what happened plainly, never silently.
