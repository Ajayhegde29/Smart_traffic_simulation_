import { useEffect, useRef } from "react";
import { drawVehicle } from "../drawVehicle.js";

export default function BidirCanvas({ data }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const { east, west, east_signals = [], west_signals = [], cols } = data;
    const rowsE = east.length;
    const rowsW = west.length;
    const cellPx = Math.max(6, Math.floor(1300 / cols));
    const labelPx = 28;
    const dividerPx = 14;

    const roadE_h = rowsE * cellPx;
    const roadW_h = rowsW * cellPx;
    canvas.width = cols * cellPx;
    canvas.height = labelPx + roadE_h + dividerPx + roadW_h + labelPx;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    // background
    ctx.fillStyle = "#06080c";
    ctx.fillRect(0, 0, w, h);

    // road surfaces
    const roadE_y = labelPx;
    const roadW_y = labelPx + roadE_h + dividerPx;
    ctx.fillStyle = "#1a1f2a";
    ctx.fillRect(0, roadE_y, w, roadE_h);
    ctx.fillRect(0, roadW_y, w, roadW_h);

    // road shoulders
    ctx.fillStyle = "#2a3344";
    ctx.fillRect(0, roadE_y - 2, w, 2);
    ctx.fillRect(0, roadE_y + roadE_h, w, 2);
    ctx.fillRect(0, roadW_y - 2, w, 2);
    ctx.fillRect(0, roadW_y + roadW_h, w, 2);

    // lane separators inside each road
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    for (let i = 1; i < rowsE; i++) {
      ctx.beginPath();
      ctx.moveTo(0, roadE_y + i * cellPx);
      ctx.lineTo(w, roadE_y + i * cellPx);
      ctx.stroke();
    }
    for (let i = 1; i < rowsW; i++) {
      ctx.beginPath();
      ctx.moveTo(0, roadW_y + i * cellPx);
      ctx.lineTo(w, roadW_y + i * cellPx);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // yellow median divider
    ctx.fillStyle = "#f59e0b";
    for (let x = 0; x < w; x += 18) {
      ctx.fillRect(x, roadE_y + roadE_h + dividerPx / 2 - 2, 10, 4);
    }

    // signal tint bands
    for (const s of east_signals) {
      ctx.fillStyle = s.state === "RED" ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.12)";
      ctx.fillRect(s.col * cellPx, roadE_y, cellPx, roadE_h);
    }
    for (const s of west_signals) {
      ctx.fillStyle = s.state === "RED" ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.12)";
      ctx.fillRect(s.col * cellPx, roadW_y, cellPx, roadW_h);
    }

    const carLong = Math.max(8, cellPx * 1.2);
    const carShort = Math.max(5, cellPx - 2);

    for (let i = 0; i < rowsE; i++) {
      const row = east[i];
      const cy = roadE_y + i * cellPx + cellPx / 2;
      for (let j = 0; j < cols; j++) {
        if (row[j]) {
          drawVehicle(ctx, j * cellPx + cellPx / 2 - carLong / 2, cy - carShort / 2, carLong, carShort, "#22d3ee", "east");
        }
      }
    }
    for (let i = 0; i < rowsW; i++) {
      const row = west[i];
      const cy = roadW_y + i * cellPx + cellPx / 2;
      for (let j = 0; j < cols; j++) {
        if (row[j]) {
          drawVehicle(ctx, j * cellPx + cellPx / 2 - carLong / 2, cy - carShort / 2, carLong, carShort, "#f472b6", "west");
        }
      }
    }

    // stop lines — one cell before each signal
    ctx.fillStyle = "#ffffff";
    for (const s of east_signals) {
      if (s.state === "RED") {
        const stopX = s.col * cellPx - 2;
        ctx.fillRect(stopX, roadE_y, 2, roadE_h);
      }
    }
    for (const s of west_signals) {
      if (s.state === "RED") {
        const stopX = s.col * cellPx + cellPx;
        ctx.fillRect(stopX, roadW_y, 2, roadW_h);
      }
    }

    // signal caps with labels
    for (const s of east_signals) {
      ctx.fillStyle = s.state === "RED" ? "#ef4444" : "#22c55e";
      ctx.fillRect(s.col * cellPx, roadE_y - 4, cellPx, 4);
    }
    for (const s of west_signals) {
      ctx.fillStyle = s.state === "RED" ? "#ef4444" : "#22c55e";
      ctx.fillRect(s.col * cellPx, roadW_y + roadW_h, cellPx, 4);
    }

    // direction labels
    ctx.font = "bold 14px Inter, sans-serif";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#22d3ee";
    ctx.textAlign = "left";
    ctx.fillText("EASTBOUND  →", 12, labelPx / 2);
    ctx.textAlign = "right";
    ctx.fillText("→", w - 12, labelPx / 2);

    ctx.fillStyle = "#f472b6";
    ctx.textAlign = "left";
    ctx.fillText("←", 12, h - labelPx / 2);
    ctx.textAlign = "right";
    ctx.fillText("←  WESTBOUND", w - 12, h - labelPx / 2);

    // direction arrows on roads
    ctx.strokeStyle = "rgba(34, 211, 238, 0.25)";
    ctx.lineWidth = 2;
    for (let x = 40; x < w - 40; x += 140) {
      const y = roadE_y + roadE_h / 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 18, y);
      ctx.moveTo(x + 13, y - 5);
      ctx.lineTo(x + 18, y);
      ctx.lineTo(x + 13, y + 5);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(244, 114, 182, 0.25)";
    for (let x = w - 40; x > 40; x -= 140) {
      const y = roadW_y + roadW_h / 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 18, y);
      ctx.moveTo(x - 13, y - 5);
      ctx.lineTo(x - 18, y);
      ctx.lineTo(x - 13, y + 5);
      ctx.stroke();
    }
  }, [data]);

  return (
    <section id="stage">
      <canvas ref={canvasRef} />
      <div className="stage-caption">
        Two parallel roads running in opposite directions. <b style={{ color: "#22d3ee" }}>Cyan cars</b> drive
        east (top road). <b style={{ color: "#f472b6" }}>Pink cars</b> drive west (bottom road). A yellow median
        separates them. Traffic lights blink red/green at each signal column.
      </div>
    </section>
  );
}
