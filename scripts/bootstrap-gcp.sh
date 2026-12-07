#!/usr/bin/env bash
# One-time GCP setup for the GitHub Actions deploy (keyless auth via Workload Identity Federation).
# Usage: PROJECT_ID=my-proj GITHUB_REPO=ptljeet/cicd-monitoring-pipeline ./scripts/bootstrap-gcp.sh
set -euo pipefail
: "${PROJECT_ID:?set PROJECT_ID}" "${GITHUB_REPO:?set GITHUB_REPO (ptljeet/cicd-monitoring-pipeline)}"
REGION="${REGION:-us-central1}"; AR_REPO="${AR_REPO:-apps}"; PREFIX="${SERVICE_PREFIX:-demo}"
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
SA="gh-deployer@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud services enable run.googleapis.com artifactregistry.googleapis.com iamcredentials.googleapis.com \
  monitoring.googleapis.com logging.googleapis.com --project "$PROJECT_ID"

gcloud artifacts repositories create "$AR_REPO" --repository-format=docker --location="$REGION" --project "$PROJECT_ID" || true
gcloud iam service-accounts create gh-deployer --project "$PROJECT_ID" || true

# Least privilege for what the pipeline does: deploy to Cloud Run, push images, act as the runtime SA.
for role in roles/run.admin roles/artifactregistry.writer roles/iam.serviceAccountUser; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$SA" --role="$role" --condition=None >/dev/null
done

gcloud iam workload-identity-pools create github --location=global --project "$PROJECT_ID" || true
gcloud iam workload-identity-pools providers create-oidc github-provider \
  --project "$PROJECT_ID" --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='${GITHUB_REPO}'" || true

gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJECT_ID" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository/${GITHUB_REPO}" >/dev/null

cat <<OUT

Add these as GitHub repository VARIABLES (Settings -> Secrets and variables -> Actions -> Variables):
  GCP_PROJECT_ID      = ${PROJECT_ID}
  GCP_REGION          = ${REGION}
  GCP_AR_REPO         = ${AR_REPO}
  GCP_SERVICE_PREFIX  = ${PREFIX}
  GCP_WIF_PROVIDER    = projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/providers/github-provider
  GCP_SERVICE_ACCOUNT = ${SA}
OUT
