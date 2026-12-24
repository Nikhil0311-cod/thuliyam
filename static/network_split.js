document.addEventListener("DOMContentLoaded", () => {
    const NS = "http://www.w3.org/2000/svg";
    const LABELS = ["A", "B", "C", "D"];
    const DEFAULT_POS = [
        { x: 170, y: 105 },
        { x: 470, y: 105 },
        { x: 470, y: 230 },
        { x: 170, y: 230 },
    ];
    const DEFAULT_EDGES = [[0, 1], [1, 2], [2, 3], [0, 3], [0, 2]];

    const svg = document.getElementById("qaoa-svg");
    const edgeBtns = Array.from(document.querySelectorAll(".edge-btn"));
    const layersSelect = document.getElementById("qaoa-layers");
    const runBtn = document.getElementById("run-qaoa");
    const resetBtn = document.getElementById("reset-graph");
    const caption = document.getElementById("live-caption");
    const metricUser = document.getElementById("metric-user");
    const metricQaoa = document.getElementById("metric-qaoa");
    const metricExact = document.getElementById("metric-exact");
    const metricProb = document.getElementById("metric-prob");
    const splitBars = document.getElementById("split-bars");
    const circuitBox = document.getElementById("circuit-svg-box");
    const paramsBox = document.getElementById("params-box");

    let nodePos = DEFAULT_POS.map((p) => ({ ...p }));
    let edges = DEFAULT_EDGES.map((e) => [...e]);
    let teams = [0, 1, 0, 1]; // 0 = Team Slate, 1 = Team Coral
    let draggingIdx = null;
    let dragMoved = false;
    let dragStart = { x: 0, y: 0 };

    function countCut() {
        return edges.reduce((acc, [u, v]) => acc + (teams[u] !== teams[v] ? 1 : 0), 0);
    }

    function syncEdgeButtons() {
        const keySet = new Set(edges.map(([u, v]) => `${Math.min(u, v)},${Math.max(u, v)}`));
        edgeBtns.forEach((btn) => btn.classList.toggle("active", keySet.has(btn.dataset.edge)));
    }

    function renderGraph() {
        svg.innerHTML = "";

        // Draw edges
        edges.forEach(([u, v]) => {
            const p1 = nodePos[u];
            const p2 = nodePos[v];
            const isCut = teams[u] !== teams[v];

            const line = document.createElementNS(NS, "line");
            line.setAttribute("x1", String(p1.x));
            line.setAttribute("y1", String(p1.y));
            line.setAttribute("x2", String(p2.x));
            line.setAttribute("y2", String(p2.y));
            line.setAttribute("stroke", isCut ? "#3d7d52" : "#b8b3c4");
            line.setAttribute("stroke-width", isCut ? "5" : "3");
            if (isCut) line.setAttribute("stroke-dasharray", "8 5");
            svg.appendChild(line);

            if (isCut) {
                const mx = (p1.x + p2.x) / 2;
                const my = (p1.y + p2.y) / 2;
                const badge = document.createElementNS(NS, "circle");
                badge.setAttribute("cx", String(mx));
                badge.setAttribute("cy", String(my));
                badge.setAttribute("r", "11");
                badge.setAttribute("fill", "#e9f3ea");
                badge.setAttribute("stroke", "#3d7d52");
                badge.setAttribute("stroke-width", "1.6");
                svg.appendChild(badge);

                const txt = document.createElementNS(NS, "text");
                txt.setAttribute("x", String(mx));
                txt.setAttribute("y", String(my + 4));
                txt.setAttribute("text-anchor", "middle");
                txt.setAttribute("font-size", "10");
                txt.setAttribute("font-weight", "800");
                txt.setAttribute("fill", "#1f5c2e");
                txt.textContent = "✓";
                svg.appendChild(txt);
            }
        });

        // Draw draggable nodes
        nodePos.forEach((p, idx) => {
            const g = document.createElementNS(NS, "g");
            g.setAttribute("transform", `translate(${p.x}, ${p.y})`);
            g.style.cursor = "grab";
            g.dataset.idx = String(idx);

            const circle = document.createElementNS(NS, "circle");
            circle.setAttribute("r", "28");
            circle.setAttribute("fill", teams[idx] === 0 ? "#bac8e0" : "#ebdbd3");
            circle.setAttribute("stroke", "#1f1f1f");
            circle.setAttribute("stroke-width", "2.4");
            g.appendChild(circle);

            const label = document.createElementNS(NS, "text");
            label.setAttribute("y", "5");
            label.setAttribute("text-anchor", "middle");
            label.setAttribute("font-size", "16");
            label.setAttribute("font-weight", "800");
            label.setAttribute("fill", "#1f1f1f");
            label.textContent = LABELS[idx];
            g.appendChild(label);

            const teamTxt = document.createElementNS(NS, "text");
            teamTxt.setAttribute("y", "44");
            teamTxt.setAttribute("text-anchor", "middle");
            teamTxt.setAttribute("font-size", "10");
            teamTxt.setAttribute("font-weight", "700");
            teamTxt.setAttribute("fill", "#706d76");
            teamTxt.textContent = teams[idx] === 0 ? "Team Blue" : "Team Peach";
            g.appendChild(teamTxt);

            g.addEventListener("pointerdown", (e) => {
                draggingIdx = idx;
                dragMoved = false;
                dragStart = { x: e.clientX, y: e.clientY };
                svg.setPointerCapture?.(e.pointerId);
            });

            svg.appendChild(g);
        });

        metricUser.textContent = `${countCut()} / ${edges.length}`;
    }

    svg.addEventListener("pointermove", (e) => {
        if (draggingIdx === null) return;
        if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 4) {
            dragMoved = true;
        }
        const rect = svg.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 640;
        const y = ((e.clientY - rect.top) / rect.height) * 310;
        nodePos[draggingIdx].x = Math.max(40, Math.min(600, x));
        nodePos[draggingIdx].y = Math.max(45, Math.min(255, y));
        renderGraph();
    });

    svg.addEventListener("pointerup", () => {
        if (draggingIdx !== null && !dragMoved) {
            teams[draggingIdx] = teams[draggingIdx] === 0 ? 1 : 0;
            renderGraph();
        }
        draggingIdx = null;
    });

    edgeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const [u, v] = btn.dataset.edge.split(",").map(Number);
            const idx = edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u));
            if (idx >= 0) {
                if (edges.length <= 1) {
                    caption.className = "live-caption warn";
                    caption.textContent = "Keep at least 1 rivalry line in the network!";
                    return;
                }
                edges.splice(idx, 1);
            } else {
                edges.push([u, v]);
            }
            syncEdgeButtons();
            renderGraph();
        });
    });

    resetBtn.addEventListener("click", () => {
        nodePos = DEFAULT_POS.map((p) => ({ ...p }));
        edges = DEFAULT_EDGES.map((e) => [...e]);
        teams = [0, 1, 0, 1];
        syncEdgeButtons();
        renderGraph();
        caption.className = "live-caption";
        caption.textContent = "Graph reset! Click nodes to swap teams or press Run Quantum Optimizer.";
    });

    runBtn.addEventListener("click", async () => {
        runBtn.disabled = true;
        runBtn.textContent = "Optimizing…";
        try {
            const layers = parseInt(layersSelect.value, 10);
            const res = await fetch("/api/network-split", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ edges, layers, shots: 512 }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Optimization error");

            teams = data.best_quantum_teams.slice();
            renderGraph();

            metricQaoa.textContent = `${data.best_quantum_cut} / ${edges.length}`;
            metricExact.textContent = `${data.exact_max_cut} / ${edges.length}`;
            metricProb.textContent = `${(data.optimal_shot_probability * 100).toFixed(0)}%`;

            splitBars.innerHTML = data.top_splits.map((s) => {
                const pct = (s.probability * 100).toFixed(1);
                const isBest = s.cut === data.exact_max_cut;
                return `
                    <div style="display:grid;grid-template-columns:150px 1fr 78px;gap:10px;align-items:center;margin-bottom:6px;font-size:12px;">
                        <span style="font-weight:700;">[${s.team_a.join(",") || "∅"}] | [${s.team_b.join(",") || "∅"}]</span>
                        <div style="height:10px;background:#e3e0e8;border-radius:99px;overflow:hidden;">
                            <div style="width:${pct}%;height:100%;background:${isBest ? "#3d7d52" : "#5b7bb2"};transition:width 420ms ease;"></div>
                        </div>
                        <span style="text-align:right;font-weight:700;color:${isBest ? "#1f5c2e" : "#706d76"};">cut ${s.cut} (${pct}%)</span>
                    </div>
                `;
            }).join("");

            circuitBox.innerHTML = data.circuit_svg || "";
            paramsBox.textContent = `Layers (p): ${data.layers}\nOptimized γ: ${JSON.stringify(data.optimal_params.gamma)}\nOptimized β: ${JSON.stringify(data.optimal_params.beta)}\nAverage cut value: ${data.expected_cut} / ${edges.length}`;

            caption.className = data.found_optimal ? "live-caption good" : "live-caption";
            caption.innerHTML = data.found_optimal
                ? `<span class="status-dot-inline ok"></span>QAOA found the optimal split! Cutting <strong>${data.best_quantum_cut} of ${edges.length}</strong> rivalries (green checkmarks on the graph).`
                : `QAOA's top sample cut <strong>${data.best_quantum_cut} of ${edges.length}</strong> (best possible is ${data.exact_max_cut}). Try increasing layers!`;
        } catch (err) {
            caption.className = "live-caption warn";
            caption.textContent = `Error: ${err.message}`;
        } finally {
            runBtn.disabled = false;
            runBtn.textContent = "Run Quantum Optimizer";
        }
    });

    syncEdgeButtons();
    renderGraph();
});
