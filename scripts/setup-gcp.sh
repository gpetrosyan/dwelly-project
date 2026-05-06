#!/usr/bin/env bash
set -euo pipefail

# Required env vars
PROJECT_ID="${PROJECT_ID:?PROJECT_ID required}"
GH_OWNER="${GH_OWNER:?GH_OWNER required (e.g. Vibecoding-team)}"
GH_REPO="${GH_REPO:?GH_REPO required (the forked repo name)}"

# Optional env vars with defaults
REGION="${REGION:-europe-west1}"
SQL_INSTANCE="${SQL_INSTANCE:-dwelly-vibe-db}"
BIGQUERY_DATASET="${BIGQUERY_DATASET:-datamarts}"
DWELLY_API_BASE_URL="${DWELLY_API_BASE_URL:-}"
DWELLY_DB="${DWELLY_DB:-dwelly}"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
ok()   { printf '\033[0;32m✓\033[0m %s\n' "$*"; }

bold "Setting active project to ${PROJECT_ID}"
gcloud config set project "${PROJECT_ID}"

# ---------------------------------------------------------------------------
bold "Enabling required APIs"
# ---------------------------------------------------------------------------
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  bigquery.googleapis.com \
  secretmanager.googleapis.com \
  sqladmin.googleapis.com \
  iam.googleapis.com
ok "APIs enabled"

# ---------------------------------------------------------------------------
bold "Cloud SQL Postgres 18 instance: ${SQL_INSTANCE}"
# ---------------------------------------------------------------------------
if gcloud sql instances describe "${SQL_INSTANCE}" >/dev/null 2>&1; then
  ok "Instance exists, skipping"
else
  gcloud sql instances create "${SQL_INSTANCE}" \
    --database-version=POSTGRES_18 \
    --region="${REGION}" \
    --tier=db-f1-micro
  gcloud sql databases create "${DWELLY_DB}" --instance="${SQL_INSTANCE}"
  ok "Cloud SQL provisioned"
fi

# ---------------------------------------------------------------------------
bold "Secret Manager: dwelly-api-token"
# ---------------------------------------------------------------------------
if gcloud secrets describe dwelly-api-token >/dev/null 2>&1; then
  ok "Secret exists; to rotate: gcloud secrets versions add dwelly-api-token --data-file=-"
else
  printf 'Paste the Dwelly API token (no echo): '
  read -rs TOKEN
  printf '\n'
  printf '%s' "${TOKEN}" | gcloud secrets create dwelly-api-token \
    --data-file=- \
    --replication-policy=automatic
  unset TOKEN
  ok "Secret created"
fi

# ---------------------------------------------------------------------------
bold "Cloud Run service account IAM roles"
# ---------------------------------------------------------------------------
PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')
SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

for role in \
  roles/bigquery.jobUser \
  roles/bigquery.dataViewer \
  roles/secretmanager.secretAccessor \
  roles/cloudsql.client; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA}" \
    --role="${role}" \
    --condition=None >/dev/null
  ok "Granted ${role}"
done

# ---------------------------------------------------------------------------
bold "Cloud Build trigger: ${GH_OWNER}/${GH_REPO}@main"
# ---------------------------------------------------------------------------
if gcloud builds triggers list \
    --filter="name=dwelly-vibe-deploy" \
    --format='value(name)' \
  | grep -q dwelly-vibe-deploy; then
  ok "Trigger exists"
else
  CLOUDSQL_INSTANCE="${PROJECT_ID}:${REGION}:${SQL_INSTANCE}"
  DATABASE_URL="postgres://dwelly@/${DWELLY_DB}?host=/cloudsql/${CLOUDSQL_INSTANCE}"

  gcloud builds triggers create github \
    --name=dwelly-vibe-deploy \
    --repo-owner="${GH_OWNER}" \
    --repo-name="${GH_REPO}" \
    --branch-pattern="^main$" \
    --build-config=deploy/cloudbuild.yaml \
    --substitutions="_REGION=${REGION},_CLOUDSQL_INSTANCE=${CLOUDSQL_INSTANCE},_BQ_DATASET=${BIGQUERY_DATASET},_DWELLY_API_BASE_URL=${DWELLY_API_BASE_URL},_DATABASE_URL=${DATABASE_URL}"
  ok "Trigger created"
fi

bold "Done. First deploy will trigger on next push to main."
