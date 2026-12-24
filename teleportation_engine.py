import math

from qiskit import QuantumCircuit
from qiskit.quantum_info import Pauli, Statevector, partial_trace, state_fidelity
from qiskit_aer import AerSimulator

from circuit_utils import render_circuit_svg

SIMULATOR = AerSimulator()


def _bloch_from_density(rho) -> dict:
    x = float(rho.expectation_value(Pauli("X")).real)
    y = float(rho.expectation_value(Pauli("Y")).real)
    z = float(rho.expectation_value(Pauli("Z")).real)
    return {"x": round(x, 4), "y": round(y, 4), "z": round(z, 4)}


def run_teleportation(theta: float = 1.0472, phi: float = 0.0, shots: int = 512) -> dict:
    """
    Simulate 3-qubit quantum teleportation on Qiskit Aer.
    Uses deferred measurement (CX/CZ) so exact Statevector fidelity and
    AerSimulator measurement counts both reflect the exact protocol.
    """
    if isinstance(theta, bool) or not isinstance(theta, (int, float)):
        raise ValueError("theta must be a number.")
    if isinstance(phi, bool) or not isinstance(phi, (int, float)):
        raise ValueError("phi must be a number.")
    if not math.isfinite(theta) or not 0.0 <= theta <= math.pi + 1e-6:
        raise ValueError("theta must be between 0 and pi.")
    if not math.isfinite(phi) or not 0.0 <= phi <= 2 * math.pi + 1e-6:
        raise ValueError("phi must be between 0 and 2*pi.")
    if not isinstance(shots, int) or isinstance(shots, bool) or not 16 <= shots <= 2048:
        raise ValueError("shots must be an integer between 16 and 2048.")

    theta = float(theta)
    phi = float(phi)

    # 1. Exact input single-qubit state on q0
    input_qc = QuantumCircuit(1)
    input_qc.ry(theta, 0)
    input_qc.rz(phi, 0)
    input_sv = Statevector.from_instruction(input_qc)
    input_rho = partial_trace(input_sv, [])
    input_bloch = _bloch_from_density(input_rho)

    # 2. Full 3-qubit teleportation circuit
    qc = QuantumCircuit(3, 3)

    # Alice prepares secret qubit on q0
    qc.ry(theta, 0)
    qc.rz(phi, 0)
    qc.barrier()

    # Share entangled Bell pair between q1 (Alice) and q2 (Bob)
    qc.h(1)
    qc.cx(1, 2)
    qc.barrier()

    # Alice performs Bell measurement interaction on q0 and q1
    qc.cx(0, 1)
    qc.h(0)
    qc.barrier()

    # Bob applies conditional X (from q1) and Z (from q0) corrections
    qc.cx(1, 2)
    qc.cz(0, 2)

    # Exact Bob output state on q2 after tracing out q0 and q1
    full_sv = Statevector.from_instruction(qc)
    bob_rho = partial_trace(full_sv, [0, 1])
    output_bloch = _bloch_from_density(bob_rho)
    fidelity = float(state_fidelity(input_rho, bob_rho))

    # Measure all 3 qubits on Qiskit Aer to sample Alice's 2 classical bits
    meas_qc = qc.copy()
    meas_qc.measure([0, 1, 2], [0, 1, 2])
    result = SIMULATOR.run(meas_qc, shots=shots, memory=True).result()
    counts = result.get_counts()
    memory = result.get_memory()

    # Aggregate Alice's 2-bit outcomes (c1 c0 -> last 2 chars of Qiskit bitstring)
    alice_counts = {"00": 0, "01": 0, "10": 0, "11": 0}
    for bitstring, count in counts.items():
        m_bits = bitstring[-2:]  # c1 c0
        alice_counts[m_bits] = alice_counts.get(m_bits, 0) + count

    sample_bitstring = memory[0]
    m1 = int(sample_bitstring[-2])  # q1 -> controls X correction
    m0 = int(sample_bitstring[-1])  # q0 -> controls Z correction

    return {
        "theta": round(theta, 4),
        "phi": round(phi, 4),
        "input_bloch": input_bloch,
        "output_bloch": output_bloch,
        "fidelity": round(fidelity, 6),
        "shots": shots,
        "alice_classical_counts": alice_counts,
        "sample_outcome": {
            "m0": m0,
            "m1": m1,
            "bits": f"{m1}{m0}",
            "apply_x": bool(m1),
            "apply_z": bool(m0),
        },
        "circuit_svg": render_circuit_svg(meas_qc),
    }
