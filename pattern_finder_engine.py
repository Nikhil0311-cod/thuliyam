from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
from qiskit_aer import AerSimulator

from circuit_utils import render_circuit_svg

SIMULATOR = AerSimulator()
VALID_TARGETS = ["00", "01", "10", "11"]


def _apply_oracle(qc: QuantumCircuit, target_pattern: str) -> None:
    """Flip the phase of the target basis state (q1 q0 bitstring order)."""
    # In Qiskit bitstring ordering, index 0 of string is q1 (MSB), index 1 is q0 (LSB).
    if target_pattern == "00":
        qc.x(0)
        qc.x(1)
        qc.cz(0, 1)
        qc.x(0)
        qc.x(1)
    elif target_pattern == "01":
        qc.x(1)
        qc.cz(0, 1)
        qc.x(1)
    elif target_pattern == "10":
        qc.x(0)
        qc.cz(0, 1)
        qc.x(0)
    elif target_pattern == "11":
        qc.cz(0, 1)


def _apply_diffusion(qc: QuantumCircuit) -> None:
    """Grover diffusion operator (inversion about the average amplitude)."""
    qc.h(0)
    qc.h(1)
    qc.x(0)
    qc.x(1)
    qc.cz(0, 1)
    qc.x(0)
    qc.x(1)
    qc.h(0)
    qc.h(1)


def _sv_snapshot(qc: QuantumCircuit, stage: str, label: str) -> dict:
    sv = Statevector.from_instruction(qc)
    amplitudes = {}
    probabilities = {}
    for idx, state in enumerate(VALID_TARGETS):
        amp = float(sv.data[idx].real)
        amplitudes[state] = round(amp, 4)
        probabilities[state] = round(float(abs(sv.data[idx]) ** 2), 4)
    return {
        "stage": stage,
        "label": label,
        "amplitudes": amplitudes,
        "probabilities": probabilities,
    }


def run_pattern_finder(target_pattern: str = "11", iterations: int = 1) -> dict:
    """Simulate 2-qubit Grover's Search with per-step amplitude timeline."""
    if target_pattern not in VALID_TARGETS:
        raise ValueError(f"Target pattern must be one of {VALID_TARGETS}.")

    if not isinstance(iterations, int) or isinstance(iterations, bool) or not 1 <= iterations <= 3:
        raise ValueError("Iteration count must be an integer between 1 and 3.")

    shots = 1024
    qc = QuantumCircuit(2, 2)
    timeline = []

    # Step 0: Equal superposition across all 4 vaults
    qc.h(0)
    qc.h(1)
    timeline.append(
        _sv_snapshot(
            qc,
            "superposition",
            "Step 1: The spotlight spreads evenly over all 4 vaults (each has wave +0.50).",
        )
    )
    qc.barrier()

    for step in range(1, iterations + 1):
        _apply_oracle(qc, target_pattern)
        timeline.append(
            _sv_snapshot(
                qc,
                f"oracle_{step}",
                f"Round {step} · Mark: The target vault's wave flips upside-down (negative phase)!",
            )
        )
        qc.barrier()

        _apply_diffusion(qc)
        timeline.append(
            _sv_snapshot(
                qc,
                f"diffusion_{step}",
                f"Round {step} · Amplify: Waves reflect around the average, boosting the marked vault.",
            )
        )
        qc.barrier()

    circuit_for_svg = qc.copy()
    circuit_for_svg.measure([0, 1], [0, 1])

    job = SIMULATOR.run(circuit_for_svg, shots=shots)
    counts = job.result().get_counts()

    probabilities = {
        state: round(counts.get(state, 0) / shots, 4)
        for state in VALID_TARGETS
    }
    top_measured_state = max(probabilities, key=probabilities.get)
    success = top_measured_state == target_pattern

    return {
        "target_pattern": target_pattern,
        "iterations": iterations,
        "total_database_items": 4,
        "shots": shots,
        "measured_counts": {s: counts.get(s, 0) for s in VALID_TARGETS},
        "probabilities": probabilities,
        "top_measured_state": top_measured_state,
        "success": success,
        "classical_avg_queries": 2,
        "quantum_queries": iterations,
        "timeline": timeline,
        "circuit_svg": render_circuit_svg(circuit_for_svg),
    }
