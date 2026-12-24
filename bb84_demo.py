
import random
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator


simulator = AerSimulator()


def measure_qubit(bit, preparation_basis, measurement_basis):
    """Prepare one qubit and measure it in a chosen basis."""

    circuit = QuantumCircuit(1, 1)

    # Prepare Alice's or Eve's encoded state.
    if bit == 1:
        circuit.x(0)

    if preparation_basis == "X":
        circuit.h(0)

    # Change to the measurement basis if needed.
    if measurement_basis == "X":
        circuit.h(0)

    circuit.measure(0, 0)

    compiled = transpile(circuit, simulator)
    result = simulator.run(compiled, shots=1).result()
    counts = result.get_counts()

    measured_bit = int(max(counts, key=counts.get))

    return measured_bit, circuit


def run_bb84(length=32, eavesdropper=False, seed=None):
    """Run a simplified BB84 quantum key distribution experiment."""

    if length < 1:
        raise ValueError("Length must be at least 1.")

    rng = random.Random(seed)

    alice_bits = [rng.randint(0, 1) for _ in range(length)]
    alice_bases = [rng.choice(["Z", "X"]) for _ in range(length)]
    bob_bases = [rng.choice(["Z", "X"]) for _ in range(length)]

    eve_bases = (
        [rng.choice(["Z", "X"]) for _ in range(length)]
        if eavesdropper
        else [None] * length
    )

    bob_bits = []
    rows = []
    sample_circuit = None

    for i in range(length):
        alice_bit = alice_bits[i]
        alice_basis = alice_bases[i]
        bob_basis = bob_bases[i]

        if eavesdropper:
            # Eve measures the incoming qubit.
            eve_bit, eve_circuit = measure_qubit(
                alice_bit,
                alice_basis,
                eve_bases[i]
            )

            # Eve resends a state prepared from her measurement.
            bob_bit, bob_circuit = measure_qubit(
                eve_bit,
                eve_bases[i],
                bob_basis
            )

            if sample_circuit is None:
                sample_circuit = eve_circuit

        else:
            bob_bit, bob_circuit = measure_qubit(
                alice_bit,
                alice_basis,
                bob_basis
            )

        bob_bits.append(bob_bit)

        rows.append({
            "position": i,
            "alice_bit": alice_bit,
            "alice_basis": alice_basis,
            "eve_basis": eve_bases[i],
            "bob_basis": bob_basis,
            "bob_bit": bob_bit,
            "matched": alice_basis == bob_basis,
            "correct": alice_bit == bob_bit,
        })

        if sample_circuit is None:
            sample_circuit = bob_circuit

    # Alice and Bob publicly compare bases, not the encoded bit values.
    sifted = [row for row in rows if row["matched"]]
    errors = sum(not row["correct"] for row in sifted)

    qber = errors / len(sifted) if sifted else None

    print("\n" + "=" * 55)
    print("THULIYAM | BB84 QUANTUM KEY EXCHANGE")
    print("=" * 55)

    print(f"Qubits transmitted: {length}")
    print(f"Eavesdropper: {'Enabled' if eavesdropper else 'Disabled'}")
    print(f"Matching bases: {len(sifted)}")
    print(f"Bit errors in sifted data: {errors}")

    if qber is not None:
        print(f"Observed error rate: {qber:.1%}")
    else:
        print("Observed error rate: unavailable (no matching bases)")

    print("\nFirst 12 transmission results:")
    print("Pos | Alice | A basis | Eve basis | B basis | Bob | Match")
    print("-" * 63)

    for row in rows[:12]:
        eve_basis = row["eve_basis"] or "-"
        match = "Yes" if row["matched"] else "No"

        print(
            f'{row["position"]:>3} |'
            f'   {row["alice_bit"]}   |'
            f'    {row["alice_basis"]}    |'
            f'     {eve_basis}     |'
            f'    {row["bob_basis"]}    |'
            f'  {row["bob_bit"]}  | {match}'
        )

    print("\nExample quantum circuit:")
    print(sample_circuit.draw(output="text"))

    print("\nNote: this is a simplified simulation, not a secure key exchange.")
    print("A real protocol also needs authenticated classical communication,")
    print("parameter estimation, error correction and privacy amplification.")

    return {
        "transmitted": length,
        "eavesdropper": eavesdropper,
        "sifted_bits": len(sifted),
        "errors": errors,
        "qber": qber,
        "rows": rows,
    }


if __name__ == "__main__":
    print("Choose an experiment:")
    print("1. Normal quantum channel")
    print("2. Simulate an intercept-resend eavesdropper")

    choice = input("Enter 1 or 2: ").strip()

    if choice not in ("1", "2"):
        raise SystemExit("Please enter 1 or 2.")

    run_bb84(
        length=32,
        eavesdropper=(choice == "2")
    )
