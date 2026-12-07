#!/usr/bin/env bash
# Generate load against the local stack.  Usage: ./scripts/traffic.sh [healthy|slow|errors|mixed] [seconds]
set -euo pipefail
MODE="${1:-mixed}"; SECONDS_TO_RUN="${2:-60}"
API="${API:-http://localhost:8080}"; ORDERS="${ORDERS:-http://localhost:8081}"
end=$((SECONDS + SECONDS_TO_RUN))
echo "Sending '$MODE' traffic for ${SECONDS_TO_RUN}s (Ctrl+C to stop)"
while [ $SECONDS -lt $end ]; do
  case "$MODE" in
    healthy) curl -s "$API/health" >/dev/null; curl -s "$ORDERS/api/ping" >/dev/null ;;
    slow)    curl -s "$API/slow" >/dev/null & curl -s "$ORDERS/api/slow" >/dev/null & wait ;;
    errors)  curl -s "$API/error" >/dev/null; curl -s "$ORDERS/api/error" >/dev/null ;;
    mixed)   curl -s "$API/health" >/dev/null; curl -s "$ORDERS/api/ping" >/dev/null
             curl -s "$API/slow" >/dev/null & curl -s "$ORDERS/api/error" >/dev/null; wait ;;
    *) echo "unknown mode $MODE"; exit 1 ;;
  esac
  sleep 0.2
done
echo done
