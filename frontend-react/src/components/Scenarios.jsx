export const SCENARIOS = [
  {
    id: "free",
    name: "Free Flow",
    desc: "Light traffic, cars cruise at max speed",
    config: { rows: 30, cols: 80, density: 0.08, max_speed: 5, num_signals: 2, signal_period: 10, slowdown_prob: 0.1, seed: 42 },
  },
  {
    id: "moderate",
    name: "Moderate",
    desc: "Typical mid-day traffic",
    config: { rows: 30, cols: 80, density: 0.2, max_speed: 5, num_signals: 3, signal_period: 8, slowdown_prob: 0.2, seed: 42 },
  },
  {
    id: "rush",
    name: "Rush Hour",
    desc: "Dense traffic, frequent braking",
    config: { rows: 30, cols: 80, density: 0.35, max_speed: 5, num_signals: 3, signal_period: 12, slowdown_prob: 0.35, seed: 42 },
  },
  {
    id: "gridlock",
    name: "Gridlock",
    desc: "Near-jam density, long reds",
    config: { rows: 30, cols: 80, density: 0.55, max_speed: 4, num_signals: 4, signal_period: 18, slowdown_prob: 0.45, seed: 42 },
  },
  {
    id: "wave",
    name: "Phantom Wave",
    desc: "Spontaneous traffic jams form",
    config: { rows: 30, cols: 120, density: 0.28, max_speed: 5, num_signals: 0, signal_period: 10, slowdown_prob: 0.5, seed: 7 },
  },
  {
    id: "bottleneck",
    name: "Bottleneck",
    desc: "Many signals, forced stops",
    config: { rows: 30, cols: 100, density: 0.22, max_speed: 5, num_signals: 6, signal_period: 10, slowdown_prob: 0.25, seed: 3 },
  },
  {
    id: "sparse",
    name: "Sparse Highway",
    desc: "Wide road, few cars",
    config: { rows: 20, cols: 150, density: 0.05, max_speed: 6, num_signals: 1, signal_period: 15, slowdown_prob: 0.1, seed: 99 },
  },
];

export default function Scenarios({ activeId, onPick }) {
  return (
    <div className="card">
      <div className="card-header">Scenarios</div>
      <div className="card-body scenario-list">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            className={`scenario ${activeId === s.id ? "active" : ""}`}
            onClick={() => onPick(s)}
          >
            <span className="scenario-name">{s.name}</span>
            <span className="scenario-desc">{s.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
