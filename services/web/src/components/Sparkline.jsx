/** Tiny inline SVG chart of recent latencies; red dots are failed requests. */
export default function Sparkline({ samples, width = 520, height = 80 }) {
  if (samples.length < 2) return <div className="spark empty">No data yet - start the generator</div>;
  const max = Math.max(...samples.map((s) => s.ms), 100);
  const step = width / (samples.length - 1);
  const points = samples.map((s, i) => `${(i * step).toFixed(1)},${(height - (s.ms / max) * (height - 6) - 3).toFixed(1)}`);
  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Recent request latencies">
      <polyline fill="none" stroke="currentColor" strokeWidth="1.5" points={points.join(" ")} />
      {samples.map((s, i) => !s.ok && (
        <circle key={i} cx={i * step} cy={height - (s.ms / max) * (height - 6) - 3} r="3" fill="#dc2626" />
      ))}
    </svg>
  );
}
