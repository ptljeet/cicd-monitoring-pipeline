# Cloud CI/CD & Monitoring Pipeline - GCP and Azure

A demo project showing how a small multi-service application is built, tested, containerised, deployed to **GCP Cloud Run** and **Azure Container Apps**, and monitored with **Prometheus/Grafana**, **Cloud Monitoring** and **Azure Monitor**.

| Service | Tech | Port (local) | Metrics |
|---|---|---|---|
| `services/web` | React (Vite) served by nginx | 8000 | - |
| `services/api` | Node.js / Express | 8080 | `/metrics` (prom-client) |
| `services/orders` | Spring Boot 3 / Java 21 | 8081 | `/actuator/prometheus` (Micrometer) |

Pipelines: **GitHub Actions** (`.github/workflows`) and **Jenkins** (`Jenkinsfile`). Architecture and design decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

> Personal demo project. Cloud deploys use your own accounts and can incur cost - run the teardown scripts when finished.

## 1. Run everything locally (no cloud account)
```bash
docker compose up --build
```
| What | URL |
|---|---|
| UI (traffic generator, orders) | http://localhost:8000 |
| Grafana (admin / admin) -> *Service Overview* | http://localhost:3000 |
| Prometheus alerts | http://localhost:9090/alerts |

Generate load from the UI, or `./scripts/traffic.sh mixed 60`. Run the scripted failure drill: `./scripts/demo-incident.sh`.

## 2. Tests
```bash
make test        # or run each: (cd services/api && npm install && npm test), (cd services/web && ...), (cd services/orders && mvn verify)
make rules       # lint + unit test the Prometheus alert rules (needs Docker)
```
Run `npm install` once in `services/api` and `services/web` and commit the generated `package-lock.json` files (the Dockerfiles use `npm ci` when a lockfile exists).

## 3. CI/CD with GitHub Actions
| Workflow | Trigger | Does |
|---|---|---|
| `ci.yml` | PRs, feature-branch pushes, and called by deploys | tests for all 3 services, Prometheus rule tests, Docker builds |
| `deploy-gcp.yml` | push to `main` | CI -> approval -> build/push -> Cloud Run -> smoke test (checks commit SHA) -> auto-rollback on failure |
| `deploy-azure.yml` | manual | CI -> approval -> ACR build -> Container Apps update -> smoke test |

Both deploy jobs skip themselves until the repo variables exist.

### GCP setup
```bash
PROJECT_ID=my-proj GITHUB_REPO=ptljeet/cicd-monitoring-pipeline ./scripts/bootstrap-gcp.sh   # prints the variables to add in GitHub
```
Create GitHub environment `production-gcp` (optionally add yourself as required reviewer), push to `main`.
Monitoring: `PROJECT_ID=my-proj ALERT_EMAIL=me@example.com ./scripts/setup-gcp-monitoring.sh`

### Azure setup
```bash
ACR_NAME=myuniqueacr GITHUB_REPO=ptljeet/cicd-monitoring-pipeline ./scripts/bootstrap-azure.sh   # prints secrets and variables
```
Create GitHub environment `production-azure`, then Actions -> *Deploy to Azure Container Apps* -> Run workflow.
Monitoring: `RG=demo-rg ALERT_EMAIL=me@example.com ./scripts/setup-azure-monitoring.sh`; saved log queries in `monitoring/azure/queries.kql`.

### Jenkins
Local demo: `docker compose -f jenkins/docker-compose.yml up --build -d`, then create a Multibranch Pipeline for this repo. Test and build stages need no cloud account; set `DEPLOY_TARGET` to deploy. Edit the `environment` block at the top of the `Jenkinsfile` first.

### Cleanup
`PROJECT_ID=my-proj ./scripts/teardown-gcp.sh` and `./scripts/teardown-azure.sh`

## 4. Monitoring and operations
- Dashboards: `monitoring/grafana/dashboards/service.json` (provisioned automatically)
- Recording rules + alerts: `monitoring/rules.yml`, `monitoring/alerts.yml` (unit-tested in `monitoring/tests/`)
- Cloud Monitoring policies: `monitoring/gcp/*.json`; Azure Monitor alerts: `scripts/setup-azure-monitoring.sh`
- **Runbooks:** [docs/runbooks](docs/runbooks/README.md) | postmortem template: [docs/postmortems/TEMPLATE.md](docs/postmortems/TEMPLATE.md)
- Team process: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md), backlog: [docs/BACKLOG.md](docs/BACKLOG.md)

<<<<<<< HEAD
Before publishing: replace `ptljeet/cicd-monitoring-pipeline` in `monitoring/alerts.yml`, `monitoring/tests/alerts_test.yml` (runbook links) and `.github/CODEOWNERS` with your own.
=======
>>>>>>> 6bd44b279928f14966427037bfe0459618ed4ce9
