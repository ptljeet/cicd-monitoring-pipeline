# Architecture

```mermaid
flowchart LR
  dev[Developer] -->|PR| gh[GitHub]
  gh -->|CI: tests + image build + rule tests| ci[GitHub Actions]
  gh -.->|same stages| jk[Jenkins]
  ci -->|merge to main, approval| gcp[(Cloud Run: web, api, orders)]
  ci -->|manual run, approval| az[(Azure Container Apps: web, api, orders)]
  user[Browser] --> web[React UI - nginx]
  web -->|fetch| api[Node API]
  web -->|fetch| orders[Spring Boot orders]
  prom[Prometheus] -->|scrape /metrics, /actuator/prometheus| api
  prom --> orders
  graf[Grafana] --> prom
  gcp --> cm[Cloud Monitoring + Logging]
  az --> am[Azure Monitor + Log Analytics]
```

| Piece | Local | GCP | Azure |
|---|---|---|---|
| Containers | docker compose | Cloud Run | Container Apps |
| Image registry | local | Artifact Registry | ACR |
| Metrics / alerts | Prometheus + Grafana | Cloud Monitoring | Azure Monitor |
| Logs | `docker compose logs` | Cloud Logging | Log Analytics (KQL) |
| Deploy auth | - | Workload Identity Federation | OIDC federated credential |

**Key decisions**
- *Keyless auth (OIDC):* GitHub proves who it is with a short-lived token, so no cloud passwords are stored.
- *Runtime config for the UI:* one image, URLs injected at start (`/config.js`), so the same image runs locally, on GCP and on Azure.
- *Recording rules:* Node and Spring name metrics differently; rules normalise them so dashboard and alerts are written once.
- *Version in `/health`:* the smoke test greps for the commit SHA, proving the new revision is the one serving traffic.
