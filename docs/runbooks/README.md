# Runbooks

One page per alert. Each alert's `runbook_url` (Prometheus) / documentation field (Cloud Monitoring) / description (Azure Monitor) points here.

| Alert | Severity | Runbook |
|---|---|---|
| InstanceDown / no replicas / uptime check failing | critical | [instance-down.md](instance-down.md) |
| HighErrorRate / 5xx ratio | warning | [high-error-rate.md](high-error-rate.md) |
| HighLatencyP95 | warning | [high-latency.md](high-latency.md) |
| Deployment failed or bad release | - | [failed-deployment.md](failed-deployment.md) |

**Runbook format:** what the alert means -> impact -> how to confirm (3 minutes) -> fix / mitigate -> escalate -> after the incident.
**Rule of thumb:** if a deploy happened shortly before the alert, roll back first, investigate second.
