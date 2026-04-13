import { useCallback, useEffect, useState } from "react";
import Controls from "./components/Controls.jsx";
import Canvas from "./components/Canvas.jsx";
import BidirCanvas from "./components/BidirCanvas.jsx";
import CityCanvas from "./components/CityCanvas.jsx";
import Metrics from "./components/Metrics.jsx";
import GAPanel from "./components/GAPanel.jsx";
import Scenarios, { SCENARIOS } from "./components/Scenarios.jsx";
import Navbar from "./components/Navbar.jsx";
import { resetSim, optimize, resetBidir, resetCity, tuneSim, tuneBidir, tuneCity } from "./api.js";
import { useSimLoop } from "./hooks/useSimLoop.js";

const DEFAULT_HIGHWAY = { ...SCENARIOS[1].config, max_speed: 2, tick_ms: 200 };

const DEFAULT_BIDIR = {
  rows: 20, cols: 100, density: 0.15, max_speed: 5,
  num_signals: 2, signal_period: 10, slowdown_prob: 0.2, seed: 42, tick_ms: 100,
};

const DEFAULT_CITY = {
  h_roads: 4, v_roads: 4, length: 60, spawn_rate: 0.04,
  max_speed: 2, signal_period: 12, slowdown_prob: 0.1, seed: 42, tick_ms: 280,
};

export default function App() {
  const [mode, setMode] = useState("highway");
  const [running, setRunning] = useState(true);

  // Highway state
  const [config, setConfig] = useState(DEFAULT_HIGHWAY);
  const [gridData, setGridData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [dims, setDims] = useState({ rows: DEFAULT_HIGHWAY.rows, cols: DEFAULT_HIGHWAY.cols });
  const [gaStatus, setGaStatus] = useState("");
  const [gaResult, setGaResult] = useState(null);
  const [gaRunning, setGaRunning] = useState(false);
  const [activeScenario, setActiveScenario] = useState(SCENARIOS[1].id);

  // Bidir & city state
  const [bidirConfig, setBidirConfig] = useState(DEFAULT_BIDIR);
  const [bidirData, setBidirData] = useState(null);
  const [bidirMetrics, setBidirMetrics] = useState(null);

  const [cityConfig, setCityConfig] = useState(DEFAULT_CITY);
  const [cityData, setCityData] = useState(null);
  const [cityMetrics, setCityMetrics] = useState(null);

  const handleReset = useCallback(async () => {
    try {
      const { tick_ms, ...rest } = config;
      const data = await resetSim(rest);
      setDims({ rows: data.rows, cols: data.cols });
      setMetrics(data);
      setGridData(null);
    } catch (e) {
      alert("Could not reach backend at http://127.0.0.1:5000. Is Flask running?");
    }
  }, [config]);

  const handlePickScenario = useCallback(async (s) => {
    setActiveScenario(s.id);
    const next = { ...s.config, tick_ms: config.tick_ms };
    setConfig(next);
    const { tick_ms, ...rest } = next;
    try {
      const data = await resetSim(rest);
      setDims({ rows: data.rows, cols: data.cols });
      setMetrics(data);
      setGridData(null);
    } catch (e) { /* ignore */ }
  }, [config.tick_ms]);

  const handleBidirReset = useCallback(async () => {
    try {
      const { tick_ms, ...rest } = bidirConfig;
      const data = await resetBidir(rest);
      setBidirMetrics(data);
      setBidirData(null);
    } catch (e) { /* ignore */ }
  }, [bidirConfig]);

  const handleCityReset = useCallback(async () => {
    try {
      const { tick_ms, ...rest } = cityConfig;
      const data = await resetCity(rest);
      setCityMetrics(data);
      setCityData(null);
    } catch (e) { /* ignore */ }
  }, [cityConfig]);

  useEffect(() => {
    handleReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode === "bidir" && !bidirData) handleBidirReset();
    if (mode === "city" && !cityData) handleCityReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    const id = setTimeout(() => {
      tuneSim({ max_speed: config.max_speed, density: config.density }).catch(() => {});
    }, 120);
    return () => clearTimeout(id);
  }, [config.max_speed, config.density]);

  useEffect(() => {
    const id = setTimeout(() => {
      tuneBidir({ max_speed: bidirConfig.max_speed, density: bidirConfig.density }).catch(() => {});
    }, 120);
    return () => clearTimeout(id);
  }, [bidirConfig.max_speed, bidirConfig.density]);

  useEffect(() => {
    const id = setTimeout(() => {
      tuneCity({ max_speed: cityConfig.max_speed, spawn_rate: cityConfig.spawn_rate }).catch(() => {});
    }, 120);
    return () => clearTimeout(id);
  }, [cityConfig.max_speed, cityConfig.spawn_rate]);

  const currentTickMs =
    mode === "highway" ? Number(config.tick_ms) || 100
    : mode === "bidir" ? Number(bidirConfig.tick_ms) || 100
    : Number(cityConfig.tick_ms) || 120;

  useSimLoop({
    running,
    tickMs: currentTickMs,
    mode,
    onData: ({ grid, metrics }) => {
      if (mode === "highway") { setGridData(grid); setMetrics(metrics); }
      else if (mode === "bidir") { setBidirData(grid); setBidirMetrics(metrics); }
      else { setCityData(grid); setCityMetrics(metrics); }
    },
  });

  const handleOptimize = useCallback(async () => {
    setGaRunning(true);
    setGaStatus("running…");
    const wasRunning = running;
    setRunning(false);
    try {
      const data = await optimize();
      if (!data.ok) {
        setGaStatus(`error: ${data.error || "unknown"}`);
        return;
      }
      setGaStatus(`done · ${data.generations} gens · pop ${data.pop_size} · ${data.n_ticks} ticks`);
      setGaResult(data);
    } catch (e) {
      console.error(e);
      setGaStatus("error (see console)");
    } finally {
      setGaRunning(false);
      if (wasRunning) setRunning(true);
    }
  }, [running]);

  return (
    <>
      <Navbar mode={mode} onChange={setMode} />

      {mode === "highway" && (
        <div className="app-layout">
          <aside className="sidebar">
            <Scenarios activeId={activeScenario} onPick={handlePickScenario} />
            <Controls
              config={config}
              setConfig={setConfig}
              running={running}
              onReset={handleReset}
              onToggle={() => setRunning((r) => !r)}
              onOptimize={handleOptimize}
              gaRunning={gaRunning}
            />
          </aside>
          <main className="main-col">
            <Canvas gridData={gridData} rows={dims.rows} cols={dims.cols} tickMs={currentTickMs} />
            <Metrics metrics={metrics} />
            <GAPanel result={gaResult} status={gaStatus} />
          </main>
        </div>
      )}

      {mode === "bidir" && (
        <div className="app-layout">
          <aside className="sidebar">
            <SimpleControls
              title="2-Lane Bidirectional"
              config={bidirConfig}
              setConfig={setBidirConfig}
              onReset={handleBidirReset}
              onToggle={() => setRunning((r) => !r)}
              running={running}
              fields={BIDIR_FIELDS}
              legend={[
                { color: "#22d3ee", label: "East-bound" },
                { color: "#f472b6", label: "West-bound" },
              ]}
            />
          </aside>
          <main className="main-col">
            <BidirCanvas data={bidirData} />
            <Metrics metrics={bidirMetrics} />
          </main>
        </div>
      )}

      {mode === "city" && (
        <div className="app-layout">
          <aside className="sidebar">
            <SimpleControls
              title="4-Route City Grid"
              config={cityConfig}
              setConfig={setCityConfig}
              onReset={handleCityReset}
              onToggle={() => setRunning((r) => !r)}
              running={running}
              fields={CITY_FIELDS}
              legend={[
                { color: "#22d3ee", label: "E/W traffic" },
                { color: "#f472b6", label: "N/S traffic" },
                { color: "#22c55e", label: "Green light" },
                { color: "#ef4444", label: "Red light" },
              ]}
            />
          </aside>
          <main className="main-col">
            <CityCanvas data={cityData} tickMs={currentTickMs} />
            <Metrics metrics={cityMetrics} />
          </main>
        </div>
      )}
    </>
  );
}

