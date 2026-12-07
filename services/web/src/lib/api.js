/** fetch wrapper that never throws: returns { ok, status, ms, data } so callers can count failures. */
export async function timedFetch(url, options = {}) {
  const start = performance.now();
  try {
    const res = await fetch(url, options);
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON body */ }
    return { ok: res.ok, status: res.status, ms: Math.round(performance.now() - start), data };
  } catch {
    // Network error / CORS / service down
    return { ok: false, status: 0, ms: Math.round(performance.now() - start), data: null };
  }
}
