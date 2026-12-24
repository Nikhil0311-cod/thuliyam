<div align="center">

# thuliyam

### **Quantum, made visual.**

Five bite-sized, draggable, animated quantum computing simulations — built so even an **8th grader** can drag blocks, watch light particles fly, and truly understand how quantum physics works.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-thuliyam.demonstrate.website-1f1f1f?style=for-the-badge&logo=googlechrome&logoColor=white)](https://thuliyam.demonstrate.website)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](./LICENSE)
[![Issues & Requests](https://img.shields.io/badge/Issues%20%26%20Requests-Fixed%20in%2048h-8f917c?style=for-the-badge)](https://github.com/Nikhil0311-cod/thuliyam/issues/new)
[![Qiskit Aer](https://img.shields.io/badge/Engine-Qiskit%20Aer-5b7bb2?style=for-the-badge)](https://qiskit.org)
[![Python](https://img.shields.io/badge/Python-3.12-d0bea3?style=for-the-badge&logo=python&logoColor=1f1f1f)](https://www.python.org)
[![GitHub Stars](https://img.shields.io/github/stars/Nikhil0311-cod/thuliyam?style=social)](https://github.com/Nikhil0311-cod/thuliyam/stargazers)

[**Try it live ↗**](https://thuliyam.demonstrate.website) · [**Explore the 5 Labs**](#-the-5-interactive-labs) · [**Run Locally**](#-run-locally) · [**Support (48h SLA)**](#-fast-support--48-hour-resolution) · [**License**](#-license)

</div>

---

<p align="center">
  <img src="docs/screenshots/hero.jpg" alt="Thuliyam hero — Quantum, made visual." width="92%" />
</p>

## Why Thuliyam?

Most quantum tutorials are either **walls of math** or **fake browser animations**.

**Thuliyam** bridges the gap:
- **Drag & interact** — move Spy Eve onto a fiber cable, drop a Target Key into a vault, stretch entangled labs apart, aim a Bloch sphere, or split a 4-person rivalry graph.
- **Step-by-step live explanations** — every demo opens with a crisp 3-step guide and a single-sentence live caption written in plain English.
- **Zero fake mocks** — every simulation executes **real quantum circuits** on **Qiskit Aer (`AerSimulator`)**.
- **Peek Under the Hood** — collapsible circuit panels show the real Qiskit SVG diagram, tuned angles, and raw shot counts whenever you want to go deeper.

<p align="center">
  <img src="docs/screenshots/labs.png" alt="Thuliyam 5 distinct quantum simulation labs" width="92%" />
</p>

---

## The 5 Interactive Labs

Five distinct quantum concepts. **Zero overlap.**

| # | Lab | Real Quantum Concept | What You Can Play With |
| :-: | :--- | :--- | :--- |
| **01** | **Message Lock** | **BB84 Quantum Key Distribution** | Drag **Spy Eve** onto/off the fiber cable, watch polarized flashes travel with Play/Pause/Step/Speed, catch wiretappers via QBER, and test your key in a live XOR lock. |
| **02** | **Pattern Finder** | **Grover's Search Algorithm** | Drag the **Target Key** into any of 4 vaults and step through real per-iteration statevector amplitudes — watch the Oracle flip the wave negative and Diffusion boost it to ~100%. |
| **03** | **Spooky Link** | **Bell States & Entanglement** | Drag **Alice's & Bob's labs** anywhere on stage as the entanglement tether stretches; fire twin particles across all 4 Bell states (`Φ⁺, Φ⁻, Ψ⁺, Ψ⁻`). |
| **04** | **State Mover** | **Quantum Teleportation** | Aim Alice's **Bloch sphere** arrow (`θ`, `φ`), send 2 classical bits across the normal wire, and watch Bob's `X`/`Z` fix gates rebuild the exact same state (~100% fidelity). |
| **05** | **Network Split** | **QAOA Max-Cut Optimization** | Drag 4 nodes, toggle rivalry edges, try beating the optimizer manually, then run a real **SciPy COBYLA + Qiskit Aer QAOA** circuit to find the best team split. |

<p align="center">
  <img src="docs/screenshots/state-mover.png" alt="State Mover — interactive Quantum Teleportation simulation" width="92%" />
</p>

---

## Honest Note on Hardware

> Thuliyam runs genuine quantum circuits using **Qiskit Aer (`AerSimulator`)** on a classical server (CPU) — it does **not** connect to physical quantum hardware. Every circuit, amplitude, fidelity score, and shot distribution is mathematically simulated by Qiskit in real time.

---

## Project Structure

```text
app.py                    # Flask routes & validated JSON APIs
circuit_utils.py          # Shared Qiskit -> Thuliyam-themed SVG renderer
bb84_engine.py            # Demo 01: BB84 intercept-resend simulation
pattern_finder_engine.py  # Demo 02: 2-qubit Grover search + amplitude timeline
bell_engine.py            # Demo 03: 4 Bell states + single-shot samples
teleportation_engine.py   # Demo 04: 3-qubit teleportation + Bloch fidelity
qaoa_engine.py            # Demo 05: Parameterized QAOA Max-Cut optimizer
static/sim_kit.js         # Shared drag, orb animation, playback & Bloch SVG kit
static/style.css          # Editorial theme (Porcelain / Hudson / Penna / Sage)
templates/                # Homepage + 5 interactive demo pages
docs/screenshots/         # Visual previews embedded in this README
```

---

## Run Locally

```bash
git clone https://github.com/Nikhil0311-cod/thuliyam.git
cd thuliyam
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
python app.py
```

Open **http://127.0.0.1:5000** in your browser.

---

## Built With

- **[Qiskit](https://qiskit.org) & [Qiskit Aer](https://qiskit.github.io/qiskit-aer/)** — real circuit construction, statevectors, and shot sampling
- **[SciPy](https://scipy.org) & [NumPy](https://numpy.org)** — QAOA angle optimization (`COBYLA`)
- **[Flask](https://flask.palletsprojects.com) & [Gunicorn](https://gunicorn.org)** — lightweight Python web backend
- **Vanilla HTML / CSS / JS** — zero-build interactive drag & SVG animation engine (`SimKit`)

---

## Fast Support & 48-Hour Resolution

Found a bug, have a feature request, or want to report an issue?

> **48-Hour Commitment:** Every feature request, issue, or bug report opened in this repository will be reviewed and **triaged/addressed within 48 hours**.

- [Open an Issue / Bug Report](https://github.com/Nikhil0311-cod/thuliyam/issues/new)
- [Request a Feature](https://github.com/Nikhil0311-cod/thuliyam/issues/new)

## Contributing

Contributions are welcome! Fork the repo, create a feature branch, and open a pull request. If you spot anything that can be improved, open an issue and we'll jump on it.

## License

This project is open source and licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details. You are free to use, modify, and distribute it in personal or commercial projects.

---

<div align="center">
  If <strong>Thuliyam</strong> helped you explore quantum computing, please consider giving it a ⭐ on GitHub!
</div>
