# Dwelly Vibe Starter Template — Design Spec

**Status:** Draft for review
**Date:** 2026-05-04
**Author:** Aleksander Melnikov
**Target repo:** `github.com/Vibecoding-team/dwelly-vibe-starter`

---

## 1. Goal

Create a GitHub Template Repository that a non-technical Dwelly user (PM, operations manager) can:

1. Click "Use this template" → get their own repo.
2. Open in Claude Code.
3. Describe a task in plain language.
4. Be guided by an auto-invoked wizard skill through scaffolding, testing, security checks, and deploy to Google Cloud Run.

The user never has to know Node, TypeScript, Docker, or GCP details. Subagents handle the technical work; the wizard verifies each phase before unlocking the next.

## 2. Non-goals

- A general-purpose Node/React starter — this is opinionated for Dwelly internal tools backed by BigQuery (read) and Dwelly's main API (write).
- A monorepo template. Single package, flat `src/`.
- An SSR framework (Next.js / Remix). Plain React + Vite.
- Auto-creating GitHub repos under the `Vibecoding-team` org (requires human auth step).
- Mock/stub Dwelly API for offline dev. The template assumes a real (possibly staging) Dwelly API endpoint is available; offline-mocking is a future skill, not v1.

## 3. Stack (locked)

| Layer             | Choice                                                          | Rationale                                             |
| ----------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| Runtime           | Node 24 LTS                                                     | Matches `dw-mono` (`>=24.0.0` floor).                 |
| Language          | TypeScript 5.6, strict                                          | Matches `dw-mono`.                                    |
| HTTP server       | Fastify 5                                                       | User choice. Native logger, schemas, fast.            |
| API               | tRPC v11 + zod                                                  | End-to-end typed, no codegen.                         |
| ORM               | Drizzle + drizzle-kit                                           | TypeScript-native, simple migrations.                 |
| DB (local + prod) | Postgres 18                                                     | User choice. Cloud SQL Postgres 18 in prod.           |
| Analytics         | `@google-cloud/bigquery`                                        | Same as `dw_demo_vibecoding`.                         |
| Dwelly API client | Custom typed wrapper (`fetch` + zod parse + retry + scoped)     | External API per design decision B.                   |
| Frontend          | React 19 + Vite 6 + Tailwind 4 (via `@tailwindcss/vite` plugin) | User choice.                                          |
| Frontend data     | TanStack Query via tRPC                                         | Standard tRPC pairing.                                |
| Tests             | Jest 30 + `@swc/jest`                                           | Matches `dw-mono`. Tests in `__tests__/**/*.spec.ts`. |
| Smoke tests       | Playwright                                                      | For prod URL verification post-deploy.                |
| Lint              | ESLint 9 flat-config + Prettier 3                               | Matches `dw-mono`.                                    |
| Secrets-scan      | gitleaks                                                        | Matches `template-repo-main`.                         |
| Pre-commit        | husky 9 + lint-staged 16                                        | Matches `dw-mono`.                                    |
| Container         | Single multi-stage Dockerfile                                   | One Cloud Run service.                                |
| CI                | GitHub Actions                                                  | Lint + test on PR.                                    |
| CD                | Cloud Build trigger from GitHub `main`                          | Matches `dw_demo_vibecoding`.                         |

## 4. Topology

```
Browser ──HTTPS──► Cloud Run service "dwelly-vibe-app"
                    └── Fastify (port $PORT)
                         ├── /trpc/*           ──► tRPC router
                         │                          ├── BigQuery (read)
                         │                          ├── Dwelly API client (scoped writes)
                         │                          └── Drizzle ORM ──► Cloud SQL Postgres 18
                         └── /*                  ──► static assets (vite-built React)
```

Single Cloud Run service per Decision A. Cloud SQL Postgres 18 attached via Cloud SQL Auth Proxy (Cloud Run native). Dwelly API token from Secret Manager.

## 5. Repository structure

