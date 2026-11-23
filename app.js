/* ==========================================================================
   Small Beginnings, Great Endings: app logic
   All content comes from window.STORY_DATA (data.js). Nothing here is content.
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.STORY_DATA;
  const SVG_NS = "http://www.w3.org/2000/svg";

  if (!DATA || !Array.isArray(DATA.maps)) {
    document.body.innerHTML = "<p style='padding:2rem'>Could not find STORY_DATA. Check that data.js loads before app.js and has no typos.</p>";
    return;
  }

  /* ---------- settings ---------- */
  const DRAW_MS = 1500;            // thread draw time
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const drawMs = () => (reducedMotion.matches ? 0 : DRAW_MS);

  /* ---------- state ---------- */
  const state = {
    currentMapId: null,
    views: {},            // mapId -> view (see buildMaps)
    openEntryId: null,    // entry (or ending) whose card is open
    lastTrigger: null,    // element to return focus to when the card closes
    timers: [],           // pending animation timeouts (cleared on reset)
    frames: []            // pending animation frames
  };

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);

  function svgEl(tag, attrs = {}, parent) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, v);
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function htmlEl(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function getMap(id) { return DATA.maps.find(m => m.id === id); }

  function later(fn, ms) {
    const t = setTimeout(fn, ms);
    state.timers.push(t);
    return t;
  }

  const isTodo = s => !s || /TODO/i.test(s);

  /* If a map has a `projection` (west/east/north/south in degrees), any place or
     region given as { lat, lon } is converted to x/y on the 1000x700 viewBox. */
  function applyProjection(map) {
    const pr = map.projection;
    if (!pr) return;
    const [, , w, h] = (map.viewBox || "0 0 1000 700").split(/\s+/).map(Number);
    const conv = item => {
      if (typeof item.lat === "number" && typeof item.lon === "number") {
        item.x = Math.round((item.lon - pr.west) / (pr.east - pr.west) * w);
        item.y = Math.round((pr.north - item.lat) / (pr.north - pr.south) * h);
      }
    };
    (map.places || []).forEach(conv);
    (map.regions || []).forEach(conv);
  }

  /* Catmull-Rom spline through points -> smooth SVG path */
  function smoothPath(pts) {
    if (pts.length < 2) return "";
    const p = [pts[0], ...pts, pts[pts.length - 1]];
    let d = `M${p[1][0]} ${p[1][1]}`;
    for (let i = 1; i < p.length - 2; i++) {
      const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    return d;
  }

  /* ==========================================================================
     DATA CHECKS: friendly console warnings when data.js has a typo
     ========================================================================== */
  function validateData() {
    const allEntryIds = new Set();
    DATA.maps.forEach(m => (m.entries || []).forEach(e => allEntryIds.add(e.id)));

    DATA.maps.forEach(map => {
      const placeIds = new Set((map.places || []).map(p => p.id));
      const entryIds = new Set();
      const warn = msg => console.warn(`[data.js · ${map.id}] ${msg}`);

      (map.places || []).forEach(p => {
        if (typeof p.x !== "number" || typeof p.y !== "number") warn(`place "${p.id}" has no x/y (or lat/lon without a projection).`);
      });
      (map.entries || []).forEach(e => {
        if (entryIds.has(e.id)) warn(`duplicate entry id "${e.id}".`);
        entryIds.add(e.id);
        if (!placeIds.has(e.originPlace)) warn(`entry "${e.id}": originPlace "${e.originPlace}" is not a place on this map.`);
        (e.consequencePlaces || []).forEach(c => {
          if (!placeIds.has(c)) warn(`entry "${e.id}": consequence place "${c}" is not a place on this map.`);
        });
        (e.dependsOn || []).forEach(d => {
          if (!(map.entries || []).some(x => x.id === d)) warn(`entry "${e.id}": dependsOn "${d}" is not an entry on this map.`);
        });
        if (e.pairsWith && !allEntryIds.has(e.pairsWith)) warn(`entry "${e.id}": pairsWith "${e.pairsWith}" is not an entry on any map.`);
      });
      (map.endings || []).forEach(en => {
        if (!placeIds.has(en.place)) warn(`ending "${en.id}": place "${en.place}" is not a place on this map.`);
        (en.dependsOn || []).forEach(d => {
          if (!entryIds.has(d)) warn(`ending "${en.id}": dependsOn "${d}" is not an entry on this map.`);
        });
      });
    });
  }

  /* ==========================================================================
     INTRO
     ========================================================================== */
  function buildIntro() {
    const s = DATA.settings || {};
    $("#intro-title").textContent = s.title || "";
    $("#intro-epigraph").textContent = s.epigraph ? `“${s.epigraph}”` : "";
    $("#intro-epigraph-source").textContent = s.epigraphSource ? `— ${s.epigraphSource}` : "";
    $("#intro-text").textContent = s.intro || "";
    $("#site-title").textContent = s.title || "";
    document.title = s.title || document.title;

    const btn = $("#enter-btn");
    btn.textContent = s.enterLabel || "Enter";
    btn.addEventListener("click", enterApp);
    btn.focus();
  }

  function enterApp() {
    const intro = $("#intro");
    const app = $("#app");
    app.hidden = false;
    intro.classList.add("leaving");
    const done = () => {
      intro.hidden = true;
      const sel = document.querySelector('.tab[aria-selected="true"]');
      if (sel) sel.focus();
    };
    if (reducedMotion.matches) done();
    else setTimeout(done, 900);
  }

  /* ==========================================================================
     TABS
     ========================================================================== */
  function buildTabs() {
    const nav = $("#tabs");
    DATA.maps.forEach(map => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tab";
      b.id = `tab-${map.id}`;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", `view-${map.id}`);
      b.setAttribute("aria-selected", "false");
      b.tabIndex = -1;
      b.textContent = map.name;
      b.addEventListener("click", () => showMap(map.id));
      nav.appendChild(b);
    });

    // Arrow-key navigation between tabs (WAI-ARIA tabs pattern)
    nav.addEventListener("keydown", e => {
      const tabs = [...nav.querySelectorAll(".tab")];
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        e.stopPropagation();
        next.focus();
        next.click();
      }
    });
  }

  function showMap(id) {
    if (!state.views[id] || state.currentMapId === id) return;
    if (state.currentMapId) {
      closeCard({ restoreFocus: false });
      clearThreads(state.views[state.currentMapId]);
    }
    state.currentMapId = id;
    document.querySelectorAll(".tab").forEach(t => {
      const on = t.id === `tab-${id}`;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    Object.entries(state.views).forEach(([mid, v]) => {
      const on = mid === id;
      v.root.classList.toggle("active", on);
      v.root.setAttribute("aria-hidden", on ? "false" : "true");
      v.root.inert = !on;
    });
  }

  /* ==========================================================================
     MAPS
     ========================================================================== */
  function buildMaps() {
    const stage = $("#stage");
    DATA.maps.forEach(map => {
      const root = document.createElement("section");
      root.className = "map-view";
      root.id = `view-${map.id}`;
      root.setAttribute("role", "tabpanel");
      root.setAttribute("aria-labelledby", `tab-${map.id}`);

      // .map-frame is exactly the map's aspect ratio; the background art is a
      // separate <img> under the SVG overlay, so animating threads and pins
      // never forces the (expensive) terrain art to repaint.
      const [, , vbW, vbH] = (map.viewBox || "0 0 1000 700").split(/\s+/).map(Number);
      const frame = htmlEl("div", "map-frame");
      frame.style.setProperty("--ar", vbW / vbH);
      root.appendChild(frame);
      drawBackground(map, frame);

      const svg = svgEl("svg", {
        class: "map-svg",
        viewBox: map.viewBox || "0 0 1000 700",
        preserveAspectRatio: "xMidYMid meet",
        role: "group",
        "aria-label": `Map of ${map.name}`
      });
      frame.appendChild(svg);
      buildDefs(svg, map.id);

      // Layer order, bottom -> top
      const layers = {};
      ["road", "regions", "places", "threads", "glows", "endings", "pins"].forEach(name => {
        layers[name] = svgEl("g", { class: `layer layer-${name}` }, svg);
      });

      const places = new Map((map.places || []).map(p => [p.id, p]));
      const entries = [...(map.entries || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const view = { id: map.id, root, frame, svg, layers, map, places, entries, pins: new Map(), endings: new Map() };
      state.views[map.id] = view;

      if (map.journeyPath) drawJourneyRoad(map, layers.road);
      if (map.showRegionLabels !== false) drawRegions(map, layers.regions);
      drawPlaces(map, layers.places);
      drawEndings(view);
      drawPins(view);

      // Clicking empty map closes the card
      svg.addEventListener("click", e => {
        if (!e.target.closest(".pin, .ending")) closeCard();
      });

      stage.appendChild(root);
    });
  }

  /* Per-map gradients (ids must be unique in the document). */
  function buildDefs(svg, id) {
    const defs = svgEl("defs", {}, svg);

    const pg = svgEl("radialGradient", { id: `pin-glow-${id}` }, defs);
    svgEl("stop", { offset: "0", "stop-color": "#fff6d0", "stop-opacity": "1" }, pg);
    svgEl("stop", { offset: ".3", "stop-color": "#f7cd5c", "stop-opacity": ".7" }, pg);
    svgEl("stop", { offset: "1", "stop-color": "#e9a92a", "stop-opacity": "0" }, pg);

    const rg = svgEl("radialGradient", { id: `ring-glow-${id}` }, defs);
    svgEl("stop", { offset: "0", "stop-color": "#fff3c0", "stop-opacity": ".85" }, rg);
    svgEl("stop", { offset: ".55", "stop-color": "#f3c04a", "stop-opacity": ".35" }, rg);
    svgEl("stop", { offset: "1", "stop-color": "#e9a92a", "stop-opacity": "0" }, rg);

  }

  /* background.fit: "none"/"fill" stretches to the map box (coordinates line up
     exactly); "meet"/"contain" keeps the image's proportions; "slice"/"cover" crops. */
  function drawBackground(map, frame) {
    const bg = map.background || {};
    if (!bg.src) return;
    const fit = String(bg.fit || "none");
    const img = htmlEl("img", "map-bg");
    img.src = bg.src;
    img.alt = "";
    img.decoding = "async";
    img.style.objectFit = /meet|contain/.test(fit) ? "contain" : /slice|cover/.test(fit) ? "cover" : "fill";
    if (bg.opacity != null) img.style.opacity = bg.opacity;
    frame.appendChild(img);
  }

  /* When the card is open on a wide screen, slide/scale the map left so the
     card never covers it. Uses a transform (cheap) instead of resizing. */
  function updateMapShift() {
    const stage = $("#stage");
    const open = stage.classList.contains("card-open") && !matchMedia("(max-width: 760px)").matches;
    const card = $("#card");
    Object.values(state.views).forEach(v => {
      if (!open) { v.frame.style.transform = ""; return; }
      const W = stage.clientWidth;
      const fw = v.frame.offsetWidth;
      const avail = W - (card.offsetWidth + 18) - 36;   // space left of the card
      const s = Math.min(1, avail / fw);
      const dx = (18 + avail / 2) - W / 2;
      v.frame.style.transform = `translateX(${dx.toFixed(1)}px) scale(${s.toFixed(4)})`;
    });
  }

  function drawRegions(map, g) {
    (map.regions || []).forEach(r => {
      const t = svgEl("text", {
        class: `region-label ${r.kind || "region"}`,
        x: r.x, y: r.y,
        "text-anchor": "middle",
        "dominant-baseline": "middle",
        "font-size": r.size || 18,
        transform: r.rotate ? `rotate(${r.rotate} ${r.x} ${r.y})` : null,
        "aria-hidden": "true"
      }, g);
      t.textContent = r.text;
    });
  }

  const LABEL_GAP = 9;
  function labelPosition(p) {
    const [dx, dy] = p.labelOffset || [0, 0];
    const x = p.x + dx, y = p.y + dy;
    switch (p.labelSide) {
      case "l": return { x: x - LABEL_GAP, y, anchor: "end",    baseline: "middle" };
      case "t": return { x, y: y - LABEL_GAP - 2, anchor: "middle", baseline: "auto" };
      case "b": return { x, y: y + LABEL_GAP + 2, anchor: "middle", baseline: "hanging" };
      default:  return { x: x + LABEL_GAP, y, anchor: "start",  baseline: "middle" };
    }
  }

  function drawPlaces(map, g) {
    (map.places || []).forEach(p => {
      const grp = svgEl("g", { class: "place", "data-place": p.id, "aria-hidden": "true" }, g);
      svgEl("circle", { class: "place-dot", cx: p.x, cy: p.y, r: 3.2 }, grp);
      const lp = labelPosition(p);
      const t = svgEl("text", {
        class: "place-label",
        x: lp.x, y: lp.y,
        "text-anchor": lp.anchor,
        "dominant-baseline": lp.baseline
      }, grp);
      t.textContent = p.label;
    });
  }

  /* A winding road through the places, in the order they are listed. */
  function drawJourneyRoad(map, g) {
    const stops = (map.places || []).map(p => [p.x, p.y]);
    if (stops.length < 2) return;
    const pts = [stops[0]];
    for (let i = 1; i < stops.length; i++) {
      const [x1, y1] = stops[i - 1], [x2, y2] = stops[i];
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      // one gentle bend per leg, alternating sides, so the road meanders
      const bend = Math.min(55, len * 0.16) * (i % 2 ? 1 : -1);
      pts.push([x1 + dx * 0.5 - (dy / len) * bend, y1 + dy * 0.5 + (dx / len) * bend]);
      pts.push(stops[i]);
    }
    const d = smoothPath(pts.map(([x, y]) => [Math.round(x), Math.round(y)]));
    svgEl("path", { class: "journey-road-under", d }, g);
    svgEl("path", { class: "journey-road", d }, g);
  }

  /* ==========================================================================
     PINS
     ========================================================================== */
  const PIN_SPACING = 17;

  function drawPins(view) {
    // Entries that start at the same place are fanned out side by side.
    const byPlace = new Map();
    view.entries.forEach(e => {
      if (!byPlace.has(e.originPlace)) byPlace.set(e.originPlace, []);
      byPlace.get(e.originPlace).push(e);
    });

    view.entries.forEach(entry => {
      const place = view.places.get(entry.originPlace);
      if (!place) return;
      const group = byPlace.get(entry.originPlace);
      // Fan out across the label's direction so pins never cover the label:
      // side labels ("l"/"r") stack pins vertically, top/bottom labels side by side.
      const off = (group.indexOf(entry) - (group.length - 1) / 2) * PIN_SPACING;
      const vertical = place.labelSide === "l" || !place.labelSide || place.labelSide === "r";
      const x = place.x + (vertical ? 0 : off);
      const y = place.y + (vertical ? off : 0);

      const label = `${entry.title}. ${isTodo(entry.actor) ? "" : entry.actor + ". "}Begins at ${place.label}.`;
      const g = svgEl("g", {
        class: "pin",
        tabindex: "0",
        role: "button",
        "aria-label": label,
        "data-entry": entry.id
      }, view.layers.pins);
      svgEl("title", {}, g).textContent = entry.title;
      svgEl("circle", { class: "pin-hit", cx: x, cy: y, r: 13 }, g);
      svgEl("circle", { class: "pin-halo", cx: x, cy: y, r: 13, fill: `url(#pin-glow-${view.id})` }, g);
      svgEl("circle", { class: "pin-focus", cx: x, cy: y, r: 10.5 }, g);
      svgEl("circle", { class: "pin-core", cx: x, cy: y, r: 4.6 }, g);
      const t = svgEl("text", {
        class: "pin-label", x, y: y - 17, "text-anchor": "middle", "aria-hidden": "true"
      }, g);
      t.textContent = entry.title;

      const activate = () => {
        state.lastTrigger = g;
        openEntry(view.id, entry.id);
      };
      g.addEventListener("click", e => { e.stopPropagation(); activate(); });
      g.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
      });

      view.pins.set(entry.id, { el: g, x, y });
    });
  }

  /* ==========================================================================
     ENDINGS ("great endings" that depend on small things)
     ========================================================================== */
  function starPath(x, y, r1, r2, n = 8) {
    let d = "";
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? r2 : r1;
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      d += `${i ? "L" : "M"}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
    }
    return d + "Z";
  }

  function drawEndings(view) {
    (view.map.endings || []).forEach(en => {
      const p = view.places.get(en.place);
      if (!p) return;
      const g = svgEl("g", {
        class: "ending", tabindex: "0", role: "button",
        "aria-label": `Great ending: ${en.title}`, "data-ending": en.id
      }, view.layers.endings);
      svgEl("title", {}, g).textContent = en.title;
      svgEl("circle", { class: "ending-hit", cx: p.x, cy: p.y, r: 16 }, g);
      svgEl("circle", { class: "ending-glow", cx: p.x, cy: p.y, r: 26, fill: `url(#ring-glow-${view.id})` }, g);
      svgEl("path", { class: "ending-star", d: starPath(p.x, p.y, 11, 4.5) }, g);
      const [dx, dy] = en.labelOffset || [12, 20];
      const t = svgEl("text", { class: "ending-label", x: p.x + dx, y: p.y + dy, "aria-hidden": "true" }, g);
      t.textContent = en.title;

      const activate = () => { state.lastTrigger = g; openEnding(view.id, en.id); };
      g.addEventListener("click", e => { e.stopPropagation(); activate(); });
      g.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
      });
      view.endings.set(en.id, { el: g, data: en });
    });
  }

  function lightEndingsFor(view, entryId, delay) {
    view.endings.forEach(({ el, data }) => {
      if ((data.dependsOn || []).includes(entryId)) {
        later(() => el.classList.add("lit"), delay);
      }
    });
  }

  /* ==========================================================================
     THREADS
     ========================================================================== */
  /* Quadratic Bezier from a to b, bowed upward (toward the top of the map).
     If a and b are the same point, draw a small loop: "same place, later". */
  function threadPath(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 4) {
      return `M${a.x} ${a.y} C${a.x - 62} ${a.y - 78} ${a.x + 62} ${a.y - 78} ${b.x} ${b.y}`;
    }
    let nx = -dy / len, ny = dx / len;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const bow = Math.min(len * 0.3, 150);
    const cx = (a.x + b.x) / 2 + nx * bow;
    const cy = (a.y + b.y) / 2 + ny * bow;
    return `M${a.x} ${a.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}`;
  }

  function clearThreads(view) {
    state.timers.forEach(clearTimeout);
    state.frames.forEach(cancelAnimationFrame);
    state.timers = [];
    state.frames = [];
    view.layers.threads.replaceChildren();
    view.layers.glows.replaceChildren();
    view.pins.forEach(p => p.el.classList.remove("active"));
    view.endings.forEach(e => e.el.classList.remove("lit"));
  }

  /* Draw one entry's thread(s) and glows. `delay` lets several entries stagger. */
  function drawEntry(view, entry, delay = 0) {
    const pin = view.pins.get(entry.id);
    if (!pin) return;
    const origin = { x: pin.x, y: pin.y };
    const targets = (entry.consequencePlaces || []).map(id => view.places.get(id)).filter(Boolean);
    const dur = drawMs();

    if (!targets.length) {
      // Single-place entry: a glow where it happened, no long thread.
      const place = view.places.get(entry.originPlace);
      addRing(view, place || origin, delay, entry.id);
      lightEndingsFor(view, entry.id, delay);
      return;
    }

    targets.forEach((place, k) => {
      const d = threadPath(origin, place);
      const g = svgEl("g", { class: "thread", "data-entry": entry.id }, view.layers.threads);
      // Glow = stacked translucent strokes (no blur filters: far cheaper to animate)
      const parts = ["thread-halo", "thread-shadow", "thread-glow", "thread-core"]
        .map(cls => svgEl("path", { class: cls, d }, g));
      const core = parts[parts.length - 1];
      const len = core.getTotalLength();
      const start = delay + k * 180;

      parts.forEach(p => {
        p.style.strokeDasharray = `${len} ${len}`;
        p.style.strokeDashoffset = dur ? len : 0;
      });
      if (dur) {
        // force layout so the transition starts from the hidden state
        core.getBoundingClientRect();
        parts.forEach(p => {
          p.style.transition = `stroke-dashoffset ${dur}ms cubic-bezier(.45,.05,.3,1) ${start}ms`;
          p.style.strokeDashoffset = 0;
        });
        animateSpark(view, g, core, len, start, dur);
        // Safety net: if frames were dropped (slow laptop, background tab),
        // snap the thread complete exactly when its ring lands.
        later(() => parts.forEach(p => {
          p.style.transition = "none";
          p.style.strokeDashoffset = 0;
        }), start + dur);
      }
      addRing(view, place, start + dur, entry.id);
    });
    lightEndingsFor(view, entry.id, delay + dur);
  }

  /* A bright spark that rides the front of the thread as it draws. */
  function animateSpark(view, g, path, len, start, dur) {
    const spark = svgEl("circle", { class: "thread-spark", r: 9, cx: -99, cy: -99, fill: `url(#pin-glow-${view.id})` }, g);
    const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    later(() => {
      const t0 = performance.now();
      const step = now => {
        const t = Math.min(1, (now - t0) / dur);
        const pt = path.getPointAtLength(len * ease(t));
        spark.setAttribute("cx", pt.x);
        spark.setAttribute("cy", pt.y);
        if (t < 1) state.frames.push(requestAnimationFrame(step));
        else spark.remove();
      };
      state.frames.push(requestAnimationFrame(step));
    }, start);
  }

  /* Glowing ring where a consequence lands (or where a single-place entry happened). */
  function addRing(view, place, delay, entryId) {
    const g = svgEl("g", { class: "landing", "data-entry": entryId }, view.layers.glows);
    svgEl("circle", { class: "landing-glow", cx: place.x, cy: place.y, r: 30, fill: `url(#ring-glow-${view.id})` }, g);
    svgEl("circle", { class: "landing-ring", cx: place.x, cy: place.y, r: 15 }, g);
    svgEl("circle", { class: "landing-ripple", cx: place.x, cy: place.y, r: 15 }, g);
    if (drawMs() === 0) g.classList.add("arrived");
    else later(() => g.classList.add("arrived"), delay);
  }

  /* ==========================================================================
     CARD
     ========================================================================== */
  function buildCard() {
    const card = $("#card");
    $("#card-close").addEventListener("click", () => closeCard());
    card.addEventListener("click", e => e.stopPropagation());
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && state.openEntryId) {
        e.preventDefault();
        closeCard();
      }
    });
  }

  function openEntry(mapId, entryId) {
    const view = state.views[mapId];
    const entry = view && view.entries.find(e => e.id === entryId);
    if (!entry) return;
    if (state.currentMapId !== mapId) showMap(mapId);

    clearThreads(view);
    const pin = view.pins.get(entryId);
    if (pin) pin.el.classList.add("active");
    drawEntry(view, entry);
    fillCard(view, entry);
    state.openEntryId = entryId;
  }

  function openEnding(mapId, endingId) {
    const view = state.views[mapId];
    const en = view && view.endings.get(endingId);
    if (!en) return;
    clearThreads(view);
    // Draw every small thing this ending depends on.
    const deps = view.entries.filter(e => (en.data.dependsOn || []).includes(e.id));
    deps.forEach((e, i) => {
      view.pins.get(e.id)?.el.classList.add("active");
      drawEntry(view, e, i * 500);
    });
    fillEndingCard(view, en.data, deps);
    state.openEntryId = endingId;
  }

  function setCardOpen(open) {
    const card = $("#card");
    card.classList.toggle("open", open);
    card.setAttribute("aria-hidden", open ? "false" : "true");
    card.inert = !open;
    $("#stage").classList.toggle("card-open", open);
    updateMapShift();
  }

  function fillCard(view, entry) {
    const body = $("#card-body");
    body.replaceChildren();
    const place = view.places.get(entry.originPlace);
    const targets = (entry.consequencePlaces || []).map(id => view.places.get(id)).filter(Boolean);

    body.append(htmlEl("p", "card-kicker", `${view.map.name} · No. ${entry.order}`));
    const h = htmlEl("h2", "card-title", entry.title);
    h.id = "card-title";
    body.append(h);

    if (entry.actor) {
      const p = htmlEl("p", "card-actor" + (isTodo(entry.actor) ? " todo" : ""));
      p.append(htmlEl("span", "card-label", "Who / what"), document.createTextNode(entry.actor));
      body.append(p);
    }

    const q = htmlEl("blockquote", "card-quote" + (isTodo(entry.quote) ? " todo" : ""));
    q.append(htmlEl("p", null, entry.quote || "QUOTE TODO"));
    body.append(q);

    if (entry.source) body.append(htmlEl("p", "card-source", entry.source));

    const reach = place
      ? targets.length
        ? (targets.length === 1 && targets[0] === place
            ? `${place.label}, and the same place long after`
            : `${place.label} → ${targets.map(t => t.label).join(" & ")}`)
        : place.label
      : "";
    const ch = htmlEl("div", "card-changed" + (isTodo(entry.changed) ? " todo" : ""));
    ch.append(htmlEl("span", "card-label", "What it changed"));
    ch.append(htmlEl("p", null, entry.changed || ""));
    if (reach) ch.append(htmlEl("p", "card-reach", reach));
    body.append(ch);

    if (entry.note) body.append(htmlEl("p", "card-note", entry.note));

    setCardOpen(true);
    $("#card").scrollTop = 0;
  }

  function fillEndingCard(view, en, deps) {
    const body = $("#card-body");
    body.replaceChildren();
    body.append(htmlEl("p", "card-kicker", `${view.map.name} · A great ending`));
    const h = htmlEl("h2", "card-title", en.title);
    h.id = "card-title";
    body.append(h);
    if (en.text) body.append(htmlEl("p", "card-ending-text", en.text));

    const box = htmlEl("div", "card-changed");
    box.append(htmlEl("span", "card-label", "Made possible by"));
    const ul = htmlEl("ul", "card-deps");
    deps.forEach(d => {
      const li = document.createElement("li");
      const b = htmlEl("button", "link-btn", d.title);
      b.type = "button";
      b.addEventListener("click", () => openEntry(view.id, d.id));
      li.append(b);
      ul.append(li);
    });
    box.append(ul);
    body.append(box);
    setCardOpen(true);
  }

  function closeCard({ restoreFocus = true } = {}) {
    if (!state.openEntryId) return;
    state.openEntryId = null;
    setCardOpen(false);
    const view = state.views[state.currentMapId];
    if (view) clearThreads(view);
    if (restoreFocus && state.lastTrigger && document.contains(state.lastTrigger)) {
      state.lastTrigger.focus();
    }
  }

  /* ==========================================================================
     BOOT
     ========================================================================== */
  function init() {
    DATA.maps.forEach(applyProjection);
    validateData();
    buildIntro();
    buildTabs();
    buildMaps();
    buildCard();
    setCardOpen(false);
    window.addEventListener("resize", updateMapShift);
    const first = (DATA.settings && DATA.settings.defaultMap) || DATA.maps[0].id;
    showMap(getMap(first) ? first : DATA.maps[0].id);

    // Testing hooks: index.html?map=narnia&skipIntro&open=mice
    const q = new URLSearchParams(location.search);
    if (q.has("map") && getMap(q.get("map"))) showMap(q.get("map"));
    if (q.has("skipIntro")) { $("#app").hidden = false; $("#intro").hidden = true; }
    if (q.has("open")) {
      const id = q.get("open");
      const view = Object.values(state.views).find(v => v.entries.some(e => e.id === id) || v.endings.has(id));
      if (view) {
        if (view.endings.has(id)) { showMap(view.id); openEnding(view.id, id); }
        else openEntry(view.id, id);
      }
    }
  }

  init();
})();
