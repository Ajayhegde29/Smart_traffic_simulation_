const API = "http://127.0.0.1:5000";

export async function fetchGrid() {
  const res = await fetch(`${API}/grid`);
  return res.json();
}

export async function fetchMetrics() {
  const res = await fetch(`${API}/metrics`);
  return res.json();
}

export async function resetSim(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API}/reset?${qs}`);
  return res.json();
}

export async function optimize() {
  const res = await fetch(`${API}/optimize`, { method: "POST" });
  return res.json();
}

export async function fetchBidirGrid() {
  const res = await fetch(`${API}/bidir/grid`);
  return res.json();
}
export async function fetchBidirMetrics() {
  const res = await fetch(`${API}/bidir/metrics`);
  return res.json();
}
export async function resetBidir(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API}/bidir/reset?${qs}`);
  return res.json();
}

export async function fetchCityGrid() {
  const res = await fetch(`${API}/city/grid`);
  return res.json();
}
export async function fetchCityMetrics() {
  const res = await fetch(`${API}/city/metrics`);
  return res.json();
}
export async function resetCity(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API}/city/reset?${qs}`);
  return res.json();
}

export async function tuneSim(params) {
  const qs = new URLSearchParams(params).toString();
  await fetch(`${API}/tune?${qs}`);
}
export async function tuneBidir(params) {
  const qs = new URLSearchParams(params).toString();
  await fetch(`${API}/bidir/tune?${qs}`);
}
export async function tuneCity(params) {
  const qs = new URLSearchParams(params).toString();
  await fetch(`${API}/city/tune?${qs}`);
}
