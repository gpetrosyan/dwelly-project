Switch Cloud Run traffic back to a previous revision.

1. `gcloud run revisions list --service=dwelly-vibe-app --region=$REGION --format='table(metadata.name,status.conditions[0].lastTransitionTime,spec.containers[0].image)' --limit=5`
2. Show the list to the user. Ask which revision to roll back to.
3. `gcloud run services update-traffic dwelly-vibe-app --region=$REGION --to-revisions=<chosen>=100`
4. Run smoke: `BASE_URL=$(gcloud run services describe dwelly-vibe-app --region=$REGION --format='value(status.url)') bash scripts/smoke-test.sh`.
5. Update `state.deploy.last_revision` and `state.deploy.last_deployed_at`.

Use this when prod is broken and a fix needs more than a few minutes.
