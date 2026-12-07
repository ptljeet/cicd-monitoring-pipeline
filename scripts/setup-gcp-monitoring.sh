#!/usr/bin/env bash
# Creates Cloud Monitoring alerting for the Cloud Run services:
#   - e-mail notification channel
#   - 5xx ratio alert and p95 latency alert (policy files in monitoring/gcp/)
#   - an uptime check on /health for the API plus an alert on it
#
# Usage: PROJECT_ID=my-proj ALERT_EMAIL=me@example.com SERVICE_PREFIX=demo ./scripts/setup-gcp-monitoring.sh
# If gcloud offers to install the "alpha" component, answer yes.
set -euo pipefail
: "${PROJECT_ID:?set PROJECT_ID}" "${ALERT_EMAIL:?set ALERT_EMAIL}"
SERVICE_PREFIX="${SERVICE_PREFIX:-demo}"
REGION="${REGION:-us-central1}"
cd "$(dirname "$0")/.."

gcloud services enable monitoring.googleapis.com --project "$PROJECT_ID"

echo "==> Notification channel"
CHANNEL=$(gcloud beta monitoring channels create \
  --project "$PROJECT_ID" --display-name="On-call e-mail" --type=email \
  --channel-labels="email_address=${ALERT_EMAIL}" --format='value(name)')
echo "    $CHANNEL"

echo "==> Alert policies (5xx ratio, p95 latency)"
for f in monitoring/gcp/alert-5xx-rate.json monitoring/gcp/alert-latency-p95.json; do
  gcloud alpha monitoring policies create --project "$PROJECT_ID" \
    --policy-from-file="$f" --notification-channels="$CHANNEL"
done

echo "==> Uptime check on the API /health"
API_URL=$(gcloud run services describe "${SERVICE_PREFIX}-api" --project "$PROJECT_ID" \
  --region "$REGION" --format='value(status.url)')
API_HOST="${API_URL#https://}"
gcloud monitoring uptime create "${SERVICE_PREFIX}-api health" --project "$PROJECT_ID" \
  --resource-type=uptime-url --resource-labels="host=${API_HOST},project_id=${PROJECT_ID}" \
  --protocol=https --path=/health --period=1

CHECK_ID=$(gcloud monitoring uptime list-configs --project "$PROJECT_ID" \
  --filter="displayName='${SERVICE_PREFIX}-api health'" --format='value(name)' | awk -F/ '{print $NF}')
echo "    check id: $CHECK_ID"
sed -e "s/__CHECK_ID__/${CHECK_ID}/" -e "s/__SERVICE__/${SERVICE_PREFIX}-api/" monitoring/gcp/alert-uptime.json > /tmp/alert-uptime.json
gcloud alpha monitoring policies create --project "$PROJECT_ID" \
  --policy-from-file=/tmp/alert-uptime.json --notification-channels="$CHANNEL"

echo "Done. Open Cloud Console -> Monitoring -> Alerting."
