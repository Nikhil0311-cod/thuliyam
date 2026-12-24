from flask import Flask, jsonify, render_template, request

from bb84_engine import run_bb84
from bell_engine import run_bell_experiment
from pattern_finder_engine import run_pattern_finder
from qaoa_engine import run_qaoa_maxcut
from teleportation_engine import run_teleportation

app = Flask(__name__)

APP_NAME = "Thuliyam"
APP_VERSION = "0.3.0"

DEMOS = [
    {
        "id": "message-lock",
        "title": "Message Lock",
        "subtitle": "Spy-Proof Secret Code · BB84",
        "category": "DEMO 01 · SECRET MESSAGES",
        "description": (
            "Send polarized light flashes from Alice to Bob — drag a spy onto "
            "the wire to watch quantum physics catch them instantly."
        ),
        "status": "TRY IT ↗",
        "icon": "lock",
    },
    {
        "id": "pattern-finder",
        "title": "Pattern Finder",
        "subtitle": "Quantum Spotlight · Grover's Search",
        "category": "DEMO 02 · FAST SEARCH",
        "description": (
            "Hide a golden key in one of 4 vaults and watch a quantum wave flip "
            "it upside-down to spot it in a single round."
        ),
        "status": "TRY IT ↗",
        "icon": "search",
    },
    {
        "id": "spooky-link",
        "title": "Spooky Link",
        "subtitle": "Twin Particles · Bell States",
        "category": "DEMO 03 · ENTANGLEMENT",
        "description": (
            "Drag Alice and Bob's detectors apart and fire twin particles that "
            "always agree (or always oppose) no matter how far apart they sit."
        ),
        "status": "TRY IT ↗",
        "icon": "link",
    },
    {
        "id": "state-mover",
        "title": "State Mover",
        "subtitle": "Quantum Copy-Paste · Teleportation",
        "category": "DEMO 04 · TELEPORTATION",
        "description": (
            "Aim Alice's secret qubit arrow and send 2 normal bits plus an "
            "entangled link to rebuild the exact same arrow at Bob's lab."
        ),
        "status": "TRY IT ↗",
        "icon": "send",
    },
    {
        "id": "network-split",
        "title": "Network Split",
        "subtitle": "Smart Team Splitter · QAOA Max-Cut",
        "category": "DEMO 05 · OPTIMIZATION",
        "description": (
            "Drag 4 nodes and toggle rivalry lines, then see if a real quantum "
            "optimizer beats your own best team split."
        ),
        "status": "TRY IT ↗",
        "icon": "network",
    },
]


def _is_int(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


# --------------------------------------------------
# Page Routes
# --------------------------------------------------

@app.route("/", methods=["GET"])
def index():
    return render_template("index.html")


@app.route("/message-lock", methods=["GET"])
def message_lock_page():
    return render_template("message_lock.html")


@app.route("/pattern-finder", methods=["GET"])
def pattern_finder_page():
    return render_template("pattern_finder.html")


@app.route("/spooky-link", methods=["GET"])
def spooky_link_page():
    return render_template("spooky_link.html")


@app.route("/state-mover", methods=["GET"])
def state_mover_page():
    return render_template("state_mover.html")


@app.route("/network-split", methods=["GET"])
def network_split_page():
    return render_template("network_split.html")


# --------------------------------------------------
# Metadata & Health APIs
# --------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "app": APP_NAME,
        "status": "ok",
        "version": APP_VERSION,
        "quantum_simulator": "Qiskit Aer (local)",
    })


@app.route("/api/demos", methods=["GET"])
def get_demos():
    return jsonify(DEMOS)


# --------------------------------------------------
# Demo 1: Message Lock (BB84 QKD)
# --------------------------------------------------

@app.route("/api/message-lock", methods=["POST"])
def api_message_lock():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Expected a JSON object with experiment settings."}), 400

    length = data.get("length", 16)
    eavesdropper = data.get("eavesdropper", False)

    if not _is_int(length) or not 1 <= length <= 128:
        return jsonify({"error": "Qubit count must be an integer between 1 and 128."}), 400
    if not isinstance(eavesdropper, bool):
        return jsonify({"error": "Eavesdropper must be true or false."}), 400

    try:
        return jsonify(run_bb84(length=length, eavesdropper=eavesdropper))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception:
        app.logger.exception("Message Lock simulation failed")
        return jsonify({"error": "Quantum simulation failed. Check the Flask terminal."}), 500


