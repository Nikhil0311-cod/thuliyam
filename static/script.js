const demoGrid = document.getElementById("demo-grid");
const demoCountLabel = document.getElementById("demo-count");

const SVG_ICONS = {
    "message-lock": `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
    "pattern-finder": `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    "spooky-link": `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>`,
    "state-mover": `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`,
    "network-split": `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"></circle><circle cx="18" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="18" r="3"></circle><line x1="9" y1="6" x2="15" y2="6"></line><line x1="6" y1="9" x2="6" y2="15"></line><line x1="18" y1="9" x2="18" y2="15"></line><line x1="9" y1="18" x2="15" y2="18"></line></svg>`,
};

const ICON_CLASSES = {
    "message-lock": "rose",
    "pattern-finder": "blue",
    "spooky-link": "sand",
    "state-mover": "sage",
    "network-split": "blue",
};

const ROUTES = {
    "message-lock": "/message-lock",
    "pattern-finder": "/pattern-finder",
    "spooky-link": "/spooky-link",
    "state-mover": "/state-mover",
    "network-split": "/network-split",
};

function createCard(demo) {
    const card = document.createElement("article");
    const id = demo.id;
    card.className = "demo-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Open ${demo.title}`);

    const cardTop = document.createElement("div");
    cardTop.className = "card-top";

    const iconSpan = document.createElement("span");
    iconSpan.className = `card-icon ${ICON_CLASSES[id] || "rose"}`;
    iconSpan.innerHTML = SVG_ICONS[id] || "";

    const categorySpan = document.createElement("span");
    categorySpan.className = "card-category";
    categorySpan.textContent = demo.category || "SIMULATION";
    cardTop.append(iconSpan, categorySpan);

    const heading = document.createElement("h3");
    heading.textContent = demo.title;

    const sub = document.createElement("p");
    sub.style.cssText = "margin:-4px 0 8px;font-size:12px;font-weight:700;color:#706d76;";
    sub.textContent = demo.subtitle || "";

    const desc = document.createElement("p");
    desc.className = "card-description";
    desc.textContent = demo.description;

    const footer = document.createElement("div");
    footer.className = "card-bottom";
    const status = document.createElement("span");
    status.textContent = demo.status || "TRY IT ↗";
    const arrow = document.createElement("span");
    arrow.className = "card-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    footer.append(status, arrow);

    card.append(cardTop, heading, sub, desc, footer);

    const go = () => {
        if (ROUTES[id]) window.location.href = ROUTES[id];
    };
    card.addEventListener("click", go);
    card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            go();
        }
    });
    return card;
}

async function loadDemos() {
    if (!demoGrid) return;
    try {
        const response = await fetch("/api/demos");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const demos = await response.json();
        demoGrid.replaceChildren();
        if (demoCountLabel) {
            demoCountLabel.textContent = `${String(demos.length).padStart(2, "0")} Simulations`;
        }
        demos.forEach((d) => demoGrid.appendChild(createCard(d)));
    } catch (err) {
        demoGrid.innerHTML = `<div class="loading-card">Could not load simulations. Is the Flask server running?</div>`;
    }
}

document.addEventListener("DOMContentLoaded", loadDemos);
