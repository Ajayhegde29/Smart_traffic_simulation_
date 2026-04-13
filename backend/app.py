from flask import Flask, jsonify, request
from flask_cors import CORS
from grid import Grid
from bidir import Bidir
from city import City
from ga import run_ga, evaluate

app = Flask(__name__)
CORS(app)

grid = Grid()
bidir = Bidir()
city = City()


def _build_grid_from_args(args):
    return Grid(
        rows=int(args.get("rows", 10)),
        cols=int(args.get("cols", 20)),
        density=float(args.get("density", 0.3)),
        max_speed=int(args.get("max_speed", 5)),
        num_signals=int(args.get("num_signals", 2)),
        signal_period=int(args.get("signal_period", 10)),
        slowdown_prob=float(args.get("slowdown_prob", 0.3)),
        seed=int(args["seed"]) if "seed" in args else None,
    )


def _current_base_config():
    return {
        "rows": grid.rows,
        "cols": grid.cols,
        "density": grid.density,
        "max_speed": grid.max_speed,
        "num_signals": len(grid.signals),
        "slowdown_prob": grid.slowdown_prob,
    }


@app.route("/grid", methods=["GET"])
def get_grid():
    grid.update()
    return jsonify(grid.get_grid())


@app.route("/metrics", methods=["GET"])
def get_metrics():
    return jsonify(grid.get_metrics())


@app.route("/reset", methods=["GET", "POST"])
def reset():
    global grid
    grid = _build_grid_from_args(request.args)
    return jsonify({"ok": True, **grid.get_metrics()})


@app.route("/tune", methods=["GET", "POST"])
def tune():
    args = request.args
    if "max_speed" in args:
        grid.max_speed = int(args["max_speed"])
    if "density" in args:
        grid.density = float(args["density"])
    if "slowdown_prob" in args:
        grid.slowdown_prob = float(args["slowdown_prob"])
    return jsonify({"ok": True})


@app.route("/bidir/grid", methods=["GET"])
def bidir_grid():
    bidir.update()
    return jsonify(bidir.get_grid())


@app.route("/bidir/metrics", methods=["GET"])
def bidir_metrics():
    return jsonify(bidir.get_metrics())


@app.route("/bidir/reset", methods=["GET", "POST"])
def bidir_reset():
    global bidir
    args = request.args
    bidir = Bidir(
        rows=int(args.get("rows", 20)),
        cols=int(args.get("cols", 100)),
        density=float(args.get("density", 0.15)),
        max_speed=int(args.get("max_speed", 5)),
        num_signals=int(args.get("num_signals", 2)),
        signal_period=int(args.get("signal_period", 10)),
        slowdown_prob=float(args.get("slowdown_prob", 0.2)),
        seed=int(args["seed"]) if "seed" in args else None,
    )
    return jsonify({"ok": True, **bidir.get_metrics()})


@app.route("/bidir/tune", methods=["GET", "POST"])
def bidir_tune():
    args = request.args
    if "max_speed" in args:
        bidir.max_speed = int(args["max_speed"])
    if "density" in args:
        bidir.density = float(args["density"])
    if "slowdown_prob" in args:
        bidir.slowdown_prob = float(args["slowdown_prob"])
    return jsonify({"ok": True})


@app.route("/city/grid", methods=["GET"])
def city_grid():
    city.update()
    return jsonify(city.get_grid())


@app.route("/city/metrics", methods=["GET"])
def city_metrics():
    return jsonify(city.get_metrics())


@app.route("/city/reset", methods=["GET", "POST"])
def city_reset():
    global city
    args = request.args
    city = City(
        h_roads=int(args.get("h_roads", 4)),
        v_roads=int(args.get("v_roads", 4)),
        length=int(args.get("length", 60)),
        spawn_rate=float(args.get("spawn_rate", 0.12)),
        max_speed=int(args.get("max_speed", 2)),
        signal_period=int(args.get("signal_period", 12)),
        slowdown_prob=float(args.get("slowdown_prob", 0.1)),
        clearance=int(args.get("clearance", 2)),
        seed=int(args["seed"]) if "seed" in args else None,
    )
    return jsonify({"ok": True, **city.get_metrics()})


@app.route("/city/tune", methods=["GET", "POST"])
def city_tune():
    args = request.args
    if "max_speed" in args:
        city.max_speed = int(args["max_speed"])
    if "spawn_rate" in args:
        city.spawn_rate = float(args["spawn_rate"])
    if "slowdown_prob" in args:
        city.slowdown_prob = float(args["slowdown_prob"])
    return jsonify({"ok": True})


@app.route("/optimize", methods=["GET", "POST"])
def optimize():
    global grid
    args = request.args
    base_config = _current_base_config()

    if base_config["num_signals"] == 0:
        return jsonify({"ok": False, "error": "no signals to optimize"}), 400

    pop_size = int(args.get("pop_size", 16))
    generations = int(args.get("generations", 12))
    n_ticks = int(args.get("n_ticks", 200))
    mutation_rate = float(args.get("mutation_rate", 0.15))
    eval_seed = int(args.get("eval_seed", 123))
    ga_seed = int(args.get("ga_seed", 0))

    num_signals = base_config["num_signals"]
    baseline_periods = [s["period"] for s in grid.signals]
    baseline_offsets = [0] * num_signals
    baseline_genome = baseline_periods + baseline_offsets
    baseline_fitness = evaluate(baseline_genome, base_config, n_ticks, eval_seed)

    result = run_ga(
        base_config,
        pop_size=pop_size,
        generations=generations,
        mutation_rate=mutation_rate,
        n_ticks=n_ticks,
        eval_seed=eval_seed,
        ga_seed=ga_seed,
    )

    grid = Grid(
        rows=base_config["rows"],
        cols=base_config["cols"],
        density=base_config["density"],
        max_speed=base_config["max_speed"],
        num_signals=num_signals,
        slowdown_prob=base_config["slowdown_prob"],
        seed=grid.seed,
        signal_periods=result["best_periods"],
        signal_offsets=result["best_offsets"],
    )

    return jsonify({
        "ok": True,
        "baseline_fitness": baseline_fitness,
        "baseline_periods": baseline_periods,
        "best_fitness": result["best_fitness"],
        "best_periods": result["best_periods"],
        "best_offsets": result["best_offsets"],
        "best_history": result["best_history"],
        "avg_history": result["avg_history"],
        "generations": result["generations"],
        "pop_size": result["pop_size"],
        "n_ticks": result["n_ticks"],
        "improvement_pct": (
            round(100.0 * (result["best_fitness"] - baseline_fitness) / baseline_fitness, 2)
            if baseline_fitness > 0 else None
        ),
    })


if __name__ == "__main__":
    app.run(debug=True)
