document.addEventListener("DOMContentLoaded", () => {
    const stage = document.getElementById("bb84-stage");
    const svg = document.getElementById("bb84-svg");
    const fiberLine = document.getElementById("fiber-line");
    const eveBlock = document.getElementById("eve-block");
    const eveStatusTag = document.getElementById("eve-status-tag");
    const eveToggleBtn = document.getElementById("eve-toggle-btn");
    const aliceBadge = document.getElementById("alice-filter-badge");
    const bobBadge = document.getElementById("bob-filter-badge");
    const runBtn = document.getElementById("run-bb84");
    const qubitCount = document.getElementById("qubit-count");
    const caption = document.getElementById("live-caption");
    const playPauseBtn = document.getElementById("play-pause-btn");
    const stepBtn = document.getElementById("step-btn");
    const resetBtn = document.getElementById("reset-btn");
    const speedSelect = document.getElementById("speed-select");
    const keyStrip = document.getElementById("key-strip");
    const metricSifted = document.getElementById("metric-sifted");
    const metricErrors = document.getElementById("metric-errors");
    const metricQber = document.getElementById("metric-qber");
    const metricHex = document.getElementById("metric-hex");
    const circuitBox = document.getElementById("circuit-svg-box");
    const tableBody = document.getElementById("flash-table-body");
    const secretMsg = document.getElementById("secret-msg");
    const secretKey = document.getElementById("secret-key");
    const lockBtn = document.getElementById("lock-btn");
    const unlockBtn = document.getElementById("unlock-btn");
    const xorOutput = document.getElementById("xor-output");

    let eveActive = false;
    let simData = null;

    function basisSymbol(b) {
        return b === "X" ? "×" : "+";
    }

    function setCaption(text, mood = "") {
        caption.className = "live-caption" + (mood ? ` ${mood}` : "");
        caption.innerHTML = text;
    }

    function setEveState(on, snapElement = false) {
        eveActive = on;
        eveToggleBtn.innerHTML = `<span class="ui-icon" style="margin-right:4px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span>Spy Eve: ${on ? "ON" : "OFF"}`;
        eveToggleBtn.classList.toggle("active", on);
        eveStatusTag.textContent = on ? "ON THE WIRE!" : "OFF THE WIRE";
        eveStatusTag.style.color = on ? "#c8524a" : "#706d76";
        eveBlock.style.borderColor = on ? "#c8524a" : "#706d76";
        eveBlock.style.borderStyle = on ? "solid" : "dashed";
        eveBlock.style.background = on ? "#fff2f0" : "#ffffff";
        fiberLine.setAttribute("stroke", on ? "#c8524a" : "#8e8a9f");

        if (snapElement) {
            const left = stage.clientWidth / 2 - eveBlock.offsetWidth / 2;
            eveBlock.style.left = `${left}px`;
            eveBlock.style.top = on ? "150px" : "24px";
        }
    }

    SimKit.makeDraggable(eveBlock, {
        boundsEl: stage,
        onDrag({ cy }) {
            const onWire = cy > stage.clientHeight * 0.48;
            setEveState(onWire, false);
        },
        onDrop({ cy, moved }) {
            if (!moved) return;
            const onWire = cy > stage.clientHeight * 0.48;
            setEveState(onWire, true);
            setCaption(
                onWire
                    ? "Spy Eve is now listening on the wire! Click <strong>Send Light Flashes</strong> to see her get caught."
                    : "Wire is clear! Click <strong>Send Light Flashes</strong> for a private key.",
                onWire ? "warn" : ""
            );
        },
    });

    eveToggleBtn.addEventListener("click", () => {
        setEveState(!eveActive, true);
    });

    function clearAnimatedState() {
        keyStrip.innerHTML = "";
        aliceBadge.textContent = "Filter: —";
        bobBadge.textContent = "Filter: —";
        if (simData) {
            setCaption("Ready! Press <strong>Play</strong> or <strong>Step →</strong> to watch each light flash.");
        }
    }

    const player = SimKit.createPlayer({
        baseDelay: 850,
        getTotalSteps: () => (simData ? simData.rows.length : 0),
        onReset: clearAnimatedState,
        onDone: () => {
            playPauseBtn.textContent = "Replay";
            if (!simData) return;
            const qberPct = (simData.qber * 100).toFixed(1);
            if (simData.eavesdropper && simData.errors > 0) {
                setCaption(
                    `<span class="status-dot-inline alert"></span>Caught! ${simData.errors} wrong bit(s) slipped in (${qberPct}% error rate) because Spy Eve guessed wrong filters.`,
                    "warn"
                );
            } else if (simData.eavesdropper) {
                setCaption(
                    `Eve got unusually lucky on this tiny sample (0 errors). Try sending 24 or 32 flashes to catch her!`,
                    "warn"
                );
            } else {
                setCaption(
                    `<span class="status-dot-inline ok"></span>Clean channel! ${simData.sifted_bits} matching bits kept with 0% errors — ready to lock a secret message.`,
                    "good"
                );
            }
        },
        onStep: async (i) => {
            const row = simData.rows[i];
            const aSym = basisSymbol(row.alice_basis);
            const bSym = basisSymbol(row.bob_basis);
            aliceBadge.textContent = `Filter: ${aSym} · Bit ${row.alice_bit}`;
            bobBadge.textContent = `Filter: ${bSym}`;

            if (row.eve_basis) {
                await SimKit.animateOrb(svg, {
                    x1: 120, y1: 190, x2: 400, y2: 190,
                    color: "#bac8e0", text: `${row.alice_bit}${aSym}`, duration: 280,
                });
                const disturbed = row.eve_basis !== row.alice_basis;
                await SimKit.animateOrb(svg, {
                    x1: 400, y1: 190, x2: 680, y2: 190,
                    color: disturbed ? "#f29d96" : "#bac8e0",
                    text: `${row.eve_bit}${basisSymbol(row.eve_basis)}`,
                    duration: 280,
                });
            } else {
                await SimKit.animateOrb(svg, {
                    x1: 120, y1: 190, x2: 680, y2: 190,
                    color: row.matched ? "#9fd3a9" : "#d9d6e0",
                    text: `${row.alice_bit}${aSym}`, duration: 420,
                });
            }

            bobBadge.textContent = `Filter: ${bSym} · Bit ${row.bob_bit}`;

            if (row.matched) {
                const chip = document.createElement("span");
                chip.className = `bit-chip${row.correct ? "" : " err"}`;
                chip.title = row.correct ? "Matched & clean" : "Disturbed by Eve!";
                chip.textContent = String(row.bob_bit);
                keyStrip.appendChild(chip);

                setCaption(
                    row.correct
                        ? `Flash #${row.position}: Both used filter <strong>${aSym}</strong> → kept bit <strong>${row.bob_bit}</strong>!`
                        : `Flash #${row.position}: Same filter <strong>${aSym}</strong>, but Alice sent <strong>${row.alice_bit}</strong> and Bob got <strong>${row.bob_bit}</strong>! Spy disturbed it.`,
                    row.correct ? "good" : "warn"
                );
            } else {
                setCaption(
                    `Flash #${row.position}: Alice used <strong>${aSym}</strong>, Bob used <strong>${bSym}</strong> → different filters, tossed out.`
                );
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
    speedSelect.addEventListener("change", () => player.setSpeed(speedSelect.value));

    runBtn.addEventListener("click", async () => {
        player.pause();
        runBtn.disabled = true;
        runBtn.textContent = "Simulating…";
        try {
            const length = parseInt(qubitCount.value, 10);
            const res = await fetch("/api/message-lock", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ length, eavesdropper: eveActive }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Simulation error");

            simData = data;
            metricSifted.textContent = `${data.sifted_bits} / ${data.qubits_transmitted}`;
            metricErrors.textContent = String(data.errors);
            metricQber.textContent = `${(data.qber * 100).toFixed(1)}%`;
            metricHex.textContent = data.quantum_key_hex ? `0x${data.quantum_key_hex}` : "none";
            if (data.quantum_key_hex && !data.eavesdropper) {
                secretKey.value = data.quantum_key_hex;
            }
            circuitBox.innerHTML = data.circuit_svg || "";

            tableBody.innerHTML = data.rows.map((r) => `
                <tr style="border-bottom:1px solid #f0edf4;">
                    <td style="padding:5px;">${r.position}</td>
                    <td>${r.alice_bit}</td>
                    <td>${basisSymbol(r.alice_basis)}</td>
                    <td>${r.eve_basis ? `${basisSymbol(r.eve_basis)} (${r.eve_bit})` : "—"}</td>
                    <td>${basisSymbol(r.bob_basis)}</td>
                    <td>${r.bob_bit}</td>
                    <td style="font-weight:700;color:${!r.matched ? "#706d76" : (r.correct ? "#1f5c2e" : "#8a201d")};">
                        ${!r.matched ? "SKIP" : (r.correct ? "KEEP" : "ERROR")}
                    </td>
                </tr>
            `).join("");

            playPauseBtn.disabled = false;
            stepBtn.disabled = false;
            resetBtn.disabled = false;
            player.reset();
            player.setSpeed(speedSelect.value);
            playPauseBtn.textContent = "Pause";
            player.start();
        } catch (err) {
            setCaption(`Error: ${SimKit.escapeHtml(err.message)}`, "warn");
        } finally {
            runBtn.disabled = false;
            runBtn.textContent = "Send Light Flashes";
        }
    });

    // Compact XOR lock / unlock helper
    function xorToHex(text, key) {
        let out = "";
        for (let i = 0; i < text.length; i++) {
            out += (text.charCodeAt(i) ^ key.charCodeAt(i % key.length)).toString(16).padStart(2, "0");
        }
        return out;
    }
    function hexToXor(hex, key) {
        const clean = hex.trim().replace(/^0x/i, "");
        if (!clean || clean.length % 2 !== 0) return null;
        let out = "";
        for (let i = 0; i < clean.length; i += 2) {
            const v = parseInt(clean.slice(i, i + 2), 16);
            if (Number.isNaN(v)) return null;
            out += String.fromCharCode(v ^ key.charCodeAt((i / 2) % key.length));
        }
        return out;
    }

    lockBtn.addEventListener("click", () => {
        const msg = secretMsg.value;
        const key = secretKey.value.trim();
        if (!msg || !key) {
            xorOutput.textContent = "Enter both a message and a key first!";
            return;
        }
        xorOutput.textContent = xorToHex(msg, key);
    });
    unlockBtn.addEventListener("click", () => {
        const hex = xorOutput.textContent;
        const key = secretKey.value.trim();
        const plain = hexToXor(hex, key);
        xorOutput.textContent = plain !== null ? `Unlocked: ${plain}` : "Lock a message first (valid hex needed).";
    });
});
