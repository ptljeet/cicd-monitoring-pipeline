#!/usr/bin/env bash
# Delete what bootstrap/deploy created, to stop any cost. Usage: PROJECT_ID=my-proj ./scripts/teardown-gcp.sh
set -euo pipefail
: "${PROJECT_ID:?set PROJECT_ID}"
REGION="${REGION:-us-central1}"; PREFIX="${SERVICE_PREFIX:-demo}"; AR_REPO="${AR_REPO:-apps}"
for s in api orders web; do gcloud run services delete "${PREFIX}-${s}" --region "$REGION" --project "$PROJECT_ID" --quiet || true; done
gcloud artifacts repositories delete "$AR_REPO" --location "$REGION" --project "$PROJECT_ID" --quiet || true
for p in $(gcloud alpha monitoring policies list --project "$PROJECT_ID" --format='value(name)'); do
  gcloud alpha monitoring policies delete "$p" --project "$PROJECT_ID" --quiet || true; done
echo "Uptime checks and notification channels: delete in Console -> Monitoring if you want them gone."
