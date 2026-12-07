#!/usr/bin/env bash
# Local incident drill: healthy traffic -> inject failures -> alert fires -> stop failures -> alert resolves.
# Watch http://localhost:9090/alerts and the Grafana "Service Overview" dashboard while it runs.
set -euo pipefail
cd "$(dirname "$0")"
echo "[1/3] 60s of healthy traffic (baseline)";           ./traffic.sh healthy 60
echo "[2/3] 150s of failing traffic -> HighErrorRate should go Pending, then Firing"; ./traffic.sh errors 150
echo "[3/3] 90s of healthy traffic -> alert should resolve"; ./traffic.sh healthy 90
echo "Drill complete. Now fill in docs/postmortems/TEMPLATE.md with what you observed."
