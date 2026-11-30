/* ==========================================================================
   Small Beginnings, Great Endings: app logic
   All content comes from window.STORY_DATA (data.js). Nothing here is content.

   Overview of how drawing works:
   - Each map "view" keeps a registry (view.drawn) of entries whose threads
     are currently on the map.
   - syncThreads(view) works out which entries SHOULD be drawn (from Show all,
     the timeline, Remove-it mode and the open card) and adds/removes only
     the difference, so new threads animate and removed ones fade out.
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.STORY_DATA;
  const SVG_NS = "http://www.w3.org/2000/svg";

  if (!DATA || !Array.isArray(DATA.maps)) {
    document.body.innerHTML =
      "<div style='max-width:40rem;margin:4rem auto;padding:0 1rem;font:18px/1.5 Georgia,serif'>" +
      "<h1 style='font-weight:400'>The map data didn't load</h1>" +
      "<p>There is probably a small typo in <b>data.js</b>: a missing comma, quote mark, or bracket " +
      "near the last thing you edited.</p>" +
      "<p>Press <b>F12</b> (or right-click → Inspect) and open the <b>Console</b> tab: it shows the line number. " +
      "Fix it, save, and refresh this page.</p></div>";
    return;
  }

  /* ---------- settings ---------- */
  const DRAW_MS = 1500;          // thread draw time
  const STAGGER_MS = 260;        // delay between threads in "Show all"
  const PLAY_STEP_MS = 2000;     // timeline autoplay step
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const drawMs = () => (reducedMotion.matches ? 0 : DRAW_MS);
  const staggerMs = () => (reducedMotion.matches ? 0 : STAGGER_MS);

  /* ---------- state ---------- */
  const state = {
    currentMapId: null,
    views: {},            // mapId -> view (see buildMaps)
    openId: null,         // entry or ending whose card is open
    openKind: null,       // "entry" | "ending"
    lastTrigger: null,    // element to return focus to when the card closes
    showAll: false,       // "Show all threads" toggle
    removeMode: false,    // "Remove it" mode
    lastRemoved: null,    // most recent removal (for the caption)
    playTimer: null,      // timeline autoplay
    presenting: false,    // presentation mode
    presentIndex: -1,     // current step in presentation mode
    savedShowAll: false,  // Show-all state to restore after presenting
    pairsByBook: new Map(), // book entry id -> [{ mapId, entry }] from My Life
    timers: [],           // pending animation timeouts
    frames: []            // pending animation frames
  };

  const isMobile = () => matchMedia("(max-width: 760px)").matches;

  /* Find which map an entry lives on. */
  function findEntry(id) {
    for (const map of DATA.maps) {
      const e = (map.entries || []).find(x => x.id === id);
      if (e) return { map, entry: e };
    }
    return null;
  }

  /* Index: book entry -> the My Life entries that pair with it. */
  function buildPairs() {
    DATA.maps.forEach(map => (map.entries || []).forEach(e => {
      if (!e.pairsWith) return;
      if (!state.pairsByBook.has(e.pairsWith)) state.pairsByBook.set(e.pairsWith, []);
      state.pairsByBook.get(e.pairsWith).push({ mapId: map.id, entry: e });
    }));
  }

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
  const currentView = () => state.views[state.currentMapId];

  function later(fn, ms) {
    const t = setTimeout(fn, ms);
    state.timers.push(t);
    return t;
  }

  const isTodo = s => !s || /TODO/i.test(s);
  const q = s => `“${s}”`;

  /* "A", "A and B", "A, B, and C" */
  function listText(items) {
    if (items.length <= 1) return items.join("");
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
  }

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
      if (Array.isArray(map.journeyPath)) map.journeyPath.forEach(id => {
        if (!placeIds.has(id)) warn(`journeyPath stop "${id}" is not a place on this map.`);
      });
      (map.entries || []).forEach(e => {
        if (entryIds.has(e.id)) warn(`duplicate entry id "${e.id}".`);
        entryIds.add(e.id);
        if (typeof e.order !== "number") warn(`entry "${e.id}" has no numeric order.`);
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
    $("#intro-byline").textContent = s.byline || "";
    $("#intro-byline").hidden = !s.byline;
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
    $("#app").hidden = false;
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
    const prev = currentView();
    if (prev) {
      closeCard({ restoreFocus: false, sync: false });
      stopPlay();
      if (state.removeMode) setRemoveMode(false);
      clearAll(prev);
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
    const view = currentView();
    if (state.presenting) {
      // a new map in presentation mode starts blank
      view.tIndex = -1;
      state.presentIndex = -1;
      updateHud();
    }
    updateTimelineUI(view);
    refreshPins(view);
    // let the crossfade start before Show-all threads begin drawing
    if (state.showAll) later(() => syncThreads(view, { stagger: true }), reducedMotion.matches ? 0 : 350);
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
        "aria-label": `Map of ${map.name}`,
        "aria-describedby": "map-help"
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
      const orders = [...new Set(entries.map(e => e.order ?? 0))].sort((a, b) => a - b);
      const view = {
        id: map.id, root, frame, svg, layers, map, places, entries, orders,
        tIndex: Math.max(0, orders.length - 1),   // timeline position (index into orders)
        removed: new Set(),                       // removed in Remove-it mode
        pins: new Map(), endings: new Map(),
        drawn: new Map(),                         // entryId -> { els: [...] }
        arrived: new Set()                        // entries whose threads have landed
      };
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
    // journeyPath: true follows the places list; a list of place ids sets the
    // route explicitly (so a place can be visited twice).
    const byId = new Map((map.places || []).map(p => [p.id, p]));
    const route = Array.isArray(map.journeyPath)
      ? map.journeyPath.map(id => byId.get(id)).filter(Boolean)
      : (map.places || []);
    const stops = route.map(p => [p.x, p.y]);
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
    // Entries that start at the same place are fanned out.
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

      const g = svgEl("g", {
        class: "pin",
        tabindex: "0",
        role: "button",
        "data-entry": entry.id
      }, view.layers.pins);
      svgEl("title", {}, g).textContent = entry.title;
      svgEl("circle", { class: "pin-hit", cx: x, cy: y, r: 16 }, g);
      if (state.pairsByBook.has(entry.id)) {
        // small diamond: this book entry has a partner on My Life
        svgEl("path", {
          class: "pin-pair",
          d: `M${x + 10} ${y - 17} l5 5 l-5 5 l-5 -5 Z`
        }, g);
      }
      svgEl("circle", { class: "pin-halo", cx: x, cy: y, r: 13, fill: `url(#pin-glow-${view.id})` }, g);
      svgEl("circle", { class: "pin-focus", cx: x, cy: y, r: 10.5 }, g);
      svgEl("circle", { class: "pin-core", cx: x, cy: y, r: 4.6 }, g);
      svgEl("path", { class: "pin-x", d: `M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}` }, g);
      const t = svgEl("text", {
        class: "pin-label", x, y: y - 17, "text-anchor": "middle", "aria-hidden": "true"
      }, g);
      t.textContent = entry.title;

      const activate = () => {
        if (g.classList.contains("future")) return;
        state.lastTrigger = g;
        pinActivated(view, entry);
      };
      g.addEventListener("click", e => { e.stopPropagation(); activate(); });
      g.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
      });

      view.pins.set(entry.id, { el: g, x, y, place });
    });
  }

  function pinActivated(view, entry) {
    stopPlay();
    if (state.removeMode) {
      const { lost } = lostInfo(view);
      if (lost.has(entry.id) && !view.removed.has(entry.id)) {
        openEntry(view.id, entry.id);         // show why it's lost
      } else {
        toggleRemoved(view, entry.id);
      }
      return;
    }
    openEntry(view.id, entry.id);
  }

  /* Update every pin's classes/labels for the timeline, removals and selection. */
  /* Highest order currently visible (-Infinity = nothing yet, in presentation mode). */
  const maxVisibleOrder = view => (view.tIndex < 0 ? -Infinity : view.orders[view.tIndex]);

  function refreshPins(view) {
    const maxOrder = maxVisibleOrder(view);
    const { lost } = lostInfo(view);
    view.pins.forEach(({ el, place }, id) => {
      const entry = view.entries.find(e => e.id === id);
      const future = (entry.order ?? 0) > maxOrder;
      const removed = view.removed.has(id);
      const isLost = lost.has(id) && !removed;
      el.classList.toggle("future", future);
      el.classList.toggle("removed", removed);
      el.classList.toggle("lost", isLost);
      el.classList.toggle("active", state.openKind === "entry" && state.openId === id);
      el.setAttribute("tabindex", future ? "-1" : "0");
      el.setAttribute("aria-hidden", future ? "true" : "false");

      let label = `${entry.title}. ${isTodo(entry.actor) ? "" : entry.actor + ". "}Begins at ${place.label}.`;
      if (removed) label = `Removed: ${entry.title}. Activate to restore it.`;
      else if (isLost) label = `Lost: ${entry.title}. It depended on something that was removed.`;
      else if (state.removeMode) label = `Remove ${entry.title} from the story.`;
      if (!removed && !isLost && state.pairsByBook.has(id)) label += " Paired with an entry from My Life.";
      el.setAttribute("aria-label", label);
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

      const activate = () => { stopPlay(); state.lastTrigger = g; openEnding(view.id, en.id); };
      g.addEventListener("click", e => { e.stopPropagation(); activate(); });
      g.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
      });
      view.endings.set(en.id, { el: g, data: en });
    });
  }

  /* An ending is "lost" if anything it depends on was removed (or lost);
     it is "lit" once one of its small things has arrived on the map. */
  function refreshEndings(view) {
    const { lost } = lostInfo(view);
    view.endings.forEach(({ el, data }) => {
      const deps = data.dependsOn || [];
      const isLost = deps.some(d => view.removed.has(d) || lost.has(d));
      el.classList.toggle("lost", isLost);
      el.classList.toggle("lit", !isLost && deps.some(d => view.arrived.has(d)));
      el.setAttribute("aria-label", `${isLost ? "Lost great ending" : "Great ending"}: ${data.title}`);
    });
  }

  /* ==========================================================================
     DEPENDENCIES (Remove-it mode)
     ========================================================================== */
  /* Everything that depends, directly or transitively, on a removed entry.
     Returns { lost: Set of entry ids, cause: Map lostId -> removed root id }. */
  function lostInfo(view, roots = view.removed) {
    const dependents = new Map();
    view.entries.forEach(e => (e.dependsOn || []).forEach(d => {
      if (!dependents.has(d)) dependents.set(d, []);
      dependents.get(d).push(e.id);
    }));
    const lost = new Set();
    const cause = new Map();
    roots.forEach(root => {
      const queue = [root];
      while (queue.length) {
        const id = queue.shift();
        (dependents.get(id) || []).forEach(dep => {
          if (!lost.has(dep) && !roots.has(dep)) {
            lost.add(dep);
            cause.set(dep, root);
            queue.push(dep);
          }
        });
      }
    });
    return { lost, cause };
  }

  const isGone = (view, id) => view.removed.has(id) || lostInfo(view).lost.has(id);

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

  /* Which entries should have threads on the map right now? */
  function wantedEntries(view) {
    const want = new Set();
    const maxOrder = maxVisibleOrder(view);
    const { lost } = lostInfo(view);
    const ok = e => !view.removed.has(e.id) && !lost.has(e.id);
    if (state.showAll || state.removeMode) {
      view.entries.forEach(e => { if ((e.order ?? 0) <= maxOrder && ok(e)) want.add(e.id); });
    }
    if (state.openKind === "entry") {
      const e = view.entries.find(x => x.id === state.openId);
      if (e && ok(e)) want.add(e.id);
    } else if (state.openKind === "ending") {
      const en = view.endings.get(state.openId);
      (en ? en.data.dependsOn || [] : []).forEach(id => {
        const e = view.entries.find(x => x.id === id);
        if (e && ok(e)) want.add(id);
      });
    }
    return want;
  }

  /* Add/remove only the difference between what is drawn and what is wanted. */
  function syncThreads(view, { stagger = false } = {}) {
    const want = wantedEntries(view);
    [...view.drawn.keys()].forEach(id => { if (!want.has(id)) undrawEntry(view, id); });
    let k = 0;
    view.entries.forEach(e => {
      if (want.has(e.id) && !view.drawn.has(e.id)) drawEntry(view, e, stagger ? k++ * staggerMs() : 0);
    });
    updateFocus(view);
    refreshEndings(view);
  }

  /* When a card is open while many threads show, dim the others. */
  function updateFocus(view) {
    const focusIds = new Set();
    if (state.openKind === "entry") focusIds.add(state.openId);
    if (state.openKind === "ending") {
      const en = view.endings.get(state.openId);
      (en ? en.data.dependsOn || [] : []).forEach(id => focusIds.add(id));
    }
    const focusedDrawn = [...focusIds].filter(id => view.drawn.has(id)).length;
    const dim = focusedDrawn > 0 && view.drawn.size > focusedDrawn;
    view.svg.classList.toggle("has-focus", dim);
    view.drawn.forEach((rec, id) => rec.els.forEach(el => el.classList.toggle("focus", focusIds.has(id))));
  }

  function clearAll(view) {
    state.timers.forEach(clearTimeout);
    state.frames.forEach(cancelAnimationFrame);
    state.timers = [];
    state.frames = [];
    view.layers.threads.replaceChildren();
    view.layers.glows.replaceChildren();
    view.drawn.clear();
    view.arrived.clear();
    view.svg.classList.remove("has-focus");
    refreshPins(view);
    refreshEndings(view);
  }

  function undrawEntry(view, id, { fade = true } = {}) {
    const rec = view.drawn.get(id);
    if (!rec) return;
    view.drawn.delete(id);
    view.arrived.delete(id);
    rec.els.forEach(el => {
      if (fade && !reducedMotion.matches) {
        el.classList.add("fading");
        setTimeout(() => el.remove(), 700);
      } else {
        el.remove();
      }
    });
  }

  /* Draw one entry's thread(s) and glows. `delay` lets several entries stagger. */
  function drawEntry(view, entry, delay = 0) {
    const pin = view.pins.get(entry.id);
    if (!pin || view.drawn.has(entry.id)) return;
    const rec = { els: [] };
    view.drawn.set(entry.id, rec);
    const stillDrawn = () => view.drawn.get(entry.id) === rec;

    const origin = { x: pin.x, y: pin.y };
    const targets = (entry.consequencePlaces || []).map(id => view.places.get(id)).filter(Boolean);
    const dur = drawMs();
    let landAt = delay;

    if (!targets.length) {
      // Single-place entry: a glow where it happened, no long thread.
      rec.els.push(addRing(view, pin.place || origin, delay, entry.id));
    }

    targets.forEach((place, k) => {
      const d = threadPath(origin, place);
      const g = svgEl("g", { class: "thread", "data-entry": entry.id }, view.layers.threads);
      rec.els.push(g);
      // Glow = stacked translucent strokes (no blur filters: far cheaper to animate)
      const parts = ["thread-halo", "thread-shadow", "thread-glow", "thread-core"]
        .map(cls => svgEl("path", { class: cls, d }, g));
      const core = parts[parts.length - 1];
      const len = core.getTotalLength();
      const start = delay + k * 180;
      landAt = Math.max(landAt, start + dur);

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
      rec.els.push(addRing(view, place, start + dur, entry.id));
    });

    const arrive = () => {
      if (!stillDrawn()) return;
      view.arrived.add(entry.id);
      refreshEndings(view);
    };
    if (landAt === 0) arrive(); else later(arrive, landAt);
  }

  /* A bright spark that rides the front of the thread as it draws. */
  function animateSpark(view, g, path, len, start, dur) {
    const spark = svgEl("circle", { class: "thread-spark", r: 9, cx: -99, cy: -99, fill: `url(#pin-glow-${view.id})` }, g);
    const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    later(() => {
      const t0 = performance.now();
      const step = now => {
        if (!spark.isConnected) return;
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
    if (drawMs() === 0 || delay === 0 && reducedMotion.matches) g.classList.add("arrived");
    else later(() => g.classList.add("arrived"), delay);
    return g;
  }

  /* ==========================================================================
     CARD
     ========================================================================== */
  function buildCard() {
    $("#card-close").addEventListener("click", () => closeCard());
    $("#card").addEventListener("click", e => e.stopPropagation());
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && state.openId) {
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

    // If the entry is hidden by the timeline, move the timeline to include it.
    const idx = view.orders.indexOf(entry.order ?? 0);
    if (idx > view.tIndex) setTimeline(view, idx, { fromUser: false });

    state.openKind = "entry";
    state.openId = entryId;
    // Re-animate the chosen thread even if it is already drawn.
    undrawEntry(view, entryId, { fade: false });
    if (!(state.showAll || state.removeMode)) {
      [...view.drawn.keys()].forEach(id => { if (id !== entryId) undrawEntry(view, id); });
    }
    syncThreads(view);
    refreshPins(view);
    fillCard(view, entry);
    const pin = view.pins.get(entryId);
    if (pin) revealPoint(view, pin.x, pin.y);
  }

  function openEnding(mapId, endingId) {
    const view = state.views[mapId];
    const en = view && view.endings.get(endingId);
    if (!en) return;
    state.openKind = "ending";
    state.openId = endingId;
    const deps = en.data.dependsOn || [];
    // Re-animate the ending's small things in order.
    deps.forEach(id => undrawEntry(view, id, { fade: false }));
    if (!(state.showAll || state.removeMode)) {
      [...view.drawn.keys()].forEach(id => { if (!deps.includes(id)) undrawEntry(view, id); });
    }
    syncThreads(view, { stagger: true });
    refreshPins(view);
    fillEndingCard(view, en.data);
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
    const { lost, cause } = lostInfo(view);
    const removed = view.removed.has(entry.id);
    const isLost = lost.has(entry.id) && !removed;

    body.append(htmlEl("p", "card-kicker", `${view.map.name} · No. ${entry.order}${entry.when ? " · " + entry.when : ""}`));
    const h = htmlEl("h2", "card-title" + (removed || isLost ? " struck" : ""), entry.title);
    h.id = "card-title";
    body.append(h);

    if (isLost) {
      const root = view.entries.find(e => e.id === cause.get(entry.id));
      body.append(htmlEl("p", "card-lost", `Never happens: it depended on ${q(root ? root.title : "something")}, which was removed.`));
    } else if (removed) {
      body.append(htmlEl("p", "card-lost", "Removed from the story."));
    }

    if (entry.actor) {
      const p = htmlEl("p", "card-actor" + (isTodo(entry.actor) ? " todo" : ""));
      p.append(htmlEl("span", "card-label", "Who / what"), document.createTextNode(entry.actor));
      body.append(p);
    }

    // quote may be one string or a list of strings (one paragraph each).
    // An empty quote ("" or []) means "no quote": the box is left off.
    const quotes = (Array.isArray(entry.quote) ? entry.quote : [entry.quote]).filter(Boolean);
    const noQuote = entry.quote === "" || (Array.isArray(entry.quote) && !entry.quote.length);
    if (!noQuote) {
      const quoteTodo = !quotes.length || quotes.every(isTodo);
      const qb = htmlEl("blockquote", "card-quote" + (quoteTodo ? " todo" : ""));
      if (quotes.length) quotes.forEach(q => qb.append(htmlEl("p", !quoteTodo && isTodo(q) ? "todo" : null, q)));
      else qb.append(htmlEl("p", null, "QUOTE TODO"));
      body.append(qb);
    }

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

    // Cross-links between My Life and the books
    const links = [];
    if (entry.pairsWith) {
      const hit = findEntry(entry.pairsWith);
      if (hit) links.push({ label: "Pairs with", mapId: hit.map.id, mapName: hit.map.name, entry: hit.entry });
    }
    (state.pairsByBook.get(entry.id) || []).forEach(({ mapId, entry: life }) => {
      links.push({ label: "In my life", mapId, mapName: getMap(mapId).name, entry: life });
    });
    links.forEach(l => {
      const box = htmlEl("div", "card-pairs");
      box.append(htmlEl("span", "card-label", l.label));
      const b = htmlEl("button", "pair-link");
      b.type = "button";
      b.append(htmlEl("span", "pair-title", l.entry.title), htmlEl("span", "pair-map", ` · ${l.mapName} →`));
      b.setAttribute("aria-label", `${l.label}: ${l.entry.title}, on the ${l.mapName} map. Go there.`);
      b.addEventListener("click", () => jumpTo(l.mapId, l.entry.id));
      box.append(b);
      body.append(box);
    });

    setCardOpen(true);
    $("#card").scrollTop = 0;
  }

  /* Follow a cross-link: switch tabs, open the entry, draw its thread,
     and move keyboard focus to its pin. */
  function jumpTo(mapId, entryId) {
    stopPlay();
    if (state.removeMode) setRemoveMode(false);
    openEntry(mapId, entryId);
    const pin = state.views[mapId].pins.get(entryId);
    if (pin) {
      state.lastTrigger = pin.el;
      pin.el.focus({ preventScroll: true });
    }
  }

  /* On phones the map scrolls sideways: bring a point into view above the sheet. */
  function revealPoint(view, x, y) {
    if (!isMobile()) return;
    const scroller = view.root;
    const s = view.frame.clientWidth / 1000;
    const px = view.frame.offsetLeft + x * s;
    const py = view.frame.offsetTop + y * s;
    const card = $("#card");
    const visibleH = scroller.clientHeight - (card.classList.contains("open") ? card.offsetHeight * 0.6 : 0);
    scroller.scrollTo({
      left: Math.max(0, px - scroller.clientWidth / 2),
      top: Math.max(0, py - visibleH / 2),
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });
  }

  function fillEndingCard(view, en) {
    const body = $("#card-body");
    body.replaceChildren();
    const deps = view.entries.filter(e => (en.dependsOn || []).includes(e.id));
    const isLost = deps.some(d => isGone(view, d.id));

    body.append(htmlEl("p", "card-kicker", `${view.map.name} · A great ending`));
    const h = htmlEl("h2", "card-title" + (isLost ? " struck" : ""), en.title);
    h.id = "card-title";
    body.append(h);
    if (isLost) body.append(htmlEl("p", "card-lost", "Never happens: one of the small things it needed was taken out of the story."));
    if (en.text) body.append(htmlEl("p", "card-ending-text", en.text));

    const box = htmlEl("div", "card-changed");
    box.append(htmlEl("span", "card-label", "Made possible by"));
    const ul = htmlEl("ul", "card-deps");
    deps.forEach(d => {
      const li = document.createElement("li");
      const b = htmlEl("button", "link-btn" + (isGone(view, d.id) ? " struck" : ""), d.title);
      b.type = "button";
      b.addEventListener("click", () => openEntry(view.id, d.id));
      li.append(b);
      ul.append(li);
    });
    box.append(ul);
    body.append(box);
    setCardOpen(true);
  }

  /* Re-render the open card in place (e.g. after a removal changes it). */
  function refreshOpenCard(view) {
    if (state.openKind === "entry") {
      const e = view.entries.find(x => x.id === state.openId);
      if (e) fillCard(view, e);
    } else if (state.openKind === "ending") {
      const en = view.endings.get(state.openId);
      if (en) fillEndingCard(view, en.data);
    }
  }

  function closeCard({ restoreFocus = true, sync = true } = {}) {
    if (!state.openId) return;
    state.openId = null;
    state.openKind = null;
    setCardOpen(false);
    const view = currentView();
    if (view && sync) {
      syncThreads(view);
      refreshPins(view);
    }
    if (restoreFocus && state.lastTrigger && document.contains(state.lastTrigger)) {
      state.lastTrigger.focus();
    }
  }

  /* ==========================================================================
     TOOLBAR: Show all threads, Remove it, Reset
     ========================================================================== */
  function buildToolbar() {
    $("#btn-showall").addEventListener("click", () => {
      stopPlay();
      setShowAll(!state.showAll);
    });
    $("#btn-remove").addEventListener("click", () => {
      stopPlay();
      setRemoveMode(!state.removeMode);
    });
    $("#btn-reset").addEventListener("click", () => resetRemovals());
  }

  function setShowAll(on, { stagger = true } = {}) {
    state.showAll = on;
    const b = $("#btn-showall");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    const view = currentView();
    if (view) syncThreads(view, { stagger });
  }

  function setRemoveMode(on) {
    state.removeMode = on;
    $("#btn-remove").setAttribute("aria-pressed", on ? "true" : "false");
    $("#stage").classList.toggle("remove-mode", on);
    updateMapShift();   // the map frame resizes to make room for the caption
    const view = currentView();
    if (!on && view) {
      view.removed.clear();
      state.lastRemoved = null;
    }
    updateRemoveUI(view);
    if (view) {
      syncThreads(view, { stagger: on });
      refreshPins(view);
      refreshOpenCard(view);
    }
  }

  function toggleRemoved(view, id) {
    if (view.removed.has(id)) {
      view.removed.delete(id);
      state.lastRemoved = null;
    } else {
      view.removed.add(id);
      state.lastRemoved = id;
    }
    syncThreads(view);
    refreshPins(view);
    updateRemoveUI(view);
    refreshOpenCard(view);
  }

  function resetRemovals() {
    const view = currentView();
    if (!view) return;
    view.removed.clear();
    state.lastRemoved = null;
    syncThreads(view, { stagger: true });
    refreshPins(view);
    updateRemoveUI(view);
    refreshOpenCard(view);
  }

  /* Caption: "Without X, Y never happens." */
  function removalCaption(view, id) {
    const entry = view.entries.find(e => e.id === id);
    if (!entry) return "";
    if (entry.without) return entry.without;   // custom caption from data.js
    const { lost } = lostInfo(view, new Set([id]));
    const lostTitles = view.entries.filter(e => lost.has(e.id)).map(e => q(e.title));
    view.endings.forEach(({ data }) => {
      if ((data.dependsOn || []).some(d => d === id || lost.has(d))) lostTitles.push(q(data.title));
    });
    if (lostTitles.length) {
      return `Without ${q(entry.title)}, ${listText(lostTitles)} never ${lostTitles.length > 1 ? "happen" : "happens"}.`;
    }
    const targets = (entry.consequencePlaces || []).map(p => view.places.get(p)).filter(Boolean);
    const here = view.places.get(entry.originPlace);
    if (targets.length && !(targets.length === 1 && targets[0] === here)) {
      return `Without ${q(entry.title)}, its thread never reaches ${listText(targets.map(t => t.label))}.`;
    }
    return `Without ${q(entry.title)}, what it changed at ${here ? here.label : "this place"} never happens.`;
  }

  function updateRemoveUI(view) {
    const cap = $("#caption");
    const reset = $("#btn-reset");
    const anyRemoved = view && view.removed.size > 0;
    reset.hidden = !state.removeMode;
    reset.disabled = !anyRemoved;
    if (!state.removeMode) {
      cap.hidden = true;
      cap.textContent = "";
      return;
    }
    cap.hidden = false;
    cap.classList.toggle("has-loss", !!state.lastRemoved);
    if (state.lastRemoved && view) {
      cap.textContent = removalCaption(view, state.lastRemoved);
    } else if (anyRemoved) {
      cap.textContent = `${view.removed.size} small ${view.removed.size > 1 ? "things" : "thing"} removed. Choose another, or restore one by choosing it again.`;
    } else {
      cap.textContent = "Remove it: choose a small thing to take out of the story.";
    }
  }

  /* ==========================================================================
     TIMELINE
     ========================================================================== */
  function buildTimeline() {
    const range = $("#tl-range");
    range.addEventListener("input", () => {
      stopPlay();
      const view = currentView();
      if (!view) return;
      setTimeline(view, Number(range.value), { fromUser: true });
    });
    $("#tl-play").addEventListener("click", () => {
      if (state.playTimer) stopPlay(); else startPlay();
    });
  }

  function setTimeline(view, index, { fromUser = false } = {}) {
    // -1 = "nothing yet" (only used to start presentation mode on a blank map)
    const i = Math.max(state.presenting ? -1 : 0, Math.min(view.orders.length - 1, index));
    view.tIndex = i;
    // Scrubbing turns on "show threads" so the story appears in sequence.
    if (fromUser && !state.showAll) {
      state.showAll = true;
      $("#btn-showall").setAttribute("aria-pressed", "true");
    }
    // Close the card if its entry is now in the future.
    if (state.openKind === "entry") {
      const e = view.entries.find(x => x.id === state.openId);
      if (e && (e.order ?? 0) > maxVisibleOrder(view)) closeCard({ restoreFocus: false, sync: false });
    }
    updateTimelineUI(view);
    syncThreads(view, { stagger: true });
    refreshPins(view);
  }

  function updateTimelineUI(view) {
    const range = $("#tl-range");
    const out = $("#tl-out");
    const ticks = $("#tl-ticks");
    const n = view.orders.length;
    range.min = 0;
    range.max = Math.max(0, n - 1);
    range.value = Math.max(0, view.tIndex);
    range.disabled = n < 2;

    const order = view.orders[view.tIndex];
    const here = view.tIndex < 0 ? [] : view.entries.filter(e => (e.order ?? 0) === order);
    const atEnd = view.tIndex === n - 1;
    const text = here.length
      ? `No. ${order}: ${here.map(e => e.title).join(" · ")}`
      : "Before the story begins";
    out.textContent = atEnd ? `${text}  (the whole story)` : text;
    range.setAttribute("aria-valuetext", text || `Step ${view.tIndex + 1} of ${n}`);
    range.style.setProperty("--fill", view.tIndex < 0 ? "0%" : n > 1 ? `${(view.tIndex / (n - 1)) * 100}%` : "100%");

    ticks.replaceChildren();
    view.orders.forEach((o, i) => {
      const t = htmlEl("span", "tl-tick" + (i <= view.tIndex ? " on" : ""));
      t.style.left = n > 1 ? `${(i / (n - 1)) * 100}%` : "50%";
      ticks.append(t);
    });
  }

  function startPlay() {
    const view = currentView();
    if (!view || view.orders.length < 2) return;
    closeCard({ restoreFocus: false });
    if (view.tIndex >= view.orders.length - 1) view.tIndex = -1;
    state.showAll = true;
    $("#btn-showall").setAttribute("aria-pressed", "true");
    const btn = $("#tl-play");
    btn.classList.add("playing");
    btn.setAttribute("aria-label", "Pause");
    btn.textContent = "❚❚";
    const step = () => {
      const v = currentView();
      if (v.tIndex >= v.orders.length - 1) { stopPlay(); return; }
      setTimeline(v, v.tIndex + 1);
      state.playTimer = setTimeout(step, PLAY_STEP_MS);
    };
    step();
  }

  function stopPlay() {
    if (state.playTimer) clearTimeout(state.playTimer);
    state.playTimer = null;
    const btn = $("#tl-play");
    btn.classList.remove("playing");
    btn.setAttribute("aria-label", "Play the story in order");
    btn.textContent = "▶";
  }

  /* ==========================================================================
     PRESENTATION MODE
     P (or the Present button) goes fullscreen with larger text.
     → / PageDown / Space: next small thing    ← / PageUp: back
     ↑ / ↓: previous / next map                P or Esc: exit
     Each step draws that entry's thread (earlier ones stay, dimmed)
     and opens its card; a map's great endings come last.
     ========================================================================== */
  function presentSteps(view) {
    const steps = view.entries
      .filter(e => !isGone(view, e.id))
      .map(e => ({ kind: "entry", id: e.id, order: e.order ?? 0 }));
    view.endings.forEach((_, id) => steps.push({ kind: "ending", id }));
    return steps;
  }

  function presentGo(index) {
    const view = currentView();
    const steps = presentSteps(view);
    const i = Math.max(-1, Math.min(steps.length - 1, index));
    state.presentIndex = i;
    if (i === -1) {
      closeCard({ restoreFocus: false, sync: false });
      setTimeline(view, -1);
    } else {
      const step = steps[i];
      if (step.kind === "entry") {
        setTimeline(view, view.orders.indexOf(step.order));
        openEntry(view.id, step.id);
      } else {
        setTimeline(view, view.orders.length - 1);
        openEnding(view.id, step.id);
      }
    }
    updateHud();
  }

  function updateHud() {
    const hud = $("#present-hud");
    if (!state.presenting) { hud.hidden = true; return; }
    const view = currentView();
    const n = presentSteps(view).length;
    hud.hidden = false;
    $("#hud-pos").textContent = state.presentIndex < 0
      ? `${view.map.name} · press → to begin`
      : `${view.map.name} · ${state.presentIndex + 1} / ${n}`;
  }

  function enterPresentation({ fullscreen = true } = {}) {
    if (state.presenting || !$("#intro").hidden) return;
    stopPlay();
    if (state.removeMode) setRemoveMode(false);
    closeCard({ restoreFocus: false, sync: false });
    state.presenting = true;
    state.savedShowAll = state.showAll;
    state.showAll = true;
    $("#btn-showall").setAttribute("aria-pressed", "true");
    $("#btn-present").setAttribute("aria-pressed", "true");
    document.documentElement.classList.add("presenting");
    const el = document.documentElement;
    if (fullscreen && el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => { /* fullscreen refused: present in the window */ });
    }
    presentGo(-1);
    requestAnimationFrame(updateMapShift);
  }

  function exitPresentation() {
    if (!state.presenting) return;
    state.presenting = false;
    document.documentElement.classList.remove("presenting");
    $("#btn-present").setAttribute("aria-pressed", "false");
    closeCard({ restoreFocus: false, sync: false });
    Object.values(state.views).forEach(v => { v.tIndex = Math.max(0, v.orders.length - 1); });
    state.showAll = state.savedShowAll;
    $("#btn-showall").setAttribute("aria-pressed", state.showAll ? "true" : "false");
    const view = currentView();
    updateTimelineUI(view);
    syncThreads(view);
    refreshPins(view);
    updateHud();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    requestAnimationFrame(updateMapShift);
  }

  function changeMapBy(delta) {
    const ids = DATA.maps.map(m => m.id);
    const i = ids.indexOf(state.currentMapId);
    showMap(ids[(i + delta + ids.length) % ids.length]);
  }

  function buildPresentation() {
    $("#btn-present").addEventListener("click", () => {
      if (state.presenting) exitPresentation(); else enterPresentation();
    });

    // Capture phase so presentation keys win over tabs/buttons that have focus.
    window.addEventListener("keydown", e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      if (!state.presenting) {
        if ((k === "p" || k === "P") && $("#intro").hidden) {
          e.preventDefault();
          enterPresentation();
        }
        return;
      }
      const handled = () => { e.preventDefault(); e.stopPropagation(); };
      if (k === "ArrowRight" || k === "PageDown" || k === " ") { handled(); presentGo(state.presentIndex + 1); }
      else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { handled(); presentGo(state.presentIndex - 1); }
      else if (k === "ArrowDown") { handled(); changeMapBy(1); }
      else if (k === "ArrowUp") { handled(); changeMapBy(-1); }
      else if (k === "Home") { handled(); presentGo(-1); }
      else if (k === "p" || k === "P" || k === "Escape") { handled(); exitPresentation(); }
    }, true);

    // Leaving fullscreen (e.g. the browser's own Esc) ends presentation mode too.
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && state.presenting) exitPresentation();
      requestAnimationFrame(updateMapShift);
    });
  }

  /* ==========================================================================
     BOOT
     ========================================================================== */
  function init() {
    DATA.maps.forEach(applyProjection);
    validateData();
    buildPairs();
    buildIntro();
    buildTabs();
    buildMaps();
    buildCard();
    buildToolbar();
    buildTimeline();
    buildPresentation();
    setCardOpen(false);
    window.addEventListener("resize", updateMapShift);
    const first = (DATA.settings && DATA.settings.defaultMap) || DATA.maps[0].id;
    showMap(getMap(first) ? first : DATA.maps[0].id);

    // Testing hooks, e.g. index.html?skipIntro&map=narnia&showAll&t=3&remove=mice&open=reepicheep
    const p = new URLSearchParams(location.search);
    if (p.has("map") && getMap(p.get("map"))) showMap(p.get("map"));
    if (p.has("skipIntro")) { $("#app").hidden = false; $("#intro").hidden = true; }
    const view = currentView();
    if (p.has("t")) {
      const idx = view.orders.indexOf(Number(p.get("t")));
      if (idx >= 0) setTimeline(view, idx, { fromUser: true });
    }
    if (p.has("showAll")) setShowAll(true);
    if (p.has("remove")) {
      setRemoveMode(true);
      p.get("remove").split(",").filter(Boolean).forEach(id => {
        const v = Object.values(state.views).find(x => x.entries.some(e => e.id === id));
        if (v) { if (v !== currentView()) showMap(v.id), setRemoveMode(true); toggleRemoved(v, id); }
      });
    }
    if (p.has("present")) {
      enterPresentation({ fullscreen: false });
      const n = Number(p.get("present")) || 0;
      for (let i = 0; i < n; i++) presentGo(state.presentIndex + 1);
    }
    if (p.has("open")) {
      const id = p.get("open");
      const v = Object.values(state.views).find(x => x.entries.some(e => e.id === id) || x.endings.has(id));
      if (v) {
        if (v !== currentView()) showMap(v.id);
        if (v.endings.has(id)) openEnding(v.id, id); else openEntry(v.id, id);
      }
    }
  }

  init();
})();
