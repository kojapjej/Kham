/* خام — data model for the three new pages: السوق العكسي (reverse market), خريطة الترابط الصناعي (map), لوحة مؤشرات المحافظة (dashboard).
   Plain data + helpers, no DOM.
   - Facilities on the map (KHAM_GEO.fac) are REAL names and locations from public sources (Google Maps, OpenStreetMap), shown as
     «منشأة مرصودة» (observed). None of them has joined the platform; no request, quantity, price or deal is attributed to them.
   - Requests, offers, deals and dashboard numbers are demo data (tagged «نموذجي» / «بيانات افتراضية»). */
(function () {
  "use strict";
  const { L, store } = TDL;
  const M = TDM;
  const G = window.KHAM_GEO || { fac: [] };

  /* ---------- materials that move between facilities (user's table) ---------- */
  const RMATS = [
    { k: "lime_powder", tex: "powder", ar: "بودرة الحجر الجيري", en: "Limestone powder", est: 6 },
    { k: "marble_powder", tex: "powder", ar: "بودرة الرخام", en: "Marble powder", est: 7 },
    { k: "crusher_fines", tex: "dust", ar: "نواتج التكسير", en: "Crusher fines", est: 1.2 },
    { k: "stone_pieces", tex: "slab", ar: "قطع حجرية", en: "Stone offcuts", est: 9 },
    { k: "spare_stones", tex: "soil", ar: "أحجار متبقية", en: "Leftover stones", est: 2.5 }
  ];
  const rmat = (k) => RMATS.find((m) => m.k === k) || RMATS[0];
  const rmatName = (k) => L(rmat(k).ar, rmat(k).en);

  /* ---------- facility kinds ---------- */
  const KINDS = {
    quarry: { side: "s", ar: "محجر", en: "Quarry", offers: ["spare_stones", "lime_powder"] },
    crusher: { side: "s", ar: "كسارة", en: "Crusher", offers: ["crusher_fines", "lime_powder"] },
    marble: { side: "s", ar: "رخام وجرانيت", en: "Marble & granite", offers: ["marble_powder", "stone_pieces"] },
    stone: { side: "s", ar: "مصنع أحجار", en: "Stone factory", offers: ["stone_pieces", "marble_powder"] },
    block: { side: "d", ar: "مصنع طابوق/بلوك", en: "Block factory", needs: ["crusher_fines", "lime_powder"] },
    interlock: { side: "d", ar: "مصنع إنترلوك", en: "Interlock factory", needs: ["marble_powder", "lime_powder"] },
    readymix: { side: "d", ar: "خرسانة جاهزة", en: "Ready-mix", needs: ["crusher_fines"] },
    decor: { side: "d", ar: "ديكور وحجر طبيعي", en: "Decor & stone", needs: ["stone_pieces"] },
    garden: { side: "d", ar: "مشتل/تنسيق حدائق", en: "Nursery/landscaping", needs: ["spare_stones"] },
    hardware: { side: "d", ar: "مواد بناء", en: "Building materials", needs: ["stone_pieces", "spare_stones"] },
    industrial: { side: "z", ar: "منطقة صناعية", en: "Industrial area" }
  };
  const kind = (k) => KINDS[k] || KINDS.industrial;
  const kindName = (k) => L(kind(k).ar, kind(k).en);

  /* the four flows the user named: producer → material → likely beneficiary (subject to specs and testing) */
  const FLOWS = [
    { from: ["marble"], mat: "marble_powder", to: ["interlock", "block"], ar: ["محجر رخام", "مصنع إنترلوك"], en: ["Marble quarry", "Interlock factory"] },
    { from: ["crusher"], mat: "crusher_fines", to: ["block", "readymix"], ar: ["كسارة", "مصنع بلوك"], en: ["Crusher", "Block factory"] },
    { from: ["stone"], mat: "stone_pieces", to: ["decor", "hardware"], ar: ["مصنع أحجار", "ورشة ديكور"], en: ["Stone factory", "Decor workshop"] },
    { from: ["quarry"], mat: "spare_stones", to: ["garden", "hardware"], ar: ["محجر", "مشاريع تنسيق الحدائق"], en: ["Quarry", "Landscaping projects"] }
  ];

  /* straight-line km */
  function dist(a, b) {
    const R = 6371, r = Math.PI / 180;
    const dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* potential links: each producer → its nearest likely beneficiary for each flow it belongs to */
  function potentialLinks() {
    const out = [];
    G.fac.forEach((f) => {
      FLOWS.filter((fl) => fl.from.includes(f.k)).forEach((fl) => {
        let best = null, bd = Infinity;
        G.fac.forEach((g) => { if (g.id !== f.id && fl.to.includes(g.k)) { const d = dist(f, g); if (d < bd) { bd = d; best = g; } } });
        if (best) out.push({ a: f.id, b: best.id, mat: fl.mat, km: bd });
      });
    });
    return out;
  }
  const fac = (id) => G.fac.find((f) => f.id === id);

  /* generic (unnamed) demo actors sit in each wilayat's industrial / quarry area */
  const SPOT = {
    s: { IBR: [22.6056, 58.5825], MUD: [22.5105, 58.0465], QAB: [22.7262, 58.6494], BID: [22.4684, 58.8800], WBK: [22.7579, 58.9395], DIM: [22.9500, 58.6600] },
    d: { IBR: [22.7128, 58.5521], MUD: [22.5812, 58.1215], QAB: [22.5998, 58.6842], BID: [22.4517, 58.8147], WBK: [22.6340, 59.0170], DIM: [22.9900, 58.7000] }
  };
  const spot = (side, w) => { const p = SPOT[side][w] || SPOT[side].IBR; return { lat: p[0], lon: p[1] }; };

  /* ---------- reverse market: buyers post a need first, suppliers send offers ---------- */
  const SUPPLY = [
    { k: "once", ar: "مرة واحدة", en: "One-off" },
    { k: "monthly", ar: "شهري", en: "Monthly" },
    { k: "quarterly", ar: "كل 3 أشهر", en: "Quarterly" }
  ];
  const supplyName = (k) => { const s = SUPPLY.find((x) => x.k === k) || SUPPLY[0]; return L(s.ar, s.en); };

  const DAY = 86400000;
  const DEMO_REQS = [
    { id: "q1", buyerAr: "مصنع إنترلوك", buyerEn: "Interlock factory", wil: "IBR", mat: "lime_powder", t: 20, supply: "monthly", qualAr: "حسب المواصفات المطلوبة: ناعمة، بلا طين أو شوائب", qualEn: "As specified: fine, no clay or impurities", days: 9, posted: 2,
      offers: [
        { id: "o1", supAr: "كسارة", supEn: "Crusher", wil: "IBR", price: 5.5, t: 20, days: 5 },
        { id: "o2", supAr: "كسارة", supEn: "Crusher", wil: "MUD", price: 4.8, t: 20, days: 7 },
        { id: "o3", supAr: "محجر", supEn: "Quarry", wil: "WBK", price: 4.2, t: 12, days: 10 }
      ] },
    { id: "q2", buyerAr: "مصنع بلوك", buyerEn: "Block factory", wil: "MUD", mat: "crusher_fines", t: 60, supply: "monthly", qualAr: "مقاس 0–5 مم، رطوبة قليلة", qualEn: "0–5 mm, low moisture", days: 12, posted: 1,
      offers: [
        { id: "o4", supAr: "كسارة", supEn: "Crusher", wil: "MUD", price: 1.1, t: 60, days: 3 },
        { id: "o5", supAr: "كسارة", supEn: "Crusher", wil: "IBR", price: 0.9, t: 40, days: 6 }
      ] },
    { id: "q3", buyerAr: "ورشة ديكور", buyerEn: "Decor workshop", wil: "BID", mat: "stone_pieces", t: 8, supply: "once", qualAr: "قطع رخام أو جرانيت بسماكة 2–3 سم", qualEn: "Marble or granite pieces, 2–3 cm thick", days: 6, posted: 3,
      offers: [
        { id: "o6", supAr: "مصنع أحجار", supEn: "Stone factory", wil: "IBR", price: 8, t: 8, days: 4 }
      ] },
    { id: "q4", buyerAr: "مشروع تنسيق حدائق", buyerEn: "Landscaping project", wil: "QAB", mat: "spare_stones", t: 35, supply: "quarterly", qualAr: "أحجار 10–30 سم، ألوان متقاربة", qualEn: "10–30 cm stones, similar colours", days: 15, posted: 1,
      offers: [
        { id: "o7", supAr: "محجر", supEn: "Quarry", wil: "WBK", price: 2.2, t: 35, days: 8 },
        { id: "o8", supAr: "محجر", supEn: "Quarry", wil: "IBR", price: 2.6, t: 35, days: 5 }
      ] },
    { id: "q5", buyerAr: "مصنع دهانات ومعاجين", buyerEn: "Paint & putty plant", wil: "MUD", mat: "marble_powder", t: 15, supply: "monthly", qualAr: "كربونات كالسيوم 95% أو أكثر، تُفحص عيّنة أولاً", qualEn: "CaCO₃ ≥ 95%, sample tested first", days: 20, posted: 0, offers: [] },
    { id: "q6", buyerAr: "مصنع خرسانة جاهزة", buyerEn: "Ready-mix plant", wil: "IBR", mat: "crusher_fines", t: 120, supply: "monthly", qualAr: "حسب مواصفات الخلطة", qualEn: "Per mix design", days: 0, posted: 6, chosen: "o9",
      offers: [
        { id: "o9", supAr: "كسارة", supEn: "Crusher", wil: "IBR", price: 1.0, t: 120, days: 2 },
        { id: "o10", supAr: "كسارة", supEn: "Crusher", wil: "QAB", price: 1.15, t: 80, days: 4 }
      ] }
  ].map((q) => Object.assign({ demo: true }, q));

  /* state in this browser: added requests, added offers, chosen offers */
  const S0 = () => ({ reqs: [], offers: {}, chosen: {} });
  const st = () => Object.assign(S0(), store.get("td_rx", S0()));
  const save = (s) => store.set("td_rx", s);

  function requests() {
    const s = st();
    return s.reqs.concat(DEMO_REQS).map((q) => {
      const offers = (q.offers || []).concat(s.offers[q.id] || []);
      const chosen = s.chosen[q.id] || q.chosen || null;
      return Object.assign({}, q, { offers, chosen, status: chosen ? "chosen" : "open" });
    });
  }
  const request = (id) => requests().find((q) => q.id === id);

  function addRequest(q) {
    const s = st();
    const id = "u" + Date.now().toString(36);
    s.reqs.unshift(Object.assign({ id, demo: false, mine: true, posted: 0, offers: [] }, q));
    save(s); return id;
  }
  function addOffer(qid, o) {
    const s = st();
    (s.offers[qid] = s.offers[qid] || []).push(Object.assign({ id: "uo" + Date.now().toString(36), mine: true }, o));
    save(s);
  }
  function choose(qid, oid) { const s = st(); s.chosen[qid] = oid; save(s); }

  /* delivered cost of an offer to the buyer's wilayat: material + transport + operator commission (same rule as the market) */
  function offerCost(q, o) {
    const d = M.km(o.wil, q.wil);
    const t = Math.min(o.t, q.t);
    const material = o.price * t;
    const dl = M.delivery(d, t);
    const commission = (material + dl.cost) * M.COMMISSION;
    const total = material + dl.cost + commission;
    return { km: d, t, material, transport: dl.cost, commission, total, perT: t ? total / t : 0 };
  }

  /* deals = chosen offers. Pre-chosen demo ones are already inside the dashboard base numbers; live ones add to it. */
  function deals() {
    const s = st();
    return requests().filter((q) => q.chosen).map((q) => {
      const o = q.offers.find((x) => x.id === q.chosen);
      if (!o) return null;
      const c = offerCost(q, o);
      return { id: q.id + ":" + o.id, q, o, live: !!s.chosen[q.id], from: spot("s", o.wil), to: spot("d", q.wil), mat: q.mat, t: c.t, value: c.total, km: c.km };
    }).filter(Boolean);
  }

  /* demo deals already done on the platform (drawn on the map as examples, counted in the base numbers) */
  const DEMO_DEALS = [
    { id: "d1", from: "MUD", to: "IBR", mat: "marble_powder", t: 40 },
    { id: "d2", from: "IBR", to: "QAB", mat: "crusher_fines", t: 90 },
    { id: "d3", from: "IBR", to: "BID", mat: "stone_pieces", t: 12 },
    { id: "d4", from: "WBK", to: "QAB", mat: "spare_stones", t: 30 },
    { id: "d5", from: "DIM", to: "IBR", mat: "lime_powder", t: 25 }
  ].map((d) => Object.assign({ demo: true, a: spot("s", d.from), b: spot("d", d.to) }, d));

  /* ---------- governorate dashboard (all demo numbers, from the user's brief) ---------- */
  const KPI = [
    { k: "factories", ar: "المصانع المشاركة", en: "Participating factories", v: 35, unitAr: "مصنعاً", unitEn: "factories", ic: "factory" },
    { k: "quarries", ar: "المحاجر والكسارات", en: "Quarries & crushers", v: 12, unitAr: "منشأة", unitEn: "sites", ic: "warn" },
    { k: "available", ar: "المواد المتاحة", en: "Material available", v: 2500, unitAr: "طن", unitEn: "t", ic: "bag" },
    { k: "reused", ar: "المواد المعاد استخدامها", en: "Material reused", v: 800, unitAr: "طن", unitEn: "t", ic: "leaf" },
    { k: "value", ar: "القيمة الاقتصادية المحققة", en: "Economic value created", v: 12000, unitAr: "ر.ع", unitEn: "OMR", ic: "coin" },
    { k: "transport", ar: "عمليات النقل المشترك", en: "Shared transport runs", v: 35, unitAr: "عملية", unitEn: "runs", ic: "truck" },
    { k: "requests", ar: "طلبات الشراء", en: "Purchase requests", v: 18, unitAr: "طلباً", unitEn: "requests", ic: "send" }
  ];
  /* how the governorate totals split over the six wilayat (demo weights, Sinaw counted with Al Mudhaibi) */
  const WEIGHT = { MUD: 0.3, IBR: 0.27, BID: 0.14, QAB: 0.12, DIM: 0.1, WBK: 0.07 };
  const QWEIGHT = { MUD: 0.34, IBR: 0.25, WBK: 0.17, DIM: 0.12, QAB: 0.08, BID: 0.04 };
  function split(total, w) { // largest remainder, sums exactly to total
    const keys = Object.keys(w), raw = keys.map((k) => total * w[k]), fl = raw.map(Math.floor);
    let left = total - fl.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left--; } });
    const o = {}; keys.forEach((k, i) => (o[k] = fl[i])); return o;
  }
  const BASE = {};
  KPI.forEach((x) => (BASE[x.k] = split(x.v, x.k === "quarries" ? QWEIGHT : WEIGHT)));

  /* numbers for one wilayat ("" = all), plus what was added live in this browser */
  function kpis(w) {
    const sum = (o) => (w ? o[w] || 0 : Object.values(o).reduce((a, b) => a + b, 0));
    const live = deals().filter((d) => d.live && (!w || d.q.wil === w)); // each deal counts once, at the buyer
    const mineReqs = st().reqs.filter((q) => !w || q.wil === w).length;
    const add = { reused: 0, value: 0, transport: 0, requests: mineReqs };
    live.forEach((d) => { add.reused += d.t; add.value += Math.round(d.value); add.transport += Math.max(1, Math.ceil(d.t / M.TRUCK_T)); });
    const out = {};
    KPI.forEach((x) => { out[x.k] = { base: sum(BASE[x.k]), add: add[x.k] || 0 }; out[x.k].v = out[x.k].base + out[x.k].add; });
    return out;
  }
  /* share of available tonnage by material (demo) */
  const MIX = [["marble_powder", 0.34], ["crusher_fines", 0.31], ["lime_powder", 0.13], ["stone_pieces", 0.12], ["spare_stones", 0.1]];

  /* observed (real) facilities by wilayat and side — counted from the map data */
  function observed(w) {
    const fs = G.fac.filter((f) => !w || f.w === w);
    return { all: fs.length, s: fs.filter((f) => kind(f.k).side === "s").length, d: fs.filter((f) => kind(f.k).side === "d").length, z: fs.filter((f) => kind(f.k).side === "z").length };
  }

  /* reset: the shell's «مسح بيانات العرض» also clears these */
  const _reset = store.reset;
  store.reset = function () { _reset.call(store); store.del("td_rx"); store.del("td_map"); store.del("td_kw"); };

  window.TDX = { RMATS, rmat, rmatName, KINDS, kind, kindName, FLOWS, dist, potentialLinks, fac, spot, SUPPLY, supplyName, DAY,
    requests, request, addRequest, addOffer, choose, offerCost, deals, DEMO_DEALS, KPI, WEIGHT, kpis, MIX, observed };
})();
