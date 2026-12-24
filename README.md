# Thuliyam (`v0.3.0`)

**Quantum, made visual.** Five distinct, animated, draggable quantum simulations built with **Flask** and **Qiskit Aer** — designed so even an 8th–12th grader can drag blocks, watch particles move, and build real intuition.

> **Honest note:** Every simulation runs real quantum circuits **locally on your CPU using Qiskit Aer (`AerSimulator`)**. It does not connect to physical quantum hardware.

## The 5 Simulations

| # | Name | Quantum Concept | What You Can Drag & Play With |
| :- | :--- | :--- | :--- |
| 1 | **Message Lock** (`/message-lock`) | BB84 Quantum Key Distribution | Drag **Spy Eve** onto/off the fiber cable, watch polarized flashes travel & detect wiretapping, then test your secret key with a built-in XOR lock. |
| 2 | **Pattern Finder** (`/pattern-finder`) | Grover's Search Algorithm | Drag the **Golden Key** into any of 4 vaults and step through real per-iteration wave amplitudes (Oracle flip → Diffusion boost). |
| 3 | **Spooky Link** (`/spooky-link`) | Bell States / Entanglement | Drag **Alice's & Bob's detectors** anywhere on stage and fire twin particles across all 4 Bell states (`Φ⁺, Φ⁻, Ψ⁺, Ψ⁻`). |
| 4 | **State Mover** (`/state-mover`) | Quantum Teleportation | Aim Alice's Bloch sphere arrow (`θ`, `φ`), animate the entangled pair + 2 classical bits, and watch Bob's `X`/`Z` correction gates rebuild the exact state. |
| 5 | **Network Split** (`/network-split`) | QAOA Max-Cut Optimization | Drag 4 graph nodes, toggle rivalry edges, test your own team split, then run a real SciPy-optimized QAOA circuit on Qiskit Aer. |

Every demo includes a collapsible **"Peek Under the Hood"** panel with the real Qiskit circuit SVG and raw measurement counts.

## Run Locally

```powershell
# Using the existing virtual environment
d:\Projects\Thuliyam\.venv\Scripts\python.exe -m pip install -r requirements.txt
d:\Projects\Thuliyam\.venv\Scripts\python.exe app.py
```

Then open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your browser.
