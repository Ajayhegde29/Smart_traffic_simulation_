export default function GAPanel({ result, status }) {
  if (!status && !result) return null;
  return (
    <section id="ga-panel">
      <div className="ga-title">Genetic Algorithm · {status || "idle"}</div>
      <div className="ga-grid">
        <div className="ga-cell">
          <span className="label">Baseline throughput</span>
          <span className="value">{result?.baseline_fitness ?? "–"}</span>
        </div>
        <div className="ga-cell highlight">
          <span className="label">Optimized throughput</span>
          <span className="value">{result?.best_fitness ?? "–"}</span>
        </div>
        <div className="ga-cell improvement">
          <span className="label">Improvement</span>
          <span className="value">
            {result?.improvement_pct == null ? "–" : `${result.improvement_pct}%`}
          </span>
        </div>
        <div className="ga-cell">
          <span className="label">Best periods</span>
          <span className="value">{result?.best_periods?.join(", ") ?? "–"}</span>
        </div>
        <div className="ga-cell">
          <span className="label">Best offsets</span>
          <span className="value">{result?.best_offsets?.join(", ") ?? "–"}</span>
        </div>
        <div className="ga-cell">
          <span className="label">Generations</span>
          <span className="value">{result?.generations ?? "–"}</span>
        </div>
      </div>
    </section>
  );
}
