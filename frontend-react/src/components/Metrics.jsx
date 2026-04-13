const ROWS = [
  ["Tick", "tick"],
  ["Live cars", "live_cars"],
  ["Exited", "exited_total"],
  ["Throughput", "throughput_last_tick"],
  ["Avg speed", "avg_speed"],
  ["Stopped", "stopped"],
];

export default function Metrics({ metrics }) {
  const m = metrics || {};
  return (
    <section id="metrics">
      {ROWS.map(([label, key]) => (
        <div key={key} className="metric">
          <span className="label">{label}</span>
          <span className="value">{m[key] ?? 0}</span>
        </div>
      ))}
    </section>
  );
}
