
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator


def run_bell_state(shots: int = 1000):
    # Create a circuit with two qubits and two classical bits.
    circuit = QuantumCircuit(2, 2)

    # Put qubit 0 into superposition.
    circuit.h(0)

    # Entangle qubit 0 with qubit 1.
    circuit.cx(0, 1)

    # Measure both qubits.
    circuit.measure([0, 1], [0, 1])

    # Simulate the circuit locally.
    simulator = AerSimulator()
    compiled_circuit = transpile(circuit, simulator)
    result = simulator.run(
        compiled_circuit,
        shots=shots
    ).result()

    counts = result.get_counts()

    print("\n=== THULIYAM | QUANTUM CIRCUIT TEST ===")
    print("\nCircuit:")
    print(circuit.draw(output="text"))

    print("\nMeasurement results:")
    for bitstring, count in sorted(counts.items()):
        percentage = count / shots * 100
        print(f"|{bitstring}> : {count:4d} shots ({percentage:5.1f}%)")

    print("\nExpected behaviour:")
    print("Approximately 50% |00> and 50% |11>.")
    print("Ideally, |01> and |10> should not appear.")

    return counts


if __name__ == "__main__":
    run_bell_state()
