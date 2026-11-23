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

  /* ---------- state ---------- */
  const state = {
    currentMapId: null,
    views: {}          // mapId -> { root, svg, layers: {...}, map, places: Map }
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

  function getMap(id) { return DATA.maps.find(m => m.id === id); }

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
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) done();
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
    state.currentMapId = id;
    document.querySelectorAll(".tab").forEach(t => {
      const on = t.id === `tab-${id}`;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    Object.entries(state.views).forEach(([mid, v]) => {
      v.root.classList.toggle("active", mid === id);
      v.root.setAttribute("aria-hidden", mid === id ? "false" : "true");
    });
  }

  /* ==========================================================================
     MAPS
     ========================================================================== */
  function buildMaps() {
    const stage = $("#stage");
    DATA.maps.forEach(map => {
      applyProjection(map);
      const root = document.createElement("section");
      root.className = "map-view";
      root.id = `view-${map.id}`;
      root.setAttribute("role", "tabpanel");
      root.setAttribute("aria-labelledby", `tab-${map.id}`);

      const svg = svgEl("svg", {
        class: "map-svg",
        viewBox: map.viewBox || "0 0 1000 700",
        preserveAspectRatio: "xMidYMid meet",
        role: "group",
        "aria-label": `Map of ${map.name}`
      });
      root.appendChild(svg);

      // Layer order (bottom -> top). Later milestones fill threads/pins/etc.
      const layers = {};
      ["background", "road", "regions", "threads", "places", "glows", "pins"].forEach(name => {
        layers[name] = svgEl("g", { class: `layer layer-${name}` }, svg);
      });

      const places = new Map((map.places || []).map(p => [p.id, p]));
      state.views[map.id] = { root, svg, layers, map, places };

      drawBackground(map, layers.background);
      if (map.journeyPath) drawJourneyRoad(map, layers.road);
      if (map.showRegionLabels !== false) drawRegions(map, layers.regions);
      drawPlaces(map, layers.places);

      stage.appendChild(root);
    });
  }

  function drawBackground(map, g) {
    const bg = map.background || {};
    if (!bg.src) return;
    const [x, y, w, h] = (map.viewBox || "0 0 1000 700").split(/\s+/).map(Number);
    svgEl("image", {
      href: bg.src,
      x, y, width: w, height: h,
      preserveAspectRatio: bg.fit || "none",
      opacity: bg.opacity != null ? bg.opacity : 1,
      "aria-hidden": "true"
    }, g);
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
      const grp = svgEl("g", { class: "place", "data-place": p.id }, g);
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
     BOOT
     ========================================================================== */
  function init() {
    buildIntro();
    buildTabs();
    buildMaps();
    const first = (DATA.settings && DATA.settings.defaultMap) || DATA.maps[0].id;
    showMap(getMap(first) ? first : DATA.maps[0].id);

    // Debug hook for screenshots/testing: index.html?map=narnia&skipIntro
    const q = new URLSearchParams(location.search);
    if (q.has("map") && getMap(q.get("map"))) showMap(q.get("map"));
    if (q.has("skipIntro")) { $("#app").hidden = false; $("#intro").hidden = true; }
  }

  init();
})();
