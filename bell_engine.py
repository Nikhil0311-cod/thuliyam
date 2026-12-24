from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

from circuit_utils import render_circuit_svg

SIMULATOR = AerSimulator()

BELL_STATES = {
    "phi_plus": {
        "label": "|Φ⁺⟩ = (|00⟩ + |11⟩) / √2",
        "plain_name": "Twin Match (Φ⁺)",
        "correlation_type": "always_same",
        "summary": "Both detectors ALWAYS agree (both 0 or both 1).",
    },
    "phi_minus": {
        "label": "|Φ⁻⟩ = (|00⟩ − |11⟩) / √2",
        "plain_name": "Twin Match · Opposite Phase (Φ⁻)",
        "correlation_type": "always_same",
        "summary": "Both detectors ALWAYS agree (both 0 or both 1), with a hidden minus sign.",
    },
    "psi_plus": {
        "label": "|Ψ⁺⟩ = (|01⟩ + |10⟩) / √2",
        "plain_name": "Opposites (Ψ⁺)",
        "correlation_type": "always_opposite",
        "summary": "Both detectors ALWAYS disagree (0 & 1 or 1 & 0).",
    },
    "psi_minus": {
        "label": "|Ψ⁻⟩ = (|01⟩ − |10⟩) / √2",
        "plain_name": "Opposites · Opposite Phase (Ψ⁻)",
        "correlation_type": "always_opposite",
        "summary": "Both detectors ALWAYS disagree (0 & 1 or 1 & 0), with a hidden minus sign.",
    },
}

VALID_OUTCOMES = ["00", "01", "10", "11"]


def build_bell_circuit(state_name: str) -> QuantumCircuit:
    qc = QuantumCircuit(2, 2)
    if state_name in ("phi_minus", "psi_minus"):
        qc.x(0)
    qc.h(0)
    qc.cx(0, 1)
    if state_name in ("psi_plus", "psi_minus"):
        qc.x(1)
    qc.measure([0, 1], [0, 1])
    return qc


def run_bell_experiment(state_name: str = "phi_plus", shots: int = 512) -> dict:
    """Simulate a 2-qubit Bell state entanglement experiment on Qiskit Aer."""
    if state_name not in BELL_STATES:
        raise ValueError(f"Bell state must be one of {list(BELL_STATES.keys())}.")
    if not isinstance(shots, int) or isinstance(shots, bool) or not 16 <= shots <= 2048:
        raise ValueError("Shots must be an integer between 16 and 2048.")

    qc = build_bell_circuit(state_name)
    result = SIMULATOR.run(qc, shots=shots, memory=True).result()
    counts = result.get_counts()
    memory = result.get_memory()

    probabilities = {
        outcome: round(counts.get(outcome, 0) / shots, 4)
        for outcome in VALID_OUTCOMES
    }

    # First 12 real single-shot samples for step-by-step animation
    samples = []
    for idx, bitstring in enumerate(memory[:12]):
        # Qiskit bitstring is q1 q0: Alice = q0 (bitstring[1]), Bob = q1 (bitstring[0])
        alice_bit = int(bitstring[1])
        bob_bit = int(bitstring[0])
        samples.append({
            "trial": idx + 1,
            "alice": alice_bit,
            "bob": bob_bit,
            "pair": f"{alice_bit}{bob_bit}",
            "same": alice_bit == bob_bit,
        })

    meta = BELL_STATES[state_name]
    return {
        "state_name": state_name,
        "state_label": meta["label"],
        "plain_name": meta["plain_name"],
        "correlation_type": meta["correlation_type"],
        "summary": meta["summary"],
        "shots": shots,
        "counts": {o: counts.get(o, 0) for o in VALID_OUTCOMES},
        "probabilities": probabilities,
        "samples": samples,
        "circuit_svg": render_circuit_svg(qc),
    }
