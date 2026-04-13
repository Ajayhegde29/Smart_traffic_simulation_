import numpy as np


class City:
    """Bidirectional city grid.

    Each horizontal road has an east-bound lane and a west-bound lane.
    Each vertical road has a south-bound lane and a north-bound lane.
    All lanes are stored internally as 1D arrays of east-bound NS traffic.
    Rendering flips the "reverse" direction lanes.

    Each intersection has a 2-phase signal:
        - "EW" = both east and west lanes green, NS red
        - "NS" = both north and south lanes green, EW red
    Intersection timers are staggered so the grid doesn't blink in unison.
    """

    def __init__(
        self,
        h_roads=4,
        v_roads=4,
        length=60,
        spawn_rate=0.12,
        max_speed=2,
        signal_period=12,
        slowdown_prob=0.1,
        clearance=2,
        stop_offset=2,
        seed=None,
    ):
        self.h_roads = h_roads
        self.v_roads = v_roads
        self.length = length
        self.max_speed = max_speed
        self.slowdown_prob = slowdown_prob
        self.spawn_rate = spawn_rate
        self.signal_period = signal_period
        self.clearance = clearance
        self.stop_offset = stop_offset
        self.seed = seed
        self.rng = np.random.default_rng(seed)

        self.road_ys = [int((i + 1) * length / (h_roads + 1)) for i in range(h_roads)]
        self.road_xs = [int((j + 1) * length / (v_roads + 1)) for j in range(v_roads)]

        # 4 lane families, each stored as east-bound 1D arrays.
        self.he = np.zeros((h_roads, length), dtype=bool)  # east-bound horizontal
        self.he_s = np.zeros((h_roads, length), dtype=np.int16)
        self.hw = np.zeros((h_roads, length), dtype=bool)  # west-bound horizontal (stored forward)
        self.hw_s = np.zeros((h_roads, length), dtype=np.int16)
        self.vs = np.zeros((v_roads, length), dtype=bool)  # south-bound vertical
        self.vs_s = np.zeros((v_roads, length), dtype=np.int16)
        self.vn = np.zeros((v_roads, length), dtype=bool)  # north-bound vertical (stored forward)
        self.vn_s = np.zeros((v_roads, length), dtype=np.int16)

        # Phases cycle: EW -> CLEAR -> NS -> CLEAR -> EW ...
        # CLEAR is an all-red buffer so the intersection empties before cross traffic enters.
        self.signals = [
            [
                {
                    "phase": "NS" if (i + j) % 2 == 0 else "EW",
                    "timer": (i * 3 + j * 5) % max(1, signal_period),
                    "period": signal_period,
                }
                for j in range(v_roads)
            ]
            for i in range(h_roads)
        ]

        self.tick = 0
        self.exited = 0
        self.last_throughput = 0

    # ───────────────────────── signals ─────────────────────────

    def _update_signals(self):
        NEXT = {"EW": "CLEAR_TO_NS", "CLEAR_TO_NS": "NS", "NS": "CLEAR_TO_EW", "CLEAR_TO_EW": "EW"}
        for row in self.signals:
            for s in row:
                s["timer"] += 1
                duration = self.clearance if s["phase"].startswith("CLEAR") else s["period"]
                if s["timer"] > duration:
                    s["phase"] = NEXT[s["phase"]]
                    s["timer"] = 0

    def _h_blocked(self, i, j):
        p = self.signals[i][j]["phase"]
        return p != "EW"  # red during NS or either CLEAR

    def _v_blocked(self, i, j):
        p = self.signals[i][j]["phase"]
        return p != "NS"  # red during EW or either CLEAR

    def _he_red_mask(self, i):
        m = np.zeros(self.length, dtype=bool)
        off = self.stop_offset
        for j in range(self.v_roads):
            if self._h_blocked(i, j):
                idx = max(0, self.road_xs[j] - off)
                m[idx] = True
        return m

    def _hw_red_mask(self, i):
        m = np.zeros(self.length, dtype=bool)
        off = self.stop_offset
        for j in range(self.v_roads):
            if self._h_blocked(i, j):
                idx = max(0, (self.length - 1 - self.road_xs[j]) - off)
                m[idx] = True
        return m

    def _vs_red_mask(self, j):
        m = np.zeros(self.length, dtype=bool)
        off = self.stop_offset
        for i in range(self.h_roads):
            if self._v_blocked(i, j):
                idx = max(0, self.road_ys[i] - off)
                m[idx] = True
        return m

    def _vn_red_mask(self, j):
        m = np.zeros(self.length, dtype=bool)
        off = self.stop_offset
        for i in range(self.h_roads):
            if self._v_blocked(i, j):
                idx = max(0, (self.length - 1 - self.road_ys[i]) - off)
                m[idx] = True
        return m

    # ───────────────────────── step ─────────────────────────

    def _spawn(self):
        r = self.rng
        for i in range(self.h_roads):
            if not self.he[i, 0] and r.random() < self.spawn_rate:
                self.he[i, 0] = True
                self.he_s[i, 0] = 0
            if not self.hw[i, 0] and r.random() < self.spawn_rate:
                self.hw[i, 0] = True
                self.hw_s[i, 0] = 0
        for j in range(self.v_roads):
            if not self.vs[j, 0] and r.random() < self.spawn_rate:
                self.vs[j, 0] = True
                self.vs_s[j, 0] = 0
            if not self.vn[j, 0] and r.random() < self.spawn_rate:
                self.vn[j, 0] = True
                self.vn_s[j, 0] = 0

    def _step_lane(self, occ_row, speed_row, red_mask):
        length = occ_row.shape[0]
        sentinel = length + self.max_speed + 1
        arr = np.arange(length, dtype=np.int32)

        speed_row = np.where(occ_row, np.minimum(speed_row + 1, self.max_speed), 0).astype(np.int16)

        obstacle = occ_row | red_mask
        obs_idx = np.flatnonzero(obstacle)
        if obs_idx.size == 0:
            gap = sentinel - arr - 1
        else:
            pos = np.searchsorted(obs_idx, arr, side="right")
            safe = np.minimum(pos, obs_idx.size - 1)
            next_obs = np.where(pos < obs_idx.size, obs_idx[safe], sentinel)
            gap = next_obs - arr - 1
        gap = np.maximum(gap, 0)

        speed_row = np.minimum(speed_row, gap.astype(np.int16))

        slow_mask = occ_row & (speed_row > 0) & (self.rng.random(length) < self.slowdown_prob)
        speed_row[slow_mask] -= 1

        xs = np.flatnonzero(occ_row)
        sp = speed_row[xs]
        new_xs = xs + sp

        exited_mask = new_xs >= length
        exited = int(exited_mask.sum())
        keep = ~exited_mask

        new_occ = np.zeros(length, dtype=bool)
        new_speed = np.zeros(length, dtype=np.int16)
        new_occ[new_xs[keep]] = True
        new_speed[new_xs[keep]] = sp[keep]
        return new_occ, new_speed, exited

    def update(self):
        self._update_signals()
        self._spawn()

        exited = 0
        for i in range(self.h_roads):
            occ, sp, ex = self._step_lane(self.he[i], self.he_s[i], self._he_red_mask(i))
            self.he[i] = occ; self.he_s[i] = sp; exited += ex
            occ, sp, ex = self._step_lane(self.hw[i], self.hw_s[i], self._hw_red_mask(i))
            self.hw[i] = occ; self.hw_s[i] = sp; exited += ex
        for j in range(self.v_roads):
            occ, sp, ex = self._step_lane(self.vs[j], self.vs_s[j], self._vs_red_mask(j))
            self.vs[j] = occ; self.vs_s[j] = sp; exited += ex
            occ, sp, ex = self._step_lane(self.vn[j], self.vn_s[j], self._vn_red_mask(j))
            self.vn[j] = occ; self.vn_s[j] = sp; exited += ex

        self.tick += 1
        self.exited += exited
        self.last_throughput = exited

    # ───────────────────────── output ─────────────────────────

    def get_grid(self):
        # Flip the "reverse" lanes for rendering.
        hw_display = np.fliplr(self.hw).astype(int).tolist()
        vn_display = np.fliplr(self.vn).astype(int).tolist()
        return {
            "h_roads": self.h_roads,
            "v_roads": self.v_roads,
            "length": self.length,
            "road_ys": self.road_ys,
            "road_xs": self.road_xs,
            "he": self.he.astype(int).tolist(),
            "hw": hw_display,
            "vs": self.vs.astype(int).tolist(),
            "vn": vn_display,
            "signals": [
                [
                    {
                        "phase": self.signals[i][j]["phase"],
                        "h_green": self.signals[i][j]["phase"] == "EW",
                        "v_green": self.signals[i][j]["phase"] == "NS",
                    }
                    for j in range(self.v_roads)
                ]
                for i in range(self.h_roads)
            ],
        }

    def get_metrics(self):
        live = int(self.he.sum() + self.hw.sum() + self.vs.sum() + self.vn.sum())
        return {
            "tick": self.tick,
            "live_cars": live,
            "exited_total": int(self.exited),
            "throughput_last_tick": int(self.last_throughput),
            "h_roads": self.h_roads,
            "v_roads": self.v_roads,
            "length": self.length,
            "avg_speed": 0,
            "stopped": 0,
        }
