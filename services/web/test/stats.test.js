import test from "node:test";
import assert from "node:assert/strict";
import { percentile, summarize, pickKind } from "../src/lib/stats.js";

test("percentile uses nearest-rank", () => {
  const v = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  assert.equal(percentile(v, 50), 50);
  assert.equal(percentile(v, 95), 100);
  assert.equal(percentile([], 95), 0);
});

test("summarize computes error rate and latency percentiles", () => {
  const s = summarize([
    { ok: true, ms: 10 },
    { ok: true, ms: 20 },
    { ok: false, ms: 30 },
    { ok: true, ms: 40 },
  ]);
  assert.equal(s.total, 4);
  assert.equal(s.errors, 1);
  assert.equal(s.errorRate, 0.25);
  assert.equal(s.p50, 20);
});

test("summarize handles no samples", () => {
  assert.deepEqual(summarize([]), { total: 0, errors: 0, errorRate: 0, p50: 0, p95: 0 });
});

test("mixed scenario is 80/10/10 healthy/slow/error", () => {
  assert.equal(pickKind("mixed", () => 0.1), "health");
  assert.equal(pickKind("mixed", () => 0.85), "slow");
  assert.equal(pickKind("mixed", () => 0.95), "error");
  assert.equal(pickKind("error"), "error");
});
