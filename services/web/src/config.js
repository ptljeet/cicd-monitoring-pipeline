const c = window.__CONFIG__ ?? {};

export const config = {
  apiUrl: c.API_URL ?? "http://localhost:8080",
  ordersUrl: c.ORDERS_URL ?? "http://localhost:8081",
  grafanaUrl: c.GRAFANA_URL || "",
  prometheusUrl: c.PROMETHEUS_URL || "",
  version: c.APP_VERSION ?? "dev",
};

// Same behaviour, different URL shapes: Express vs Spring Boot.
export const targets = {
  node: {
    label: "Node API",
    base: config.apiUrl,
    health: "/health",
    slow: "/slow",
    error: "/error",
  },
  spring: {
    label: "Spring Boot Orders",
    base: config.ordersUrl,
    health: "/api/ping",
    slow: "/api/slow",
    error: "/api/error",
  },
};
