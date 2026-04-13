import numpy as np
from grid import Grid


class Bidir:
    def __init__(
        self,
        rows=20,
        cols=100,
        density=0.15,
        max_speed=5,
        num_signals=2,
        signal_period=10,
        slowdown_prob=0.2,
        seed=None,
    ):
        half = max(1, rows // 2)
        self.rows = 2 * half
        self.cols = cols
        self.half = half
        self.density = density
        self.max_speed = max_speed
        self.slowdown_prob = slowdown_prob
        self.seed = seed

        seed_e = seed
        seed_w = (seed + 7919) if seed is not None else None

        self.east = Grid(
            rows=half, cols=cols, density=density, max_speed=max_speed,
            num_signals=num_signals, signal_period=signal_period,
            slowdown_prob=slowdown_prob, seed=seed_e,
        )
        self.west = Grid(
            rows=half, cols=cols, density=density, max_speed=max_speed,
            num_signals=num_signals, signal_period=signal_period,
            slowdown_prob=slowdown_prob, seed=seed_w,
        )
        self.tick = 0

    def update(self):
        self.east.update()
        self.west.update()
        self.tick += 1

    def get_grid(self):
        west_flipped = np.fliplr(self.west.occ).astype(int).tolist()
        west_signals = [
            {
                "col": self.cols - 1 - s["col"],
                "state": s["state"],
                "period": s["period"],
                "timer": s["timer"],
            }
            for s in self.west.signals
        ]
        return {
            "cols": self.cols,
            "half": self.half,
            "east": self.east.occ.astype(int).tolist(),
            "west": west_flipped,
            "east_signals": self.east.signals,
            "west_signals": west_signals,
        }

    def get_metrics(self):
        e_live = int(self.east.occ.sum())
        w_live = int(self.west.occ.sum())
        return {
            "tick": self.tick,
            "rows": self.rows,
            "cols": self.cols,
            "live_cars": e_live + w_live,
            "east_live": e_live,
            "west_live": w_live,
            "exited_total": int(self.east.exited + self.west.exited),
            "throughput_last_tick": int(self.east.last_throughput + self.west.last_throughput),
            "avg_speed": round((self.east.last_avg_speed + self.west.last_avg_speed) / 2, 3),
            "stopped": int(self.east.last_stopped + self.west.last_stopped),
        }
