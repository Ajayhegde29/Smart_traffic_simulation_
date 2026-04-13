import { useEffect, useRef } from "react";
import { drawVehicle } from "../drawVehicle.js";
import { matchLane, lerp } from "../laneInterp.js";

export default function Canvas({ gridData, rows, cols, tickMs = 100 }) {
  const canvasRef = useRef(null);
  const cellPxRef = useRef(4);
  const latestRef = useRef(null);
  const prevRef = useRef(null);
  const tickStartRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cellPx = Math.max(4, Math.floor(1200 / cols));
    canvas.width = cols * cellPx;
    canvas.height = rows * cellPx;
    cellPxRef.current = cellPx;
  }, [rows, cols]);

  useEffect(() => {
    if (!gridData) return;
    prevRef.current = latestRef.current;
    latestRef.current = gridData;
    tickStartRef.current = performance.now();
  }, [gridData]);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      raf = requestAnimationFrame(render);
      const canvas = canvasRef.current;
      const curr = latestRef.current;
      if (!canvas || !curr) return;

      const prev = prevRef.current;
      const t = Math.min(1, (performance.now() - tickStartRef.current) / Math.max(20, tickMs));
      const ctx = canvas.getContext("2d");
      const grid = curr.grid;
      const signals = curr.signals || [];
      const cellPx = cellPxRef.current;

      ctx.fillStyle = "#141925";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 6]);
      for (let i = 1; i < grid.length; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * cellPx);
        ctx.lineTo(canvas.width, i * cellPx);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (const s of signals) {
        ctx.fillStyle = s.state === "RED" ? "rgba(239,68,68,0.18)" : "rgba(34,197,94,0.1)";
        ctx.fillRect(s.col * cellPx, 0, cellPx, canvas.height);
        if (s.state === "RED") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(s.col * cellPx - 2, 0, 2, canvas.height);
        }
      }

      const carLong = Math.max(4, cellPx * 1.1);
      const carShort = Math.max(3, cellPx - 1);
      const prevGrid = prev?.grid;
      for (let i = 0; i < grid.length; i++) {
        const row = grid[i];
        const prevRow = prevGrid?.[i];
        const cy = i * cellPx + cellPx / 2;
        const pairs = matchLane(prevRow, row, true);
        for (const [pk, ck] of pairs) {
          const k = pk == null ? ck : lerp(pk, ck, t);
          drawVehicle(
            ctx,
            k * cellPx + cellPx / 2 - carLong / 2,
            cy - carShort / 2,
            carLong,
            carShort,
            "#22d3ee",
            "east"
          );
        }
      }

      for (const s of signals) {
        ctx.fillStyle = s.state === "RED" ? "#ff3b3b" : "#3bff87";
        const cap = Math.max(3, cellPx);
        ctx.fillRect(s.col * cellPx, 0, cellPx, cap);
        ctx.fillRect(s.col * cellPx, canvas.height - cap, cellPx, cap);
      }
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [tickMs]);

  return (
    <section id="stage">
      <canvas ref={canvasRef} />
      <div className="stage-caption">
        <b>Single-lane highway</b>. <span style={{ color: "#22d3ee" }}>Cyan cars</span> flow left-to-right.
        Vertical bars are traffic signals — cars queue behind the white stop line when the light is red.
      </div>
    </section>
  );
}
