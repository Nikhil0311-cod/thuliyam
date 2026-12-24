/**
 * Thuliyam SimKit — shared, zero-dependency helpers for
 * draggable blocks, animated SVG particles, playback control,
 * and interactive Bloch spheres.
 */
(function (global) {
    "use strict";

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    /**
     * Make an HTML element smoothly draggable inside boundsEl (mouse + touch).
     * Calls onDrag({ x, y, cx, cy, el }) and onDrop({ x, y, cx, cy, el }).
     */
    function makeDraggable(el, opts = {}) {
        if (!el) return;
        const boundsEl = opts.boundsEl || el.parentElement;
        const onDrag = opts.onDrag || (() => {});
        const onDrop = opts.onDrop || (() => {});
        let active = false;
        let moved = false;
        let startPointerX = 0;
        let startPointerY = 0;
        let startLeft = 0;
        let startTop = 0;

        el.style.touchAction = "none";

        function getMetrics() {
            const bRect = boundsEl.getBoundingClientRect();
            const eRect = el.getBoundingClientRect();
            return {
                bRect,
                eRect,
                maxX: Math.max(0, bRect.width - eRect.width),
                maxY: Math.max(0, bRect.height - eRect.height),
            };
        }

        function onPointerDown(e) {
            if (e.button !== undefined && e.button !== 0) return;
            active = true;
            moved = false;
            el.classList.add("is-dragging");
            el.setPointerCapture?.(e.pointerId);
            const bRect = boundsEl.getBoundingClientRect();
            const eRect = el.getBoundingClientRect();
            startPointerX = e.clientX;
            startPointerY = e.clientY;
            startLeft = eRect.left - bRect.left;
            startTop = eRect.top - bRect.top;
            el.style.left = `${startLeft}px`;
            el.style.top = `${startTop}px`;
            el.style.right = "auto";
            el.style.bottom = "auto";
            el.style.transform = "none";
        }

        function onPointerMove(e) {
            if (!active) return;
            const dx = e.clientX - startPointerX;
            const dy = e.clientY - startPointerY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
            const { maxX, maxY, eRect } = getMetrics();
            const x = Math.min(maxX, Math.max(0, startLeft + dx));
            const y = Math.min(maxY, Math.max(0, startTop + dy));
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            onDrag({ x, y, cx: x + eRect.width / 2, cy: y + eRect.height / 2, el, moved });
        }

        function onPointerUp(e) {
            if (!active) return;
            active = false;
            el.classList.remove("is-dragging");
            el.releasePointerCapture?.(e.pointerId);
            const { bRect, eRect } = getMetrics();
            const x = eRect.left - bRect.left;
            const y = eRect.top - bRect.top;
            onDrop({ x, y, cx: x + eRect.width / 2, cy: y + eRect.height / 2, el, moved });
        }

        el.addEventListener("pointerdown", onPointerDown);
        el.addEventListener("pointermove", onPointerMove);
        el.addEventListener("pointerup", onPointerUp);
        el.addEventListener("pointercancel", onPointerUp);

        return {
            destroy() {
                el.removeEventListener("pointerdown", onPointerDown);
                el.removeEventListener("pointermove", onPointerMove);
                el.removeEventListener("pointerup", onPointerUp);
                el.removeEventListener("pointercancel", onPointerUp);
            },
        };
    }

    /**
     * Spawn an animated SVG glowing orb moving linearly from (x1, y1) to (x2, y2).
     */
    function animateOrb(svg, { x1, y1, x2, y2, color = "#5b7bb2", text = "", duration = 550, radius = 14, dashedRing = false }) {
        return new Promise((resolve) => {
            if (!svg) {
                resolve();
                return;
            }
            const NS = "http://www.w3.org/2000/svg";
            const g = document.createElementNS(NS, "g");
            g.setAttribute("class", "sim-orb");

            const glow = document.createElementNS(NS, "circle");
            glow.setAttribute("r", String(radius + 6));
            glow.setAttribute("fill", color);
            glow.setAttribute("opacity", "0.22");
            g.appendChild(glow);

            const circle = document.createElementNS(NS, "circle");
            circle.setAttribute("r", String(radius));
            circle.setAttribute("fill", color);
            circle.setAttribute("stroke", "#1f1f1f");
            circle.setAttribute("stroke-width", "1.6");
            if (dashedRing) circle.setAttribute("stroke-dasharray", "3 2");
            g.appendChild(circle);

            if (text) {
                const label = document.createElementNS(NS, "text");
                label.setAttribute("y", "4");
                label.setAttribute("text-anchor", "middle");
                label.setAttribute("font-size", "11");
                label.setAttribute("font-weight", "700");
                label.setAttribute("fill", "#1f1f1f");
                label.textContent = text;
                g.appendChild(label);
            }

            svg.appendChild(g);
            const start = performance.now();

            function tick(now) {
                const t = Math.min(1, (now - start) / Math.max(80, duration));
                const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                const cx = x1 + (x2 - x1) * ease;
                const cy = y1 + (y2 - y1) * ease;
                g.setAttribute("transform", `translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`);
                if (t < 1) {
                    requestAnimationFrame(tick);
                } else {
                    g.remove();
                    resolve();
                }
            }
            requestAnimationFrame(tick);
        });
    }

    /**
     * Render a crisp 2D-projected 3D Bloch sphere inside containerEl.
     */
    function renderBlochSphere(containerEl, { x = 0, y = 0, z = 1, accentColor = "#4f6fa8", size = 210, label = "" } = {}) {
        if (!containerEl) return;
        const cx = size / 2;
        const cy = size / 2;
        const r = size * 0.36;

        // Simple isometric-like 3D -> 2D projection
        // x points forward-left, y points right, z points up
        const px = cx + (y * 0.92 - x * 0.42) * r;
        const py = cy + (-z * 0.96 + x * 0.28) * r;

        const eqRx = r;
        const eqRy = r * 0.32;
        const arrowId = `arrow-${Math.random().toString(36).slice(2, 8)}`;

        containerEl.innerHTML = `
            <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="bloch-svg" aria-label="Bloch sphere ${escapeHtml(label)}">
                <defs>
                    <radialGradient id="grad-${arrowId}" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
                        <stop offset="100%" stop-color="#e3e0e8" stop-opacity="0.65"/>
                    </radialGradient>
                </defs>
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#grad-${arrowId})" stroke="#1f1f1f" stroke-width="1.5" opacity="0.95"/>
                <ellipse cx="${cx}" cy="${cy}" rx="${eqRx}" ry="${eqRy}" fill="none" stroke="#8e8a9f" stroke-width="1.2" stroke-dasharray="4 3"/>
                <line x1="${cx}" y1="${cy - r - 8}" x2="${cx}" y2="${cy + r + 8}" stroke="#b6b2c0" stroke-width="1" stroke-dasharray="3 3"/>
                <line x1="${cx - r - 8}" y1="${cy}" x2="${cx + r + 8}" y2="${cy}" stroke="#b6b2c0" stroke-width="1" stroke-dasharray="3 3"/>

                <text x="${cx}" y="${cy - r - 12}" text-anchor="middle" font-size="11" font-weight="700" fill="#1f1f1f">|0⟩</text>
                <text x="${cx}" y="${cy + r + 20}" text-anchor="middle" font-size="11" font-weight="700" fill="#1f1f1f">|1⟩</text>
                <text x="${cx + r + 15}" y="${cy + 4}" text-anchor="start" font-size="10" font-weight="600" fill="#706d76">|+⟩</text>
                <text x="${cx - r - 15}" y="${cy + 4}" text-anchor="end" font-size="10" font-weight="600" fill="#706d76">|-⟩</text>

                <!-- State vector -->
                <line x1="${cx}" y1="${cy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="${accentColor}" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="${cx}" cy="${cy}" r="3.5" fill="#1f1f1f"/>
                <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="${accentColor}" stroke="#1f1f1f" stroke-width="1.6"/>
            </svg>
        `;
    }

    /**
     * Reusable Play / Pause / Step / Reset controller with speed multiplier.
     */
    function createPlayer({ onStep, onReset, onDone, getTotalSteps, baseDelay = 750 }) {
        let timer = null;
        let running = false;
        let index = 0;
        let speed = 1;

        function clear() {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
        }

        function scheduleNext() {
            if (!running) return;
            const total = getTotalSteps();
            if (index >= total) {
                running = false;
                onDone?.();
                return;
            }
            timer = setTimeout(async () => {
                if (!running) return;
                const current = index;
                index += 1;
                await onStep(current);
                if (running) scheduleNext();
            }, Math.max(120, baseDelay / speed));
        }

        return {
            start() {
                if (getTotalSteps() === 0) return;
                if (index >= getTotalSteps()) index = 0;
                running = true;
                scheduleNext();
            },
            pause() {
                running = false;
                clear();
            },
            async stepOnce() {
                running = false;
                clear();
                if (index < getTotalSteps()) {
                    const current = index;
                    index += 1;
                    await onStep(current);
                    if (index >= getTotalSteps()) onDone?.();
                }
            },
            reset() {
                running = false;
                clear();
                index = 0;
                onReset?.();
            },
            setSpeed(nextSpeed) {
                speed = Math.max(0.5, Math.min(3, Number(nextSpeed) || 1));
            },
            isRunning() {
                return running;
            },
            getIndex() {
                return index;
            },
        };
    }

    global.SimKit = {
        escapeHtml,
        makeDraggable,
        animateOrb,
        renderBlochSphere,
        createPlayer,
    };
})(window);
