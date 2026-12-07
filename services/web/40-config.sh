#!/bin/sh
# Runs automatically before nginx starts (official nginx images execute /docker-entrypoint.d/*.sh).
set -eu
mkdir -p /tmp/config
cat > /tmp/config/config.js <<CONF
window.__CONFIG__ = {
  API_URL: "${API_URL:-http://localhost:8080}",
  ORDERS_URL: "${ORDERS_URL:-http://localhost:8081}",
  GRAFANA_URL: "${GRAFANA_URL:-}",
  PROMETHEUS_URL: "${PROMETHEUS_URL:-}",
  APP_VERSION: "${APP_VERSION:-dev}"
};
CONF
echo "40-config.sh: wrote runtime config (API_URL=${API_URL:-default})"