```
dwelly-vibe-starter/
├── .claude/
│   ├── skills/
│   │   ├── dwelly-wizard/         # meta-skill, auto-invokes every turn
│   │   ├── dwelly-bootstrap/
│   │   ├── dwelly-configure/
│   │   ├── dwelly-bigquery/
│   │   ├── dwelly-trpc/
│   │   ├── dwelly-drizzle/
│   │   ├── dwelly-react/
│   │   ├── dwelly-deploy/
│   │   ├── architecture/
│   │   ├── code-quality/
│   │   ├── testing/
│   │   └── frontend-conventions/
│   ├── agents/
│   │   ├── dwelly-bootstrap.md
│   │   ├── dwelly-configurator.md
│   │   ├── dwelly-architect.md
│   │   ├── dwelly-builder.md
│   │   ├── dwelly-reviewer.md
│   │   └── dwelly-deployer.md
│   ├── commands/
│   │   ├── dwelly.md
│   │   ├── dwelly-resume.md
│   │   ├── dwelly-rollback.md
│   │   ├── make-good.md
│   │   └── security-review.md
│   └── settings.json              # only Stop hook for state-sync; no PostToolUse
├── .dwelly/
│   ├── state.yml                  # committed (per Decision)
│   ├── tasks/                     # per-task design docs from Phase 3
│   └── README.md
├── src/
│   ├── server/
│   │   ├── index.ts               # Fastify entry
│   │   ├── env.ts                 # zod-validated process.env
│   │   ├── trpc/
│   │   │   ├── trpc.ts            # init, context
│   │   │   ├── router.ts          # appRouter
│   │   │   └── routers/
│   │   │       ├── agencies.ts    # DEMO: BigQuery read
│   │   │       └── prioritize.ts  # DEMO: Dwelly API mutation
│   │   ├── adapters/
│   │   │   ├── bigquery.ts
│   │   │   └── dwelly-api.ts
│   │   └── db/
│   │       ├── client.ts
│   │       ├── schema.ts          # DEMO: audit_log
│   │       └── migrations/
│   ├── client/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── trpc.ts
│   │   ├── pages/
│   │   │   ├── Index.tsx
│   │   │   └── Agencies.tsx       # DEMO
│   │   └── components/
│   └── shared/
│       └── types.ts
├── tests/
│   ├── integration/
│   └── smoke/
├── scripts/
│   ├── sync-guardrails.sh
│   ├── setup-gcp.sh
│   ├── smoke-test.sh
│   ├── reset-demo.sh
│   ├── check-coverage.sh
│   ├── check-deps.sh
│   ├── dwelly-secrets-check.mjs
│   └── hooks/
│       └── stop-state-sync.mjs
├── deploy/
│   ├── cloudbuild.yaml
│   └── cloud-run-service.yaml
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── security.yml
├── .husky/
│   ├── pre-commit
│   └── pre-push
├── docker-compose.dev.yml
├── Dockerfile                     # multi-stage: deps → builder → dev | runtime
├── drizzle.config.ts
├── package.json                   # single, no workspaces
├── tsconfig.json
├── tsconfig.server.json
├── tsconfig.client.json
├── vite.config.ts
├── eslint.config.js
├── prettier.config.js
├── .env.example
├── .gitleaksignore
├── .gitignore
├── CLAUDE.md
├── README.md                      # 5-step onboarding for PM/ops
├── DEPLOY.md                      # full GCP web-console walkthrough
└── docs/
    ├── wizard-phases.md
    ├── architecture.md
    ├── using-skills.md
    └── superpowers/specs/         # this file lives here
```

## 6. Wizard state machine

State is stored in `.dwelly/state.yml` (committed; the whole team shares progress; resumable on any machine).

### 6.1 Phases

