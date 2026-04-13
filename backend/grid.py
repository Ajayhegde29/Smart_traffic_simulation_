import numpy as np


class Grid:
    def __init__(
        self,
        rows=10,
        cols=20,
        density=0.3,
        max_speed=5,
        num_signals=2,
        signal_period=10,
        slowdown_prob=0.3,
        seed=None,
        signal_periods=None,
        signal_offsets=None,
    ):
        self.rows = rows
        self.cols = cols
        self.density = density
        self.max_speed = max_speed
        self.signal_period = signal_period
        self.slowdown_prob = slowdown_prob
        self.seed = seed
        self.rng = np.random.default_rng(seed)

        if signal_periods is None:
            signal_periods = [signal_period] * num_signals
        if signal_offsets is None:
            signal_offsets = [0] * num_signals

        self.signals = [
            {
                "col": int((i + 1) * cols / (num_signals + 1)),
                "period": int(signal_periods[i]),
                "state": "RED" if i % 2 == 0 else "GREEN",
                "timer": int(signal_offsets[i]),
            }
            for i in range(num_signals)
        ]

        self.occ = self.rng.random((rows, cols)) < density
        self.speed = np.where(
            self.occ,
            self.rng.integers(0, 3, size=(rows, cols)),
            0,
        ).astype(np.int16)

        self.tick = 0
        self.exited = 0
        self.last_throughput = 0
        self.last_avg_speed = 0.0
        self.last_stopped = 0

    def _update_signals(self):
        for s in self.signals:
            s["timer"] += 1
            if s["timer"] > s["period"]:
                s["state"] = "GREEN" if s["state"] == "RED" else "RED"
                s["timer"] = 0

    def _red_mask(self):
        m = np.zeros(self.cols, dtype=bool)
        for s in self.signals:
            if s["state"] == "RED" and 0 <= s["col"] < self.cols:
                m[s["col"]] = True
        return m

    def update(self):
        self._update_signals()

        rows, cols = self.rows, self.cols
        red_mask = self._red_mask()
        arr = np.arange(cols, dtype=np.int32)

        # 1. Accelerate
        self.speed = np.where(
            self.occ,
            np.minimum(self.speed + 1, self.max_speed),
            0,
        ).astype(np.int16)

        # 2. Gap to next obstacle ahead, per row.
        # Sentinel for "no obstacle ahead": far enough that any speed <= max_speed
        # will produce new_x >= cols, so the car exits cleanly.
        sentinel = cols + self.max_speed + 1
        gap = np.empty((rows, cols), dtype=np.int32)
        for i in range(rows):
            obstacle = self.occ[i] | red_mask
            obs_idx = np.flatnonzero(obstacle)
            if obs_idx.size == 0:
                gap[i] = sentinel - arr - 1
            else:
                pos = np.searchsorted(obs_idx, arr, side="right")
                safe = np.minimum(pos, obs_idx.size - 1)
                next_obs = np.where(pos < obs_idx.size, obs_idx[safe], sentinel)
                gap[i] = next_obs - arr - 1
        np.maximum(gap, 0, out=gap)

        # 3. Clamp speed to gap
        self.speed = np.minimum(self.speed, gap.astype(np.int16))

        # 4. Random slowdown
        slow_mask = self.occ & (self.speed > 0) & (
            self.rng.random((rows, cols)) < self.slowdown_prob
        )
        self.speed[slow_mask] -= 1

        # 5. Move (vectorized placement — NS guarantees no collisions)
        ys, xs = np.nonzero(self.occ)
        speeds = self.speed[ys, xs]
        new_xs = xs + speeds

        exited_mask = new_xs >= cols
        exited_this_tick = int(exited_mask.sum())
        keep = ~exited_mask

        new_occ = np.zeros_like(self.occ)
        new_speed = np.zeros_like(self.speed)
        new_occ[ys[keep], new_xs[keep]] = True
        new_speed[ys[keep], new_xs[keep]] = speeds[keep]

        # Metrics
        total_cars = int(ys.size)
        speed_sum = int(speeds.sum())
        stopped = int((speeds == 0).sum())

        self.occ = new_occ
        self.speed = new_speed
        self.tick += 1
        self.exited += exited_this_tick
        self.last_throughput = exited_this_tick
        self.last_avg_speed = (speed_sum / total_cars) if total_cars else 0.0
        self.last_stopped = stopped

    def get_grid(self):
        return {
            "grid": self.occ.astype(int).tolist(),
            "signals": self.signals,
        }

    def get_metrics(self):
        return {
            "tick": self.tick,
            "rows": self.rows,
            "cols": self.cols,
            "density": self.density,
            "max_speed": self.max_speed,
            "signal_period": self.signal_period,
            "seed": self.seed,
            "live_cars": int(self.occ.sum()),
            "exited_total": int(self.exited),
            "throughput_last_tick": int(self.last_throughput),
            "avg_speed": round(self.last_avg_speed, 3),
            "stopped": int(self.last_stopped),
        }
