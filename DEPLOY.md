# Deploy `dwelly-vibe-app` to Google Cloud Run

This walks you through the first deploy via the GCP web console. After the first deploy, `git push origin main` redeploys automatically (Cloud Build trigger).

(For the all-CLI version, see `scripts/setup-gcp.sh` — same outcome, one command.)

| What               | Value                                 |
| ------------------ | ------------------------------------- |
| GCP project        | `<your-project-id>`                   |
| Region             | `europe-west1` (Belgium)              |
| Cloud Run service  | `dwelly-vibe-app`                     |
| Cloud SQL instance | `dwelly-vibe-db` (Postgres 18)        |
| Secret             | `dwelly-api-token` (Secret Manager)   |
| GitHub repo        | `<your-org>/<your-repo>` (private OK) |
| CD branch          | `main`                                |

## 1. Prerequisites

### 1.1 Project + billing

Open https://console.cloud.google.com. Pick your project from the top selector. Confirm Billing is attached.

### 1.2 Enable APIs

Console → APIs & Services → Library. Enable:

- Cloud Run Admin API (`run.googleapis.com`)
- Cloud Build API (`cloudbuild.googleapis.com`)
- Artifact Registry API (`artifactregistry.googleapis.com`)
- BigQuery API (`bigquery.googleapis.com`)
- Secret Manager API (`secretmanager.googleapis.com`)
- Cloud SQL Admin API (`sqladmin.googleapis.com`)
- IAM API (`iam.googleapis.com`)

### 1.3 GitHub repo

Make sure your fork has `Dockerfile`, `deploy/cloudbuild.yaml`, `package.json` on `main`.

## 2. Cloud SQL Postgres 18

1. Console → SQL → Create Instance → PostgreSQL.
2. Name: `dwelly-vibe-db`. Database version: PostgreSQL 18. Region: `europe-west1`.
3. Tier: `db-f1-micro` (smallest, ~$10/month). Storage: 10 GB SSD.
4. Authentication: enable Cloud SQL Auth Proxy (default).
5. Click Create. Wait ~5 min.
6. After it's up: → Databases → Create database → name `dwelly`.

## 3. Secret Manager: `dwelly-api-token`

1. Console → Security → Secret Manager → Create Secret.
2. Name: `dwelly-api-token`. Region: Automatic.
3. Secret value: paste the Dwelly API token. Click Create.

## 4. Cloud Run service + Cloud Build trigger

(Identical to the `dw_demo_vibecoding` flow — same screens.)

1. Console → Cloud Run → Deploy container → "Continuously deploy from a repository (source or function)" → Cloud Build → "Set up with Cloud Build".
2. **Source**: GitHub provider → select `<your-org>/<your-repo>`. If not listed, "Manage connected repositories" and authorize Cloud Build GitHub App. Branch pattern: `^main$`. Build type: **Dockerfile**. Source location: `/Dockerfile`. Save.
3. **Configure**: Service name `dwelly-vibe-app`. Region `europe-west1`. Endpoint URL is auto-generated.
4. **Authentication**: Allow public access (matches `--allow-unauthenticated` in `cloudbuild.yaml`). For internal-only tooling, choose Require authentication → IAM and grant your team.
5. **Containers, Networking, Security** → Containers → Variables & Secrets:
   - Reference secret: `DWELLY_API_TOKEN` from `dwelly-api-token:latest`.
   - Plain env vars: `NODE_ENV=production`, `PROJECT_ID=<your-project>`, `BIGQUERY_DATASET=<your-dataset>`, `DWELLY_API_BASE_URL=<url>`, `DATABASE_URL=postgres://dwelly@/dwelly?host=/cloudsql/<project>:europe-west1:dwelly-vibe-db`.
   - Cloud SQL connections: add `<project>:europe-west1:dwelly-vibe-db`.
6. Click Create. Cloud Build runs the first build. ~5 min.

## 5. IAM — Cloud Run service account

The default Compute service account needs:

- BigQuery Job User
- BigQuery Data Viewer
- Secret Manager Secret Accessor
- Cloud SQL Client

Console → IAM & Admin → IAM → Grant Access → paste the service account email (`<NUMBER>-compute@developer.gserviceaccount.com`) → add the four roles → Save.

## 6. Verify

Open the Cloud Run service URL → home page loads. Click "Agencies (BigQuery demo)" → table appears. If 403/500, check the Logs tab.

## 7. Updates

`git push origin main` → Cloud Build → new revision. Watch progress in Cloud Build → History.

## 8. Pause / delete

- Pause: Cloud Run min instances = 0 (default). SQL instance: → Stop (no compute charges, storage still billed).
- Delete: Cloud Run delete service. Cloud Build delete trigger. SQL delete instance.
