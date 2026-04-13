const MODES = [
  { id: "highway", label: "1-Lane Highway", icon: "→", desc: "Single-direction cellular automaton" },
  { id: "bidir",   label: "2-Lane Road",    icon: "⇄", desc: "Two directions, opposing flow" },
  { id: "city",    label: "4-Route Crossroad", icon: "✛", desc: "4-direction city intersection" },
];

export default function Navbar({ mode, onChange }) {
  return (
    <nav className="navbar">
      <div className="nav-brand">
        <div className="nav-logo" />
        <div>
          <div className="nav-title">Smart City Traffic Simulator</div>
          <div className="nav-sub">Cellular-automaton experiments</div>
        </div>
      </div>
      <div className="nav-tabs">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={`nav-tab ${mode === m.id ? "active" : ""}`}
            onClick={() => onChange(m.id)}
            title={m.desc}
          >
            <span className="nav-tab-icon">{m.icon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

export { MODES };
