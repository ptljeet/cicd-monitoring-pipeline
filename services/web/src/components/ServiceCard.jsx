import { useEffect, useState } from "react";
import { timedFetch } from "../lib/api.js";

const POLL_MS = 5000;

export default function ServiceCard({ target }) {
  const [state, setState] = useState({ up: null, ms: null, version: "-" });

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      const r = await timedFetch(target.base + target.health);
      if (!cancelled) setState({ up: r.ok, ms: r.ms, version: r.data?.version ?? "-" });
    }
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, [target]);

  const label = state.up === null ? "CHECKING" : state.up ? "UP" : "DOWN";
  return (
    <div className="card">
      <div className="row between">
        <h2>{target.label}</h2>
        <span className={`badge ${label.toLowerCase()}`}>{label}</span>
      </div>
      <dl className="facts">
        <dt>Endpoint</dt><dd><code>{target.base}{target.health}</code></dd>
        <dt>Latency</dt><dd>{state.ms === null ? "-" : `${state.ms} ms`}</dd>
        <dt>Deployed version</dt><dd><code>{String(state.version).slice(0, 7)}</code></dd>
      </dl>
    </div>
  );
}
