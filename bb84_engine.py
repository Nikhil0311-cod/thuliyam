import random

from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

from circuit_utils import render_circuit_svg

SIMULATOR = AerSimulator()


def _bits_to_hex(bits):
    if not bits:
        return ""
    bit_str = "".join(str(b) for b in bits)
    padded_len = ((len(bit_str) + 7) // 8) * 8
    padded = bit_str.ljust(padded_len, "0")
    return bytes(int(padded[i:i + 8], 2) for i in range(0, len(padded), 8)).hex()


def measure_qubit(bit, preparation_basis, measurement_basis, rng):
    """Prepare one qubit, measure it in a chosen basis, and return (bit, circuit)."""
    circuit = QuantumCircuit(1, 1)

    if bit:
        circuit.x(0)
    if preparation_basis == "X":
        circuit.h(0)
    if measurement_basis == "X":
        circuit.h(0)

    circuit.measure(0, 0)

    compiled = transpile(circuit, SIMULATOR)
    result = SIMULATOR.run(
        compiled,
        shots=1,
        seed_simulator=rng.randrange(0, 2**31),
    ).result()

    counts = result.get_counts()
    measured_bit = int(max(counts, key=counts.get))
    return measured_bit, circuit


def run_bb84(length=16, eavesdropper=False, seed=None):
    """Run a genuine Qiskit Aer BB84 intercept-resend experiment."""
    if not isinstance(length, int) or isinstance(length, bool):
        raise ValueError("Qubit count must be an integer.")
    if not 1 <= length <= 128:
        raise ValueError("Qubit count must be between 1 and 128.")
    if not isinstance(eavesdropper, bool):
        raise ValueError("Eavesdropper must be true or false.")

    rng = random.Random(seed)

    alice_bits = [rng.randint(0, 1) for _ in range(length)]
    alice_bases = [rng.choice(["Z", "X"]) for _ in range(length)]
    bob_bases = [rng.choice(["Z", "X"]) for _ in range(length)]
    eve_bases = (
        [rng.choice(["Z", "X"]) for _ in range(length)]
        if eavesdropper
        else [None] * length
    )

    rows = []
    sample_circuit = None

    for i in range(length):
        bit = alice_bits[i]
        a_basis = alice_bases[i]
        b_basis = bob_bases[i]
        e_basis = eve_bases[i]

        eve_bit = None
        if eavesdropper:
            eve_bit, eve_circuit = measure_qubit(bit, a_basis, e_basis, rng)
            bob_bit, _bob_circuit = measure_qubit(eve_bit, e_basis, b_basis, rng)
            if sample_circuit is None and a_basis == "X" and b_basis == "X":
                sample_circuit = eve_circuit
        else:
            bob_bit, bob_circuit = measure_qubit(bit, a_basis, b_basis, rng)
            if sample_circuit is None and a_basis == "X" and b_basis == "X":
                sample_circuit = bob_circuit

        if sample_circuit is None and i == length - 1:
            sample_circuit = eve_circuit if eavesdropper else bob_circuit

        rows.append({
            "position": i + 1,
            "alice_bit": bit,
            "alice_basis": a_basis,
            "eve_basis": e_basis,
            "eve_bit": eve_bit,
            "bob_basis": b_basis,
            "bob_bit": bob_bit,
            "matched": a_basis == b_basis,
            "correct": bit == bob_bit,
        })

    sifted = [row for row in rows if row["matched"]]
    sifted_bits_list = [row["bob_bit"] for row in sifted]
    errors = sum(not row["correct"] for row in sifted)
    qber = errors / len(sifted) if sifted else 0.0

    # Render a clean representative circuit showing X/H preparation & measurement
    if sample_circuit is None:
        sample_circuit = QuantumCircuit(1, 1)
        sample_circuit.x(0)
        sample_circuit.h(0)
        sample_circuit.measure(0, 0)

    return {
        "qubits_transmitted": length,
        "eavesdropper": eavesdropper,
        "sifted_bits": len(sifted),
        "sifted_bit_count": len(sifted_bits_list),
        "sifted_bits_list": sifted_bits_list,
        "quantum_key_bits": "".join(str(b) for b in sifted_bits_list),
        "quantum_key_hex": _bits_to_hex(sifted_bits_list),
        "errors": errors,
        "qber": qber,
        "rows": rows,
        "circuit_svg": render_circuit_svg(sample_circuit),
    }
