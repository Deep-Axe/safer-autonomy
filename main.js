(() => {
  "use strict";

  /* ---------- Licensing enquiry link (GitHub issues) ---------- */
  // On GitHub Pages (owner.github.io/repo) the issue tracker is derived from the address.
  // A custom domain can set <meta name="repository" content="owner/repo">.
  const metaRepo = document.querySelector('meta[name="repository"]')?.content.trim();
  let repo = metaRepo || "";
  const host = location.hostname;
  if (!repo && host.endsWith(".github.io")) {
    const owner = host.split(".")[0];
    const first = location.pathname.split("/").filter(Boolean)[0];
    repo = `${owner}/${first || host}`;
  }
  if (/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    const href = `https://github.com/${repo}/issues/new?title=${encodeURIComponent("Licensing enquiry")}`;
    document.querySelectorAll("[data-enquiry]").forEach((a) => { a.href = href; });
  }

  /* ---------- Distance table: plain arithmetic ---------- */
  const tbody = document.getElementById("distance-table");
  if (tbody) {
    const ages = [0.1, 0.25, 0.5];
    tbody.innerHTML = [50, 80, 110, 130].map((kmh) => {
      const cells = ages.map((a) => `<td>${((kmh / 3.6) * a).toFixed(1)} m</td>`).join("");
      return `<tr><th scope="row">${kmh} km/h</th>${cells}</tr>`;
    }).join("");
  }

  /* ---------- Chart plate ---------- */
  const svg = document.getElementById("chart");
  const input = document.getElementById("age");
  const out = document.getElementById("age-out");
  if (!svg || !input) return;

  const NS = "http://www.w3.org/2000/svg";
  const CLOSING = 6;          // m/s, illustrative
  const CAR_L = 4.6, CAR_W = 1.9;
  let flashed = false;

  const el = (name, attrs, text) => {
    const n = document.createElementNS(NS, name);
    if (name === "text" && !("fill" in attrs)) n.setAttribute("fill", "var(--ink-2)");
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  };

  function draw() {
    const W = Math.max(300, Math.round(svg.parentElement.clientWidth));
    const narrow = W < 640;
    const metres = narrow ? 26 : 56;
    const pad = narrow ? 8 : 16;
    const s = (W - 2 * pad) / metres;            // px per metre
    const H = narrow ? 232 : 250;
    const age = Number(input.value);
    out.value = `${age.toFixed(2)} s`;

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.replaceChildren();
    const X = (m) => pad + m * s;

    // Border scale: alternating 1 m bars, labelled every 10 m (5 m on narrow screens)
    const label = narrow ? 5 : 10;
    for (let m = 0; m < metres; m++) {
      svg.append(el("rect", { x: X(m), y: 0, width: s, height: 5,
        fill: m % 2 ? "var(--water)" : "var(--ink)", stroke: "var(--ink)", "stroke-width": 0.75 }));
    }
    for (let m = 0; m <= metres; m += label) {
      svg.append(el("text", { x: X(m), y: 21, "font-size": 13,
        "text-anchor": m === 0 ? "start" : m === metres ? "end" : "middle" }, m === 0 ? "0 m" : `${m}`));
    }

    // Road channel with shoulder contours
    const top = narrow ? 84 : 74, bottom = narrow ? 184 : 196, mid = (top + bottom) / 2;
    svg.append(el("line", { x1: X(0), x2: X(metres), y1: top - 9, y2: top - 9, stroke: "var(--rule)", "stroke-width": 0.75, "stroke-dasharray": "1 4" }));
    svg.append(el("line", { x1: X(0), x2: X(metres), y1: bottom + 9, y2: bottom + 9, stroke: "var(--rule)", "stroke-width": 0.75, "stroke-dasharray": "1 4" }));
    svg.append(el("rect", { x: X(0), y: top, width: metres * s, height: bottom - top,
      fill: "var(--channel)", stroke: "var(--channel-edge)", "stroke-width": 1 }));
    svg.append(el("line", { x1: X(0), x2: X(metres), y1: mid, y2: mid, stroke: "var(--water)", "stroke-width": 2, "stroke-dasharray": "14 12" }));

    // Cars in the lower lane
    const laneY = (mid + bottom) / 2;
    const egoX = 2;
    const gapNow = narrow ? 8 : 26;
    const nowX = egoX + CAR_L + gapNow;
    const seenX = nowX + CLOSING * age;
    const cw = CAR_W * s, cl = CAR_L * s, r = Math.min(6, cw / 3);
    const carY = laneY - cw / 2;

    svg.append(el("rect", { x: X(egoX), y: carY, width: cl, height: cw, rx: r, fill: "var(--ink)" }));
    svg.append(el("text", { x: X(egoX), y: bottom + 26, "font-size": 14, "font-style": "italic" }, "Your car"));

    // Present position: faint outline
    svg.append(el("rect", { x: X(nowX), y: carY, width: cl, height: cw, rx: r,
      fill: "none", stroke: "var(--ink)", "stroke-width": 1.25, "stroke-dasharray": "4 3" }));
    svg.append(el("text", { x: X(nowX), y: bottom + 26, "font-size": 14, "font-style": "italic", fill: "var(--ink)" }, "Where it is now"));

    // Sighting: magenta mark, flare and age label
    const g = el("g", { class: flashed ? "" : "flare" });
    g.append(el("rect", { x: X(seenX), y: carY, width: cl, height: cw, rx: r,
      fill: "var(--light)", "fill-opacity": 0.85 }));
    const fx = X(seenX) + cl / 2, fy = carY;
    g.append(el("path", { d: `M ${fx} ${fy} C ${fx - 6} ${fy - 18}, ${fx + 10} ${fy - 30}, ${fx + 16} ${fy - 34} C ${fx + 14} ${fy - 22}, ${fx + 8} ${fy - 10}, ${fx} ${fy} Z`,
      fill: "var(--light)" }));
    g.append(el("circle", { cx: fx, cy: fy, r: 2.5, fill: "var(--ink)" }));
    svg.append(g);
    // Present position drawn above the sighting so its full contour stays visible
    svg.append(el("rect", { x: X(nowX), y: carY, width: cl, height: cw, rx: r,
      fill: "none", stroke: "var(--ink)", "stroke-width": 1.25, "stroke-dasharray": "4 3" }));
    const seenLabel = age === 0 ? "Reading is current" : `Seen ${age.toFixed(2)} s ago`;
    const labelW = seenLabel.length * 7.2;                  // approx. width at 15px italic
    const fitsRight = fx + 20 + labelW <= W - pad;
    svg.append(el("text", { x: narrow ? W - pad : (fitsRight ? fx + 20 : fx - 6), y: narrow ? top - 20 : fy - 30, "font-size": 15, "font-style": "italic",
      fill: "var(--light-deep)", "text-anchor": narrow || !fitsRight ? "end" : "start" }, seenLabel));

    // Dimension between seen and now
    const d = CLOSING * age;
    if (d > 0.05) {
      const y = top + (mid - top) / 2;
      const a = X(nowX), b = X(seenX);
      svg.append(el("line", { x1: a, x2: b, y1: y, y2: y, stroke: "var(--ink)", "stroke-width": 1 }));
      svg.append(el("line", { x1: a, x2: a, y1: y - 5, y2: y + 5, stroke: "var(--ink)", "stroke-width": 1 }));
      svg.append(el("line", { x1: b, x2: b, y1: y - 5, y2: y + 5, stroke: "var(--ink)", "stroke-width": 1 }));
      svg.append(el("text", { x: (a + b) / 2, y: y - 8, "font-size": 14, "font-style": "italic", "text-anchor": "middle", fill: "var(--ink)" },
        `${d.toFixed(1)} m closer`));
    }
  }

  // The sighting flashes once on load; the first layout passes may redraw it while it plays.
  setTimeout(() => { flashed = true; }, 2200);
  input.addEventListener("input", () => { flashed = true; draw(); });
  new ResizeObserver(() => draw()).observe(svg.parentElement);
  draw();
})();