| #   | Phase         | Subagent                      | Entry condition                                                  | Exit gate                                                                                                                             |
| --- | ------------- | ----------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Bootstrap     | `dwelly-bootstrap`            | First time `state.yml` is missing or `bootstrap.*` not all `ok`. | All tool checks `ok`: Docker Desktop running, Claude Code present, `gh` authed, `gcloud` authed, `git` configured, Node 24 available. |
| 2   | Configure     | `dwelly-configurator`         | Phase 1 done.                                                    | `configure.smoke_test_passed: true`. Local `docker compose up`, `curl /healthz`, demo `/agencies` route returns rows.                 |
| 3   | Describe-task | `dwelly-architect`            | Phase 2 done.                                                    | `current_task.design_approved: true`. Plan saved to `.dwelly/tasks/<id>.md`.                                                          |
| 4   | Build         | `dwelly-builder`              | Phase 3 done.                                                    | `current_task.build_complete: true`. New tests green locally; branch `feature/<task-id>` exists.                                      |
| 5   | Verify        | `dwelly-reviewer`             | Phase 4 done.                                                    | `current_task.review_passed: true`. All gates green (see §7).                                                                         |
| 6   | Deploy        | `dwelly-deployer`             | Phase 5 done.                                                    | `current_task.deployed_at` set; prod URL responds; Playwright smoke green.                                                            |
| 7   | Iterate       | `dwelly-wizard` (no dispatch) | Phase 6 done.                                                    | Archive `current_task` → `history`, reset `current_task`, set `phase: describe-task`.                                                 |

### 6.2 `state.yml` schema (canonical)

```yaml
version: 1
project:
  name: <user-defined>
  created_at: <ISO timestamp>
  template_ref: vibecoding-team/dwelly-vibe-starter@<git-tag>

phase: bootstrap | configure | describe-task | build | verify | deploy | iterate
phase_started_at: <ISO timestamp>

bootstrap:
  docker_desktop: ok | missing | error
  claude_code: ok | missing | error
  gh: ok | missing | unauthed | error
  gcloud: ok | missing | unauthed | error
  git: ok | missing | unconfigured
  node24: ok | missing | wrong_version
  checked_at: <ISO>

configure:
  gcp_project_id: <string>
  region: <string> # default: europe-west1
  bigquery:
    dataset: <string>
    granted_roles: [<string>] # e.g., bigquery.dataViewer
  dwelly_api:
    base_url: <string>
    scopes: [<string>]
    token_secret_ref: <string> # projects/.../secrets/dwelly-api-token
  postgres:
    cloud_sql_instance: <string> # <project>:<region>:<instance>
    schema_initialized: bool
  smoke_test_passed: bool

current_task:
  id: <string> # t-YYYY-MM-DD-NN
  title: <string>
  description: <string>
  branch: <string> # feature/<id>
  design_approved: bool
  build_complete: bool
  review_passed: bool
  deployed_at: <ISO> | null

history:
  - id: <string>
    title: <string>
    deployed_at: <ISO>
    revision: <string> # Cloud Run revision name

deploy:
  service_name: <string>
  service_url: <string>
  cloud_build_trigger_id: <string>
  last_revision: <string>
  last_deployed_at: <ISO>

invariants:
  coverage_min: 80
  no_secrets_in_repo: true
  all_tests_pass: true
```

### 6.3 Wizard skill behavior

`dwelly-wizard` is auto-invoked at the start of each turn (per Decision: skill-driven, no slash commands required).

```
1. Read .dwelly/state.yml.
   - If missing: phase = bootstrap. Create file.
2. Validate state vs reality:
   - If phase claims `configure.smoke_test_passed: true` but `docker ps` shows no app — flag, demote to current valid phase.
3. Dispatch the matching subagent via Agent tool.
4. Subagent runs. On exit, it MUST update state.yml and write a one-line "what I did" summary.
5. After subagent returns, wizard re-reads state.yml and tells the user the result + next step.
6. If user message asks to skip ahead (e.g., "deploy now" while in Build) — refuse with explanation: "Phase 5 (verify) blocks deploy. Want me to run it?"
```

## 7. Security & quality gates

### 7.1 Pre-commit (`lint-staged` via husky)

Triggered on staged files only.

