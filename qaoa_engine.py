import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from qiskit_aer import AerSimulator
from scipy.optimize import minimize

from circuit_utils import render_circuit_svg

SIMULATOR = AerSimulator()
DEFAULT_EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]
NODE_LABELS = ["A", "B", "C", "D"]


def _cut_value(bitstring: str, edges: list) -> int:
    """Count edges whose endpoints belong to different teams (bitstring is q3 q2 q1 q0)."""
    # Reverse so index i corresponds to qubit i (0=A, 1=B, 2=C, 3=D)
    bits = bitstring[::-1]
    return sum(1 for u, v in edges if bits[u] != bits[v])


def _build_qaoa_circuit(edges: list, gammas: list, betas: list, measure: bool = False) -> QuantumCircuit:
    n_qubits = 4
    qc = QuantumCircuit(n_qubits, n_qubits if measure else 0)
    qc.h(range(n_qubits))
    for gamma, beta in zip(gammas, betas):
        for u, v in edges:
            qc.rzz(2.0 * float(gamma), u, v)
        for q in range(n_qubits):
            qc.rx(2.0 * float(beta), q)
    if measure:
        qc.measure(range(n_qubits), range(n_qubits))
    return qc


def _validate_edges(edges) -> list:
    if edges is None:
        return [list(e) for e in DEFAULT_EDGES]
    if not isinstance(edges, list) or len(edges) == 0:
        raise ValueError("edges must be a non-empty list of [u, v] pairs.")
    seen = set()
    cleaned = []
    for pair in edges:
        if not isinstance(pair, (list, tuple)) or len(pair) != 2:
            raise ValueError("Each edge must be a pair [u, v].")
        u, v = pair
        if isinstance(u, bool) or isinstance(v, bool) or not isinstance(u, int) or not isinstance(v, int):
            raise ValueError("Edge node indices must be integers.")
        if not (0 <= u <= 3 and 0 <= v <= 3) or u == v:
            raise ValueError("Edge node indices must be distinct integers in 0..3.")
        canon = (min(u, v), max(u, v))
        if canon not in seen:
            seen.add(canon)
            cleaned.append([canon[0], canon[1]])
    return cleaned


def run_qaoa_maxcut(edges=None, layers: int = 1, shots: int = 512) -> dict:
    """
    Run a real parameterized QAOA Max-Cut optimization on 4 qubits.
    Parameters (gamma, beta) are optimized via SciPy COBYLA using exact
    Statevector expectations, then the optimized circuit is sampled on AerSimulator.
    """
    clean_edges = _validate_edges(edges)
    if not isinstance(layers, int) or isinstance(layers, bool) or not 1 <= layers <= 3:
        raise ValueError("layers must be an integer between 1 and 3.")
    if not isinstance(shots, int) or isinstance(shots, bool) or not 16 <= shots <= 2048:
        raise ValueError("shots must be an integer between 16 and 2048.")

    # Precompute cut values for all 16 bitstrings (q3 q2 q1 q0 order)
    all_bitstrings = [format(i, "04b") for i in range(16)]
    cut_lookup = np.array([_cut_value(b, clean_edges) for b in all_bitstrings], dtype=float)
    exact_max_cut = int(cut_lookup.max())

    def expected_neg_cut(params):
        gammas = params[:layers]
        betas = params[layers:]
        qc = _build_qaoa_circuit(clean_edges, gammas, betas, measure=False)
        probs = Statevector.from_instruction(qc).probabilities()
        return -float(np.dot(probs, cut_lookup))

    # Fast initial seed: small grid for p=1, structured ramp for p>1
    best_x0 = None
    best_val = 0.0
    if layers == 1:
        for g in np.linspace(0.2, 1.4, 5):
            for b in np.linspace(0.2, 1.2, 5):
                val = expected_neg_cut([g, b])
                if val < best_val:
                    best_val = val
                    best_x0 = np.array([g, b])
    else:
        best_x0 = np.concatenate([
            np.linspace(0.3, 0.9, layers),
            np.linspace(0.6, 0.25, layers),
        ])

    res = minimize(
        expected_neg_cut,
        best_x0,
        method="COBYLA",
        options={"maxiter": 60, "rhobeg": 0.35},
    )
    opt_gammas = [round(float(x), 4) for x in res.x[:layers]]
    opt_betas = [round(float(x), 4) for x in res.x[layers:]]

    # Sample the real optimized QAOA circuit on Qiskit Aer
    qaoa_qc = _build_qaoa_circuit(clean_edges, opt_gammas, opt_betas, measure=True)
    counts = SIMULATOR.run(qaoa_qc, shots=shots).result().get_counts()

    total_cut_sum = sum(_cut_value(b, clean_edges) * c for b, c in counts.items())
    expected_cut = total_cut_sum / shots

    # Sort observed bitstrings by probability (descending)
    ranked = sorted(
        [
            {
                "bitstring": b,
                "teams": [int(b[::-1][i]) for i in range(4)],
                "team_a": [NODE_LABELS[i] for i in range(4) if b[::-1][i] == "0"],
                "team_b": [NODE_LABELS[i] for i in range(4) if b[::-1][i] == "1"],
                "cut": _cut_value(b, clean_edges),
                "count": int(c),
                "probability": round(c / shots, 4),
            }
            for b, c in counts.items()
        ],
        key=lambda item: (item["count"], item["cut"]),
        reverse=True,
    )

    winner = ranked[0]
    optimal_shot_fraction = sum(
        c for b, c in counts.items() if _cut_value(b, clean_edges) == exact_max_cut
    ) / shots

    return {
        "edges": clean_edges,
        "layers": layers,
        "shots": shots,
        "optimal_params": {"gamma": opt_gammas, "beta": opt_betas},
        "measured_counts": {b: int(c) for b, c in counts.items()},
        "probabilities": {item["bitstring"]: item["probability"] for item in ranked},
        "top_splits": ranked[:6],
        "best_quantum_bitstring": winner["bitstring"],
        "best_quantum_teams": winner["teams"],
        "best_quantum_cut": winner["cut"],
        "exact_max_cut": exact_max_cut,
        "expected_cut": round(expected_cut, 3),
        "optimal_shot_probability": round(optimal_shot_fraction, 4),
        "found_optimal": winner["cut"] == exact_max_cut,
        "circuit_svg": render_circuit_svg(qaoa_qc),
    }
