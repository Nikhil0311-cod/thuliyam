document.addEventListener("DOMContentLoaded", () => {
    const VAULT_NAMES = { "00": "Vault A", "01": "Vault B", "10": "Vault C", "11": "Vault D" };
    const STATES = ["00", "01", "10", "11"];

    const stage = document.getElementById("grover-stage");
    const targetKey = document.getElementById("target-key");
    const vaultCards = Array.from(document.querySelectorAll(".vault-card"));
    const iterSelect = document.getElementById("iteration-count");
    const runBtn = document.getElementById("run-search");
    const playPauseBtn = document.getElementById("play-pause-btn");
    const stepBtn = document.getElementById("step-btn");
    const resetBtn = document.getElementById("reset-btn");
    const stageCounter = document.getElementById("stage-counter");
    const caption = document.getElementById("live-caption");
    const metricTarget = document.getElementById("metric-target");
    const metricTop = document.getElementById("metric-top");
    const metricRounds = document.getElementById("metric-rounds");
    const circuitBox = document.getElementById("circuit-svg-box");
    const countsBox = document.getElementById("counts-box");

    let targetState = "10";
    let simData = null;

    function selectTarget(state) {
        targetState = state;
        vaultCards.forEach((c) => {
            c.classList.toggle("is-target", c.dataset.state === state);
        });
        metricTarget.textContent = VAULT_NAMES[state];
        caption.className = "live-caption";
        caption.innerHTML = `Golden Key hidden in <strong>${VAULT_NAMES[state]} (${state})</strong>. Press <strong>Run Quantum Spotlight</strong>!`;
    }

    vaultCards.forEach((card) => {
        card.addEventListener("click", () => selectTarget(card.dataset.state));
    });

    // Drag the Golden Key onto any vault card
    SimKit.makeDraggable(targetKey, {
        boundsEl: stage,
        onDrag({ cx, cy }) {
            const sRect = stage.getBoundingClientRect();
            const absX = sRect.left + cx;
            const absY = sRect.top + cy;
            vaultCards.forEach((c) => {
                const r = c.getBoundingClientRect();
                const hit = absX >= r.left && absX <= r.right && absY >= r.top && absY <= r.bottom;
                c.classList.toggle("is-drop-hover", hit);
            });
        },
        onDrop({ cx, cy }) {
            const sRect = stage.getBoundingClientRect();
            const absX = sRect.left + cx;
            const absY = sRect.top + cy;
            let hitState = null;
            vaultCards.forEach((c) => {
                c.classList.remove("is-drop-hover");
                const r = c.getBoundingClientRect();
                if (absX >= r.left && absX <= r.right && absY >= r.top && absY <= r.bottom) {
                    hitState = c.dataset.state;
                }
            });
            if (hitState) selectTarget(hitState);
            // Snap key badge neatly back to top-right dock
            targetKey.style.left = "auto";
            targetKey.style.right = "18px";
            targetKey.style.top = "10px";
        },
    });

    function renderSnapshot(snap) {
        STATES.forEach((s) => {
            const amp = snap ? (snap.amplitudes[s] ?? 0) : 0;
            const prob = snap ? (snap.probabilities[s] ?? 0) : 0;
            const bar = document.getElementById(`bar-${s}`);
            const ampText = document.getElementById(`amp-text-${s}`);
            const probText = document.getElementById(`prob-text-${s}`);
            const pctHeight = Math.min(48, Math.abs(amp) * 48);

            bar.style.height = `${pctHeight}%`;
            bar.classList.remove("positive", "negative", "boosted");
            if (amp < -0.001) {
                bar.classList.add("negative");
            } else if (prob >= 0.65) {
                bar.classList.add("boosted");
                bar.classList.add("positive");
            } else {
                bar.classList.add("positive");
            }

            const sign = amp > 0 ? "+" : "";
            ampText.textContent = `wave ${sign}${amp.toFixed(2)}`;
            probText.textContent = `${(prob * 100).toFixed(1)}% chance`;
        });
    }

    const player = SimKit.createPlayer({
        baseDelay: 1150,
        getTotalSteps: () => (simData ? simData.timeline.length : 0),
        onReset: () => {
            renderSnapshot(null);
            stageCounter.textContent = `Step 0 / ${simData ? simData.timeline.length : 0}`;
        },
        onStep: async (idx) => {
            const snap = simData.timeline[idx];
            renderSnapshot(snap);
            stageCounter.textContent = `Step ${idx + 1} / ${simData.timeline.length}`;
            caption.className = "live-caption";
            caption.textContent = snap.label;
        },
        onDone: () => {
            playPauseBtn.textContent = "Replay";
            const foundName = VAULT_NAMES[simData.target_pattern];
            const topName = VAULT_NAMES[simData.top_measured_state];
            const pct = (simData.probabilities[simData.top_measured_state] * 100).toFixed(1);
            const roundWord = simData.iterations === 1 ? "round" : "rounds";
            if (simData.success) {
                caption.className = "live-caption good";
                caption.innerHTML = `<span class="status-dot-inline ok"></span>Found <strong>${foundName}</strong>! After ${simData.iterations} quantum ${roundWord}, it showed up ${pct}% of the time (${simData.shots} shots).`;
            } else {
                caption.className = "live-caption warn";
                caption.textContent = `Over-rotated! With ${simData.iterations} ${roundWord}, the wave swung past ${foundName} and peaked on ${topName} (${pct}%). Try 1 round!`;
            }
        },
    });

    playPauseBtn.addEventListener("click", () => {
        if (player.isRunning()) {
            player.pause();
            playPauseBtn.textContent = "Play";
        } else {
            player.start();
            playPauseBtn.textContent = "Pause";
        }
    });
    stepBtn.addEventListener("click", () => {
        playPauseBtn.textContent = "Play";
        player.stepOnce();
    });
    resetBtn.addEventListener("click", () => {
        playPauseBtn.textContent = "Play";
        player.reset();
    });

    runBtn.addEventListener("click", async () => {
        player.pause();
        runBtn.disabled = true;
        runBtn.textContent = "Running…";
        try {
            const iterations = parseInt(iterSelect.value, 10);
            const res = await fetch("/api/pattern-finder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ target: targetState, iterations }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Search error");

            simData = data;
            metricTarget.textContent = VAULT_NAMES[data.target_pattern];
            metricTop.textContent = `${VAULT_NAMES[data.top_measured_state]} (${(data.probabilities[data.top_measured_state] * 100).toFixed(0)}%)`;
            metricRounds.textContent = `${data.iterations} ${data.iterations === 1 ? "round" : "rounds"}`;
            circuitBox.innerHTML = data.circuit_svg || "";
            countsBox.textContent = JSON.stringify(data.measured_counts, null, 2);

            playPauseBtn.disabled = false;
            stepBtn.disabled = false;
            resetBtn.disabled = false;
            player.reset();
            playPauseBtn.textContent = "Pause";
            player.start();
        } catch (err) {
            caption.className = "live-caption warn";
            caption.textContent = `Error: ${err.message}`;
        } finally {
            runBtn.disabled = false;
            runBtn.textContent = "Run Quantum Spotlight";
        }
    });
});