| Check         | Tool                                                                                     | Action                      |
| ------------- | ---------------------------------------------------------------------------------------- | --------------------------- |
| Format        | Prettier                                                                                 | `--write` (auto-fix)        |
| Lint          | ESLint 9                                                                                 | `--fix` then fail on errors |
| Types         | `tsc --noEmit` (run once project-wide via lint-staged trailing entry, ignores file args) | Fail on error               |
| Related tests | `jest --findRelatedTests --passWithNoTests` (per staged file)                            | Fail on test failure        |
| Secrets       | `gitleaks protect --staged --redact`                                                     | Fail on detection           |

### 7.2 Pre-push (`.husky/pre-push`)

| Check             | Command                        | Threshold                                    |
| ----------------- | ------------------------------ | -------------------------------------------- |
| All tests         | `jest --coverage`              | All pass                                     |
| Coverage          | `scripts/check-coverage.sh`    | ≥ 80% statements (configurable)              |
| Audit             | `npm audit --audit-level=high` | No high+ vulns                               |
| Full secrets-scan | `gitleaks detect --redact`     | None found                                   |
| Outdated deps     | `scripts/check-deps.sh`        | Warn-only at start; fail-on-major after v1.0 |

### 7.3 Pre-deploy gate (Phase 5 — `dwelly-reviewer`)

