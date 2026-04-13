const FIELDS = [
  { key: "max_speed", label: "Car speed", min: 1, max: 10 },
  { key: "density", label: "Traffic density", min: 0, max: 1, step: 0.05 },
  { key: "tick_ms", label: "Sim speed (ms)", min: 20, max: 2000, step: 10 },
];

export default function Controls({ config, setConfig, running, onReset, onToggle, onOptimize, gaRunning }) {
  return (
    <div id="controls" className="card">
      <div className="card-header">
        Parameters
        <span className={`status-dot ${running ? "" : "paused"}`}>
          {running ? "running" : "paused"}
        </span>
      </div>
      <div className="card-body">
        {FIELDS.map((f) => (
          <label key={f.key} className="slider-label">
            <div className="slider-row">
              <span>{f.label}</span>
              <span className="slider-value">{config[f.key]}</span>
            </div>
            <input
              type="range"
              value={config[f.key]}
              min={f.min}
              max={f.max}
              step={f.step ?? 1}
              onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="button-row">
        <button className="btn-primary" onClick={onReset}>Reset Simulation</button>
        <button className="btn-secondary" onClick={onToggle}>
          {running ? "Pause" : "Start"}
        </button>
        <button className="btn-success" onClick={onOptimize} disabled={gaRunning}>
          {gaRunning ? "Optimizing…" : "Optimize (GA)"}
        </button>
      </div>
    </div>
  );
}
