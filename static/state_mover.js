document.addEventListener("DOMContentLoaded", () => {
    const thetaSlider = document.getElementById("theta-slider");
    const phiSlider = document.getElementById("phi-slider");
    const thetaVal = document.getElementById("theta-val");
    const phiVal = document.getElementById("phi-val");
    const presetBtns = Array.from(document.querySelectorAll(".preset-btn"));
    const teleportBtn = document.getElementById("teleport-btn");
    const aliceBloch = document.getElementById("alice-bloch");
    const bobBloch = document.getElementById("bob-bloch");
    const aliceCoords = document.getElementById("alice-coords");
    const bobCoords = document.getElementById("bob-coords");
    const svg = document.getElementById("teleport-svg");
    const gateX = document.getElementById("gate-x");
    const gateZ = document.getElementById("gate-z");
    const caption = document.getElementById("live-caption");
    const metricFidelity = document.getElementById("metric-fidelity");
    const metricBits = document.getElementById("metric-bits");
    const metricGates = document.getElementById("metric-gates");
    const circuitBox = document.getElementById("circuit-svg-box");
    const countsBox = document.getElementById("counts-box");

    function blochFromAngles(theta, phi) {
        return {
            x: Math.sin(theta) * Math.cos(phi),
            y: Math.sin(theta) * Math.sin(phi),
            z: Math.cos(theta),
        };
    }

    function updateAlicePreview() {
        const theta = parseFloat(thetaSlider.value);
        const phi = parseFloat(phiSlider.value);
        thetaVal.textContent = theta.toFixed(2);
        phiVal.textContent = phi.toFixed(2);
        const b = blochFromAngles(theta, phi);
        SimKit.renderBlochSphere(aliceBloch, { ...b, accentColor: "#4f6fa8", size: 205, label: "Alice" });
        aliceCoords.textContent = `(${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)})`;
    }

    SimKit.renderBlochSphere(bobBloch, { x: 0, y: 0, z: 0, accentColor: "#bdb8c7", size: 205, label: "Bob" });
    updateAlicePreview();

    thetaSlider.addEventListener("input", () => {
        presetBtns.forEach((b) => b.classList.remove("active"));
        updateAlicePreview();
    });
    phiSlider.addEventListener("input", () => {
        presetBtns.forEach((b) => b.classList.remove("active"));
        updateAlicePreview();
    });

    presetBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            presetBtns.forEach((b) => b.classList.toggle("active", b === btn));
            thetaSlider.value = btn.dataset.theta;
            phiSlider.value = btn.dataset.phi;
            updateAlicePreview();
        });
    });

    teleportBtn.addEventListener("click", async () => {
        teleportBtn.disabled = true;
        teleportBtn.textContent = "Teleporting…";
        gateX.classList.remove("lit");
        gateZ.classList.remove("lit");
        SimKit.renderBlochSphere(bobBloch, { x: 0, y: 0, z: 0, accentColor: "#bdb8c7", size: 205, label: "Bob" });
        bobCoords.textContent = "Receiving…";

        try {
            const theta = parseFloat(thetaSlider.value);
            const phi = parseFloat(phiSlider.value);
            const res = await fetch("/api/state-mover", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ theta, phi, shots: 512 }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Teleportation error");

            // Step 1: Entangled pair links Alice & Bob
            caption.className = "live-caption";
            caption.textContent = "Step 1: Sharing an entangled twin pair between Alice and Bob…";
            await Promise.all([
                SimKit.animateOrb(svg, { x1: 100, y1: 36, x2: 18, y2: 36, color: "#9fd3a9", text: "q1", duration: 520, radius: 12 }),
                SimKit.animateOrb(svg, { x1: 100, y1: 36, x2: 182, y2: 36, color: "#9fd3a9", text: "q2", duration: 520, radius: 12 }),
            ]);

            // Step 2: Alice measures & sends 2 normal classical bits
            const out = data.sample_outcome;
            caption.innerHTML = `Step 2: Alice measures her qubits and sends 2 normal bits (<strong>${out.bits}</strong>) to Bob…`;
            await SimKit.animateOrb(svg, { x1: 18, y1: 96, x2: 182, y2: 96, color: "#ffe08a", text: out.bits, duration: 680, radius: 14, dashedRing: true });

            // Step 3: Bob applies conditional X / Z fix gates
            const applied = [];
            if (out.apply_x) { gateX.classList.add("lit"); applied.push("X"); }
            if (out.apply_z) { gateZ.classList.add("lit"); applied.push("Z"); }
            const gateText = applied.length ? applied.join(" + ") : "None needed";

            SimKit.renderBlochSphere(aliceBloch, { ...data.input_bloch, accentColor: "#4f6fa8", size: 205, label: "Alice" });
            SimKit.renderBlochSphere(bobBloch, { ...data.output_bloch, accentColor: "#3d7d52", size: 205, label: "Bob" });
            bobCoords.textContent = `(${data.output_bloch.x.toFixed(2)}, ${data.output_bloch.y.toFixed(2)}, ${data.output_bloch.z.toFixed(2)})`;

            const fidPct = (data.fidelity * 100).toFixed(2);
            metricFidelity.textContent = `${fidPct}%`;
            metricBits.textContent = out.bits;
            metricGates.textContent = gateText;
            circuitBox.innerHTML = data.circuit_svg || "";
            countsBox.textContent = `Alice's 2-bit outcomes (${data.shots} shots):\n${JSON.stringify(data.alice_classical_counts, null, 2)}`;

            caption.className = "live-caption good";
            caption.innerHTML = `<span class="status-dot-inline ok"></span>Teleported! Bob applied <strong>${gateText}</strong> and rebuilt Alice's exact arrow with <strong>${fidPct}% accuracy</strong>.`;
        } catch (err) {
            caption.className = "live-caption warn";
            caption.textContent = `Error: ${err.message}`;
        } finally {
            teleportBtn.disabled = false;
            teleportBtn.textContent = "Teleport State →";
        }
    });
});
