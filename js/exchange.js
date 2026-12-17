/* Tadweer Industrial By-products Exchange — market model on top of the matching engine.
   Instruments, reference price bands (anchored on real sourced prices when available), simulated history,
   anonymised order books, trading session clock (Muscat), index, fees, delivered-cost math, user orders. */
(function () {
  "use strict";
  const T = TDL, { L, nf, esc, store } = TDL;
  const E = TDXE;
  const A = TD.assumptions;
  const R2 = (x) => Math.round(x * 100) / 100;

  /* ---------- extra locations used by anonymised members ---------- */
  Object.assign(T.wilCenters, { "أدم": [22.38, 57.52], "صحار": [24.36, 56.74], "نزوى": [22.93, 57.53], "صور": [22.57, 59.53] });
  Object.assign(TD.wilayatEn, { "نزوى": "Nizwa", "صور": "Sur" });
  const LOCAL_WILS = ["المضيبي", "سناو", "إبراء", "القابل", "بدية", "سمد الشأن", "المضيبي (المدينة الصناعية)"];

  /* ---------- instruments ---------- */
  const PREM = { mineral: { A: 0.08, B: 0, C: -0.12 }, metal: { A: 0.05, B: 0, C: -0.08 }, plastic: { A: 0.10, B: 0, C: -0.15 }, wood: { A: 0.06, B: 0, C: -0.10 } };
  const INSTR = [
    { sym: "MRB-SLR", mat: "marble_slurry", lot: 25, tick: 0.01, fee: { k: "t", v: 0.10 }, vol: 0.035 },
    { sym: "MRB-FIN", mat: "quarry_fines", lot: 25, tick: 0.05, fee: { k: "t", v: 0.20 }, vol: 0.022 },
    { sym: "MRB-BLK", mat: "marble_block_offcuts", lot: 25, tick: 0.05, fee: { k: "t", v: 0.20 }, vol: 0.025 },
    { sym: "SLB-OFC", mat: "slab_offcuts", lot: 10, tick: 0.05, fee: { k: "t", v: 0.30 }, vol: 0.02 },
    { sym: "CRD-DST", mat: "crusher_dust_fines", lot: 25, tick: 0.05, fee: { k: "t", v: 0.15 }, vol: 0.018 },
    { sym: "LMS-FIN", mat: "limestone_fines", lot: 25, tick: 0.05, fee: { k: "t", v: 0.15 }, vol: 0.02 },
    { sym: "OVB", mat: "overburden", lot: 50, tick: 0.01, fee: { k: "t", v: 0.05 }, vol: 0.03 },
    { sym: "STL-SCR", mat: "steel_offcuts", lot: 5, tick: 0.5, fee: { k: "pct", v: 0.75 }, vol: 0.012 },
    { sym: "PLS-SCR", mat: "pvc_hdpe_scrap", lot: 2, tick: 0.5, fee: { k: "pct", v: 1.0 }, vol: 0.015 },
    { sym: "WOD-SAW", mat: "sawdust_wood_chips", lot: 5, tick: 0.05, fee: { k: "t", v: 0.15 }, vol: 0.03 }
  ];
  INSTR.forEach((i) => { i.cat = (TD.matMeta[i.mat] || {}).cat || "mineral"; i.prem = PREM[i.cat]; });
  const bySym = {}; INSTR.forEach((i) => (bySym[i.sym] = i));
  const instr = (s) => bySym[s];
  const symOf = (mat) => (INSTR.find((i) => i.mat === mat) || {}).sym;

  /* ---------- reference bands: real price_index first, indicative fallback ---------- */
  const KEYS = [
    ["marble_slurry", /slurr|sludge|طين|حمأة|cake/i], ["quarry_fines", /marble (powder|dust|fines)|calcium carbonate|caco3|بودرة|مسحوق الرخام|ناعم المحاجر/i],
    ["slab_offcuts", /slab|ألواح|قصاصات/i], ["marble_block_offcuts", /block|offcut|كتل|بقايا الرخام|rubble|marble waste|مخلفات الرخام/i],
    ["crusher_dust_fines", /crusher|quarry dust|m-?sand|manufactured sand|stone dust|غبار|كسارات|رمل مصنع/i], ["limestone_fines", /limestone|lime|جير|جيري/i],
    ["overburden", /overburden|fill|topsoil|ردم|تربة/i], ["steel_offcuts", /steel|iron|ferrous|hms|حديد|خردة الحديد/i],
    ["pvc_hdpe_scrap", /hdpe|pvc|plastic|بلاستيك|polyethylene/i], ["sawdust_wood_chips", /saw ?dust|wood|نشارة|خشب|biomass/i]
  ];
  function matFor(entry) {
    const direct = entry.material_id || entry.id || entry.key;
    if (direct && TD.materials[direct]) return direct;
    const s = [entry.material, entry.material_ar, entry.material_en, entry.label, entry.label_ar, entry.label_en, direct].filter(Boolean).join(" ");
    for (const [m, re] of KEYS) if (re.test(s)) return m;
    return null;
  }
  const REAL = window.TD_REAL || null;
  const realBands = {};
  if (REAL && Array.isArray(REAL.price_index) && !REAL.anchors) REAL.price_index.forEach((p) => {
    const m = matFor(p); const lo = +p.price_low, hi = +p.price_high;
    if (!m || isNaN(lo) || isNaN(hi) || hi <= 0) return;
    if (!realBands[m]) realBands[m] = Object.assign({}, p, { lo: Math.min(lo, hi), hi: Math.max(lo, hi) });
  });
  const ANCH = (REAL && REAL.anchors) || {};
  function band(sym) {
    const i = instr(sym), an = ANCH[sym];
    if (an) {
      const refs = an.refs || [], a0 = refs.find((r) => r.role === "anchor") || refs[0] || {};
      const note = L(an.note_ar || "", an.note_en || an.note_ar || "");
      if (an.method !== "indicative" && an.lo != null && an.hi > 0)
        return { lo: an.lo, hi: an.hi, mid: (an.lo + an.hi) / 2, real: true, kind: an.method, src: a0.source_url || "", srcName: "", asof: an.as_of || "", conf: an.confidence || an.method, note, refs };
      const p = (TD.materials[i.mat] || {}).indicative_price_omr_t || [0, 1];
      return { lo: p[0], hi: p[1], mid: (p[0] + p[1]) / 2, real: false, kind: "indicative", note, refs };
    }
    const rb = realBands[i.mat];
    if (rb) return { lo: rb.lo, hi: rb.hi, mid: (rb.lo + rb.hi) / 2, real: true, kind: "real", src: rb.source_url || rb.url || "", srcName: rb.source || rb.source_name || "", asof: rb.as_of || rb.asof || "", conf: rb.confidence || "", note: rb.note || rb.notes || "", basis: rb.basis || rb.unit || "" };
    const p = (TD.materials[i.mat] || {}).indicative_price_omr_t || [0, 1];
    return { lo: p[0], hi: p[1], mid: (p[0] + p[1]) / 2, real: false, kind: "indicative", refs: [] };
  }

  /* ---------- Muscat clock & session ---------- */
  const MCT = 4 * 3600e3;
  const SESSION = { pre: 8.5, open: 9, close: 13.5 }; // hours, Muscat; continuous trading 09:00–13:30, Sun–Thu
  const mDate = (ts) => new Date((ts == null ? Date.now() : ts) + MCT); // shifted: read with getUTC*
  const dkey = (d) => d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  const isTradingDow = (dow) => dow >= 0 && dow <= 4; // Sun..Thu
  const hhmm = (ts) => { const d = mDate(ts); return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
  const dayStart = (key) => Date.parse(key + "T00:00:00Z") - MCT; // epoch of Muscat midnight
  function prevTradingKey(key) { let t = Date.parse(key + "T12:00:00Z"); do { t -= 864e5; } while (!isTradingDow(new Date(t).getUTCDay())); return dkey(new Date(t)); }
  function nextTradingKey(key) { let t = Date.parse(key + "T12:00:00Z"); do { t += 864e5; } while (!isTradingDow(new Date(t).getUTCDay())); return dkey(new Date(t)); }
  let demoOpen = (function () { try { return sessionStorage.getItem("tdx_demo_open") === "1"; } catch (e) { return false; } })();
  function session(now) {
    now = now == null ? Date.now() : now;
    const d = mDate(now), h = d.getUTCHours() + d.getUTCMinutes() / 60, key = dkey(d), trading = isTradingDow(d.getUTCDay());
    let phase, sessKey;
    if (trading && h >= SESSION.open && h < SESSION.close) { phase = "open"; sessKey = key; }
    else if (trading && h >= SESSION.pre && h < SESSION.open) { phase = "pre"; sessKey = key; }
    else if (trading && h >= SESSION.close) { phase = "closed"; sessKey = key; }
    else { phase = "closed"; sessKey = prevTradingKey(key); }
    const nextKey = trading && h < SESSION.open ? key : nextTradingKey(key);
    const nextOpen = dayStart(nextKey) + SESSION.open * 3600e3;
    const closeAt = dayStart(sessKey) + SESSION.close * 3600e3;
    return { phase, live: phase === "open", demo: phase !== "open" && demoOpen, canTrade: phase === "open" || demoOpen, key: sessKey, nextOpen, closeAt, nextKey, now };
  }
  function setDemoOpen(v) { demoOpen = !!v; try { sessionStorage.setItem("tdx_demo_open", v ? "1" : "0"); } catch (e) {} startSim(); }
  function phaseLabel(s) {
    s = s || session();
    if (s.phase === "open") return L("الجلسة مفتوحة", "Session open");
    if (s.demo) return L("جلسة محاكاة", "Simulated session");
    if (s.phase === "pre") return L("ما قبل الافتتاح", "Pre-open");
    return L("السوق مغلق", "Market closed");
  }
  const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function fmtKey(key, withDay) { const d = new Date(Date.parse(key + "T12:00:00Z")); const s = d.getUTCDate() + "/" + (d.getUTCMonth() + 1) + "/" + d.getUTCFullYear(); return withDay ? L(DAYS_AR[d.getUTCDay()], DAYS_EN[d.getUTCDay()]) + " " + s : s; }

  /* ---------- anonymised members ---------- */
  const code = (p, n) => p + "-" + String(n).padStart(3, "0");
  const siteCode = (s) => { if (!s) return "—"; if (s.user) return "M-" + String(T.hash(s.id) % 900 + 100); const n = +s.id.slice(1); return s.role === "source" ? code("S", 10 + n) : code("B", 20 + n); };
  const SELLERS = [], BUYERS = [];
  (function () {
    const R = T.rng(2026);
    TD.sites.forEach((s) => (s.role === "source" ? SELLERS : BUYERS).push({ code: siteCode(s), wil: s.wilayat.replace(/\s*\(.*\)/, ""), site: s.id }));
    for (let n = 18; n <= 40; n++) SELLERS.push({ code: code("S", n), wil: LOCAL_WILS[(R() * 6) | 0] });
    for (let n = 29; n <= 48; n++) BUYERS.push({ code: code("B", n), wil: [...LOCAL_WILS.slice(0, 6), "أدم", "نزوى"][(R() * 8) | 0] });
  })();
  function poolFor(sym, side) {
    const i = instr(sym);
    if (side === "sell") { const own = SELLERS.filter((p) => p.site && (T.site(p.site).wastes || []).some((w) => w.material === i.mat)); return own.concat(SELLERS.filter((p) => !p.site)); }
    const own = BUYERS.filter((p) => p.site && (T.site(p.site).needs || []).some((n) => n.material === i.mat || (TD.compat[i.mat] || {})[n.material])); return own.concat(BUYERS.filter((p) => !p.site));
  }

  /* ---------- simulated history (daily OHLCV), anchored on the reference band ---------- */
  const HIST_DAYS = 132;
  const _hist = {};
  function tradingKeysBack(endKey, n) { const ks = []; let k = endKey; for (let i = 0; i < n; i++) { ks.unshift(k); k = prevTradingKey(k); } return ks; }
  function avgDailyLots(sym) {
    const i = instr(sym);
    const supply = T.sources().reduce((a, s) => a + s.wastes.filter((w) => w.material === i.mat).reduce((x, w) => x + w.tonnes_month, 0), 0) || 60;
    return Math.max(1, (supply * 0.3) / 22 / i.lot);
  }
  function history(sym, sessKey) {
    sessKey = sessKey || session().key;
    const ck = sym + sessKey;
    if (_hist[ck]) return _hist[ck];
    const i = instr(sym), b = band(sym), R = T.rng(T.hash("hist:" + sym));
    const keys = tradingKeysBack(prevTradingKey(sessKey), HIST_DAYS);
    const floor = Math.max(i.tick, b.lo > 0 ? b.lo * 0.85 : i.tick);
    const ceil = b.hi * 1.06;
    const target = Math.max(floor, b.mid);
    let p = Math.max(floor, target * (0.9 + R() * 0.12));
    const out = [];
    const adl = avgDailyLots(sym);
    const snap = (x) => Math.max(i.tick, Math.round(x / i.tick) * i.tick);
    keys.forEach((k, idx) => {
      const drift = (target - p) * 0.06 + target * 0.0004 * Math.sin(idx / 9);
      const shock = (R() - 0.5) * 2 * i.vol * target * 1.1;
      const o = p;
      let c = Math.min(ceil, Math.max(floor, p + drift + shock));
      const hi = Math.max(o, c) + R() * i.vol * target * 0.6, lo = Math.max(floor * 0.98, Math.min(o, c) - R() * i.vol * target * 0.6);
      const lots = Math.max(0, Math.round(adl * (0.4 + R() * 1.3)));
      out.push({ k, o: R2(snap(o)), h: R2(snap(hi)), l: R2(snap(lo)), c: R2(snap(c)), lots, t: lots * i.lot });
      p = c;
    });
    out.forEach((d) => { d.h = Math.max(d.h, d.o, d.c); d.l = Math.min(d.l, d.o, d.c); });
    return (_hist[ck] = out);
  }

  /* ---------- live state: books, trades, user orders (persisted per session day) ---------- */
  const SKEY = "tdx_state_v1";
  let S = null;
  function freshBook(sym, key) {
    const i = instr(sym), h = history(sym, key), prev = h[h.length - 1].c, R = T.rng(T.hash("book:" + sym + key));
    const bk = new E.Book(sym, i.tick);
    const sells = poolFor(sym, "sell"), buys = poolFor(sym, "buy");
    const t0 = dayStart(key) + SESSION.pre * 3600e3;
    const ladder = (side, pool) => {
      for (let lv = 0; lv < 7; lv++) {
        const off = (lv + (R() < 0.6 ? 1 : 0.5)) * i.tick * (prev > 20 * i.tick ? Math.max(1, Math.round(prev * 0.006 / i.tick)) : 1);
        const px = side === "sell" ? prev + off : prev - off;
        if (px < i.tick) continue;
        const n = 1 + ((R() * 3) | 0);
        for (let j = 0; j < n; j++) {
          const p = pool[(R() * pool.length) | 0];
          bk.submit({ side, price: px, qty: 1 + ((R() * (lv < 2 ? 3 : 5)) | 0), owner: p.code, ts: t0 + (lv * 3 + j) * 60e3, meta: { wil: p.wil } });
        }
      }
    };
    ladder("sell", sells); ladder("buy", buys);
    return bk;
  }
  function simOrder(bk, sym, R, ts, aggressive) {
    const i = instr(sym), side = R() < 0.5 ? "buy" : "sell", pool = poolFor(sym, side), p = pool[(R() * pool.length) | 0];
    const bb = bk.bestBid(), ba = bk.bestAsk();
    const ref = bb && ba ? (bb.price + ba.price) / 2 : (bb || ba || { price: history(sym).slice(-1)[0].c }).price;
    let price;
    if (aggressive) price = side === "buy" ? (ba ? ba.price + i.tick * ((R() * 2) | 0) : ref + i.tick) : (bb ? bb.price - i.tick * ((R() * 2) | 0) : ref - i.tick);
    else price = side === "buy" ? (bb ? bb.price - i.tick * ((R() * 3) | 0) : ref - i.tick) : (ba ? ba.price + i.tick * ((R() * 3) | 0) : ref + i.tick);
    price = Math.max(i.tick, price);
    return bk.submit({ side, type: "limit", price, qty: 1 + ((R() * 3) | 0), owner: p.code, ts, meta: { wil: p.wil } });
  }
  function recordFills(sym, res) {
    const tr = S.trades[sym] || (S.trades[sym] = []);
    const i = instr(sym);
    res.fills.forEach((f) => {
      const sellerWil = f.aggressor === "sell" ? (res.order.meta || {}).wil : (f.makerMeta || {}).wil;
      const buyerWil = f.aggressor === "buy" ? (res.order.meta || {}).wil : (f.makerMeta || {}).wil;
      tr.push({ ts: f.ts, price: f.price, lots: f.qty, t: f.qty * i.lot, side: f.aggressor, buyer: f.buyOwner, seller: f.sellOwner, sw: sellerWil, bw: buyerWil });
      if (f.buyOwner === "me" || f.sellOwner === "me") myFill(sym, f, res);
    });
    if (tr.length > 400) tr.splice(0, tr.length - 400);
  }
  function seedState(key) {
    const s = { v: 1, key, books: {}, trades: {}, simUntil: 0 };
    S = Object.assign(s, { my: (S && S.my) || store.get("tdx_my", null) || { orders: [], fills: [], seq: 0 } });
    INSTR.forEach((i) => { s.books[i.sym] = freshBook(i.sym, key); s.trades[i.sym] = []; });
    // replay the session's trading so far (deterministic for the day)
    const ses = session();
    const start = dayStart(key) + SESSION.open * 3600e3, end = Math.min(ses.now, dayStart(key) + SESSION.close * 3600e3);
    if (end > start) INSTR.forEach((i) => {
      const R = T.rng(T.hash("intraday:" + i.sym + key));
      const n = Math.round(avgDailyLots(i.sym) * 1.1 * ((end - start) / ((SESSION.close - SESSION.open) * 3600e3))) + 1;
      for (let j = 0; j < n * 3; j++) {
        const ts = start + ((end - start) * (j + R())) / (n * 3);
        const res = simOrder(S.books[i.sym], i.sym, R, ts, j % 3 === 0);
        recordFills(i.sym, res);
      }
    });
    s.simUntil = end;
    // expire user's day orders from a previous session
    S.my.orders.forEach((o) => { if ((o.status === "open" || o.status === "partial") && o.key !== key) o.status = "expired"; });
    save();
  }
  function load() {
    const key = session().key;
    if (S && S.key === key) return S;
    const raw = store.get(SKEY, null);
    if (raw && raw.key === key && raw.books) {
      S = { v: 1, key, books: {}, trades: raw.trades || {}, simUntil: raw.simUntil || 0, my: store.get("tdx_my", null) || { orders: [], fills: [], seq: 0 } };
      INSTR.forEach((i) => { S.books[i.sym] = raw.books[i.sym] ? E.Book.from(raw.books[i.sym]) : freshBook(i.sym, key); S.trades[i.sym] = S.trades[i.sym] || []; });
    } else seedState(key);
    return S;
  }
  function save() {
    if (!S) return;
    const books = {}; Object.keys(S.books).forEach((k) => (books[k] = S.books[k].toJSON()));
    store.set(SKEY, { v: 1, key: S.key, books, trades: S.trades, simUntil: S.simUntil });
    store.set("tdx_my", S.my);
  }
  function reset() { try { localStorage.removeItem(SKEY); localStorage.removeItem("tdx_my"); localStorage.removeItem("tdx_terms"); localStorage.removeItem("tdx_bids"); localStorage.removeItem("tdx_apps"); } catch (e) {} S = null; S = { my: { orders: [], fills: [], seq: 0 } }; seedState(session().key); }

  /* ---------- quotes, index ---------- */
  function quote(sym) {
    load();
    const h = history(sym), prev = h[h.length - 1].c, tr = S.trades[sym] || [], bk = S.books[sym];
    const last = tr.length ? tr[tr.length - 1].price : prev;
    const lotsToday = tr.reduce((a, x) => a + x.lots, 0), i = instr(sym);
    const val = tr.reduce((a, x) => a + x.price * x.t, 0);
    const hi = tr.length ? Math.max(...tr.map((x) => x.price)) : null, lo = tr.length ? Math.min(...tr.map((x) => x.price)) : null;
    return { sym, last, prev, chg: last - prev, pct: prev ? ((last - prev) / prev) * 100 : 0, open: tr.length ? tr[0].price : null, hi, lo, lots: lotsToday, t: lotsToday * i.lot, value: val, vwap: lotsToday ? val / (lotsToday * i.lot) : null, n: tr.length,
      bid: bk.bestBid() ? bk.bestBid().price : null, ask: bk.bestAsk() ? bk.bestAsk().price : null, spark: h.slice(-30).map((d) => d.c).concat([last]) };
  }
  const _w = {};
  function weights() {
    if (_w.v) return _w.v;
    const raw = INSTR.map((i) => { const sup = T.sources().reduce((a, s) => a + s.wastes.filter((w) => w.material === i.mat).reduce((x, w) => x + w.tonnes_month, 0), 0) || 40; return Math.max(1, sup * band(i.sym).mid); });
    const tot = raw.reduce((a, b) => a + b, 0);
    let w = raw.map((x) => x / tot);
    for (let k = 0; k < 4; k++) { const cap = 0.25, ex = w.reduce((a, x) => a + Math.max(0, x - cap), 0); const under = w.filter((x) => x < cap).reduce((a, b) => a + b, 0); w = w.map((x) => (x > cap ? cap : x + (ex * x) / (under || 1))); }
    return (_w.v = INSTR.map((i, k) => ({ sym: i.sym, w: w[k] })));
  }
  function indexSeries() {
    const W = weights(), hs = {}; W.forEach((x) => (hs[x.sym] = history(x.sym)));
    const n = hs[W[0].sym].length, base = {}; W.forEach((x) => (base[x.sym] = hs[x.sym][0].c));
    const pts = [];
    for (let d = 0; d < n; d++) pts.push({ k: hs[W[0].sym][d].k, v: 1000 * W.reduce((a, x) => a + x.w * (hs[x.sym][d].c / base[x.sym]), 0) });
    const now = 1000 * W.reduce((a, x) => a + x.w * (quote(x.sym).last / base[x.sym]), 0);
    return { pts, now, prev: pts[pts.length - 1].v };
  }

  /* ---------- fees & delivered-cost math ---------- */
  const LIMIT_PCT = 20;
  const RATE = A.transport_omr_per_tonne_km, LOADING = A.loading_omr_per_tonne;
  function feePerT(sym, price) { const i = instr(sym); return i.fee.k === "t" ? i.fee.v : (price * i.fee.v) / 100; }
  function feeLabel(sym) { const i = instr(sym); return i.fee.k === "t" ? nf(i.fee.v, 2) + L(" ر.ع/طن", " OMR/t") : nf(i.fee.v, 2) + "%"; }
  function gradePrice(sym, price, grade) { return R2(price * (1 + (instr(sym).prem[grade || "B"] || 0))); }
  function kmBetween(w1, w2) {
    const a = T.wilCenters[w1], b = T.wilCenters[w2];
    if (!a || !b) return 25;
    return Math.max(12, T.roadKm({ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] }));
  }
  /* buyer landed cost and seller net-back per tonne for one fill */
  function costs(o) {
    const P = gradePrice(o.sym, o.price, o.grade), fee = feePerT(o.sym, P), km = o.km || 0;
    const transport = km * RATE;
    const landed = P + fee + transport; // buyer: book price is FCA quarry (loaded); buyer bears transport (DAP: invoiced through clearing)
    const netback = P - fee - LOADING; // seller: loading at the quarry is the seller's
    const disposal = o.disposal != null ? o.disposal : A.landfill_or_dump_cost_omr_per_tonne.base;
    const vsDisposal = netback + disposal; // improvement versus paying the dump
    const t = o.tonnes || 0;
    return { P, fee, km, transport, landed, netback, disposal, vsDisposal, t, value: P * t, feeTotal: fee * t, landedTotal: landed * t, netbackTotal: netback * t, benefitTotal: vsDisposal * t,
      breakEvenKm: o.virgin != null ? Math.max(0, (o.virgin - P - fee) / RATE) : null };
  }

  /* ---------- user orders ---------- */
  function myFill(sym, f, res) {
    const i = instr(sym), mine = f.buyOwner === "me" ? "buy" : "sell", myId = mine === "buy" ? f.buyId : f.sellId;
    const o = S.my.orders.find((x) => x.id === myId);
    if (!o) return;
    const cpWil = (mine === "buy" ? (f.aggressor === "sell" ? (res.order.meta || {}).wil : (f.makerMeta || {}).wil) : (f.aggressor === "buy" ? (res.order.meta || {}).wil : (f.makerMeta || {}).wil)) || "المضيبي";
    const km = kmBetween(o.wil, cpWil);
    const c = costs({ sym, price: f.price, grade: o.grade, km, tonnes: f.qty * i.lot, disposal: o.disposal });
    const fill = { id: "F" + (++S.my.seq) + "-" + (Date.now() % 1e5), orderId: o.id, sym, side: mine, price: f.price, lots: f.qty, t: f.qty * i.lot, grade: o.grade, incoterm: o.incoterm, window: o.window,
      cp: mine === "buy" ? f.sellOwner : f.buyOwner, cpWil, km: Math.round(km), ts: f.ts || Date.now(), key: S.key, maker: f.maker === myId, c, clr: { stage: 1 } };
    S.my.fills.unshift(fill);
    o.filled = (o.filled || 0) + f.qty;
    o.value = (o.value || 0) + f.qty * f.price;
    o.avg = o.value / o.filled;
    o.status = o.filled >= o.lots ? "filled" : "partial";
    if (window.TDX_onMyFill) try { window.TDX_onMyFill(fill); } catch (e) {}
  }
  function placeOrder(p) {
    load();
    const i = instr(p.sym), ses = session();
    if (!ses.canTrade) return { error: L("السوق مغلق — فعّل جلسة المحاكاة أو انتظر الافتتاح.", "Market closed — enable the simulated session or wait for the open.") };
    if (!(p.lots >= 1) || Math.floor(p.lots) !== +p.lots) return { error: L("الكمية يجب أن تكون عدداً صحيحاً من العقود (اللوتات).", "Quantity must be a whole number of lots.") };
    if (p.type !== "market" && !(p.price >= i.tick)) return { error: L("أدخل سعراً محدداً صالحاً.", "Enter a valid limit price.") };
    if (p.type !== "market") { const prev = history(p.sym).slice(-1)[0].c, lim = LIMIT_PCT / 100; if (p.price > prev * (1 + lim) + 1e-9 || p.price < prev * (1 - lim) - 1e-9) return { error: L(`السعر خارج حدّ التذبذب اليومي ±${LIMIT_PCT}% حول الإقفال السابق (${nf(prev * (1 - lim), 2)} – ${nf(prev * (1 + lim), 2)}).`, `Price outside the daily limit of ±${LIMIT_PCT}% around the previous close (${nf(prev * (1 - lim), 2)} – ${nf(prev * (1 + lim), 2)}).`) }; }
    const id = "ORD-" + S.key.replace(/-/g, "").slice(2) + "-" + String(++S.my.seq).padStart(4, "0");
    const rec = { id, sym: p.sym, side: p.side, type: p.type, price: p.type === "market" ? null : E.Book.prototype.roundToTick.call({ tick: i.tick }, p.price), lots: +p.lots, grade: p.grade || "B", window: p.window || "14", incoterm: p.incoterm || "FCA", wil: p.wil || "المضيبي", disposal: p.disposal, ts: Date.now(), key: S.key, status: "new", filled: 0 };
    S.my.orders.unshift(rec);
    const res = S.books[p.sym].submit({ id, side: p.side, type: p.type, price: rec.price, qty: rec.lots, owner: "me", ts: rec.ts, meta: { wil: rec.wil } });
    recordFills(p.sym, res);
    if (res.rested) rec.status = rec.filled ? "partial" : "open";
    else if (res.cancelled) rec.status = rec.filled ? "partial-cancelled" : "cancelled";
    else rec.status = "filled";
    save();
    return { order: rec, res, fills: S.my.fills.filter((f) => f.orderId === id) };
  }
  function cancelOrder(id) {
    load();
    const o = S.my.orders.find((x) => x.id === id); if (!o) return false;
    S.books[o.sym].cancel(id); o.status = o.filled ? "partial-cancelled" : "cancelled"; save(); return true;
  }
  function preview(p) {
    load();
    const i = instr(p.sym), bk = S.books[p.sym];
    const pv = bk.preview(p.side, +p.lots || 0, p.type === "market" ? null : +p.price, "me");
    const legs = pv.legs.map((l) => { const km = kmBetween(p.wil, (l.meta || {}).wil || "المضيبي"); return Object.assign(l, { km, c: costs({ sym: p.sym, price: l.price, grade: p.grade, km, tonnes: l.qty * i.lot, disposal: p.disposal }) }); });
    const sum = (k) => legs.reduce((a, l) => a + l.c[k], 0);
    return { legs, filled: pv.filled, unfilled: pv.unfilled, avg: pv.avg, t: pv.filled * i.lot, value: sum("value"), fee: sum("feeTotal"), transport: legs.reduce((a, l) => a + l.c.transport * l.c.t, 0), landed: sum("landedTotal"), netback: sum("netbackTotal"), benefit: sum("benefitTotal") };
  }

  /* ---------- live simulation tick ---------- */
  let timer = null;
  const listeners = new Set();
  function tick() {
    const ses = session();
    if (!ses.canTrade) return;
    load();
    if (ses.key !== S.key) { S = null; load(); }
    const R = T.rng((Date.now() / 1000) | 0);
    const n = 1 + ((R() * 2) | 0);
    const touched = [];
    for (let k = 0; k < n; k++) {
      const i = INSTR[(R() * INSTR.length) | 0];
      const res = simOrder(S.books[i.sym], i.sym, R, Date.now(), R() < 0.45);
      recordFills(i.sym, res);
      if (res.fills.length) touched.push(i.sym);
      // keep the book from emptying
      const bk = S.books[i.sym];
      if (bk.asks.length < 4 || bk.bids.length < 4) simOrder(bk, i.sym, R, Date.now(), false);
    }
    save();
    listeners.forEach((fn) => { try { fn(touched); } catch (e) {} });
  }
  function startSim() { if (timer) clearInterval(timer); timer = setInterval(tick, 4500); }
  function onTick(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  window.TDX = {
    INSTR, instr, symOf, band, realBands, REAL, session, phaseLabel, setDemoOpen, fmtKey, hhmm, SESSION, history, quote, indexSeries, weights,
    load, save, reset, placeOrder, cancelOrder, preview, costs, feePerT, feeLabel, gradePrice, kmBetween, siteCode, SELLERS, BUYERS, LOCAL_WILS, RATE, LOADING, LIMIT_PCT,
    state: () => load(), my: () => load().my, onTick, startSim, matFor, prevTradingKey, nextTradingKey, dayStart
  };
})();
