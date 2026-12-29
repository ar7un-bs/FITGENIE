"""Optimise the four selected portions, keeping their combined energy fixed."""
from scipy.optimize import linprog


def optimise(selected, target, macros, shares):
    slots = list(selected)
    initial = {s: target * shares[s] / selected[s].calories_per_ref for s in slots}
    nutrients = [k for k in ("protein_g", "carbs_g", "fats_g") if macros.get(k, 0) > 0]
    if not nutrients:
        return initial, False

    # Variables are serving multipliers followed by positive and negative
    # relative deviations for each nutrient. Baseline shares remain feasible.
    n, m = len(slots), len(nutrients)
    rows = [[selected[s].calories_per_ref for s in slots] + [0] * (2 * m)]
    for i, nutrient in enumerate(nutrients):
        coeff = [getattr(selected[s], nutrient) / macros[nutrient] for s in slots]
        error = [0] * (2 * m)
        error[2*i:2*i+2] = [1, -1]
        rows.append(coeff + error)
    limits = [(max(.4, x * .8), min(2.2, x * 1.2)) for x in initial.values()]
    result = linprog([0] * n + [1] * (2 * m), A_eq=rows, b_eq=[target] + [1] * m,
                     bounds=limits + [(0, None)] * (2 * m), method="highs")
    if not result.success:
        return initial, False
    return dict(zip(slots, map(float, result.x[:n]))), True
