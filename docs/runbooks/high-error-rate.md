# Runbook: High error rate (5xx > 5%)

**Alert:** `HighErrorRate` (Prometheus), "Cloud Run - 5xx error ratio above 5%" (Cloud Monitoring), `<app>-5xx` (Azure Monitor)
**Meaning:** more than 5% of requests to a service have returned HTTP 5xx for at least 1-2 minutes.
**Impact:** users see failures. The UI "Orders" and traffic panels will show errors.

## 1. Confirm (3 min)
- Grafana -> *Service Overview* -> **Error ratio** panel. Which `job` is affected? Is it still rising?
- Which route? Grafana **Requests by route** panel, or in Prometheus:
  `sum by (route) (rate(http_requests_total{status=~"5.."}[5m]))` (Node) /
  `sum by (uri) (rate(http_server_requests_seconds_count{status=~"5.."}[5m]))` (Spring).
- Did a deploy just happen? Check the latest GitHub Actions run / Jenkins build time vs. alert start time.

## 2. Look at logs
- **GCP:** Cloud Logging -> `resource.type="cloud_run_revision" AND resource.labels.service_name="demo-api" AND severity>=ERROR`
- **Azure:** Log Analytics -> run query #2 in `monitoring/azure/queries.kql` (structured errors with `requestId`).
- **Local:** `docker compose logs api orders --since 10m`
- Take one `requestId` and follow it end to end.

## 3. Mitigate
| Situation | Action |
|---|---|
| Started right after a deploy | **Roll back** - see [failed-deployment.md](failed-deployment.md) |
| Only one route (e.g. `/error`) | Not an outage; if it is a known simulator route, silence the alert and note it |
| Dependency or config problem | Fix the config / env var, redeploy |
| Unknown | Escalate (below) after 15 minutes |

## 4. Verify recovery
Error ratio below 5% for 5 minutes; the alert resolves by itself; smoke-test `/health` returns the expected version.

## 5. Escalate
Engineer on call -> team lead. Include: alert name, start time, affected service, last deploy SHA, what you already tried.

## 6. After
Write a short postmortem: [../postmortems/TEMPLATE.md](../postmortems/TEMPLATE.md).

> **Drill it locally:** `./scripts/demo-incident.sh` reproduces this alert end to end.
