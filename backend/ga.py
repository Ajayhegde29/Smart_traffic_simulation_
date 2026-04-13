"""Genetic algorithm for optimizing traffic-signal timings.

A genome encodes, for each signal in the grid:
    - period:  number of ticks a phase lasts (2..PERIOD_MAX)
    - offset:  initial timer value, which shifts the signal's phase (0..PERIOD_MAX)

Fitness = total cars that exit the grid during a headless simulation.
"""

import random
import numpy as np
from grid import Grid


PERIOD_MIN = 2
PERIOD_MAX = 30
OFFSET_MIN = 0
OFFSET_MAX = 30


def make_genome(num_signals, rng):
    periods = [rng.randint(PERIOD_MIN, PERIOD_MAX) for _ in range(num_signals)]
    offsets = [rng.randint(OFFSET_MIN, OFFSET_MAX) for _ in range(num_signals)]
    return periods + offsets


def split_genome(genome, num_signals):
    return genome[:num_signals], genome[num_signals:]


def evaluate(genome, base_config, n_ticks, eval_seed):
    num_signals = base_config["num_signals"]
    periods, offsets = split_genome(genome, num_signals)
    g = Grid(
        rows=base_config["rows"],
        cols=base_config["cols"],
        density=base_config["density"],
        max_speed=base_config["max_speed"],
        num_signals=num_signals,
        slowdown_prob=base_config["slowdown_prob"],
        seed=eval_seed,
        signal_periods=periods,
        signal_offsets=offsets,
    )
    for _ in range(n_ticks):
        g.update()
    return int(g.exited)


def tournament_select(pop, fitnesses, k, rng):
    idxs = rng.sample(range(len(pop)), k)
    best = max(idxs, key=lambda i: fitnesses[i])
    return pop[best]


def crossover(parent_a, parent_b, rng):
    return [a if rng.random() < 0.5 else b for a, b in zip(parent_a, parent_b)]


def mutate(genome, num_signals, rate, rng):
    out = list(genome)
    for i in range(len(out)):
        if rng.random() < rate:
            if i < num_signals:
                out[i] = max(PERIOD_MIN, min(PERIOD_MAX, out[i] + rng.choice([-2, -1, 1, 2])))
            else:
                out[i] = max(OFFSET_MIN, min(OFFSET_MAX, out[i] + rng.choice([-2, -1, 1, 2])))
    return out


def run_ga(
    base_config,
    pop_size=20,
    generations=15,
    tournament_k=3,
    mutation_rate=0.15,
    elitism=2,
    n_ticks=150,
    eval_seed=123,
    ga_seed=0,
):
    rng = random.Random(ga_seed)
    num_signals = base_config["num_signals"]

    population = [make_genome(num_signals, rng) for _ in range(pop_size)]
    fitnesses = [evaluate(ind, base_config, n_ticks, eval_seed) for ind in population]

    best_history = []
    avg_history = []

    for gen in range(generations):
        ranked = sorted(range(pop_size), key=lambda i: fitnesses[i], reverse=True)
        elites = [population[i] for i in ranked[:elitism]]

        next_pop = list(elites)
        while len(next_pop) < pop_size:
            a = tournament_select(population, fitnesses, tournament_k, rng)
            b = tournament_select(population, fitnesses, tournament_k, rng)
            child = crossover(a, b, rng)
            child = mutate(child, num_signals, mutation_rate, rng)
            next_pop.append(child)

        population = next_pop
        fitnesses = [evaluate(ind, base_config, n_ticks, eval_seed) for ind in population]

        best_history.append(max(fitnesses))
        avg_history.append(sum(fitnesses) / len(fitnesses))

    best_idx = max(range(pop_size), key=lambda i: fitnesses[i])
    best_genome = population[best_idx]
    best_fitness = fitnesses[best_idx]
    periods, offsets = split_genome(best_genome, num_signals)

    return {
        "best_genome": best_genome,
        "best_periods": periods,
        "best_offsets": offsets,
        "best_fitness": best_fitness,
        "best_history": best_history,
        "avg_history": avg_history,
        "generations": generations,
        "pop_size": pop_size,
        "n_ticks": n_ticks,
    }
