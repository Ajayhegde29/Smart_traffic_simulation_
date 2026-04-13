import { useEffect, useRef } from "react";
import { drawVehicle } from "../drawVehicle.js";
import { matchLane, lerp } from "../laneInterp.js";

export default function CityCanvas({ data, tickMs = 280 }) {
  const canvasRef = useRef(null);
  const prevDataRef = useRef(null);
  const tickStartRef = useRef(0);
  const latestDataRef = useRef(null);

  useEffect(() => {
    if (!data) return;
    prevDataRef.current = latestDataRef.current;
    latestDataRef.current = data;
    tickStartRef.current = performance.now();
  }, [data]);

  useEffect(() => {
    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      const canvas = canvasRef.current;
      const curr = latestDataRef.current;
      if (!canvas || !curr) return;

      const prev = prevDataRef.current;
      const dt = performance.now() - tickStartRef.current;
      const t = Math.min(1, dt / Math.max(20, tickMs));

      draw(canvas, curr, prev, t);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [tickMs]);

  return (
    <section id="stage">
      <canvas ref={canvasRef} />
      <div className="stage-caption">
        <b>8 traffic flows</b> on a city grid. Each road has <b>two opposing lanes</b> separated by a dashed yellow line.
        <span style={{ color: "#22d3ee" }}> ● East</span>,
        <span style={{ color: "#fb923c" }}> ● West</span>,
        <span style={{ color: "#f472b6" }}> ● South</span>,
        <span style={{ color: "#a78bfa" }}> ● North</span>.
        Each intersection has 4 small traffic lights (one per approach). When the light on your side is
        <span style={{ color: "#22c55e" }}> green</span> you pass; <span style={{ color: "#ef4444" }}>red</span> you wait.
        Lights are staggered across the grid so the whole city doesn't turn at once.
      </div>
    </section>
  );
}

function draw(canvas, data, prev, t) {
  const { he, hw, vs, vn, road_ys, road_xs, length, signals } = data;

  const margin = 46;
  const cellPx = Math.max(11, Math.floor(760 / length));
  const size = length * cellPx + margin * 2;
  const roadWidth = Math.max(32, cellPx * 5);
  const laneOffset = roadWidth * 0.25;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0a0d14";
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = "#131826";
  let prevY = margin;
  for (const y of [...road_ys, length + 2]) {
    const y1 = prevY;
    const y2 = (y * cellPx) - roadWidth / 2 + margin;
    let prevX = margin;
    for (const x of [...road_xs, length + 2]) {
      const x1 = prevX;
      const x2 = (x * cellPx) - roadWidth / 2 + margin;
      if (x2 - x1 > 10 && y2 - y1 > 10) {
        ctx.fillRect(x1 + 4, y1 + 4, x2 - x1 - 8, y2 - y1 - 8);
      }
      prevX = x2 + roadWidth;
    }
    prevY = y2 + roadWidth;
  }

  ctx.fillStyle = "#1f2636";
  for (const y of road_ys) {
    ctx.fillRect(0, y * cellPx + margin - roadWidth / 2, size, roadWidth);
  }
  for (const x of road_xs) {
    ctx.fillRect(x * cellPx + margin - roadWidth / 2, 0, roadWidth, size);
  }

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 8]);
  for (const y of road_ys) {
    const yy = y * cellPx + margin;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(size, yy);
    ctx.stroke();
  }
  for (const x of road_xs) {
    const xx = x * cellPx + margin;
    ctx.beginPath();
    ctx.moveTo(xx, 0);
    ctx.lineTo(xx, size);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  for (const y of road_ys) {
    const yy = y * cellPx + margin;
    ctx.beginPath();
    ctx.moveTo(0, yy - roadWidth / 2);
    ctx.lineTo(size, yy - roadWidth / 2);
    ctx.moveTo(0, yy + roadWidth / 2);
    ctx.lineTo(size, yy + roadWidth / 2);
    ctx.stroke();
  }
  for (const x of road_xs) {
    const xx = x * cellPx + margin;
    ctx.beginPath();
    ctx.moveTo(xx - roadWidth / 2, 0);
    ctx.lineTo(xx - roadWidth / 2, size);
    ctx.moveTo(xx + roadWidth / 2, 0);
    ctx.lineTo(xx + roadWidth / 2, size);
    ctx.stroke();
  }

  for (let i = 0; i < road_ys.length; i++) {
    for (let j = 0; j < road_xs.length; j++) {
      const sig = signals[i][j];
      const cx = road_xs[j] * cellPx + margin;
      const cy = road_ys[i] * cellPx + margin;

      ctx.fillStyle = "#2a3446";
      ctx.fillRect(cx - roadWidth / 2, cy - roadWidth / 2, roadWidth, roadWidth);

      const ewColor = sig.h_green ? "#22c55e" : "#ef4444";
      const nsColor = sig.v_green ? "#22c55e" : "#ef4444";
      const offset = roadWidth / 2 - 5;
      const lightR = Math.max(4, roadWidth * 0.1);

      drawLight(ctx, cx - offset, cy - laneOffset, lightR, ewColor);
      drawLight(ctx, cx + offset, cy + laneOffset, lightR, ewColor);
      drawLight(ctx, cx + laneOffset, cy - offset, lightR, nsColor);
      drawLight(ctx, cx - laneOffset, cy + offset, lightR, nsColor);
    }
  }

  const carLong = Math.max(8, Math.min(cellPx * 1.3, roadWidth * 0.32));
  const carShort = Math.max(5, Math.min(cellPx - 2, laneOffset * 1.2));

  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < road_ys.length; i++) {
    for (let j = 0; j < road_xs.length; j++) {
      const cx = road_xs[j] * cellPx + margin;
      const cy = road_ys[i] * cellPx + margin;
      const stopDist = roadWidth / 2 + 2;
      ctx.fillRect(cx - stopDist - 2, cy - laneOffset - carShort / 2, 2, carShort);
      ctx.fillRect(cx + stopDist, cy + laneOffset - carShort / 2, 2, carShort);
      ctx.fillRect(cx + laneOffset - carShort / 2, cy - stopDist - 2, carShort, 2);
      ctx.fillRect(cx - laneOffset - carShort / 2, cy + stopDist, carShort, 2);
    }
  }

  const drawLaneH = (currLane, prevLane, cy, color, dir, forward) => {
    const pairs = matchLane(prevLane, currLane, forward);
    for (const [pk, ck] of pairs) {
      const k = pk == null ? ck : lerp(pk, ck, t);
      drawVehicle(
        ctx,
        k * cellPx + margin - carLong / 2,
        cy - carShort / 2,
        carLong,
        carShort,
        color,
        dir
      );
    }
  };
  const drawLaneV = (currLane, prevLane, cx, color, dir, forward) => {
    const pairs = matchLane(prevLane, currLane, forward);
    for (const [pk, ck] of pairs) {
      const k = pk == null ? ck : lerp(pk, ck, t);
      drawVehicle(
        ctx,
        cx - carShort / 2,
        k * cellPx + margin - carLong / 2,
        carShort,
        carLong,
        color,
        dir
      );
    }
  };

  for (let i = 0; i < he.length; i++) {
    const cy = road_ys[i] * cellPx + margin - laneOffset;
    drawLaneH(he[i], prev?.he?.[i], cy, "#22d3ee", "east", true);
  }
  for (let i = 0; i < hw.length; i++) {
    const cy = road_ys[i] * cellPx + margin + laneOffset;
    drawLaneH(hw[i], prev?.hw?.[i], cy, "#fb923c", "west", false);
  }
  for (let j = 0; j < vs.length; j++) {
    const cx = road_xs[j] * cellPx + margin + laneOffset;
    drawLaneV(vs[j], prev?.vs?.[j], cx, "#f472b6", "south", true);
  }
  for (let j = 0; j < vn.length; j++) {
    const cx = road_xs[j] * cellPx + margin - laneOffset;
    drawLaneV(vn[j], prev?.vn?.[j], cx, "#a78bfa", "north", false);
  }

  drawCompass(ctx, size - 52, 52);

  ctx.font = "bold 13px Inter, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const y of road_ys) {
    const yy = y * cellPx + margin;
    ctx.fillStyle = "#22d3ee";
    ctx.fillText("→", 14, yy - laneOffset);
    ctx.fillStyle = "#fb923c";
    ctx.fillText("←", size - 14, yy + laneOffset);
  }
  for (const x of road_xs) {
    const xx = x * cellPx + margin;
    ctx.fillStyle = "#f472b6";
    ctx.fillText("↓", xx + laneOffset, 14);
    ctx.fillStyle = "#a78bfa";
    ctx.fillText("↑", xx - laneOffset, size - 14);
  }
}

function drawLight(ctx, x, y, r, color) {
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawCompass(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = "rgba(10,13,20,0.8)";
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 12px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", x, y - 18);
  ctx.fillText("S", x, y + 18);
  ctx.fillText("E", x + 18, y);
  ctx.fillText("W", x - 18, y);
  ctx.restore();
}
