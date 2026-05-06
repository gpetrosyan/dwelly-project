# Dwelly Vibe Starter

A starter template for building Dwelly internal tools by describing them in plain language. AI agents handle the code, tests, security checks, and deploy. You guide the process.

## What you get

- A working web app with one demo page (agencies from BigQuery) and one demo action (mark agency as priority).
- A wizard that walks you through 7 steps: setup → configure → describe a task → build → verify → deploy → next task.
- Automatic deploy to Google Cloud Run on every merge to `main`.
- Security and quality checks that block deploys when something is broken.

## Five steps to your own app

### 1. Install the tools you need

- **Docker Desktop** — runs the app on your laptop. Download: https://www.docker.com/products/docker-desktop/. After install, open it and wait until the whale icon stops flashing.
- **Claude Code** — the AI assistant we'll use. Download: https://claude.com/claude-code. Sign in with your Anthropic account.
- **GitHub CLI** (`gh`) — for creating your repo. Install: `brew install gh`. Then run `gh auth login` once.
- **Google Cloud CLI** (`gcloud`) — for the deploy. Install: `brew install --cask google-cloud-sdk`. Then run `gcloud auth login` and `gcloud auth application-default login`.

(All commands above are one-time setup. The wizard will check them on your first run.)

### 2. Get your own copy of this template

Click the green **"Use this template"** button at the top of this page → "Create a new repository" → choose your GitHub org and name. You now have your own copy.

### 3. Clone your copy to your laptop

```
gh repo clone <your-org>/<your-repo>
cd <your-repo>
```

(Replace `<your-org>` and `<your-repo>` with what you picked in step 2.)

### 4. Open Claude Code in this folder

In the terminal, while inside the folder, run:

```
claude
```

(That starts Claude Code in this directory.)

**On first open, Claude Code will ask permission to install the `superpowers` plugin** (from the official `claude-plugins-official` marketplace — it's listed in `.claude/settings.json` `enabledPlugins`). **Approve it.** The wizard depends on superpowers skills (TDD, code-review, plan execution); if you decline, `dwelly-bootstrap` will block until you run `/plugin install superpowers@claude-plugins-official` and restart.

### 5. Say "hi"

That's it. The wizard will introduce itself and walk you through everything else. When it asks a question, answer in plain English. When it suggests next steps, say "yes" or "let's do that".

The first run will take 10–20 minutes (mostly waiting for Google Cloud to provision things). Future runs are seconds.

## What to do if something breaks

- **The wizard seems lost.** Type `/dwelly-resume`. It re-checks your state and picks up where it left off.
- **Production page returns 500.** Type `/dwelly-rollback`. Pick the previous version. Then describe what changed.
- **Anything else.** Just describe what you see. The wizard or one of its agents will help.

## What's inside

- `src/` — the app code. You don't need to read this. The agents will edit it.
- `docs/` — the spec and the implementation plan. Useful if you're curious.
- `.claude/` — the wizard, the agents, the rules. The brain.
- `.dwelly/state.yml` — where the wizard remembers your progress. **Don't edit by hand.**

## Cost

Google Cloud Run is free for low-traffic apps (under ~2M requests/month). You'll pay for Cloud SQL Postgres (~$10/month for the smallest instance). Stop the SQL instance when you're not using it to save.

## License

(Set by repo owner.)