Cannot be bypassed (`--no-verify` doesn't help — gate is in subagent logic, not git hook).

Includes everything from pre-push, plus:

- Built-in Claude Code `security-review` skill on the diff (`.claude/commands/security-review.md` wraps it with Dwelly-specific extras).
- `scripts/dwelly-secrets-check.mjs` — greps `dist/client/` and source for env vars matching `^DWELLY_API_|^BIGQUERY_|^DATABASE_URL` to ensure they don't leak into client bundle.
- `drizzle-kit check` — schema/migration drift check.
- Migration dry-run on a Docker-ephemeral Postgres copy.
- Optional: `aikido_full_scan` (if user has aikido plugin set up).

If any check fails, `dwelly-reviewer`:

1. Explains the failure in plain language.
2. Proposes 2-3 specific fixes.
3. Applies the chosen fix.
4. Re-runs gate.
5. Loop until green or user aborts.

### 7.4 Post-deploy verification (Phase 6 — `dwelly-deployer`)

After Cloud Build deploys a new revision:

1. Wait for revision `Ready` condition.
2. `curl $SERVICE_URL/healthz` → expect 200.
3. `npx playwright test tests/smoke/` against `$SERVICE_URL`.
4. If smoke fails: automatic traffic rollback to previous revision via `gcloud run services update-traffic --to-revisions=<prev>=100`.
5. If smoke passes: commit `state.yml` update with `deployed_at` and revision name.

## 8. Local dev experience

### 8.1 First-time setup (Phase 2)

`dwelly-configurator` runs an anchored conversation:

```
1. "What's your Google Cloud project ID?"            → write to .env + state
2. "What region? (default: europe-west1)"            → write
3. "What's the BigQuery dataset name?"               → write + run `bq ls $DATASET` to verify
4. "What's the Dwelly API base URL?"                 → write
5. "Paste the Dwelly API token (it goes to Secret Manager, not the file):"
   → `echo "$T" | gcloud secrets create dwelly-api-token --data-file=-`
   → state.dwelly_api.token_secret_ref = projects/.../secrets/dwelly-api-token
6. Run setup-gcp.sh (Cloud SQL, IAM, Cloud Build trigger)
7. Run `docker compose up -d`, `npm run db:migrate`, smoke `/agencies`
8. Set state.configure.smoke_test_passed = true
```

### 8.2 Daily dev loop

```
docker compose up           # one command, both Postgres + app
                            # Fastify on :8080, Vite on :5173, hot reload
```

Vite dev server proxies `/trpc/*` to Fastify on `:8080`.

BigQuery uses ADC mounted from host (`~/.config/gcloud/application_default_credentials.json`). Dwelly API token from `.env` (gitignored).

## 9. Distribution & versioning

- Repo created at `github.com/Vibecoding-team/dwelly-vibe-starter`.
- Marked **Template repository** in GitHub settings (gives "Use this template" button).
- Semver tags: `v1.0.0`, `v1.1.0`, ...
- Forked projects pin via `template_ref` in `state.yml`.
- `scripts/sync-guardrails.sh` (port from opencodos) pulls updates of `.claude/`, `.husky/`, `.github/workflows/`, `scripts/`, but never `src/`.
- README.md for humans is 5 steps:
  1. Install Docker Desktop, Claude Code, gh, gcloud.
  2. Click "Use this template" → get your repo.
  3. `gh repo clone <your-org>/<your-repo> && cd <repo>`.
  4. Open Claude Code in the folder. Say "hi".
  5. Wizard takes over. Follow its prompts.

## 10. Subagent specifications (one-paragraph each)

**`dwelly-bootstrap`** — Phase 1. Verifies presence and version of Docker Desktop, Claude Code, `gh`, `gcloud`, `git`, Node 24. Runs `docker info`, `gcloud auth list`, `gh auth status`. On any failure, gives copy-pasteable install/auth commands and blocks. Updates `state.bootstrap.*` and exits.

**`dwelly-configurator`** — Phase 2. Conducts the §8.1 conversation. Wraps `gcloud` and `gh` invocations. Writes `.env`. Calls `scripts/setup-gcp.sh`. Runs first `docker compose up`, smoke-tests `/agencies` and `/healthz`. Sets `configure.smoke_test_passed`.

**`dwelly-architect`** — Phase 3. Receives plain-language task description. Asks 3-7 clarifying questions max. Produces a structured plan: (a) new Drizzle tables/columns, (b) BigQuery queries, (c) Dwelly API calls, (d) tRPC procedures, (e) React pages/components. Saves to `.dwelly/tasks/<id>.md`. Requires user "approve" before exit.

**`dwelly-builder`** — Phase 4. Implements the plan via TDD (uses superpowers `test-driven-development` skill explicitly). Creates branch `feature/<task-id>`. Writes failing test → minimum code to green → refactor. Commits at each green. Uses `dwelly-bigquery` / `dwelly-trpc` / `dwelly-drizzle` / `dwelly-react` skills as references for conventions.

**`dwelly-reviewer`** — Phase 5. Runs the §7.3 pre-deploy gate. Iterates fixes with the user. Cannot exit until all checks green and `current_task.review_passed = true`.

**`dwelly-deployer`** — Phase 6. Pushes the branch, opens PR, waits for CI green, merges to `main`, watches Cloud Build, runs Playwright smoke against new revision URL, rolls back on smoke failure, updates `state.deploy.*` on success.

## 11. CLAUDE.md content (canonical)

CLAUDE.md is the single source of project knowledge for any agent working in the repo. It contains:

1. Project description (1 paragraph).
2. Stack table (from §3).
3. Layer rules (`server/adapters` cannot import `server/trpc`, etc.).
4. Skill index (which skill to invoke when).
5. Wizard phase reference (link to `docs/wizard-phases.md`).
6. Pre-commit / pre-deploy gates (link to `docs/architecture.md`).
7. Hard rules: never commit secrets, never bypass the wizard, never import `dwelly-api` from `client/`.

## 12. README.md (for humans)

Plain-language 5-step onboarding (per §9). Plus: a "what to do if something breaks" subsection pointing at `/dwelly-resume` slash command.

## 13. DEPLOY.md (web-console walkthrough)

Port of `dw_demo_vibecoding/DEPLOY.md`, adapted:

- Different service name (`dwelly-vibe-app`).
- Adds Cloud SQL Postgres 18 setup section.
- Adds Secret Manager (`dwelly-api-token`) section.
- Same pattern of step-by-step screens of the Cloud Run "Connect repository" flow.
- Lists IAM roles: `bigquery.jobUser`, `bigquery.dataViewer`, `secretmanager.secretAccessor`, `cloudsql.client`.

## 14. Open questions tracked here for explicit closure

| #   | Question                 | Resolution                                                                             |
| --- | ------------------------ | -------------------------------------------------------------------------------------- |
| 1   | API for data mutations   | **B**: external Dwelly API client + local Postgres for app state.                      |
| 2   | Wizard interaction style | **B**: skill-driven auto-invocation, no required slash commands.                       |
| 3   | Wizard phase shape       | **B**: 7 phases linear with iterate loop.                                              |
| 4   | Demo content             | **B**: working replaceable demo.                                                       |
| 5   | Frontend topology        | **A**: single Cloud Run, Fastify serves API + static.                                  |
| 6   | Server framework         | Fastify (per user input).                                                              |
| 7   | CSS                      | Tailwind 4.                                                                            |
| 8   | Test framework           | Jest 30 + `@swc/jest` (matches `dw-mono`).                                             |
| 9   | Postgres version         | 18 (per user input).                                                                   |
| 10  | `state.yml` in git       | Yes, committed.                                                                        |
| 11  | Demo route names         | `agencies.ts` + `prioritize.ts`.                                                       |
| 12  | Subagent count           | 6 (bootstrap, configurator, architect, builder, reviewer, deployer). Expandable later. |
| 13  | `PostToolUse` Edit hook  | No. Only `Stop` hook for state sync.                                                   |
| 14  | Skills granularity       | Separate `dwelly-bigquery`, `dwelly-trpc`, `dwelly-drizzle`.                           |

## 15. What requires human action (cannot be done by Claude)

- Create the GitHub repo `Vibecoding-team/dwelly-vibe-starter` and push the initial commit.
- Toggle "Template repository" in repo Settings.
- Set up the GCP project + billing for the first end-to-end test of the template.
- Provide the real Dwelly API base URL and obtain a scoped service token.

## 16. Implementation phasing (preview — full plan goes to `writing-plans` next)

| Phase                                           | Output                                                                                                                                                                                                |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1: Skeleton                                    | `package.json`, `tsconfig.*`, `Dockerfile`, `docker-compose.dev.yml`, empty `src/{server,client,shared}`, ESLint/Prettier config, husky, hello-world Fastify + Vite. Local `docker compose up` works. |
| P2: Demo backend                                | BigQuery adapter, Dwelly API adapter, Drizzle schema (`audit_log`), tRPC routers `agencies` + `prioritize`.                                                                                           |
| P3: Demo frontend                               | React shell, `/agencies` page, tRPC client.                                                                                                                                                           |
| P4: `.claude/` skills + agents (read-only docs) | `dwelly-wizard`, `dwelly-bootstrap`, `dwelly-configure`, `dwelly-bigquery`, `dwelly-trpc`, `dwelly-drizzle`, `dwelly-react`, `architecture`, `code-quality`, `testing`. Plus 6 subagent files.        |
| P5: Quality gates                               | husky hooks, lint-staged, ESLint flat-config, gitleaks config, Jest config, coverage script, `dwelly-secrets-check.mjs`.                                                                              |
| P6: Deploy infra                                | `Dockerfile` runtime stage, `deploy/cloudbuild.yaml`, `scripts/setup-gcp.sh`, `DEPLOY.md`.                                                                                                            |
| P7: State machine                               | `.dwelly/state.yml`, `scripts/hooks/stop-state-sync.mjs`, settings.json hook wiring.                                                                                                                  |
| P8: Slash commands                              | `dwelly`, `dwelly-resume`, `dwelly-rollback`, `make-good`, `security-review`.                                                                                                                         |
| P9: Onboarding docs                             | `README.md`, `CLAUDE.md`, `docs/wizard-phases.md`, `docs/architecture.md`, `docs/using-skills.md`.                                                                                                    |
| P10: CI/CD wire-up                              | `.github/workflows/ci.yml`, `.github/workflows/security.yml`, `scripts/sync-guardrails.sh`.                                                                                                           |
| P11: Smoke + acceptance                         | Playwright smoke suite. End-to-end dry-run: simulate fork → wizard → demo deploy → first task.                                                                                                        |

Each phase committed separately for clean review.

---

**End of spec.**
