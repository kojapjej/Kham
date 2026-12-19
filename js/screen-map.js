/* خام — page: خريطة الترابط الصناعي لشمال الشرقية.
   Real wilayat boundaries (geoBoundaries), a shaded-relief basemap built in (works with no internet), and real observed facilities
   (Google Maps / OpenStreetMap). Street and satellite tiles are added only when the browser can load them.
   Potential links follow the user's four flows; deals are demo (or chosen live in the reverse market). */
(function () {
  "use strict";
  const { L: tr, nf, esc, store } = TDL;
  const { $, $$, icon } = TDA;
  const M = TDM, U = TDU, X = TDX;
  const S = window.SCREENS;
  const G = window.KHAM_GEO;

  const LBL = { MUD: [22.66, 58.05], IBR: [22.84, 58.5], QAB: [22.76, 58.71], BID: [22.36, 58.9], WBK: [22.69, 59.1], DIM: [23.06, 58.6] };
  const TILES = {
    streets: { url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", opt: { subdomains: "abcd", maxZoom: 18, attribution: "© OpenStreetMap © CARTO" }, probe: "https://a.basemaps.cartocdn.com/rastertiles/voyager/8/169/112.png" },
    sat: { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", opt: { maxZoom: 18, attribution: "Imagery © Esri" } }
  };
  let online = null; // null = not checked, true/false after the probe
  const prefs = () => Object.assign({ base: "relief", s: true, d: true, z: true, pot: true, deals: true }, store.get("td_map", {}));
  const setPref = (k, v) => { const p = prefs(); p[k] = v; store.set("td_map", p); };

  const sideOf = (f) => X.kind(f.k).side;
  const srcName = (f) => (f.s === "o" ? "OpenStreetMap" : "Google Maps");
  const gmaps = (f) => `https://www.google.com/maps?q=${f.lat},${f.lon}`;

  function stats() {
    const o = X.observed("");
    return `<div class="hstats mp-stats">
      <div><b data-count="${o.all}">0</b><span>${tr("منشأة مرصودة", "observed sites")}</span></div>
      <div><b data-count="${o.s}">0</b><span>${tr("مورّد محتمل", "potential suppliers")}</span></div>
      <div><b data-count="${o.d}">0</b><span>${tr("مستفيد محتمل", "potential buyers")}</span></div>
      <div><b data-count="${X.potentialLinks().length}">0</b><span>${tr("ترابط محتمل", "potential links")}</span></div>
    </div>`;
  }

  function flowsTable() {
    return `<table class="mp-flows"><thead><tr><th>${tr("المنتِج", "Producer")}</th><th>${tr("المادة المتبقية", "Leftover")}</th><th>${tr("المستفيد المحتمل", "Likely buyer")}</th></tr></thead><tbody>
      ${X.FLOWS.map((f) => `<tr><td><i class="mk-dot s"></i>${esc(tr(f.ar[0], f.en[0]))}</td><td>${esc(X.rmatName(f.mat))}</td><td><i class="mk-dot d"></i>${esc(tr(f.ar[1], f.en[1]))}</td></tr>`).join("")}
    </tbody></table><p class="xs muted mb0">${tr("هذه الاستخدامات المحتملة تخضع للمواصفات والفحص.", "These possible uses are subject to specifications and testing.")}</p>`;
  }

  function defaultInfo() {
    return `<div class="mp-info-def">
      <h3>${tr("مخلفات منشأة = مورد لمنشأة أخرى", "One site's leftovers = another's input")}</h3>
      ${flowsTable()}
    </div>`;
  }

  function facInfo(f) {
    const kd = X.kind(f.k), side = kd.side;
    const mats = (side === "s" ? kd.offers : kd.needs) || [];
    const links = X.potentialLinks().filter((l) => l.a === f.id || l.b === f.id).map((l) => ({ l, o: X.fac(l.a === f.id ? l.b : l.a) }));
    return `<div class="mp-fac">
      <div class="mp-fac-h"><span class="mk-badge ${side}">${esc(X.kindName(f.k))}</span><span class="tag kx-real">${tr("منشأة مرصودة", "Observed site")}</span></div>
      <h3 dir="auto">${esc(f.n)}</h3>
      <p class="mp-loc">${icon("pin")} ${esc(M.wilName(f.w))} · <span class="num" dir="ltr">${f.lat.toFixed(4)}, ${f.lon.toFixed(4)}</span></p>
      ${side !== "z" ? `<div class="mp-mats"><small>${side === "s" ? tr("ما يمكن أن تعرضه (محتمل)", "What it could offer (possible)") : tr("ما يمكن أن تطلبه (محتمل)", "What it could need (possible)")}</small>
        <div class="chips chips-s">${mats.map((k) => `<span class="chip">${esc(X.rmatName(k))}</span>`).join("")}</div></div>` : ``}
      ${links.length ? `<div class="mp-links"><small>${tr("أقرب شريك محتمل", "Nearest likely partner")}</small><ul>${links.slice(0, 4).map(({ l, o }) => `<li><button type="button" class="linkbtn" data-fac="${o.id}" dir="auto">${esc(o.n)}</button><span>${esc(X.rmatName(l.mat))} · ${U.num(nf(l.km, 1))} ${tr("كم", "km")}</span></li>`).join("")}</ul></div>` : ""}
      <p class="xs muted">${tr("المصدر:", "Source:")} ${srcName(f)} · <a href="${gmaps(f)}" target="_blank" rel="noopener">${tr("افتح الموقع", "Open location")}</a><br>${tr("لم تنضم للمنصة بعد. لا ننسب لها أي طلب أو كمية أو سعر.", "Has not joined the platform. No request, quantity or price is attributed to it.")}</p>
      <button type="button" class="btn btn-ghost btn-sm" data-back>${icon("arrow")} ${tr("رجوع للدليل", "Back to the guide")}</button>
    </div>`;
  }

  function dealInfo(d) {
    const live = !!d.q;
    const from = live ? `${tr(d.o.supAr, d.o.supEn)} – ${M.wilName(d.o.wil)}` : `${tr("مورّد", "Supplier")} – ${M.wilName(d.from)}`;
    const to = live ? `${tr(d.q.buyerAr, d.q.buyerEn)} – ${M.wilName(d.q.wil)}` : `${tr("مستفيد", "Buyer")} – ${M.wilName(d.to)}`;
    return `<div class="mp-fac">
      <div class="mp-fac-h"><span class="mk-badge deal">${tr("صفقة عبر المنصة", "Deal via the platform")}</span><span class="tag tag-demo">${live && d.live ? tr("اخترتها الآن", "Chosen just now") : tr("نموذجية", "Sample")}</span></div>
      <h3>${esc(X.rmatName(d.mat))}</h3>
      <div class="mp-route"><span><i class="mk-dot s"></i>${esc(from)}</span><span class="mp-arrow">${icon("arrow")}</span><span><i class="mk-dot d"></i>${esc(to)}</span></div>
      <div class="rx-of-kv"><span><small>${tr("الكمية", "Quantity")}</small><b>${U.num(nf(d.t))} ${tr("طن", "t")}</b></span>${d.value ? `<span><small>${tr("القيمة واصلة", "Delivered value")}</small><b>${U.rial(d.value, 0)}</b></span>` : ""}<span><small>${tr("المسافة", "Distance")}</small><b>${U.num(nf(d.km || X.dist(d.a, d.b), 0))} ${tr("كم", "km")}</b></span></div>
      ${live ? `<a class="btn btn-cu btn-sm" href="#/requests/${encodeURIComponent(d.q.id)}">${icon("send")} ${tr("افتح الطلب", "Open the request")}</a> ` : ""}<button type="button" class="btn btn-ghost btn-sm" data-back>${icon("arrow")} ${tr("رجوع للدليل", "Back to the guide")}</button>
    </div>`;
  }

  function routeInfo(from, to) {
    const km = M.km(from, to);
    return `<div class="mp-fac">
      <div class="mp-fac-h"><span class="mk-badge deal">${tr("مسار من المستشار", "Route from the advisor")}</span><span class="tag tag-demo">${tr("تقريبي", "Approximate")}</span></div>
      <h3>${tr("من المورّد إلى موقعك", "From the supplier to you")}</h3>
      <div class="mp-route"><span><i class="mk-dot s"></i>${tr("المورّد", "Supplier")} – ${esc(M.wilName(from))}</span><span class="mp-arrow">${icon("arrow")}</span><span><i class="mk-dot d"></i>${tr("أنت", "You")} – ${esc(M.wilName(to))}</span></div>
      <div class="rx-of-kv"><span><small>${tr("المسافة على الطريق", "Road distance")}</small><b>${U.num(nf(km, 0))} ${tr("كم", "km")}</b></span></div>
      <p class="xs muted">${tr("النقطتان في المنطقة الصناعية لكل ولاية، وليستا موقع منشأة بعينها.", "Both points sit in each wilayat's industrial area, not at a specific facility.")}</p>
      <a class="btn btn-ghost btn-sm" href="#/advisor">${icon("arrow")} ${tr("رجوع للمستشار", "Back to the advisor")}</a>
    </div>`;
  }

  function facList() {
    const by = {};
    G.fac.forEach((f) => (by[f.w] = by[f.w] || []).push(f));
    return ["IBR", "MUD", "QAB", "BID", "WBK", "DIM"].filter((w) => by[w]).map((w) => `<div class="mp-lg"><h4>${esc(M.wilName(w))} <span class="muted">(${U.num(by[w].length)})</span></h4><ul>${by[w].map((f) => `<li><button type="button" data-fac="${f.id}"><i class="mk-dot ${sideOf(f)}"></i><span dir="auto">${esc(f.n)}</span><small>${esc(X.kindName(f.k))}</small></button></li>`).join("")}</ul></div>`).join("");
  }

  S.map = {
    html() {
      const p = prefs();
      const tg = (k, t, cls) => `<button type="button" class="chip mp-tg${p[k] ? " on" : ""}" data-tg="${k}" aria-pressed="${!!p[k]}"><i class="mk-dot ${cls}"></i>${t}</button>`;
      return `<div class="page pg-map">
        <section class="wrap phead3d mp-head" data-tilt-zone>
          <p class="eyebrow">${tr("شمال الشرقية شبكة صناعية مترابطة", "North Al Sharqiyah as one industrial network")}</p>
          ${U.h3d(tr("خريطة *الترابط الصناعي", "The industrial *link map").split(" "))}
          ${stats()}
        </section>
        <section class="wrap mp-wrap">
          <div class="mp-mapcard">
            <div id="kmap" class="mp-map" dir="ltr" role="region" aria-label="${tr("خريطة شمال الشرقية", "Map of North Al Sharqiyah")}"></div>
            <div class="mp-base" role="group" aria-label="${tr("نوع الخريطة", "Map style")}">
              <button type="button" data-base="relief" class="${p.base === "relief" ? "on" : ""}">${tr("تضاريس", "Relief")}</button>
              <button type="button" data-base="streets" class="${p.base === "streets" ? "on" : ""}" disabled>${tr("شوارع", "Streets")}</button>
              <button type="button" data-base="sat" class="${p.base === "sat" ? "on" : ""}" disabled>${tr("قمر صناعي", "Satellite")}</button>
            </div>
            <div class="mp-net" id="mpNet" hidden></div>
            <button type="button" class="mp-peek" id="mpPeek" hidden><b dir="auto"></b><span>${tr("التفاصيل", "Details")} ${icon("chev")}</span></button>
          </div>
          <aside class="mp-side">
            <div class="mp-tgs chips chips-s" role="group" aria-label="${tr("ما يظهر على الخريطة", "Show on map")}">
              ${tg("s", tr("موردون", "Suppliers"), "s")}${tg("d", tr("مستفيدون", "Buyers"), "d")}${tg("z", tr("مناطق صناعية", "Industrial areas"), "z")}${tg("pot", tr("ترابطات محتملة", "Potential links"), "pot")}${tg("deals", tr("صفقات المنصة", "Platform deals"), "deal")}
            </div>
            <div class="card-xl mp-info" id="mpInfo" aria-live="polite">${defaultInfo()}</div>
          </aside>
        </section>
        <section class="wrap mp-listsec">
          <details class="mp-list"><summary>${icon("factory")} ${tr("قائمة المنشآت المرصودة", "List of observed sites")} <span class="muted">(${U.num(G.fac.length)})</span></summary><div class="mp-lgs">${facList()}</div></details>
          <p class="xs muted mp-src">${tr("المصادر: حدود الولايات من geoBoundaries (CC BY 4.0)، والتضاريس من AWS Terrain Tiles، والطرق الرئيسية من Natural Earth، ومواقع المنشآت من خرائط Google وOpenStreetMap (رُصدت 18 ديسمبر 2026). المنشآت «مرصودة» وليست منضمة للمنصة، والصفقات والكميات نموذجية.", "Sources: wilayat boundaries from geoBoundaries (CC BY 4.0), relief from AWS Terrain Tiles, main roads from Natural Earth, sites from Google Maps and OpenStreetMap (observed 18 Dec 2026). Sites are observed, not members; deals and quantities are samples.")}</p>
        </section>
      </div>`;
    },
    mount(root, params) {
      if (!window.L || !G) { $("#kmap", root).innerHTML = `<div class="empty">${tr("تعذّر تحميل الخريطة.", "The map could not load.")}</div>`; return; }
      const Lf = window.L;
      const p = prefs();
      const b = G.relief.bounds;
      const map = Lf.map($("#kmap", root), { zoomControl: false, attributionControl: true, minZoom: 8, maxZoom: 15, zoomSnap: 0.25, maxBounds: Lf.latLngBounds(b), maxBoundsViscosity: 1, scrollWheelZoom: true, tap: true });
      Lf.control.zoom({ position: "topleft", zoomInTitle: tr("تكبير", "Zoom in"), zoomOutTitle: tr("تصغير", "Zoom out") }).addTo(map);
      map.attributionControl.setPrefix(false);
      map.createPane("relief").style.zIndex = 150;
      map.createPane("mask").style.zIndex = 380;
      map.createPane("links").style.zIndex = 420;
      map.createPane("marks").style.zIndex = 620;

      const relief = Lf.imageOverlay(window.KHAM_RELIEF, b, { pane: "relief", attribution: "Relief: AWS Terrain Tiles · Boundaries: geoBoundaries" }).addTo(map);
      const tiles = {};
      const setBase = (k) => {
        Object.values(tiles).forEach((t) => map.removeLayer(t));
        const useTile = k !== "relief" && online && TILES[k];
        if (useTile) { tiles[k] = tiles[k] || Lf.tileLayer(TILES[k].url, TILES[k].opt); tiles[k].addTo(map); relief.setOpacity(0); }
        else relief.setOpacity(1);
        $$("[data-base]", root).forEach((x) => x.classList.toggle("on", x.getAttribute("data-base") === (useTile ? k : "relief")));
        root.querySelector(".mp-mapcard").classList.toggle("is-tiles", !!useTile);
      };

      /* everything outside the six wilayat is softened; roads; the wilayat outlines with labels */
      Lf.polygon(G.other.map((poly) => poly.map((ring) => ring.map((c) => [c[1], c[0]]))), { pane: "mask", stroke: false, fillColor: "#F3F0EA", fillOpacity: 0.55, interactive: false }).addTo(map);
      G.roads.forEach((r) => Lf.polyline(r.c.map((c) => [c[1], c[0]]), { pane: "mask", color: "#fff", weight: r.k === "hw" ? 4 : 2.5, opacity: 0.9, interactive: false }).addTo(map));
      G.roads.forEach((r) => Lf.polyline(r.c.map((c) => [c[1], c[0]]), { pane: "mask", color: "#B9AE9C", weight: r.k === "hw" ? 1.4 : 0.9, opacity: 0.9, interactive: false }).addTo(map));
      const wl = {};
      Object.keys(G.wil).forEach((k) => {
        wl[k] = Lf.polygon(G.wil[k].map((poly) => poly.map((ring) => ring.map((c) => [c[1], c[0]]))), { pane: "mask", color: "#1E2227", weight: 1.6, opacity: 0.7, dashArray: "5 5", fillColor: "#B8742A", fillOpacity: 0.03 }).addTo(map);
        wl[k].on("mouseover", () => wl[k].setStyle({ fillOpacity: 0.09 })).on("mouseout", () => wl[k].setStyle({ fillOpacity: 0.03 }));
        Lf.marker(LBL[k], { pane: "mask", interactive: false, keyboard: false, icon: Lf.divIcon({ className: "mp-wl", html: `<span>${esc(M.wilName(k))}</span>`, iconSize: [0, 0] }) }).addTo(map);
      });

      /* curved route between two points (quadratic bezier) */
      const arc = (a, c, bend) => {
        const pts = [], mx = (a.lat + c.lat) / 2, my = (a.lon + c.lon) / 2, dx = c.lon - a.lon, dy = c.lat - a.lat;
        const cx = mx - dy * (bend || 0.2), cy = my + dx * (bend || 0.2);
        for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; pts.push([u * u * a.lat + 2 * u * t * cx + t * t * c.lat, u * u * a.lon + 2 * u * t * cy + t * t * c.lon]); }
        return pts;
      };

      const potLayer = Lf.layerGroup().addTo(map), dealLayer = Lf.layerGroup().addTo(map), markLayer = Lf.layerGroup().addTo(map);
      let focus = null;
      const pot = X.potentialLinks();
      function drawPot() {
        potLayer.clearLayers();
        if (!prefs().pot) return;
        pot.forEach((l) => {
          const a = X.fac(l.a), c = X.fac(l.b);
          const on = !focus || focus === l.a || focus === l.b;
          Lf.polyline(arc(a, c, 0.18), { pane: "links", color: "#96591A", weight: on && focus ? 2.6 : 1.6, opacity: on ? 0.85 : 0.12, dashArray: "2 6", lineCap: "round", interactive: false }).addTo(potLayer);
        });
      }
      const dealsAll = () => X.DEMO_DEALS.map((d) => Object.assign({}, d)).concat(X.deals().map((d) => ({ id: d.id, q: d.q, o: d.o, live: d.live, a: d.from, b: d.to, mat: d.mat, t: d.t, value: d.value, km: d.km })));
      const dealLines = {};
      function drawDeals() {
        dealLayer.clearLayers();
        if (!prefs().deals) return;
        dealsAll().forEach((d) => {
          const pts = arc(d.a, d.b, 0.28);
          const hot = d.live;
          Lf.polyline(pts, { pane: "links", color: "#fff", weight: hot ? 8 : 6, opacity: 0.85, interactive: false }).addTo(dealLayer);
          const ln = Lf.polyline(pts, { pane: "links", color: hot ? "#B8742A" : "#2F7D5B", weight: hot ? 4.5 : 3.2, opacity: 1, className: "mp-flow" + (hot ? " hot" : "") }).addTo(dealLayer);
          ln.on("click", (e) => { Lf.DomEvent.stopPropagation(e); showInfo(dealInfo(d)); });
          ln.on("keypress", (e) => { if (e.originalEvent && e.originalEvent.key === "Enter") showInfo(dealInfo(d)); });
          ln.bindTooltip(`${esc(X.rmatName(d.mat))} · ${nf(d.t)} ${tr("طن", "t")}`, { sticky: true, direction: "top", className: "mp-tip" });
          [d.a, d.b].forEach((pt, i) => Lf.circleMarker([pt.lat, pt.lon], { pane: "links", radius: i ? 5 : 4, color: "#fff", weight: 2, fillColor: hot ? "#B8742A" : "#2F7D5B", fillOpacity: 1, interactive: false }).addTo(dealLayer));
          dealLines[d.id.split(":")[0]] = { ln, d };
        });
      }

      /* markers: shape + colour per side (triangle = supplier, square = buyer, ring = industrial area). Close sites merge into a count until zoomed in. */
      const glyph = (side) => side === "s" ? `<svg viewBox="0 0 20 20"><path d="M10 3 18 17H2z"/></svg>` : side === "d" ? `<svg viewBox="0 0 20 20"><rect x="3.5" y="3.5" width="13" height="13" rx="2.5"/></svg>` : `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5"/></svg>`;
      function drawMarks() {
        markLayer.clearLayers();
        const pr = prefs();
        const vis = G.fac.filter((f) => pr[sideOf(f)]);
        /* greedy pixel clustering: sites closer than ~26px on screen share one count bubble */
        const groups = [];
        vis.forEach((f) => {
          const pt = map.latLngToLayerPoint([f.lat, f.lon]);
          const g = map.getZoom() >= map.getMaxZoom() - 0.5 ? null : groups.find((x) => x.pt.distanceTo(pt) < 26);
          if (g) g.items.push(f); else groups.push({ pt, items: [f] });
        });
        groups.map((x) => x.items).forEach((g) => {
          if (g.length === 1) {
            const f = g[0], side = sideOf(f), on = !focus || focus === f.id || pot.some((l) => (l.a === focus && l.b === f.id) || (l.b === focus && l.a === f.id));
            const m = Lf.marker([f.lat, f.lon], { pane: "marks", keyboard: true, title: f.n, alt: f.n, riseOnHover: true, icon: Lf.divIcon({ className: "", html: `<span class="mk mk-${side}${focus === f.id ? " sel" : ""}${on ? "" : " faded"}">${glyph(side)}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }) });
            m.bindTooltip(`<b>${esc(f.n)}</b><br>${esc(X.kindName(f.k))} · ${esc(M.wilName(f.w))}`, { direction: "top", offset: [0, -10], className: "mp-tip" });
            m.on("click", () => select(f.id));
            m.addTo(markLayer);
          } else {
            const lat = g.reduce((s, f) => s + f.lat, 0) / g.length, lon = g.reduce((s, f) => s + f.lon, 0) / g.length;
            const ns = g.filter((f) => sideOf(f) === "s").length, nd = g.filter((f) => sideOf(f) === "d").length;
            const m = Lf.marker([lat, lon], { pane: "marks", keyboard: true, title: g.length + " " + tr("منشآت", "sites"), icon: Lf.divIcon({ className: "", html: `<span class="mk-cl"><b>${g.length}</b><i style="--s:${ns / g.length};--d:${nd / g.length}"></i></span>`, iconSize: [36, 36], iconAnchor: [18, 18] }) });
            m.bindTooltip(g.map((f) => esc(f.n)).slice(0, 6).join("<br>") + (g.length > 6 ? "<br>…" : ""), { direction: "top", offset: [0, -14], className: "mp-tip" });
            m.on("click", () => map.flyToBounds(Lf.latLngBounds(g.map((f) => [f.lat, f.lon])).pad(0.6), { maxZoom: map.getMaxZoom(), duration: U.reduced() ? 0 : 0.8 }));
            m.addTo(markLayer);
          }
        });
      }

      const info = $("#mpInfo", root);
      function showInfo(html, noScroll) {
        info.innerHTML = html;
        /* on a phone the panel sits under the map: a small card on the map leads to it, instead of scrolling the map away */
        const pk = $("#mpPeek", root), h = info.querySelector("h3");
        if (pk && h && !noScroll && window.matchMedia("(max-width: 900px)").matches) { pk.hidden = false; $("b", pk).textContent = h.textContent; }
      }
      function select(id) {
        focus = id; const f = X.fac(id); if (!f) return;
        drawPot(); drawMarks(); showInfo(facInfo(f));
        if (map.getZoom() < 10.5 || !map.getBounds().pad(-0.15).contains([f.lat, f.lon])) map.flyTo([f.lat, f.lon], Math.max(map.getZoom(), 11), { duration: U.reduced() ? 0 : 0.8 });
      }
      function clearSel() { focus = null; drawPot(); drawMarks(); info.innerHTML = defaultInfo(); const pk = $("#mpPeek", root); if (pk) pk.hidden = true; }


      map.on("click", () => { if (focus) clearSel(); });
      /* frame the populated north of the six wilayat (the far south of Al Mudhaibi is open desert) */
      const fitAll = () => map.fitBounds([[22.12, 57.95], [23.12, 59.25]], { animate: false });
      fitAll();
      drawPot(); drawDeals(); drawMarks();
      map.on("zoomend", drawMarks);
      /* the shell may still be animating the page in: re-measure */
      const t1 = setTimeout(() => { map.invalidateSize(); if (!params[0]) fitAll(); }, 420);

      /* can this browser load real map tiles? (blocked inside some frames, or offline) */
      const net = $("#mpNet", root);
      const applyOnline = (ok) => {
        online = ok;
        $$("[data-base]", root).forEach((x) => { if (x.getAttribute("data-base") !== "relief") x.disabled = !ok; });
        const sw = $(".mp-base", root); if (sw) sw.hidden = !ok; /* offline: only the built-in map exists, so no switcher */
        net.hidden = false;
        net.className = "mp-net " + (ok ? "ok" : "off");
        net.textContent = ok ? tr("متصل: خرائط الشوارع والقمر الصناعي متاحة", "Online: street and satellite maps available") : tr("خريطة مدمجة تعمل بدون إنترنت", "Built-in map, works offline");
        setBase(ok ? (p.base === "relief" ? "relief" : p.base) : "relief");
      };
      let probeT = 0, img = null, disposed = false;
      /* inside an embedded frame (such as the Claude viewer) outside images are blocked: use the built-in map without asking */
      let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
      if (online === null && framed) online = false;
      if (online === null) {
        img = new Image(); let done = false;
        const fin = (ok) => { if (done || disposed) return; done = true; clearTimeout(probeT); applyOnline(ok); };
        img.onload = () => fin(true); img.onerror = () => fin(false);
        probeT = setTimeout(() => fin(false), 4500);
        try { img.src = TILES.streets.probe; } catch (e) { fin(false); }
      } else applyOnline(online);

      /* deep links: #/map/deal/<request id> or #/map/fac/<id> */
      let t2 = 0;
      if (params[0] === "deal" && params[1]) {
        t2 = setTimeout(() => {
          const dl = dealLines[params[1]];
          if (dl) { map.invalidateSize(); map.flyToBounds(dl.ln.getBounds().pad(1.2), { maxZoom: 11, duration: U.reduced() ? 0 : 1 }); showInfo(dealInfo(dl.d), true); const mc = $(".mp-mapcard", root); if (mc) mc.scrollIntoView({ block: "center" }); }
        }, 500);
      } else if (params[0] === "fac" && params[1]) t2 = setTimeout(() => select(params[1]), 500);
      else if (params[0] === "route" && M.WIL.some((w) => w.k === params[1]) && M.WIL.some((w) => w.k === params[2])) {
        /* from the advisor: the suggested supplier's area → the buyer's area (generic spots, not real facilities) */
        const a = X.spot("s", params[1]), c = X.spot("d", params[2]), pts = arc(a, c, 0.22);
        Lf.polyline(pts, { pane: "links", color: "#fff", weight: 9, opacity: 0.9, interactive: false }).addTo(map);
        Lf.polyline(pts, { pane: "links", color: "#B8742A", weight: 5, opacity: 1, className: "mp-flow hot", interactive: false }).addTo(map);
        [a, c].forEach((pt, i) => Lf.circleMarker([pt.lat, pt.lon], { pane: "links", radius: i ? 7 : 6, color: "#fff", weight: 2.5, fillColor: i ? "#1E2227" : "#B8742A", fillOpacity: 1, interactive: false }).addTo(map));
        t2 = setTimeout(() => {
          map.invalidateSize(); map.flyToBounds(Lf.latLngBounds(pts).pad(0.9), { maxZoom: 11, duration: U.reduced() ? 0 : 1 });
          showInfo(routeInfo(params[1], params[2]), true);
          const mc = $(".mp-mapcard", root); if (mc) mc.scrollIntoView({ block: "center" });
        }, 500);
      }

      const onClick = (e) => {
        const bb = e.target.closest("[data-base]"); if (bb && !bb.disabled) { setPref("base", bb.getAttribute("data-base")); setBase(bb.getAttribute("data-base")); return; }
        const tg = e.target.closest("[data-tg]");
        if (tg) { const k = tg.getAttribute("data-tg"), v = !prefs()[k]; setPref(k, v); tg.classList.toggle("on", v); tg.setAttribute("aria-pressed", v); drawPot(); drawDeals(); drawMarks(); return; }
        const fb = e.target.closest("[data-fac]"); if (fb) { select(fb.getAttribute("data-fac")); const mc = $(".mp-mapcard", root); if (mc && e.target.closest(".mp-list")) mc.scrollIntoView({ behavior: U.reduced() ? "auto" : "smooth", block: "center" }); return; }
        if (e.target.closest("[data-back]")) clearSel();
        if (e.target.closest("#mpPeek")) info.scrollIntoView({ behavior: U.reduced() ? "auto" : "smooth", block: "start" });
      };
      root.addEventListener("click", onClick);
      const onResize = () => map.invalidateSize();
      window.addEventListener("resize", onResize);
      return () => { disposed = true; if (img) img.onload = img.onerror = null; clearTimeout(t1); clearTimeout(t2); clearTimeout(probeT); root.removeEventListener("click", onClick); window.removeEventListener("resize", onResize); map.remove(); };
    }
  };
})();
