import { useEffect, useRef } from "react";
import {
  fetchGrid, fetchMetrics,
  fetchBidirGrid, fetchBidirMetrics,
  fetchCityGrid, fetchCityMetrics,
} from "../api.js";

const FETCHERS = {
  highway: [fetchGrid, fetchMetrics],
  bidir: [fetchBidirGrid, fetchBidirMetrics],
  city: [fetchCityGrid, fetchCityMetrics],
};

export function useSimLoop({ running, tickMs, mode = "highway", onData }) {
  const onDataRef = useRef(onData);
  onDataRef.current = onData;

  useEffect(() => {
    if (!running) return;
    const [gridFn, metricsFn] = FETCHERS[mode] || FETCHERS.highway;

    let cancelled = false;
    let timeoutId = null;

    async function loop() {
      if (cancelled) return;
      const start = performance.now();
      try {
        const [grid, metrics] = await Promise.all([gridFn(), metricsFn()]);
        if (!cancelled) onDataRef.current({ grid, metrics });
      } catch (e) {
        console.error("tick failed", e);
      }
      if (cancelled) return;
      const elapsed = performance.now() - start;
      const delay = Math.max(0, tickMs - elapsed);
      timeoutId = setTimeout(loop, delay);
    }

    loop();
    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [running, tickMs, mode]);
}
