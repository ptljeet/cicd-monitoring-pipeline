#!/usr/bin/env bash
# Creates Azure Monitor alerting for the Container Apps:
#   - action group (e-mail)
#   - metric alerts per app: 5xx requests, no running replicas, container restarts
# Logs already flow to the Log Analytics workspace created with the Container Apps environment;
# saved queries are in monitoring/azure/queries.kql.
#
# Usage: RG=demo-rg APP_PREFIX=demo ALERT_EMAIL=me@example.com ./scripts/setup-azure-monitoring.sh
# Dimension / metric names can differ by API version. If an alert create fails, list what exists:
#   az monitor metrics list-definitions --resource <app-resource-id> -o table
set -euo pipefail
: "${RG:?set RG}" "${ALERT_EMAIL:?set ALERT_EMAIL}"
APP_PREFIX="${APP_PREFIX:-demo}"

echo "==> Action group"
AG_ID=$(az monitor action-group create --resource-group "$RG" --name "${APP_PREFIX}-oncall" \
  --short-name oncall --action email oncall "$ALERT_EMAIL" --query id -o tsv)

for app in api orders; do
  NAME="${APP_PREFIX}-${app}"
  APP_ID=$(az containerapp show -g "$RG" -n "$NAME" --query id -o tsv)
  echo "==> Alerts for $NAME"

  az monitor metrics alert create -g "$RG" -n "${NAME}-5xx" --scopes "$APP_ID" \
    --description "5xx responses. Runbook: docs/runbooks/high-error-rate.md" \
    --condition "total Requests > 5 where StatusCodeCategory includes 5xx" \
    --window-size 5m --evaluation-frequency 1m --severity 2 --action "$AG_ID"

  az monitor metrics alert create -g "$RG" -n "${NAME}-no-replicas" --scopes "$APP_ID" \
    --description "No running replicas. Runbook: docs/runbooks/instance-down.md" \
    --condition "avg Replicas < 1" \
    --window-size 5m --evaluation-frequency 1m --severity 1 --action "$AG_ID"

  az monitor metrics alert create -g "$RG" -n "${NAME}-restarts" --scopes "$APP_ID" \
    --description "Container restarting. Runbook: docs/runbooks/instance-down.md" \
    --condition "total RestartCount > 3" \
    --window-size 5m --evaluation-frequency 1m --severity 2 --action "$AG_ID"
done
echo "Done. Azure portal -> Monitor -> Alerts."
