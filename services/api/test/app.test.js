import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

const silent = () => {};

async function withServer(fn, log = silent) {
  const server = createApp({ log }).listen(0);
  const base = `http://localhost:${server.address().port}`;
  try { await fn(base); } finally { server.close(); }
}

test("health endpoint reports status and version", () => withServer(async (b) => {
  const r = await fetch(`${b}/health`);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.status, "ok");
  assert.ok(body.version);
}));

test("metrics endpoint exposes request counter", () => withServer(async (b) => {
  await fetch(`${b}/health`);
  const text = await (await fetch(`${b}/metrics`)).text();
  assert.match(text, /http_requests_total\{[^}]*route="\/health"/);
}));

test("error endpoint returns 500 and is counted as 5xx", () => withServer(async (b) => {
  assert.equal((await fetch(`${b}/error`)).status, 500);
  const text = await (await fetch(`${b}/metrics`)).text();
  assert.match(text, /http_requests_total\{[^}]*route="\/error",status="500"/);
}));

test("unknown paths are labelled 'unmatched' (bounded metric cardinality)", () => withServer(async (b) => {
  assert.equal((await fetch(`${b}/does-not-exist-123`)).status, 404);
  const text = await (await fetch(`${b}/metrics`)).text();
  assert.match(text, /route="unmatched"/);
  assert.doesNotMatch(text, /does-not-exist-123/);
}));

test("CORS preflight is answered for the browser UI", () => withServer(async (b) => {
  const r = await fetch(`${b}/health`, { method: "OPTIONS" });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("access-control-allow-origin"), "*");
}));

test("every request gets an X-Request-Id and a structured log line", async () => {
  const lines = [];
  await withServer(async (b) => {
    const r = await fetch(`${b}/health`, { headers: { "x-request-id": "abc-123" } });
    assert.equal(r.headers.get("x-request-id"), "abc-123");
    await new Promise((res) => setTimeout(res, 20));
  }, (entry) => lines.push(entry));
  const entry = lines.find((l) => l.requestId === "abc-123");
  assert.ok(entry, "expected a log entry for the request");
  assert.equal(entry.severity, "INFO");
  assert.equal(entry.status, 200);
});