const BIDIR_FIELDS = [
  { key: "max_speed", label: "Car speed", min: 1, max: 10 },
  { key: "density", label: "Traffic density", min: 0, max: 1, step: 0.05 },
  { key: "tick_ms", label: "Sim speed (ms)", min: 20, max: 2000, step: 10 },
];

const CITY_FIELDS = [
  { key: "max_speed", label: "Car speed", min: 1, max: 6 },
  { key: "spawn_rate", label: "Traffic density", min: 0, max: 0.5, step: 0.01 },
  { key: "tick_ms", label: "Sim speed (ms)", min: 20, max: 2000, step: 10 },
];

function SimpleControls({ title, config, setConfig, onReset, onToggle, running, fields, legend }) {
  return (
    <div id="controls" className="card">
      <div className="card-header">
        {title}
        <span className={`status-dot ${running ? "" : "paused"}`}>
          {running ? "running" : "paused"}
        </span>
      </div>
      <div className="card-body">
        {fields.map((f) => (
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
      {legend && (
        <div className="legend">
          {legend.map((l) => (
            <div className="legend-item" key={l.label}>
              <span className="legend-swatch" style={{ background: l.color }} />
              <span>{l.label}</span>
            </div>
          ))}
        </div>
      )}
      <div className="button-row">
        <button className="btn-primary" onClick={onReset}>Reset Simulation</button>
        <button className="btn-secondary" onClick={onToggle}>
          {running ? "Pause" : "Start"}
        </button>
      </div>
    </div>
  );
}
