# Suggested backlog (open each as a GitHub Issue; one PR per story)

Sprint 1 - foundations
- [ ] As a developer I want every PR tested automatically so regressions are caught (CI workflow)
- [ ] As a developer I want the stack to run with one command (docker compose)
- [ ] As an operator I want a /metrics endpoint on each service so I can graph request rate, errors and latency

Sprint 2 - delivery
- [ ] As a team I want images built and deployed to Cloud Run on merge to main, with no stored cloud passwords (OIDC)
- [ ] As a team I want a smoke test that fails the deploy if the new version is not live
- [ ] As a team I want automatic rollback when the smoke test fails
- [ ] As a team I want the same pipeline in Jenkins for environments that use it

Sprint 3 - observability
- [ ] As an operator I want a Grafana dashboard for request rate, error ratio and p95
- [ ] As an operator I want alerts for down / errors / latency with a runbook link in each
- [ ] As an operator I want Cloud Monitoring and Azure Monitor alerts so cloud deployments are covered too
- [ ] As a developer I want structured JSON logs with a request id so I can trace one request

Sprint 4 - hardening
- [ ] Add Azure deploy workflow with environment approval
- [ ] Alert rule unit tests in CI (promtool)
- [ ] Dependabot for npm / Maven / Actions / Docker
- [ ] Run a failure drill and write the postmortem
