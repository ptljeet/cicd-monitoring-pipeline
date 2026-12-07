# Runbook: Service down

**Alerts:** `InstanceDown` (`up == 0`), `<app>-no-replicas` (Azure), uptime check failing (GCP)
**Meaning:** Prometheus cannot scrape the service, there are zero running replicas, or `/health` fails from several locations.
**Impact:** full outage of that service. **Severity: critical.**

## 1. Confirm
- Open the service URL + `/health` in a browser or `curl -i`.
- **Local:** `docker compose ps`, `docker compose logs <service> --tail 100`
- **GCP:** `gcloud run services describe demo-api --region us-central1` - look at `Ready` condition and latest revision.
- **Azure:** `az containerapp revision list -n demo-api -g demo-rg -o table` and `az containerapp logs show -n demo-api -g demo-rg --tail 100`; system logs: query #5 in `monitoring/azure/queries.kql`.

## 2. Common causes
| Symptom in logs | Cause | Fix |
|---|---|---|
| Container exits immediately | bad env var / startup exception | fix config, redeploy |
| `OOMKilled` / memory limit | not enough memory (Spring needs >= 512 MiB) | raise memory |
| Image pull error | registry permission or wrong tag | check AcrPull / Artifact Registry reader role and the tag |
| Port mismatch | app not listening on `$PORT` (8080) | align target port and `PORT` |
| Just after deploy | bad release | roll back |

## 3. Mitigate
Roll back to the last good revision ([failed-deployment.md](failed-deployment.md)). For a crash loop caused by config, redeploy with the previous config.

## 4. Verify and escalate
`/health` returns 200 with the expected version; alert resolved. Escalate to team lead if not restored within 15 minutes.
