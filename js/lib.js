/* Tadweer — core helpers: i18n, storage, buyer-seller fit scoring, textures, pseudo-QR, SVG charts */
(function () {
  "use strict";
  const A = TD.assumptions;

  /* ---------- i18n ---------- */
  const S = (window.TDS = {
    lang: (function () { try { return localStorage.getItem("td_lang") || "ar"; } catch (e) { return "ar"; } })()
  });
  const L = (ar, en) => (S.lang === "en" && en != null ? en : ar);
  const isEn = () => S.lang === "en";

  /* ---------- formatting ---------- */
  const nf = (n, d = 0) => (n == null || isNaN(n) ? "—" : Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const omr = (n, d = 0) => nf(n, d) + (isEn() ? " OMR" : " ر.ع");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- storage ---------- */
  /* localStorage with an in-memory fallback, so the demo still works in a sandboxed iframe without storage */
  const MEM = {};
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) { /* no storage */ } return k in MEM ? JSON.parse(MEM[k]) : def; },
    set(k, v) { MEM[k] = JSON.stringify(v); try { localStorage.setItem(k, MEM[k]); } catch (e) { /* sandbox without storage: memory only */ } },
    del(k) { delete MEM[k]; try { localStorage.removeItem(k); } catch (e) {} },
    reset() { ["td_listings", "td_passports", "td_quotes", "td_inv", "td_scn"].forEach((k) => store.del(k)); }
  };

  /* ---------- deterministic random ---------- */
  function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- sites & materials ---------- */
  const wilCenters = { "المضيبي": [22.58, 58.12], "سناو": [22.50, 58.03], "إبراء": [22.70, 58.52], "القابل": [22.60, 58.69], "بدية": [22.45, 58.80], "سمد الشأن": [22.80, 58.15], "المضيبي (المدينة الصناعية)": [22.588, 58.158] };
  function userListings() { return store.get("td_listings", []); }
  function allSites() {
    const extra = userListings().map((u) => ({ id: u.id, name_ar: u.company || "منشأة مضافة", name_en: u.company || "Added company", role: "source", type: "user", wilayat: u.wilayat, lat: u.lat, lng: u.lng, user: true,
      wastes: [{ material: u.material, tonnes_month: +u.qty, caco3_pct: u.caco3 ? +u.caco3 : undefined, moisture_pct: u.moisture ? +u.moisture : undefined, price: u.price, grade: u.grade }] }));
    return TD.sites.concat(extra);
  }
  const site = (id) => allSites().find((s) => s.id === id);
  const sources = () => allSites().filter((s) => s.role === "source");
  const buyers = () => allSites().filter((s) => s.role === "buyer");
  const matName = (m) => (isEn() ? (TD.matMeta[m] || {}).en : (TD.materials[m] || {}).ar) || m;
  const siteName = (s) => (isEn() ? s.name_en : s.name_ar);
  const wilName = (w) => (isEn() ? TD.wilayatEn[w] || w : w);
  const midPrice = (m) => { const p = (TD.materials[m] || {}).indicative_price_omr_t || [0, 0]; return Math.round(((p[0] + p[1]) / 2) * 100) / 100; };

  function haversine(a, b) {
    const R = 6371, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const ROAD = 1.3; // road-distance factor over straight line
  const roadKm = (a, b) => haversine(a, b) * ROAD;

  /* ---------- economics (single source of truth for the per-tonne formula) ----------
     seller net per tonne = sale price + disposal avoided − transport (distance × rate + loading) − sorting − processing
                            − market fee (− commission% × sale price, legacy, 0 by default in the calculator) */
  function netPerT(p) {
    const c = (p.commission != null ? p.commission : A.platform_commission_pct) / 100;
    return p.disposal + p.price - p.km * p.rate - p.loading - (p.sorting || 0) - (p.processing || 0) - c * p.price - (p.fee || 0);
  }

  /* ---------- matching ---------- */
  function fitFor(offered, needMat) {
    if (offered === needMat) return 1;
    return ((TD.compat[offered] || {})[needMat]) || 0;
  }
  function candidates(src, waste, opts) {
    opts = opts || {};
    const disposal = opts.disposal != null ? opts.disposal : A.landfill_or_dump_cost_omr_per_tonne.base;
    const out = [];
    buyers().forEach((b) => {
      let best = null;
      b.needs.forEach((n) => {
        let fit = fitFor(waste.material, n.material);
        if (!fit) return;
        const notes = [];
        if (n.spec && /95/.test(n.spec)) {
          if (waste.caco3_pct != null && waste.caco3_pct < 95) { fit *= 0.8; notes.push(L("يحتاج فرزاً/تنقية للوصول إلى CaCO₃ ≥ 95%", "Needs sorting/upgrade to reach CaCO₃ ≥ 95%")); }
          notes.push(L("يتطلب طحناً أقل من 45 ميكرون", "Requires milling < 45 µm"));
        }
        if (fit < 1) notes.push(L("مطابقة بديلة بعد معالجة", "Substitute match after processing"));
        const km = roadKm(src, b);
        const qty = Math.min(waste.tonnes_month, n.tonnes_month);
        const M = window.TDM, known = M && M.mat(n.material);
        const mkt = known ? M.refPrice(n.material) : null;
        const price = Math.round((mkt != null ? Math.min(mkt, n.max_price_omr_t) : n.max_price_omr_t * 0.8) * 100) / 100;
        const fee = known ? M.feePerT(n.material) : 0;
        const perT = netPerT({ disposal, price, km, rate: A.transport_omr_per_tonne_km, loading: A.loading_omr_per_tonne, commission: 0, fee });
        const net = perT * qty;
        const distS = clamp(1 - km / 250, 0, 1);
        const priceS = clamp(perT / 12, 0, 1);
        const qtyS = 0.5 * Math.min(1, qty / n.tonnes_month) + 0.5 * Math.min(1, qty / waste.tonnes_month);
        let score = Math.round(100 * (0.4 * fit + 0.25 * distS + 0.2 * priceS + 0.15 * qtyS));
        if (perT <= 0) score = Math.round(score * 0.6);
        const virgin = (TD.matMeta[n.material] || {}).virgin || price;
        const buyerSave = Math.max(0, virgin - price) * qty;
        const c = { buyer: b, need: n, fit, km, qty, price, fee, perT, net, score, parts: { fit, distS, priceS, qtyS }, notes, buyerSave };
        if (!best || c.score > best.score) best = c;
      });
      if (best) out.push(best);
    });
    return out.sort((a, b) => b.score - a.score);
  }

  /* Greedy region-wide allocation: highest scoring pairs first, respecting supply and demand capacities. */
  let _allocCache = null, _allocKey = "";
  function allocate() {
    const key = JSON.stringify(userListings().map((u) => u.id + u.qty));
    if (_allocCache && _allocKey === key) return _allocCache;
    const pairs = [];
    sources().forEach((s) => s.wastes.forEach((w, wi) => {
      candidates(s, w).forEach((c) => pairs.push({ s, w, wi, c }));
    }));
    pairs.sort((a, b) => b.c.score - a.c.score);
    const supplyLeft = {}, needLeft = {};
    sources().forEach((s) => s.wastes.forEach((w, wi) => (supplyLeft[s.id + ":" + wi] = w.tonnes_month)));
    buyers().forEach((b) => b.needs.forEach((n) => (needLeft[b.id + ":" + n.material] = n.tonnes_month)));
    const flows = [];
    pairs.forEach(({ s, w, wi, c }) => {
      const sk = s.id + ":" + wi, nk = c.buyer.id + ":" + c.need.material;
      const t = Math.min(supplyLeft[sk], needLeft[nk]);
      if (t <= 0.5 || c.perT <= 0) return;
      supplyLeft[sk] -= t; needLeft[nk] -= t;
      const perT = c.perT;
      const virgin = (TD.matMeta[c.need.material] || {}).virgin || c.price;
      flows.push({ s, b: c.buyer, mat: w.material, needMat: c.need.material, t, price: c.price, fee: c.fee || 0, km: c.km, perT, net: perT * t, value: c.price * t,
        buyerSave: Math.max(0, virgin - c.price) * t, co2: t * ((TD.matMeta[w.material] || {}).co2 || 30) - t * c.km * A.co2_kg_per_tonne_km_truck, score: c.score });
    });
    const unmatched = [];
    sources().forEach((s) => s.wastes.forEach((w, wi) => { const left = supplyLeft[s.id + ":" + wi]; if (left > 0.5) unmatched.push({ s, mat: w.material, t: left }); }));
    _allocCache = { flows, unmatched }; _allocKey = key;
    return _allocCache;
  }

  function totals() {
    const { flows, unmatched } = allocate();
    const waste = sources().reduce((a, s) => a + s.wastes.reduce((x, w) => x + w.tonnes_month, 0), 0);
    const diverted = flows.reduce((a, f) => a + f.t, 0);
    const disposal = A.landfill_or_dump_cost_omr_per_tonne.base;
    return {
      waste, diverted, rate: diverted / waste,
      sellerNet: flows.reduce((a, f) => a + f.net, 0),
      saved: flows.reduce((a, f) => a + f.t * disposal + f.buyerSave, 0),
      value: flows.reduce((a, f) => a + f.value, 0),
      commission: flows.reduce((a, f) => a + f.t * f.fee * 2, 0),
      co2: flows.reduce((a, f) => a + f.co2, 0) / 1000,
      flows, unmatched,
      companies: allSites().length
    };
  }

  /* ---------- quality grade & advisor ---------- */
  function grade(p) {
    const cat = (TD.matMeta[p.material] || {}).cat;
    let s = 0;
    const ca = +p.caco3, mo = +p.moisture, ps = +p.particle;
    if (cat === "mineral") {
      s += ca >= 95 ? 40 : ca >= 90 ? 32 : ca >= 85 ? 24 : ca > 0 ? 12 : 8;
      s += mo <= 5 ? 30 : mo <= 15 ? 22 : mo <= 30 ? 12 : 4;
      s += ps > 0 && ps <= 45 ? 30 : ps <= 75 ? 25 : ps <= 4750 ? 16 : 8;
    } else {
      s += ca >= 95 ? 50 : ca >= 85 ? 38 : ca >= 70 ? 25 : 12; // purity
      s += mo <= 10 ? 30 : mo <= 20 ? 20 : 8;
      s += 20;
    }
    const g = s >= 80 ? "A" : s >= 55 ? "B" : "C";
    return { g, s };
  }

  function advise(p) {
    const res = [];
    TD.products.forEach((pr) => {
      let f = pr.fit[p.material];
      if (!f) return;
      const why = [], gaps = [];
      const ca = p.caco3 === "" || p.caco3 == null ? null : +p.caco3;
      const mo = p.moisture === "" || p.moisture == null ? null : +p.moisture;
      const ps = p.particle === "" || p.particle == null ? null : +p.particle;
      const q = +p.qty || 0;
      if (pr.needs.minCaco3 && ca != null) {
        if (ca >= pr.needs.minCaco3) why.push(L("نسبة CaCO₃ تحقق المواصفة", "CaCO₃ meets spec"));
        else { f *= ca >= pr.needs.minCaco3 - 5 ? 0.7 : 0.45; gaps.push(L("CaCO₃ أقل من " + pr.needs.minCaco3 + "% — يلزم فرز انتقائي", "CaCO₃ below " + pr.needs.minCaco3 + "% — selective sorting needed")); }
      }
      if (pr.needs.maxParticle && ps != null) {
        if (ps <= pr.needs.maxParticle) why.push(L("النعومة مناسبة دون طحن إضافي", "Fineness OK without extra milling"));
        else gaps.push(L("يلزم طحن وتصنيف إلى أقل من " + pr.needs.maxParticle + " ميكرون", "Milling & classifying to < " + pr.needs.maxParticle + " µm"));
      }
      if (pr.needs.maxMoisture != null && mo != null && mo > pr.needs.maxMoisture) { f *= 0.8; gaps.push(L("رطوبة عالية — يلزم نزح/تجفيف", "High moisture — dewatering/drying")); }
      if (pr.id === "caco3_filler" && mo != null && mo > 10) { f *= 0.85; gaps.push(L("تجفيف قبل الطحن", "Drying before milling")); }
      if (q && q < pr.minT) { f *= 0.75; gaps.push(L("الكمية أقل من الحد الاقتصادي (~" + pr.minT + " طن/شهر) — جمِّع مع موردين آخرين", "Below economic scale (~" + pr.minT + " t/mo) — pool with other sources")); }
      else if (q) why.push(L("الكمية كافية لخط إنتاج", "Volume sufficient for a line"));
      if (pr.tier === 3) why.push(L("قيمة مضافة عالية", "High value added"));
      const score = Math.round(100 * f * (0.75 + 0.08 * pr.tier) * (pr.trlN >= 7 ? 1 : 0.85));
      res.push({ pr, score: clamp(score, 5, 99), why, gaps });
    });
    return res.sort((a, b) => b.score - a.score);
  }

  /* ---------- textures (generated SVG, no images) ---------- */
  let _uid = 0;
  function texture(mat, seedStr, w, h) {
    w = w || 400; h = h || 240;
    const m = TD.matMeta[mat] || TD.matMeta.quarry_fines;
    const id = "tx" + (++_uid);
    const seed = hash(seedStr || mat) % 997;
    const R = rng(seed + 7);
    let defs = "", body = "";
    const rect = (fill, extra) => `<rect width="${w}" height="${h}" fill="${fill}" ${extra || ""}/>`;
    const turb = (fid, type, bf, oct, matrix, extra) => `<filter id="${fid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="${type}" baseFrequency="${bf}" numOctaves="${oct}" seed="${seed}" stitchTiles="stitch"/><feColorMatrix type="matrix" values="${matrix}"/>${extra || ""}</filter>`;
    switch (m.tex) {
      case "marble":
      case "slab": {
        defs += turb(id + "v", "turbulence", "0.006 0.018", 5, "0 0 0 0 0.42  0 0 0 0 0.41  0 0 0 0 0.40  -2.6 0 0 0 0.62", `<feGaussianBlur stdDeviation="0.4"/>`);
        defs += turb(id + "c", "fractalNoise", "0.02", 3, "0 0 0 0 0.80  0 0 0 0 0.76  0 0 0 0 0.70  0.9 0 0 0 -0.25");
        body += rect(m.c1) + rect("#000", `filter="url(#${id}c)" opacity=".55"`) + rect("#000", `filter="url(#${id}v)"`);
        if (m.tex === "slab") {
          let polys = "";
          for (let i = 0; i < 7; i++) {
            const x = R() * w, y = R() * h, s = 40 + R() * 90, a = R() * 6.28;
            const pts = [0, 1.3, 2.6, 4.1, 5.2].map((k, j) => [x + Math.cos(a + k) * s * (0.6 + 0.4 * ((j * 37) % 5) / 5), y + Math.sin(a + k) * s * 0.55]);
            polys += `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="rgba(30,34,39,.28)" stroke-width="1.4"/>`;
          }
          body += polys;
        } else {
          body += `<rect width="${w}" height="${h}" fill="url(#${id}g)"/>`;
          defs += `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>`;
        }
        break;
      }
      case "powder":
        defs += turb(id + "n", "fractalNoise", "0.85", 2, `0 0 0 0 0.55  0 0 0 0 0.52  0 0 0 0 0.47  1.6 0 0 0 -0.85`);
        defs += turb(id + "m", "fractalNoise", "0.012", 3, `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0 0 0 -0.3`);
        defs += `<radialGradient id="${id}r" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="${m.c2}" stop-opacity=".55"/></radialGradient>`;
        body += rect(m.c1) + rect(`url(#${id}r)`) + rect("#000", `filter="url(#${id}m)" opacity=".6"`) + rect("#000", `filter="url(#${id}n)"`);
        break;
      case "slurry":
        defs += turb(id + "n", "fractalNoise", "0.012 0.02", 4, `0 0 0 0 0.35  0 0 0 0 0.37  0 0 0 0 0.38  1.4 0 0 0 -0.45`);
        defs += `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
        body += rect(m.c1) + rect("#000", `filter="url(#${id}n)"`) + rect(`url(#${id}s)`);
        for (let i = 0; i < 5; i++) body += `<ellipse cx="${(R() * w).toFixed(0)}" cy="${(R() * h).toFixed(0)}" rx="${(20 + R() * 50).toFixed(0)}" ry="${(4 + R() * 7).toFixed(0)}" fill="#fff" opacity=".18"/>`;
        break;
      case "dust":
        defs += turb(id + "n", "fractalNoise", "0.7", 3, `0 0 0 0 0.30  0 0 0 0 0.24  0 0 0 0 0.17  2 0 0 0 -1`);
        defs += turb(id + "m", "fractalNoise", "0.02", 2, `0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.33  1 0 0 0 -0.35`);
        body += rect(m.c1) + rect("#000", `filter="url(#${id}m)"`) + rect("#000", `filter="url(#${id}n)"`);
        for (let i = 0; i < 60; i++) body += `<circle cx="${(R() * w).toFixed(0)}" cy="${(R() * h).toFixed(0)}" r="${(0.8 + R() * 2.6).toFixed(1)}" fill="${R() > 0.5 ? "#6e5c46" : "#e3d6c2"}" opacity=".7"/>`;
        break;
      case "soil":
        defs += turb(id + "n", "fractalNoise", "0.04", 4, `0 0 0 0 0.30  0 0 0 0 0.20  0 0 0 0 0.12  1.5 0 0 0 -0.4`);
        defs += turb(id + "g", "fractalNoise", "0.9", 2, `0 0 0 0 0.85  0 0 0 0 0.75  0 0 0 0 0.6  2 0 0 0 -1.2`);
        body += rect(m.c1) + rect("#000", `filter="url(#${id}n)"`) + rect("#000", `filter="url(#${id}g)"`);
        for (let i = 0; i < 18; i++) body += `<ellipse cx="${(R() * w).toFixed(0)}" cy="${(R() * h).toFixed(0)}" rx="${(3 + R() * 9).toFixed(1)}" ry="${(2 + R() * 6).toFixed(1)}" fill="${R() > 0.5 ? "#c9b39a" : "#5a3d29"}" opacity=".8"/>`;
        break;
      case "metal": {
        defs += `<linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C5CBD0"/><stop offset=".45" stop-color="${m.c1}"/><stop offset="1" stop-color="${m.c2}"/></linearGradient>`;
        defs += turb(id + "b", "fractalNoise", "0.002 0.6", 2, `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0 0 0 -0.35`);
        body += rect(`url(#${id}l)`) + rect("#000", `filter="url(#${id}b)" opacity=".5"`);
        for (let i = 0; i < 9; i++) {
          const x = R() * w, y = R() * h, ww = 50 + R() * 120, hh = 8 + R() * 22, a = (R() * 60 - 30).toFixed(0);
          body += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${ww.toFixed(0)}" height="${hh.toFixed(0)}" rx="2" transform="rotate(${a} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${R() > 0.5 ? "#59626A" : "#8D969E"}" stroke="#3a4148" stroke-opacity=".4"/>`;
        }
        break;
      }
      case "pellets": {
        body += rect("#EEF1F2");
        const cols = ["#2F6F8F", "#FFFFFF", "#9FB4BF", "#D9E1E5", "#1F4E66", "#E8E2D6"];
        for (let i = 0; i < 160; i++) {
          const x = R() * w, y = R() * h, r = 5 + R() * 9;
          body += `<rect x="${(x - r).toFixed(0)}" y="${(y - r * 0.6).toFixed(0)}" width="${(r * 2).toFixed(0)}" height="${(r * 1.2).toFixed(0)}" rx="${(r * 0.4).toFixed(1)}" transform="rotate(${(R() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${cols[(R() * cols.length) | 0]}" stroke="rgba(0,0,0,.12)"/>`;
        }
        break;
      }
      case "wood": {
        defs += turb(id + "w", "turbulence", "0.004 0.09", 3, `0 0 0 0 0.45  0 0 0 0 0.27  0 0 0 0 0.12  -1.6 0 0 0 0.85`);
        body += rect(m.c1) + rect("#000", `filter="url(#${id}w)"`);
        for (let i = 0; i < 70; i++) {
          const x = R() * w, y = R() * h;
          body += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(2 + R() * 7).toFixed(1)}" ry="${(1 + R() * 2.5).toFixed(1)}" transform="rotate(${(R() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${R() > 0.5 ? "#E8C58E" : "#8B5E34"}" opacity=".85"/>`;
        }
        break;
      }
    }
    return `<svg class="tex" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  }

  /* ---------- pseudo-QR (decorative, NOT a scannable QR code) ---------- */
  function pseudoQR(str, size) {
    const N = 29, R = rng(hash(str));
    size = size || 140;
    const c = size / N;
    let cells = "";
    const finder = (x, y) => `<rect x="${x * c}" y="${y * c}" width="${7 * c}" height="${7 * c}" fill="#1E2227"/><rect x="${(x + 1) * c}" y="${(y + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${(x + 2) * c}" y="${(y + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#1E2227"/>`;
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    const inCenter = (x, y) => x >= 11 && x <= 17 && y >= 12 && y <= 16;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (inFinder(x, y) || inCenter(x, y)) continue;
      if (R() > 0.52) cells += `M${x * c} ${y * c}h${c}v${c}h-${c}z`;
    }
    return `<svg class="pqr" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="demo code"><rect width="${size}" height="${size}" fill="#fff"/><path d="${cells}" fill="#1E2227"/>${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}<rect x="${11 * c}" y="${12 * c}" width="${7 * c}" height="${5 * c}" fill="#B8742A" rx="2"/><text x="${14.5 * c}" y="${14.5 * c}" font-size="${c * 2.1}" fill="#fff" text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI,Tahoma,sans-serif" font-weight="700">DEMO</text></svg>`;
  }

  /* ---------- SVG charts ---------- */
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  function ticks(min, max, n) { const out = []; const step = (max - min) / n; for (let i = 0; i <= n; i++) out.push(min + step * i); return out; }

  /* line chart: series [{name,color,pts:[[x,y]], dash, width}] */
  function lineChart(o) {
    const W = o.w || 640, H = o.h || 280, m = { t: 18, r: 18, b: 36, l: 56 };
    const all = o.series.flatMap((s) => s.pts);
    const xMin = o.xMin != null ? o.xMin : Math.min(...all.map((p) => p[0])), xMax = o.xMax != null ? o.xMax : Math.max(...all.map((p) => p[0]));
    let yMin = o.yMin != null ? o.yMin : Math.min(0, ...all.map((p) => p[1])), yMax = o.yMax != null ? o.yMax : niceMax(Math.max(...all.map((p) => p[1])));
    if (yMin < 0) yMin = -niceMax(-yMin);
    const X = (x) => m.l + ((x - xMin) / (xMax - xMin || 1)) * (W - m.l - m.r);
    const Y = (y) => H - m.b - ((y - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b);
    let g = "";
    ticks(yMin, yMax, 4).forEach((t) => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}" class="gl${Math.abs(t) < 1e-9 ? " zero" : ""}"/><text x="${m.l - 8}" y="${Y(t)}" class="ax" text-anchor="end" dominant-baseline="middle">${(o.yFmt || nf)(t)}</text>`; });
    (o.xTicks || ticks(xMin, xMax, 5)).forEach((t, i) => { g += `<text x="${X(t)}" y="${H - m.b + 18}" class="ax" text-anchor="middle">${o.xLabels ? o.xLabels[i] : (o.xFmt || nf)(t)}</text>`; });
    if (o.xTitle) g += `<text x="${W - m.r}" y="${H - 4}" class="ax t" text-anchor="end">${esc(o.xTitle)}</text>`;
    if (o.yTitle) g += `<text x="${m.l}" y="10" class="ax t" text-anchor="start">${esc(o.yTitle)}</text>`;
    (o.bands || []).forEach((b) => { g += `<rect x="${X(b.x0)}" y="${m.t}" width="${X(b.x1) - X(b.x0)}" height="${H - m.t - m.b}" fill="${b.color}" opacity="${b.op || 0.08}"/>`; });
    o.series.forEach((s, si) => {
      const d = s.pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("");
      if (s.area) g += `<path d="${d}L${X(s.pts[s.pts.length - 1][0])} ${Y(Math.max(0, yMin))}L${X(s.pts[0][0])} ${Y(Math.max(0, yMin))}Z" fill="${s.color}" opacity=".10"/>`;
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round" stroke-linecap="round" class="ln" style="--i:${si}"/>`;
      if (s.dots) s.pts.forEach((p) => (g += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="#fff" stroke="${s.color}" stroke-width="2"><title>${(o.xFmt || nf)(p[0])}: ${(o.yFmt || nf)(p[1])}</title></circle>`));
    });
    (o.markers || []).forEach((mk) => {
      if (mk.x < xMin || mk.x > xMax) return;
      g += `<line x1="${X(mk.x)}" x2="${X(mk.x)}" y1="${m.t}" y2="${H - m.b}" stroke="${mk.color}" stroke-dasharray="3 3"/>`;
      const anchor = X(mk.x) > W - 120 ? "end" : "start", dx = anchor === "end" ? -6 : 6;
      g += `<text x="${X(mk.x) + dx}" y="${m.t + 12 + (mk.row || 0) * 15}" class="mk" fill="${mk.color}" text-anchor="${anchor}">${esc(mk.label)}</text>`;
      if (mk.y != null) g += `<circle cx="${X(mk.x)}" cy="${Y(mk.y)}" r="4.5" fill="${mk.color}" stroke="#fff" stroke-width="2"/>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || "")}" direction="ltr">${g}</svg>`;
  }

  /* horizontal bars: items [{label,value,color,sub}] */
  function barChart(o) {
    const W = o.w || 560, rowH = o.rowH || 34, m = { l: o.labelW || 150, r: 70 };
    const H = o.items.length * rowH + 8;
    const max = niceMax(Math.max(...o.items.map((i) => i.value)));
    let g = "";
    const rtl = !isEn();
    o.items.forEach((it, i) => {
      const y = i * rowH + 4, bw = Math.max(2, (it.value / max) * (W - m.l - m.r));
      if (rtl) {
        g += `<text x="${W - 4}" y="${y + rowH / 2}" class="bl" text-anchor="end" dominant-baseline="middle">${esc(it.label)}</text>`;
        g += `<rect x="${W - m.l - bw}" y="${y + 7}" width="${bw}" height="${rowH - 14}" rx="4" fill="${it.color || "#B8742A"}" class="bar" style="--i:${i}"/>`;
        g += `<text x="${W - m.l - bw - 6}" y="${y + rowH / 2}" class="bv" text-anchor="end" dominant-baseline="middle">${(o.fmt || nf)(it.value)}</text>`;
      } else {
        g += `<text x="4" y="${y + rowH / 2}" class="bl" dominant-baseline="middle">${esc(it.label)}</text>`;
        g += `<rect x="${m.l}" y="${y + 7}" width="${bw}" height="${rowH - 14}" rx="4" fill="${it.color || "#B8742A"}" class="bar" style="--i:${i}"/>`;
        g += `<text x="${m.l + bw + 6}" y="${y + rowH / 2}" class="bv" dominant-baseline="middle">${(o.fmt || nf)(it.value)}</text>`;
      }
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || "")}">${g}</svg>`;
  }

  /* donut: items [{label,value,color}] */
  function donut(o) {
    const S2 = o.size || 200, r = S2 / 2 - 6, ir = r * 0.62, cx = S2 / 2, cy = S2 / 2;
    const tot = o.items.reduce((a, i) => a + i.value, 0) || 1;
    let a0 = -Math.PI / 2, g = "";
    o.items.forEach((it, idx) => {
      const a1 = a0 + (it.value / tot) * Math.PI * 2 - (o.items.length > 1 ? 0.012 : 0);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rr, a) => (cx + rr * Math.cos(a)).toFixed(2) + " " + (cy + rr * Math.sin(a)).toFixed(2);
      if (o.items.length === 1) g += `<circle cx="${cx}" cy="${cy}" r="${(r + ir) / 2}" fill="none" stroke="${it.color}" stroke-width="${r - ir}"/>`;
      else g += `<path d="M${p(r, a0)}A${r} ${r} 0 ${large} 1 ${p(r, a1)}L${p(ir, a1)}A${ir} ${ir} 0 ${large} 0 ${p(ir, a0)}Z" fill="${it.color}" class="seg" style="--i:${idx}"><title>${esc(it.label)}: ${nf(it.value)}</title></path>`;
      a0 = a1 + (o.items.length > 1 ? 0.012 : 0);
    });
    g += `<text x="${cx}" y="${cy - 6}" text-anchor="middle" class="dn-v">${esc(o.center || nf(tot))}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="dn-l">${esc(o.centerLabel || "")}</text>`;
    return `<svg class="chart donut" viewBox="0 0 ${S2} ${S2}" width="${S2}" height="${S2}" role="img">${g}</svg>`;
  }

  /* sankey: columns of nodes, links {from,to,value,color} */
  function sankey(o) {
    const W = o.w || 1000, H = o.h || 560, nodeW = 12, pad = 13, colsN = o.columns.length;
    const total = Math.max(...o.columns.map((c) => c.reduce((a, n) => a + n.value, 0)));
    const usable = (n) => H - 20 - pad * (n - 1);
    const minH = 4;
    const k = Math.min(...o.columns.map((c) => (usable(c.length) - minH * c.length) / (c.reduce((a, n) => a + n.value, 0) || 1)));
    const pos = {};
    const colX = (ci) => (o.rtl ? W - 10 - nodeW - ci * ((W - 20 - nodeW) / (colsN - 1)) : 10 + ci * ((W - 20 - nodeW) / (colsN - 1)));
    let g = "";
    o.columns.forEach((col, ci) => {
      const hs = col.map((n) => Math.max(minH, n.value * k));
      const tot = hs.reduce((a, b) => a + b, 0) + pad * (col.length - 1);
      let y = 10 + (H - 20 - tot) / 2;
      col.forEach((n, i) => { pos[n.id] = { x: colX(ci), y, h: hs[i], out: 0, inn: 0, n, ci }; y += hs[i] + pad; });
    });
    const L2 = o.links.filter((l) => pos[l.from] && pos[l.to]).map((l) => Object.assign({}, l));
    L2.forEach((l) => { const a = pos[l.from], b = pos[l.to]; l.w = Math.max(1.2, l.value * k * (a.h / Math.max(minH, a.n.value * k))); l.wb = Math.max(1.2, l.value * k * (b.h / Math.max(minH, b.n.value * k))); });
    L2.slice().sort((x, y) => pos[x.to].y - pos[y.to].y).forEach((l) => { const a = pos[l.from]; l.y0 = a.y + a.out + l.w / 2; a.out += l.w; });
    L2.slice().sort((x, y) => pos[x.from].y - pos[y.from].y).forEach((l) => { const b = pos[l.to]; l.y1 = b.y + b.inn + l.wb / 2; b.inn += l.wb; });
    L2.forEach((l) => {
      const a = pos[l.from], b = pos[l.to];
      const x0 = o.rtl ? a.x : a.x + nodeW, x1 = o.rtl ? b.x + nodeW : b.x, mx = (x0 + x1) / 2;
      g += `<path d="M${x0} ${l.y0}C${mx} ${l.y0} ${mx} ${l.y1} ${x1} ${l.y1}" fill="none" stroke="${l.color}" stroke-opacity=".38" stroke-width="${((l.w + l.wb) / 2).toFixed(2)}" class="sk-l"><title>${esc(l.title || "")}</title></path>`;
    });
    Object.values(pos).forEach((p) => {
      g += `<rect x="${p.x}" y="${p.y}" width="${nodeW}" height="${p.h}" rx="2" fill="${p.n.color || "#1E2227"}"/>`;
      const last = p.ci === colsN - 1, first = p.ci === 0;
      let anchor, tx;
      if (o.rtl) { anchor = first ? "end" : last ? "start" : "end"; tx = first ? p.x - 6 : last ? p.x + nodeW + 6 : p.x - 6; }
      else { anchor = last ? "end" : "start"; tx = last ? p.x - 6 : p.x + nodeW + 6; }
      if (o.rtl && last) { anchor = "start"; tx = p.x + nodeW + 6; }
      if (o.rtl && first) { anchor = "end"; tx = p.x - 6; }
      g += `<text x="${tx}" y="${p.y + p.h / 2}" class="sk-t" text-anchor="${anchor}" dominant-baseline="middle">${esc(p.n.label)} <tspan class="sk-v">${nf(p.n.value)}</tspan></text>`;
    });
    return `<svg class="chart sankey" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || "")}">${g}</svg>`;
  }

  /* vertical grouped bars for projections */
  function colChart(o) {
    const W = o.w || 640, H = o.h || 260, m = { t: 16, r: 10, b: 34, l: 64 };
    const vals = o.groups.flatMap((g) => g.values);
    const step = niceMax((Math.max(0, ...vals) - Math.min(0, ...vals)) / 4);
    const max = Math.ceil(Math.max(0, ...vals) / step) * step, min = Math.floor(Math.min(0, ...vals) / step) * step;
    const Y = (v) => H - m.b - ((v - min) / (max - min)) * (H - m.t - m.b);
    const gw = (W - m.l - m.r) / o.groups.length, bw = Math.min(28, (gw - 16) / o.series.length);
    let g = "";
    ticks(min, max, Math.round((max - min) / step)).forEach((t) => (g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}" class="gl${Math.abs(t) < 1e-9 ? " zero" : ""}"/><text x="${m.l - 8}" y="${Y(t)}" class="ax" text-anchor="end" dominant-baseline="middle">${(o.fmt || nf)(t)}</text>`));
    o.groups.forEach((gr, gi) => {
      const x0 = m.l + gi * gw + (gw - bw * o.series.length - 4 * (o.series.length - 1)) / 2;
      gr.values.forEach((v, si) => {
        const y = Y(Math.max(0, v)), h = Math.abs(Y(v) - Y(0));
        g += `<rect x="${x0 + si * (bw + 4)}" y="${y}" width="${bw}" height="${Math.max(1, h)}" rx="3" fill="${o.series[si].color}" class="col" style="--i:${gi}"><title>${esc(o.series[si].name)} ${esc(gr.label)}: ${(o.fmt || nf)(v)}</title></rect>`;
      });
      g += `<text x="${m.l + gi * gw + gw / 2}" y="${H - m.b + 18}" class="ax" text-anchor="middle">${esc(gr.label)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || "")}" direction="ltr">${g}</svg>`;
  }

  window.TDL = { L, isEn, nf, omr, esc, clamp, store, hash, rng, allSites, site, sources, buyers, matName, siteName, wilName, midPrice, haversine, roadKm, ROAD, netPerT, candidates, allocate, totals, grade, advise, texture, pseudoQR, lineChart, barChart, donut, sankey, colChart, niceMax, wilCenters, userListings, resetAlloc: () => (_allocCache = null) };
})();
