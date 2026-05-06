# Publishing this repo as the Vibecoding-team template

The template lives at `github.com/Vibecoding-team/dwelly-vibe-starter`. Only an org admin can do these steps.

## First publish

```bash
# In an empty directory, on a machine logged in as a Vibecoding-team admin:
gh repo create Vibecoding-team/dwelly-vibe-starter --public --description "Forkable starter template for Dwelly vibe-coded apps" --confirm
git remote add origin git@github.com:Vibecoding-team/dwelly-vibe-starter.git
git push -u origin main
git push origin v1.0.0
```

Then in the GitHub web UI:

1. Settings → General → check **Template repository**.
2. Settings → General → Default branch: `main`.
3. Settings → Branches → branch protection on `main`: require PR + 1 review + CI green.

## Updating the template

For each release:

```bash
git checkout main
git pull
git tag v<X.Y.Z>
git push origin v<X.Y.Z>
```

Forked projects can pull updates with `bash scripts/sync-guardrails.sh` (only updates guardrails — `.claude/`, `.husky/`, `.github/workflows/`, `scripts/`).
