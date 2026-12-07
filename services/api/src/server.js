import { createApp } from "./app.js";

const port = process.env.PORT || 8080;
const server = createApp().listen(port, () =>
  console.log(JSON.stringify({ severity: "INFO", message: `api-service listening on :${port}` })));

// Cloud Run and Azure Container Apps send SIGTERM before stopping an instance.
// Stop accepting new connections and let in-flight requests finish.
function shutdown(signal) {
  console.log(JSON.stringify({ severity: "NOTICE", message: `${signal} received, draining` }));
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
