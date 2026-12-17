/* Tadweer — market model for the regulated by-products market (exchange-style, physical commodities only).
   Materials and reference price bands (anchored on real published prices where they exist), simulated monthly
   price index, North Al Sharqiyah road-distance graph and delivered prices, weekly auction lots and sealed bids,
   supply contracts. Everything simulated is deterministic for a given week/month and tagged on screen. */
(function () {
  "use strict";
  const T = TDL, { L, store } = TDL;
  const AU = window.TDAuction;
  const A = TD.assumptions;
  const RATE = A.transport_omr_per_tonne_km, LOADING = A.loading_omr_per_tonne, DISPOSAL = A.landfill_or_dump_cost_omr_per_tonne.base;
  const R2 = (x) => Math.round(x * 100) / 100;

  /* ---------- materials ----------
     code: internal key into the real-data anchors. minLot: smallest auction lot (t). fee: market fee OMR/t per side on
     cleared lots. alt: what the buyer pays today for the alternative (virgin / imported material) delivered — estimate. */
  const MATS = [
    { id: "crusher_dust_fines", code: "CRD-DST", minLot: 25, fee: 0.2, alt: 4.5 },
    { id: "quarry_fines", code: "MRB-FIN", minLot: 25, fee: 0.2, alt: 8 },
    { id: "limestone_fines", code: "LMS-FIN", minLot: 25, fee: 0.2, alt: 4.5 },
    { id: "marble_slurry", code: "MRB-SLR", minLot: 25, fee: 0.2, alt: 3 },
    { id: "marble_block_offcuts", code: "MRB-BLK", minLot: 25, fee: 0.2, alt: 5 },
    { id: "slab_offcuts", code: "SLB-OFC", minLot: 25, fee: 0.2, alt: 30 },
    { id: "overburden", code: "OVB", minLot: 25, fee: 0.2, alt: 1.5 },
    { id: "steel_offcuts", code: "STL-SCR", minLot: 5, fee: 1, alt: 150 },
    { id: "pvc_hdpe_scrap", code: "PLS-SCR", minLot: 5, fee: 1, alt: 300 },
    { id: "sawdust_wood_chips", code: "WOD-SAW", minLot: 5, fee: 0.2, alt: 6 }
  ];
  const byId = {}; MATS.forEach((m) => { m.cat = (TD.matMeta[m.id] || {}).cat || "mineral"; byId[m.id] = m; });
  const mat = (id) => byId[id];
  const PREM = { mineral: { A: 0.08, B: 0, C: -0.12 }, metal: { A: 0.05, B: 0, C: -0.08 }, plastic: { A: 0.10, B: 0, C: -0.15 }, wood: { A: 0.06, B: 0, C: -0.10 } };
  const prem = (id, g) => (PREM[mat(id).cat] || PREM.mineral)[g || "B"] || 0;
  const tickOf = (p) => (p < 5 ? 0.05 : p < 50 ? 0.25 : 1);
  const snap = (p) => { const t = tickOf(Math.abs(p)); return R2(Math.round(p / t) * t); };

  /* ---------- reference bands: real anchors first, indicative fallback ---------- */
  const REAL = window.TD_REAL || null;
  const ANCH = (REAL && REAL.anchors) || {};
  function band(id) {
    const m = mat(id), an = ANCH[m.code];
    const ind = (TD.materials[id] || {}).indicative_price_omr_t || [0, 1];
    if (an) {
      const refs = an.refs || [], a0 = refs.find((r) => r.role === "anchor") || refs[0] || {};
      const note = L(an.note_ar || "", an.note_en || an.note_ar || "");
      if (an.method !== "indicative" && an.lo != null && an.hi > 0)
        return { lo: an.lo, hi: an.hi, mid: (an.lo + an.hi) / 2, real: true, kind: an.method, src: a0.source_url || "", asof: an.as_of || "", conf: an.confidence || an.method, note, refs };
      return { lo: ind[0], hi: ind[1], mid: (ind[0] + ind[1]) / 2, real: false, kind: "indicative", note, refs };
    }
    return { lo: ind[0], hi: ind[1], mid: (ind[0] + ind[1]) / 2, real: false, kind: "indicative", note: "", refs: [] };
  }

  /* ---------- Muscat months & simulated monthly index ---------- */
  const MCT = 4 * 3600e3;
  const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const nowYM = () => { const d = new Date(Date.now() + MCT); return [d.getUTCFullYear(), d.getUTCMonth()]; };
  const monLabel = (y, m, short) => (short ? L(MONTHS_AR[m], MONTHS_EN[m]) + " " + String(y).slice(2) : L(MONTHS_AR[m], MONTHS_EN[m]) + " " + y);
  const N_MONTHS = 24;
  function months() { const [y, m] = nowYM(); const out = []; for (let k = N_MONTHS - 1; k >= 0; k--) { const t = y * 12 + m - k; out.push({ y: Math.floor(t / 12), m: t % 12, key: Math.floor(t / 12) + "-" + String((t % 12) + 1).padStart(2, "0") }); } return out; }
  const _ser = {};
  function series(id) {
    const ms = months(), ck = id + ms[ms.length - 1].key;
    if (_ser[ck]) return _ser[ck];
    const b = band(id), R = T.rng(T.hash("mi:" + id));
    const mid = b.mid || 0.5, floor = b.lo > 0 ? b.lo : mid * 0.4, ceil = b.hi;
    const vol = mid * (mat(id).cat === "mineral" ? 0.05 : 0.04);
    let p = mid * (0.9 + R() * 0.12);
    const out = ms.map((mm, i) => { p = Math.min(ceil, Math.max(floor, p + (mid - p) * 0.22 + (R() - 0.5) * 2 * vol + vol * 0.4 * Math.sin(i / 2.2))); return { key: mm.key, y: mm.y, m: mm.m, v: Math.min(ceil, Math.max(floor, snap(p))) }; });
    return (_ser[ck] = out);
  }
  const refPrice = (id, grade) => snap(series(id)[N_MONTHS - 1].v * (1 + prem(id, grade)));
  const prevPrice = (id) => series(id)[N_MONTHS - 2].v;
  let _w = null;
  function weights() {
    if (_w) return _w;
    const raw = MATS.map((m) => { const sup = T.sources().reduce((a, s) => a + s.wastes.filter((w) => w.material === m.id).reduce((x, w) => x + w.tonnes_month, 0), 0) || 40; return Math.max(1, sup * (band(m.id).mid || 0.5)); });
    const tot = raw.reduce((a, b) => a + b, 0);
    let w = raw.map((x) => x / tot);
    for (let k = 0; k < 5; k++) { const cap = 0.25, ex = w.reduce((a, x) => a + Math.max(0, x - cap), 0); const under = w.filter((x) => x < cap).reduce((a, b) => a + b, 0); w = w.map((x) => (x > cap ? cap : x + (ex * x) / (under || 1))); }
    return (_w = MATS.map((m, k) => ({ id: m.id, w: w[k] })));
  }
  function index() {
    const W = weights(), S = {}; W.forEach((x) => (S[x.id] = series(x.id)));
    const base = {}; W.forEach((x) => (base[x.id] = S[x.id][0].v || 0.01));
    return months().map((mm, i) => ({ key: mm.key, y: mm.y, m: mm.m, v: 100 * W.reduce((a, x) => a + x.w * ((S[x.id][i].v || 0.01) / base[x.id]), 0) }));
  }

  /* ---------- places & road distances (approximate road km between wilayat centres) ---------- */
  const PLACES = {
    MUD: { ar: "المضيبي", en: "Al Mudhaibi", in: 1, x: 330, y: 360 },
    SIN: { ar: "سناو", en: "Sinaw", in: 1, x: 235, y: 455, noteAr: "نيابة تتبع ولاية المضيبي", noteEn: "a niyabah of Al Mudhaibi" },
    IBR: { ar: "إبراء", en: "Ibra", in: 1, x: 585, y: 285 },
    QAB: { ar: "القابل", en: "Al Qabil", in: 1, x: 690, y: 370 },
    BID: { ar: "بدية", en: "Bidiyah", in: 1, x: 790, y: 455 },
    WBK: { ar: "وادي بني خالد", en: "Wadi Bani Khalid", in: 1, x: 880, y: 330 },
    DIM: { ar: "دماء والطائيين", en: "Dima Wa Al Taiyyin", in: 1, x: 655, y: 150 },
    ADM: { ar: "أدم", en: "Adam", in: 0, x: 80, y: 520 },
    NIZ: { ar: "نزوى", en: "Nizwa", in: 0, x: 80, y: 250 },
    MCT: { ar: "مسقط", en: "Muscat", in: 0, x: 470, y: 50 },
    SOH: { ar: "صحار", en: "Sohar", in: 0, x: 160, y: 50 }
  };
  const IN_REGION = ["MUD", "SIN", "IBR", "QAB", "BID", "WBK", "DIM"];
  const OUT_REGION = ["ADM", "NIZ", "MCT", "SOH"];
  const EDGES = [["MUD", "SIN", 30], ["MUD", "IBR", 55], ["IBR", "QAB", 25], ["QAB", "BID", 25], ["BID", "WBK", 55], ["QAB", "WBK", 65], ["IBR", "DIM", 55],
    ["SIN", "ADM", 75], ["ADM", "NIZ", 60], ["MUD", "NIZ", 130], ["IBR", "MCT", 140], ["DIM", "MCT", 130], ["MUD", "MCT", 190], ["MCT", "SOH", 230]];
  const LOCAL_KM = 15; // haul inside the same wilayat
  const _dist = {};
  function km(a, b) {
    if (a === b) return LOCAL_KM;
    const k = a < b ? a + b : b + a;
    if (_dist[k] != null) return _dist[k];
    const d = {}; Object.keys(PLACES).forEach((p) => (d[p] = Infinity)); d[a] = 0;
    const seen = new Set();
    while (seen.size < Object.keys(PLACES).length) {
      let u = null; Object.keys(d).forEach((p) => { if (!seen.has(p) && (u == null || d[p] < d[u])) u = p; });
      if (u == null || d[u] === Infinity) break; seen.add(u);
      EDGES.forEach(([x, y, w]) => { const v = x === u ? y : y === u ? x : null; if (v && d[u] + w < d[v]) d[v] = d[u] + w; });
    }
    return (_dist[k] = d[b]);
  }
  const placeName = (p) => L(PLACES[p].ar, PLACES[p].en);
  const WIL2P = { "المضيبي": "MUD", "المضيبي (المدينة الصناعية)": "MUD", "سمد الشأن": "MUD", "سناو": "SIN", "إبراء": "IBR", "القابل": "QAB", "بدية": "BID", "وادي بني خالد": "WBK", "دماء والطائيين": "DIM", "أدم": "ADM", "نزوى": "NIZ", "مسقط": "MCT", "صحار": "SOH" };
  const placeOf = (wil) => WIL2P[wil] || WIL2P[String(wil || "").replace(/\s*\(.*\)/, "")] || "MUD";

  /* delivered price at a destination and whether the deal still makes sense
     ok       delivered ≤ buyer's alternative price
     marginal works only if the seller cuts the price (it still beats paying the dump)
     far      even a free material plus the seller's avoided disposal cost can't cover the freight */
  function delivered(id, from, to, exSite) {
    const m = mat(id), d = km(from, to);
    const p = exSite != null ? exSite : refPrice(id);
    const freight = d * RATE + LOADING, del = p + freight;
    const disp = m.cat === "mineral" ? DISPOSAL : 0;
    const verdict = del <= m.alt ? "ok" : freight <= m.alt + disp ? "marginal" : "far";
    return { km: d, exSite: p, transport: d * RATE, loading: LOADING, freight, delivered: del, alt: m.alt, disposal: disp, verdict,
      okKm: Math.max(0, (m.alt - p - LOADING) / RATE), maxKm: Math.max(0, (m.alt + disp - LOADING) / RATE) };
  }

  /* ---------- members (coded) ---------- */
  const code = (p, n) => p + "-" + String(n).padStart(3, "0");
  const siteCode = (s) => { if (!s) return "—"; if (s.user) return "M-" + String(T.hash(s.id) % 900 + 100); const n = +s.id.slice(1); return s.role === "source" ? code("S", 10 + n) : code("B", 20 + n); };
  const BIDDERS = (function () {
    const out = TD.sites.filter((s) => s.role === "buyer").map((s) => ({ code: siteCode(s), place: placeOf(s.wilayat), site: s }));
    const extra = ["MUD", "MUD", "SIN", "IBR", "IBR", "QAB", "BID", "MUD", "DIM", "WBK", "SIN", "MUD", "ADM", "MCT"];
    extra.forEach((p, i) => out.push({ code: code("B", 31 + i), place: p }));
    return out;
  })();
  function biddersFor(id) {
    const own = BIDDERS.filter((b) => b.site && (b.site.needs || []).some((n) => n.material === id || (TD.compat[id] || {})[n.material]));
    return own.concat(BIDDERS.filter((b) => !b.site));
  }

  /* ---------- weekly auction ---------- */
  const SKEYS = { bids: "td_bids", lots: "td_lots", run: "td_run", offers: "td_offers", reqs: "td_reqs" };
  const session = () => AU.sessionState(Date.now());
  const lotNo = (key, k) => "L-" + key.slice(5).replace("-", "") + "-" + String(k).padStart(2, "0");
  const _lots = {};
  function seededLots(key) {
    if (_lots[key]) return _lots[key];
    const R = T.rng(T.hash("lots:" + key));
    const out = [];
    let k = 0;
    TD.sites.filter((s) => s.role === "source").forEach((s) => s.wastes.forEach((w) => {
      const m = mat(w.material); if (!m) return;
      const share = 0.12 + R() * 0.18;
      const step = m.minLot >= 25 ? 25 : 5;
      const t = Math.min(Math.max(m.minLot, Math.round((w.tonnes_month * share) / step) * step), m.minLot >= 25 ? 600 : 60);
      const g = w.caco3_pct != null ? T.grade({ material: w.material, caco3: w.caco3_pct, moisture: w.moisture_pct != null ? w.moisture_pct : 5, particle: (window.TDdef && TDdef.DEF_PARTICLE[w.material]) || 75 }).g : ["B", "B", "A", "C"][(R() * 4) | 0];
      const ref = refPrice(w.material, g);
      out.push({ id: lotNo(key, ++k), key, mat: w.material, grade: g, tonnes: t, place: placeOf(s.wilayat), seller: siteCode(s), siteId: s.id, site: s,
        reserve: snap(Math.max(tickOf(ref), ref * (0.8 + R() * 0.12))), ref });
    }));
    return (_lots[key] = out);
  }
  function userLots(key) { return store.get(SKEYS.lots, []).filter((l) => l.key === key).map((l) => Object.assign({ user: true, ref: refPrice(l.mat, l.grade) }, l)); }
  function lots(key) { key = key || session().key; return userLots(key).concat(seededLots(key)); }
  function simBids(lot) {
    const R = T.rng(T.hash("bids:" + lot.id + lot.key + (lot.user ? lot.reserve : "")));
    const n = 1 + ((R() * 4) | 0), out = [];
    const ses = AU.sessionState(Date.parse(lot.key + "T00:00:00Z") - 3 * 864e5);
    // nearer buyers are more likely to bid (freight decides who can use the material)
    let pool = biddersFor(lot.mat).map((b) => ({ b, d: km(lot.place, b.place) })).map((x) => Object.assign(x, { w: 1 / (1 + x.d / 35) }));
    for (let i = 0; i < n && pool.length; i++) {
      let r = R() * pool.reduce((a, x) => a + x.w, 0), k = 0;
      while (k < pool.length - 1 && (r -= pool[k].w) > 0) k++;
      const { b, d } = pool[k]; pool = pool.filter((_, j) => j !== k);
      const price = snap(lot.ref * (0.88 + R() * 0.26) - Math.max(0, d - LOCAL_KM) * RATE * 0.25);
      if (price <= 0) continue;
      out.push({ id: lot.id + ":" + b.code, lot: lot.id, price, ts: ses.opensAt + R() * 70 * 3600e3, bidder: b.code, place: b.place, sim: true });
    }
    return out;
  }
  function myBids(key) { key = key || session().key; return store.get(SKEYS.bids, []).filter((b) => b.key === key); }
  function allBids(key) { return lots(key).flatMap(simBids).concat(myBids(key)); }
  function placeBid(o) {
    const lot = lots().find((l) => l.id === o.lot);
    if (!lot) return { error: L("اللوت غير موجود.", "Lot not found.") };
    const price = parseFloat(o.price);
    if (!(price > 0) || price > 10000) return { error: L("أدخل سعراً صحيحاً بالريال للطن.", "Enter a valid price in OMR per tonne.") };
    const key = session().key;
    const all = store.get(SKEYS.bids, []).filter((b) => !(b.key === key && b.lot === lot.id));
    const bid = { id: "MY-" + lot.id, key, lot: lot.id, price: snap(price), ts: Date.now(), bidder: "YOU", me: true, place: o.place || "MUD", name: String(o.name || "").slice(0, 60) };
    all.push(bid); store.set(SKEYS.bids, all);
    return { bid, lot };
  }
  function cancelBid(lotId) { const key = session().key; store.set(SKEYS.bids, store.get(SKEYS.bids, []).filter((b) => !(b.key === key && b.lot === lotId))); }
  function addLot(o) {
    const m = mat(o.mat); if (!m) return { error: L("اختر المادة.", "Choose a material.") };
    const t = parseFloat(o.tonnes), r = parseFloat(o.reserve);
    if (!(t >= m.minLot)) return { error: L(`الحد الأدنى للوت ${m.minLot} طناً.`, `Minimum lot is ${m.minLot} t.`) };
    if (t > 5000) return { error: L("الكمية كبيرة جداً للوت واحد.", "Too large for one lot.") };
    if (!(r > 0)) return { error: L("أدخل الحد الأدنى للسعر.", "Enter a reserve price.") };
    const key = session().key;
    const all = store.get(SKEYS.lots, []);
    const n = all.filter((l) => l.key === key).length + 1;
    const lot = { id: lotNo(key, 50 + n), key, mat: o.mat, grade: ["A", "B", "C"].includes(o.grade) ? o.grade : "B", tonnes: Math.round(t), place: PLACES[o.place] ? o.place : "MUD",
      pickup: String(o.pickup || "").slice(0, 80), seller: "YOU", reserve: snap(r), ts: Date.now() };
    all.push(lot); store.set(SKEYS.lots, all);
    return { lot };
  }
  const feePerT = (id) => mat(id).fee;
  function clear(key) { key = key || session().key; const ls = lots(key); return Object.assign(AU.clearSession(ls, allBids(key), { feePerT: (l) => feePerT(l.mat) }), { lots: ls }); }
  const hasRun = (key) => (store.get(SKEYS.run, {}) || {})[key || session().key] || null;
  function runNow() { const key = session().key, r = store.get(SKEYS.run, {}) || {}; r[key] = Date.now(); store.set(SKEYS.run, r); return clear(key); }
  function newRound() {
    const key = session().key, r = store.get(SKEYS.run, {}) || {}; delete r[key]; store.set(SKEYS.run, r);
    store.set(SKEYS.bids, store.get(SKEYS.bids, []).filter((b) => b.key !== key));
  }

  /* ---------- supply contracts (6 / 12 months) ---------- */
  const SEED_OFFERS = [
    { id: "C-101", siteId: "S3", mat: "crusher_dust_fines", grade: "B", tpm: 1000, months: 12, kind: "index", adj: -5 },
    { id: "C-102", siteId: "S1", mat: "quarry_fines", grade: "A", tpm: 150, months: 6, kind: "fixed" },
    { id: "C-103", siteId: "S4", mat: "limestone_fines", grade: "B", tpm: 400, months: 12, kind: "fixed" },
    { id: "C-104", siteId: "S2", mat: "marble_slurry", grade: "B", tpm: 250, months: 6, kind: "fixed" },
    { id: "C-105", siteId: "S5", mat: "steel_offcuts", grade: "A", tpm: 30, months: 12, kind: "index", adj: 0 },
    { id: "C-106", siteId: "S7", mat: "sawdust_wood_chips", grade: "B", tpm: 10, months: 6, kind: "fixed" }
  ];
  function offers() {
    const seeded = SEED_OFFERS.map((o) => { const s = T.site(o.siteId); return Object.assign({ seller: siteCode(s), place: placeOf(s.wilayat), site: s, price: o.kind === "fixed" ? snap(refPrice(o.mat, o.grade) * 0.97) : null }, o); });
    return store.get(SKEYS.offers, []).map((o) => Object.assign({ user: true }, o)).concat(seeded);
  }
  function addOffer(o) {
    const m = mat(o.mat); if (!m) return { error: L("اختر المادة.", "Choose a material.") };
    const tpm = parseFloat(o.tpm); if (!(tpm >= m.minLot)) return { error: L(`الكمية الشهرية لا تقل عن ${m.minLot} طناً.`, `Monthly volume must be at least ${m.minLot} t.`) };
    const months = +o.months === 12 ? 12 : 6, kind = o.kind === "index" ? "index" : "fixed";
    const price = parseFloat(o.price), adj = parseFloat(o.adj) || 0;
    if (kind === "fixed" && !(price > 0)) return { error: L("أدخل السعر الثابت.", "Enter the fixed price.") };
    if (kind === "index" && Math.abs(adj) > 50) return { error: L("الفرق عن المؤشر بين −50% و+50%.", "Index adjustment must be within ±50%.") };
    const all = store.get(SKEYS.offers, []);
    const rec = { id: "C-" + (201 + all.length), mat: o.mat, grade: ["A", "B", "C"].includes(o.grade) ? o.grade : "B", tpm: Math.round(tpm), months, kind, price: kind === "fixed" ? snap(price) : null, adj: kind === "index" ? adj : 0,
      place: PLACES[o.place] ? o.place : "MUD", seller: "YOU", ts: Date.now() };
    all.unshift(rec); store.set(SKEYS.offers, all);
    return { offer: rec };
  }
  const requests = () => store.get(SKEYS.reqs, []);
  function requestOffer(o) {
    const of = offers().find((x) => x.id === o.offer); if (!of) return { error: L("العرض غير موجود.", "Offer not found.") };
    const tpm = parseFloat(o.tpm); if (!(tpm > 0) || tpm > of.tpm) return { error: L(`الكمية بين 1 و${of.tpm} طن/شهر.`, `Volume between 1 and ${of.tpm} t/month.`) };
    const all = requests().filter((r) => r.offer !== of.id);
    const rec = { offer: of.id, tpm: Math.round(tpm), place: PLACES[o.place] ? o.place : "MUD", name: String(o.name || "").slice(0, 60), ts: Date.now() };
    all.unshift(rec); store.set(SKEYS.reqs, all);
    return { req: rec, offer: of };
  }
  const contractPrice = (o) => (o.kind === "fixed" ? o.price : snap(refPrice(o.mat, o.grade) * (1 + (o.adj || 0) / 100)));

  function reset() { Object.values(SKEYS).forEach((k) => store.del(k)); }

  window.TDM = {
    MATS, mat, band, prem, snap, tickOf, REAL, RATE, LOADING, DISPOSAL, LOCAL_KM,
    months, monLabel, series, refPrice, prevPrice, index, weights,
    PLACES, IN_REGION, OUT_REGION, EDGES, km, placeName, placeOf, delivered,
    siteCode, session, lots, simBids, myBids, allBids, placeBid, cancelBid, addLot, clear, hasRun, runNow, newRound, feePerT,
    offers, addOffer, requests, requestOffer, contractPrice, reset
  };
})();
