import { useEffect, useRef, useState } from "react";
import { targets } from "../config.js";
import { timedFetch } from "../lib/api.js";
import { pickKind, summarize } from "../lib/stats.js";
import Sparkline from "./Sparkline.jsx";

const WINDOW = 150; // samples kept for the stats and chart

export default function TrafficGenerator() {
  const [targetKey, setTargetKey] = useState("node");
  const [scenario, setScenario] = useState("mixed");
  const [rps, setRps] = useState(5);
  const [running, setRunning] = useState(false);
  const [samples, setSamples] = useState([]);
  const [sent, setSent] = useState(0);

  // Keep the latest settings in a ref so the interval callback never goes stale.
  const settings = useRef({ targetKey, scenario });
  settings.current = { targetKey, scenario };

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(async () => {
      const t = targets[settings.current.targetKey];
      const kind = pickKind(settings.current.scenario);
      const r = await timedFetch(t.base + t[kind]);
      setSent((n) => n + 1);
      setSamples((prev) => [...prev, { ok: r.ok, ms: r.ms }].slice(-WINDOW));
    }, 1000 / rps);
    return () => clearInterval(id);
  }, [running, rps]);

  const s = summarize(samples);
  return (
    <section className="card">
      <div className="row between">
        <h2>Traffic generator</h2>
        <span className="muted">Watch the same load appear in Grafana and trip alerts</span>
      </div>

      <div className="controls">
        <label>Target
          <select value={targetKey} onChange={(e) => setTargetKey(e.target.value)}>
            {Object.entries(targets).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
          </select>
        </label>
        <label>Scenario
          <select value={scenario} onChange={(e) => setScenario(e.target.value)}>
            <option value="health">Healthy (fast 200s)</option>
            <option value="slow">Slow (300-1000 ms)</option>
            <option value="error">Failing (500s)</option>
            <option value="mixed">Mixed (80/10/10)</option>
          </select>
        </label>
        <label>Rate: {rps} req/s
          <input type="range" min="1" max="20" value={rps} onChange={(e) => setRps(Number(e.target.value))} />
        </label>
        <button className={running ? "danger" : "primary"} onClick={() => setRunning((r) => !r)}>
          {running ? "Stop" : "Start"}
        </button>
        <button onClick={() => { setSamples([]); setSent(0); }}>Reset</button>
      </div>

      <div className="stats">
        <div><span className="big">{sent}</span><span className="muted">sent</span></div>
        <div><span className={`big ${s.errorRate > 0.05 ? "bad" : ""}`}>{(s.errorRate * 100).toFixed(1)}%</span><span className="muted">errors (last {WINDOW})</span></div>
        <div><span className="big">{s.p50} ms</span><span className="muted">p50</span></div>
        <div><span className={`big ${s.p95 > 500 ? "bad" : ""}`}>{s.p95} ms</span><span className="muted">p95</span></div>
      </div>
      <Sparkline samples={samples} />
    </section>
  );
}
