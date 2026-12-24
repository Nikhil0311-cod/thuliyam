import io
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit


def render_circuit_svg(qc: QuantumCircuit, figsize=None) -> str:
    """Render a Qiskit QuantumCircuit to an SVG string using Thuliyam's palette."""
    try:
        style = {
            "backgroundcolor": "#f5f4f7",
            "linecolor": "#1f1f1f",
            "textcolor": "#1f1f1f",
            "gatefacecolor": "#bac8e0",
            "gatetextcolor": "#1f1f1f",
            "fontsize": 10,
            "subfontsize": 8,
        }
        fig = qc.draw(output="mpl", style=style, fold=-1)
        if figsize is not None:
            fig.set_size_inches(*figsize)
        buf = io.BytesIO()
        fig.savefig(buf, format="svg", bbox_inches="tight", transparent=True)
        plt.close(fig)
        buf.seek(0)
        return buf.getvalue().decode("utf-8")
    except Exception:
        return f"<pre class=\"circuit-ascii\">{qc.draw(output='text')}</pre>"
