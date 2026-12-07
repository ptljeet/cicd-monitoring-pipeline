.PHONY: up down test traffic incident rules
up:        ## build and start everything locally
	docker compose up --build -d
	@echo "UI http://localhost:8000 | Grafana http://localhost:3000 (admin/admin) | Prometheus http://localhost:9090"
down:
	docker compose down -v
test:      ## run all unit tests
	cd services/api && npm install && npm test
	cd services/web && npm install && npm test
	cd services/orders && mvn -B verify
traffic:   ## 60s of mixed traffic
	./scripts/traffic.sh mixed 60
incident:  ## scripted failure drill (~5 min)
	./scripts/demo-incident.sh
rules:     ## validate and unit-test the Prometheus rules (needs Docker)
	docker run --rm --entrypoint promtool -v $(PWD)/monitoring:/m prom/prometheus:v2.54.1 check rules /m/rules.yml /m/alerts.yml
	docker run --rm --entrypoint promtool -v $(PWD)/monitoring:/m prom/prometheus:v2.54.1 test rules /m/tests/alerts_test.yml
