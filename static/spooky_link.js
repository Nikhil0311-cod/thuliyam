document.addEventListener("DOMContentLoaded", () => {
    const stage = document.getElementById("bell-stage");
    const svg = document.getElementById("bell-svg");
    const tetherPath = document.getElementById("tether-path");
    const lineAlice = document.getElementById("line-alice");
    const lineBob = document.getElementById("line-bob");
    const aliceDet = document.getElementById("alice-detector");
    const bobDet = document.getElementById("bob-detector");
    const aliceRead = document.getElementById("alice-readout");
    const bobRead = document.getElementById("bob-readout");
    const bellBtns = Array.from(document.querySelectorAll(".bell-btn"));
    const fireBtn = document.getElementById("fire-btn");
    const playPauseBtn = document.getElementById("play-pause-btn");
    const stepBtn = document.getElementById("step-btn");
    const resetBtn = document.getElementById("reset-btn");
    const trialCounter = document.getElementById("trial-counter");
    const caption = document.getElementById("live-caption");
    const circuitBox = document.getElementById("circuit-svg-box");
    const countsBox = document.getElementById("counts-box");

    let selectedState = "phi_plus";
    let simData = null;

    function getSvgCenters() {
        const sRect = stage.getBoundingClientRect();
        const aRect = aliceDet.getBoundingClientRect();
        const bRect = bobDet.getBoundingClientRect();
        const scaleX = 800 / Math.max(1, sRect.width);
        const scaleY = 290 / Math.max(1, sRect.height);

        const ax = (aRect.left - sRect.left + aRect.width / 2) * scaleX;
        const ay = (aRect.top - sRect.top + aRect.height / 2) * scaleY;
        const bx = (bRect.left - sRect.left + bRect.width / 2) * scaleX;
        const by = (bRect.top - sRect.top + bRect.height / 2) * scaleY;
        return { ax, ay, bx, by, cx: 400, cy: 145 };
    }

    function updateTether() {
        const { ax, ay, bx, by, cx, cy } = getSvgCenters();
        lineAlice.setAttribute("x1", String(cx));
        lineAlice.setAttribute("y1", String(cy));
        lineAlice.setAttribute("x2", String(ax));
        lineAlice.setAttribute("y2", String(ay));
        lineBob.setAttribute("x1", String(cx));
        lineBob.setAttribute("y1", String(cy));
        lineBob.setAttribute("x2", String(bx));
        lineBob.setAttribute("y2", String(by));
        const midX = (ax + bx) / 2;
        const midY = (ay + by) / 2 - 42;
        tetherPath.setAttribute("d", `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);

        const dist = Math.round(Math.hypot(bx - ax, by - ay));
        trialCounter.textContent = `Lab gap: ${dist} units`;
    }

    SimKit.makeDraggable(aliceDet, { boundsEl: stage, onDrag: updateTether, onDrop: updateTether });
    SimKit.makeDraggable(bobDet, { boundsEl: stage, onDrag: updateTether, onDrop: updateTether });
    window.addEventListener("resize", updateTether);
    updateTether();

    bellBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            selectedState = btn.dataset.state;
            bellBtns.forEach((b) => b.classList.toggle("active", b === btn));
        });
    });

    function updateHistogram(probs) {
        ["00", "01", "10", "11"].forEach((k) => {
            const pct = ((probs[k] ?? 0) * 100).toFixed(1);
            document.getElementById(`hist-${k}`).textContent = `${pct}%`;
            document.getElementById(`hbar-${k}`).style.width = `${pct}%`;
        });
    }

    const player = SimKit.createPlayer({
        baseDelay: 900,
        getTotalSteps: () => (simData ? simData.samples.length : 0),
        onReset: () => {
            aliceRead.textContent = "?";
            bobRead.textContent = "?";
        },
        onStep: async (idx) => {
            const sample = simData.samples[idx];
            const { ax, ay, bx, by, cx, cy } = getSvgCenters();
            aliceRead.textContent = "…";
            bobRead.textContent = "…";

            await Promise.all([
                SimKit.animateOrb(svg, { x1: cx, y1: cy, x2: ax, y2: ay, color: "#bac8e0", text: "?", duration: 360 }),
                SimKit.animateOrb(svg, { x1: cx, y1: cy, x2: bx, y2: by, color: "#d0bea3", text: "?", duration: 360 }),
            ]);

            aliceRead.textContent = String(sample.alice);
            bobRead.textContent = String(sample.bob);
            caption.className = "live-caption good";
            caption.textContent = `Trial #${sample.trial} (${simData.plain_name}): Alice got ${sample.alice} and Bob instantly got ${sample.bob} — ${sample.same ? "exact match!" : "exact opposite!"}`;
        },
        onDone: () => {
            playPauseBtn.textContent = "Replay";
            caption.className = "live-caption good";
            caption.textContent = `Done! ${simData.summary} (${simData.shots} Qiskit Aer shots). Drag the labs farther apart and try again!`;
        },
    });

    playPauseBtn.addEventListener("click", () => {
        if (player.isRunning()) {
            player.pause();
            playPauseBtn.textContent = "Play Trials";
        } else {
            player.start();
            playPauseBtn.textContent = "Pause";
        }
    });
    stepBtn.addEventListener("click", () => {
        playPauseBtn.textContent = "Play Trials";
        player.stepOnce();
    });
    resetBtn.addEventListener("click", () => {
        playPauseBtn.textContent = "Play Trials";
        player.reset();
    });

    fireBtn.addEventListener("click", async () => {
        player.pause();
        fireBtn.disabled = true;
        fireBtn.textContent = "Firing…";
        try {
            const res = await fetch("/api/spooky-link", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ state: selectedState, shots: 512 }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Simulation error");

            simData = data;
            updateHistogram(data.probabilities);
            circuitBox.innerHTML = data.circuit_svg || "";
            countsBox.textContent = `${data.state_label}\n${JSON.stringify(data.counts, null, 2)}`;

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
            fireBtn.disabled = false;
            fireBtn.textContent = "Fire Twin Particles";
        }
    });
});