# --------------------------------------------------
# Demo 2: Pattern Finder (Grover's Search)
# --------------------------------------------------

@app.route("/api/pattern-finder", methods=["POST"])
def api_pattern_finder():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Expected a JSON object with search settings."}), 400

    target = data.get("target", "11")
    iterations = data.get("iterations", 1)

    if target not in ("00", "01", "10", "11"):
        return jsonify({"error": "Target pattern must be '00', '01', '10', or '11'."}), 400
    if not _is_int(iterations) or not 1 <= iterations <= 3:
        return jsonify({"error": "Iterations must be an integer between 1 and 3."}), 400

    try:
        return jsonify(run_pattern_finder(target_pattern=target, iterations=iterations))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception:
        app.logger.exception("Pattern Finder simulation failed")
        return jsonify({"error": "Grover simulation failed. Check the Flask terminal."}), 500


# --------------------------------------------------
# Demo 3: Spooky Link (Bell States)
# --------------------------------------------------

@app.route("/api/spooky-link", methods=["POST"])
def api_spooky_link():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Expected a JSON object with Bell state settings."}), 400

    state_name = data.get("state", "phi_plus")
    shots = data.get("shots", 512)

    if state_name not in ("phi_plus", "phi_minus", "psi_plus", "psi_minus"):
        return jsonify({"error": "state must be phi_plus, phi_minus, psi_plus, or psi_minus."}), 400
    if not _is_int(shots) or not 16 <= shots <= 2048:
        return jsonify({"error": "shots must be an integer between 16 and 2048."}), 400

    try:
        return jsonify(run_bell_experiment(state_name=state_name, shots=shots))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception:
        app.logger.exception("Spooky Link simulation failed")
        return jsonify({"error": "Bell state simulation failed. Check the Flask terminal."}), 500


# --------------------------------------------------
# Demo 4: State Mover (Quantum Teleportation)
# --------------------------------------------------

@app.route("/api/state-mover", methods=["POST"])
def api_state_mover():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Expected a JSON object with qubit angles."}), 400

    theta = data.get("theta", 1.0472)
    phi = data.get("phi", 0.0)
    shots = data.get("shots", 512)

    if isinstance(theta, bool) or not isinstance(theta, (int, float)):
        return jsonify({"error": "theta must be a number between 0 and pi."}), 400
    if isinstance(phi, bool) or not isinstance(phi, (int, float)):
        return jsonify({"error": "phi must be a number between 0 and 2*pi."}), 400
    if not _is_int(shots) or not 16 <= shots <= 2048:
        return jsonify({"error": "shots must be an integer between 16 and 2048."}), 400

    try:
        return jsonify(run_teleportation(theta=theta, phi=phi, shots=shots))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception:
        app.logger.exception("State Mover simulation failed")
        return jsonify({"error": "Teleportation simulation failed. Check the Flask terminal."}), 500


# --------------------------------------------------
# Demo 5: Network Split (QAOA Max-Cut)
# --------------------------------------------------

@app.route("/api/network-split", methods=["POST"])
def api_network_split():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Expected a JSON object with graph settings."}), 400

    edges = data.get("edges", None)
    layers = data.get("layers", 1)
    shots = data.get("shots", 512)

    if not _is_int(layers) or not 1 <= layers <= 3:
        return jsonify({"error": "layers must be an integer between 1 and 3."}), 400
    if not _is_int(shots) or not 16 <= shots <= 2048:
        return jsonify({"error": "shots must be an integer between 16 and 2048."}), 400

    try:
        return jsonify(run_qaoa_maxcut(edges=edges, layers=layers, shots=shots))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception:
        app.logger.exception("Network Split QAOA simulation failed")
        return jsonify({"error": "QAOA optimization failed. Check the Flask terminal."}), 500


# --------------------------------------------------
# Error Handlers
# --------------------------------------------------

@app.errorhandler(404)
def not_found(_error):
    if request.path.startswith("/api/"):
        return jsonify({"error": "API endpoint not found."}), 404
    return "Page not found.", 404


@app.errorhandler(405)
def method_not_allowed(_error):
    if request.path.startswith("/api/"):
        return jsonify({"error": "HTTP method not allowed for this endpoint."}), 405
    return "Method not allowed.", 405


import os

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=os.environ.get("FLASK_DEBUG", "0") == "1",
    )
