import express from "express";
import client from "prom-client";
import { randomUUID } from "node:crypto";

// One JSON object per line on stdout. Cloud Run / Cloud Logging reads `severity`
// and `message`; Azure Log Analytics stores the whole line so KQL can parse_json() it.
const defaultLog = (entry) => console.log(JSON.stringify(entry));

export function createApp({ log = defaultLog } = {}) {
  const app = express();
  const version = process.env.APP_VERSION ?? "dev";

  // ---- Metrics (Prometheus format) ---------------------------------------
  const registry = new client.Registry();
  client.collectDefaultMetrics({ register: registry });

  const httpRequests = new client.Counter({
    name: "http_requests_total",
    help: "Total HTTP requests",
    labelNames: ["method", "route", "status"],
    registers: [registry],
  });
  const httpDuration = new client.Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request duration in seconds",
    labelNames: ["method", "route", "status"],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2],
    registers: [registry],
  });
  const inFlight = new client.Gauge({
    name: "http_requests_in_flight",
    help: "Requests currently being processed",
    registers: [registry],
  });

  app.disable("x-powered-by");

  // ---- CORS (the React UI is served from a different origin) -------------
  app.use((req, res, next) => {
    res.set("Access-Control-Allow-Origin", process.env.CORS_ORIGIN ?? "*");
    res.set("Access-Control-Allow-Headers", "Content-Type, X-Request-Id");
    res.set("Access-Control-Expose-Headers", "X-Request-Id");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  // ---- Request id + metrics + access log ---------------------------------
  app.use((req, res, next) => {
    const requestId = req.get("x-request-id") ?? randomUUID();
    res.set("X-Request-Id", requestId);
    const stopTimer = httpDuration.startTimer();
    inFlight.inc();

    res.on("finish", () => {
      inFlight.dec();
      // req.route is only set for matched routes; "unmatched" keeps label cardinality bounded.
      const route = req.route?.path ?? "unmatched";
      const labels = { method: req.method, route, status: res.statusCode };
      httpRequests.inc(labels);
      const seconds = stopTimer(labels);
      if (route !== "/metrics") {
        log({
          severity: res.statusCode >= 500 ? "ERROR" : "INFO",
          message: `${req.method} ${req.originalUrl} ${res.statusCode}`,
          requestId,
          route,
          status: res.statusCode,
          durationMs: Math.round(seconds * 1000),
          version,
        });
      }
    });
    next();
  });

  // ---- Routes -------------------------------------------------------------
  app.get("/", (_req, res) => res.json({ service: "api-service", version }));
  app.get("/health", (_req, res) => res.json({ status: "ok", version }));
  app.get("/slow", async (_req, res) => {
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 700));
    res.json({ slow: true });
  });
  app.get("/error", (_req, res) => res.status(500).json({ error: "simulated failure" }));
  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", registry.contentType);
    res.end(await registry.metrics());
  });
  return app;
}
