# Runbook: High latency (p95 > 500 ms)

**Alert:** `HighLatencyP95`, "Cloud Run - p95 latency above 500 ms"
**Meaning:** 5% of requests take longer than 500 ms for several minutes.
**Impact:** slow UI, possible client timeouts.

## 1. Confirm
- Grafana **p95 latency** panel: which service? Which route? (The `/slow` simulator route is *expected* to take 300-1000 ms - check you are not just seeing the drill.)
- Is request rate up (**Requests per second**)? Higher load = saturation. Normal rate = something got slower.
- CPU / memory: Cloud Run -> service -> *Metrics* (CPU, memory, instance count); Azure -> app -> *Metrics* (`UsageNanoCores`, `WorkingSetBytes`, `Replicas`).
- Node: **event loop lag** panel (a blocked event loop slows every request). Spring: **JVM heap** panel (GC pressure).

## 2. Mitigate
- Saturation: raise max instances / replicas (`gcloud run services update demo-api --max-instances 10`, `az containerapp update -n demo-api -g demo-rg --max-replicas 10`).
- Cold starts (Spring on Cloud Run): set `--min-instances 1` and keep `--cpu-boost`.
- Started after a deploy: roll back ([failed-deployment.md](failed-deployment.md)).

## 3. Verify
p95 under 500 ms for 10 minutes; alert resolved.

## 4. Follow-up
If load-related, add an autoscaling rule or load test; record it in the backlog.
