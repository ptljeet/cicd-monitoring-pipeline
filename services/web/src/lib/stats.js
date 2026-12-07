// Pure functions (no React, no DOM) so they can be unit-tested with `node --test`.

/** Nearest-rank percentile. p is 0-100. Returns 0 for an empty list. */
export function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

/** samples: [{ ok: boolean, ms: number }] */
export function summarize(samples) {
  const total = samples.length;
  const errors = samples.filter((s) => !s.ok).length;
  const latencies = samples.map((s) => s.ms);
  return {
    total,
    errors,
    errorRate: total === 0 ? 0 : errors / total,
    p50: percentile(latencies, 50),
    p95: percentile(latencies, 95),
  };
}

/** Pick a request kind for a scenario. `rand` is injectable for tests. */
export function pickKind(scenario, rand = Math.random) {
  if (scenario !== "mixed") return scenario;
  const r = rand();
  if (r < 0.8) return "health";
  if (r < 0.9) return "slow";
  return "error";
}
