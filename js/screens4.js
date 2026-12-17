/* Tadweer Exchange — screens part 4: term contracts, auctions, clearing, membership, market data, sector data, rulebook */
(function () {
  "use strict";
  const T = TDL, { L, nf, esc, store } = TDL;
  const { $, $$, icon, modal, closeModal, toast } = TDA;
  const X = TDX, U = TDXUI;
  const { pf, num, sgn, dirCls, sim, spark } = U;
  const S = window.SCREENS;
  const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"], MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mon = (y, m) => { const d = new Date(Date.UTC(y, m, 1)); return L(MONTHS_AR[d.getUTCMonth()], MONTHS_EN[d.getUTCMonth()]) + " " + d.getUTCFullYear(); };
  const nowM = () => { const d = new Date(Date.now() + 4 * 3600e3); return [d.getUTCFullYear(), d.getUTCMonth()]; };
  const head = (eb, h1, p, extra) => `<div class="page-head"><div><span class="eyebrow">${eb}</span><h1>${h1}</h1><p>${p}</p></div><div class="row">${extra || ""}</div></div>`;
  const copyText = (txt) => {
    const done = () => toast(L("نُسخ النص", "Copied"));
    try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(txt).then(done, fb); return; } } catch (e) {}
    fb();
    function fb() { const ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast(L("انسخ يدوياً من المربع", "Copy manually from the box")); } ta.remove(); }
  };
  window.TDcopy = copyText;

  /* ================= TERM / FORWARD SUPPLY CONTRACTS ================= */
  function offers() {
    const [y, m] = nowM();
    const px = (s, k) => X.gradePrice(s, Math.round((X.quote(s).last * k) / X.instr(s).tick) * X.instr(s).tick, "B");
    return [
      { id: "TRM-101", sym: "MRB-FIN", side: "sell", party: "S-011", wil: "المضيبي", tpm: 200, months: 6, start: [y, m + 1], pricing: "fixed", price: px("MRB-FIN", 1.03), grade: "A", basis: "FCA" },
      { id: "TRM-102", sym: "CRD-DST", side: "buy", party: "B-022", wil: "المضيبي", tpm: 1000, months: 12, start: [y, m + 1], pricing: "index", price: px("CRD-DST", 1), collar: 10, grade: "B", basis: "DAP" },
      { id: "TRM-103", sym: "LMS-FIN", side: "sell", party: "S-014", wil: "إبراء", tpm: 600, months: 12, start: [y, m + 2], pricing: "fixed", price: px("LMS-FIN", 0.98), grade: "B", basis: "FCA" },
      { id: "TRM-104", sym: "MRB-SLR", side: "buy", party: "B-021", wil: "القابل", tpm: 300, months: 6, start: [y, m + 1], pricing: "fixed", price: px("MRB-SLR", 0.95), grade: "B", basis: "FCA" },
      { id: "TRM-105", sym: "STL-SCR", side: "sell", party: "S-015", wil: "المضيبي", tpm: 40, months: 12, start: [y, m + 1], pricing: "index", price: px("STL-SCR", 1), collar: 8, grade: "B", basis: "FCA" },
      { id: "TRM-106", sym: "WOD-SAW", side: "buy", party: "B-026", wil: "أدم", tpm: 40, months: 6, start: [y, m + 2], pricing: "fixed", price: px("WOD-SAW", 1.02), grade: "B", basis: "DAP" }
    ];
  }
  function schedule(o) {
    const R = T.rng(T.hash("term:" + o.sym + o.months)), out = [];
    let ix = 1;
    for (let k = 0; k < o.months; k++) {
      ix *= 1 + (R() - 0.47) * 0.035;
      const raw = o.price * ix, lo = o.price * (1 - (o.collar || 0) / 100), hi = o.price * (1 + (o.collar || 0) / 100);
      out.push({ k, idx: ix, p: o.pricing === "index" ? Math.min(hi, Math.max(lo, raw)) : o.price, raw });
    }
    return out;
  }
  function termCard(o, mine) {
    const i = X.instr(o.sym), tot = o.tpm * o.months, sch = schedule(o), val = sch.reduce((a, s) => a + s.p * o.tpm, 0);
    return `<div class="term ${o.side}"><div class="row between"><div class="row" style="gap:8px"><span class="side ${o.side}">${o.side === "sell" ? L("عرض توريد", "Supply offer") : L("طلب توريد", "Supply bid")}</span><b dir="ltr">${o.sym}</b><span class="xs muted">${esc(U.iname(o.sym))}</span></div><span class="xs muted" dir="ltr">${o.id}</span></div>
      <div class="term-big">${num(nf(o.tpm))} <small>${L("طن/شهر ×", "t/month ×")}</small> ${num(o.months)} <small>${L("أشهر", "months")}</small></div>
      <div class="kv3"><div><small>${L("التسعير", "Pricing")}</small><b>${o.pricing === "fixed" ? L("ثابت", "Fixed") : L("مربوط بالمؤشر", "Index-linked")}</b></div><div><small>${L("سعر الأساس", "Base price")}</small><b>${num(pf(o.price))}</b></div><div><small>${o.pricing === "index" ? L("نطاق الحماية", "Collar") : L("الدرجة", "Grade")}</small><b>${o.pricing === "index" ? num("±" + o.collar + "%") : o.grade}</b></div></div>
      <div class="xs muted">${L("البدء", "Start")} ${mon(o.start[0], o.start[1])} · ${o.basis === "FCA" ? L("تسليم أرض المحجر", "FCA quarry") : L("تسليم موقع المشتري", "DAP buyer's site")} · <span class="code">${o.party || L("أنت", "You")}</span> ${o.wil ? esc(T.wilName(o.wil)) : ""}</div>
      <div class="row between mt1"><span class="small">${L("الإجمالي", "Total")} <b>${num(nf(tot))}</b> ${L("طن", "t")} · ≈ <b>${num(nf(val))}</b> ${L("ر.ع", "OMR")}</span>${mine ? `<span class="badge ${o.st === "accepted" ? "gr" : "cu"}">${o.st === "accepted" ? L("مقبول — بانتظار التوقيع وضمان الأداء", "Accepted — awaiting signature & performance bond") : L("مطروح للأعضاء", "Posted to members")}</span>` : `<button class="btn btn-dark btn-xs" data-accept="${o.id}">${o.side === "sell" ? L("قبول الشراء", "Accept & buy") : L("قبول التوريد", "Accept & supply")}</button>`}</div></div>`;
  }
  S.forwards = {
    html() {
      const my = store.get("tdx_terms", []);
      const [y, m] = nowM();
      return `<div class="page"><div class="wrap">
        ${head(L("عقود التوريد الدوري", "Term supply contracts"), L("توريد شهري مضمون بسعر ثابت أو مربوط بالمؤشر", "Guaranteed monthly supply at a fixed or index-linked price"), L("للمصانع التي تحتاج إمداداً منتظماً: عقد آجل يحدّد الكمية الشهرية والمدة والدرجة وأساس التسليم. التسعير ثابت، أو مربوط بمؤشر تدوير مع نطاق حماية (سقف وأرضية).", "For plants needing steady feedstock: a forward contract fixing monthly tonnage, tenor, grade and delivery basis. Price is fixed, or linked to the Tadweer index within a collar (cap and floor)."), sim())}
        <div class="grid g3 term-grid">${offers().map((o) => termCard(o)).join("")}</div>
        <div class="split mt3">
          <form class="card" id="tf"><h3>${L("اطرح عقد توريد", "Post a term contract")}</h3>
            <div class="frow"><div class="field"><label>${L("الجهة", "Side")}</label><select class="inp" name="side"><option value="buy">${L("أحتاج توريداً (مشترٍ)", "I need supply (buyer)")}</option><option value="sell">${L("أوفّر توريداً (بائع)", "I offer supply (seller)")}</option></select></div>
              <div class="field"><label>${L("الرمز", "Symbol")}</label><select class="inp" name="sym">${X.INSTR.map((i) => `<option value="${i.sym}" ${i.sym === "MRB-FIN" ? "selected" : ""}>${i.sym} — ${esc(U.iname(i.sym))}</option>`).join("")}</select></div></div>
            <div class="frow"><div class="field"><label>${L("طن/شهر", "t/month")}</label><input class="inp" type="number" name="tpm" min="25" step="25" value="200"></div><div class="field"><label>${L("المدة (أشهر)", "Tenor (months)")}</label><input class="inp" type="number" name="months" min="3" max="24" value="6"></div></div>
            <div class="frow"><div class="field"><label>${L("شهر البدء", "Start month")}</label><select class="inp" name="start">${[1, 2, 3].map((k) => `<option value="${k}">${mon(y, m + k)}</option>`).join("")}</select></div><div class="field"><label>${L("الدرجة", "Grade")}</label><select class="inp" name="grade"><option>A</option><option selected>B</option><option>C</option></select></div></div>
            <div class="frow"><div class="field"><label>${L("التسعير", "Pricing")}</label><select class="inp" name="pricing"><option value="fixed">${L("ثابت", "Fixed")}</option><option value="index">${L("مربوط بالمؤشر", "Index-linked")}</option></select></div><div class="field"><label>${L("سعر الأساس ر.ع/طن", "Base price OMR/t")}</label><input class="inp" type="number" name="price" step="0.05"></div></div>
            <div class="frow"><div class="field"><label>${L("نطاق الحماية ±%", "Collar ±%")}</label><input class="inp" type="number" name="collar" min="0" max="30" value="10"></div><div class="field"><label>${L("أساس التسليم", "Delivery basis")}</label><select class="inp" name="basis"><option value="FCA">${L("أرض المحجر", "FCA quarry")}</option><option value="DAP">${L("موقع المشتري", "DAP buyer site")}</option></select></div></div>
            <button class="btn btn-primary" type="submit">${icon("send")} ${L("اطرح للأعضاء (محاكاة)", "Post to members (simulated)")}</button>
          </form>
          <div><div class="card"><div class="card-head"><div><h3>${L("جدول الأسعار الشهري", "Monthly price schedule")}</h3><p class="sub" id="tsub"></p></div><div class="legend"><span><i style="background:#B8742A"></i>${L("سعر العقد", "Contract price")}</span><span><i style="background:#8A929A"></i>${L("سعر المؤشر بلا حماية", "Uncollared index price")}</span></div></div><div id="tchart"></div><div class="kpis mt1" id="tk" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))"></div></div>
            <div class="card mt2"><h3>${L("كيف يعمل العقد", "How it works")}</h3><ul class="small"><li>${L("<b>ثابت:</b> سعر واحد لكل الأشهر؛ يحمي المصنع من تقلّب الأسعار.", "<b>Fixed:</b> one price for every month; shields the plant from volatility.")}</li><li>${L("<b>مربوط بالمؤشر:</b> سعر الشهر = سعر الأساس × (متوسط مؤشر TIX للشهر ÷ مؤشر يوم التوقيع)، ضمن سقف وأرضية.", "<b>Index-linked:</b> month price = base × (TIX monthly average ÷ TIX at signing), within cap and floor.")}</li><li>${L("ضمان أداء 5% من قيمة شهر واحد يُودَع لدى حساب الضمان، ويُصادَر عند الإخلال بالتوريد أو الاستلام.", "A 5% performance bond of one month's value sits in escrow, forfeited on failure to deliver or take delivery.")}</li><li>${L("كل شحنة شهرية تمر بالمقاصة نفسها: بيان بيئة، تذكرة ميزان، فحص، وتسوية T+2.", "Each monthly shipment clears the same way: be'ah manifest, weighbridge ticket, inspection, T+2 settlement.")}</li><li>${L("نقص التوريد عن 90% من الكمية الشهرية يُعوَّض بالشراء البديل من البورصة على حساب الطرف المخلّ.", "Shortfall below 90% of monthly volume is covered by a buy-in on the exchange at the defaulting party's cost.")}</li></ul></div>
            <div class="card mt2"><h3>${L("عقودي", "My term contracts")}</h3><div id="myTerms">${my.length ? my.map((o) => termCard(o, true)).join("") : `<p class="small muted mb0">${L("لا عقود بعد.", "None yet.")}</p>`}</div></div>
          </div>
        </div></div></div>`;
    },
    mount(root) {
      const f = $("#tf", root);
      const setPx = () => (f.price.value = pf(X.quote(f.sym.value).last));
      setPx();
      const cur = () => { const [y, m] = nowM(); return { id: "TRM-" + (900 + store.get("tdx_terms", []).length + 1), sym: f.sym.value, side: f.side.value, tpm: +f.tpm.value || 0, months: Math.min(24, Math.max(3, +f.months.value || 6)), start: [y, m + +f.start.value], pricing: f.pricing.value, price: +f.price.value || 0, collar: +f.collar.value || 0, grade: f.grade.value, basis: f.basis.value }; };
      const draw = () => {
        const o = cur(), sch = schedule(o);
        $("#tsub", root).textContent = `${o.sym} · ${nf(o.tpm)} ${L("طن/شهر", "t/mo")} · ${o.pricing === "fixed" ? L("ثابت", "fixed") : L("مربوط بالمؤشر ±", "index-linked ±") + o.collar + "%"}`;
        $("#tchart", root).innerHTML = T.lineChart({ w: innerWidth < 640 ? 420 : 640, h: 240, yMin: 0, series: [{ name: "raw", color: "#8A929A", dash: "4 4", width: 1.6, pts: sch.map((s) => [s.k + 1, o.price * s.idx]) }, { name: "p", color: "#B8742A", width: 2.6, dots: true, pts: sch.map((s) => [s.k + 1, s.p]) }], xTicks: sch.map((s) => s.k + 1).filter((k, i) => i % Math.ceil(o.months / 8) === 0), xFmt: (v) => L("ش", "M") + v, yTitle: L("ر.ع/طن", "OMR/t"), label: "schedule" });
        const val = sch.reduce((a, s) => a + s.p * o.tpm, 0), bond = 0.05 * o.price * o.tpm;
        $("#tk", root).innerHTML = [[L("إجمالي الكمية", "Total volume"), nf(o.tpm * o.months), L(" طن", " t")], [L("القيمة التقديرية", "Est. value"), nf(val), L(" ر.ع", " OMR")], [L("متوسط السعر", "Avg price"), pf(val / (o.tpm * o.months || 1), 3), ""], [L("ضمان الأداء", "Performance bond"), nf(bond), L(" ر.ع", " OMR")], [L("رسوم البورصة (لكل طرف)", "Exchange fee (per side)"), nf(X.feePerT(o.sym, o.price) * o.tpm * o.months), L(" ر.ع", " OMR")]].map((k) => `<div class="kpi"><div class="l">${k[0]}</div><div class="v">${num(k[1])}<small>${k[2]}</small></div></div>`).join("");
      };
      f.sym.addEventListener("change", () => { setPx(); draw(); });
      f.addEventListener("input", draw);
      f.addEventListener("submit", (e) => { e.preventDefault(); const o = Object.assign(cur(), { st: "posted" }); const my = store.get("tdx_terms", []); my.unshift(o); store.set("tdx_terms", my); toast(L("طُرح العقد " + o.id + " للأعضاء (محاكاة)", "Contract " + o.id + " posted (simulated)")); TDA.render(); });
      root.addEventListener("click", (e) => { const b = e.target.closest("[data-accept]"); if (!b) return; const o = offers().find((x) => x.id === b.dataset.accept); const my = store.get("tdx_terms", []); if (!my.some((x) => x.id === o.id)) { my.unshift(Object.assign({}, o, { st: "accepted", side: o.side === "sell" ? "buy" : "sell", party: o.party })); store.set("tdx_terms", my); } toast(L("قُبل العرض " + o.id + " — بانتظار التوقيع وضمان الأداء", "Accepted " + o.id + " — awaiting signature & bond")); TDA.render(); });
      draw();
    }
  };

  /* ================= AUCTIONS ================= */
  function auctions() {
    const ses = X.session(), d0 = X.dayStart(ses.key);
    const at = (days, h) => d0 + days * 864e5 + h * 3600e3;
    return [
      { id: "AUC-26-014", sym: "MRB-BLK", seller: "S-011", wil: "المضيبي", t: 5000, minLots: 20, open: at(-1, 9), close: at(3, 12), insp: at(1, 8), title: L("تصفية ساحة محجر: 5,000 طن كتل وبقايا رخام", "Quarry yard clearance: 5,000 t marble block offcuts"), grade: L("مختلط B/C — شهادة جودة WP-2026-04417", "Mixed B/C — certificate WP-2026-04417"), divisible: true },
      { id: "AUC-26-016", sym: "STL-SCR", seller: "S-015", wil: "المضيبي", t: 60, minLots: 12, open: at(0, 9), close: at(1, 13), insp: at(0, 10), title: L("60 طن قصاصات حديد — دفعة واحدة", "60 t steel offcuts — single lot"), grade: "B", divisible: false },
      { id: "AUC-26-015", sym: "LMS-FIN", seller: "S-014", wil: "إبراء", t: 1200, minLots: 8, open: at(2, 9), close: at(9, 12), insp: at(5, 8), title: L("1,200 طن ناعم حجر جيري", "1,200 t limestone fines"), grade: "A", divisible: true },
      { id: "AUC-26-011", sym: "CRD-DST", seller: "S-013", wil: "سناو", t: 3000, minLots: 10, open: at(-9, 9), close: at(-4, 12), insp: at(-7, 8), title: L("3,000 طن غبار كسارات", "3,000 t crusher dust"), grade: "B", divisible: true }
    ];
  }
  function aucResult(a) {
    const i = X.instr(a.sym), R = T.rng(T.hash(a.id)), ref = X.history(a.sym).slice(-5)[0].c, lots = a.t / i.lot;
    const bids = Array.from({ length: 7 }, (_, k) => ({ who: "B-0" + (29 + ((R() * 19) | 0)), p: Math.round((ref * (0.86 + R() * 0.22)) / i.tick) * i.tick, lots: Math.max(a.minLots, Math.round((lots * (0.1 + R() * 0.35)) / 5) * 5), k })).sort((x, y) => y.p - x.p || x.k - y.k);
    let left = lots; bids.forEach((b) => { b.alloc = Math.max(0, Math.min(left, b.lots)); left -= b.alloc; });
    const reserve = Math.round((ref * 0.9) / i.tick) * i.tick;
    bids.forEach((b) => { if (b.p < reserve) { left += b.alloc; b.alloc = 0; b.below = true; } });
    return { bids, reserve, sold: lots - left, lots };
  }
  const cd = (ms) => { if (ms <= 0) return L("انتهى", "Closed"); const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 3600e3), m = Math.floor((ms % 3600e3) / 60e3), s = Math.floor((ms % 60e3) / 1e3); return (d ? d + L(" ي ", "d ") : "") + String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); };
  const dt = (ts) => { const d = new Date(ts + 4 * 3600e3); return d.getUTCDate() + "/" + (d.getUTCMonth() + 1) + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
  S.auctions = {
    html() {
      const now = Date.now(), as = auctions(), my = store.get("tdx_bids", []);
      const st = (a) => (now < a.open ? "soon" : now < a.close ? "live" : "done");
      const card = (a) => {
        const s = st(a), i = X.instr(a.sym), mine = my.filter((b) => b.auc === a.id);
        return `<div class="auc ${s}"><div class="auc-ph">${T.texture(i.mat, a.id, 520, 160)}<span class="badge ${s === "live" ? "gr" : s === "soon" ? "cu" : "dk"}">${s === "live" ? L("مفتوح لتلقّي العطاءات", "Open for bids") : s === "soon" ? L("قريباً", "Upcoming") : L("أُغلق", "Closed")}</span></div>
          <div class="auc-bd"><div class="row between"><b dir="ltr">${a.sym}</b><span class="xs muted" dir="ltr">${a.id}</span></div><h3>${esc(a.title)}</h3>
            <div class="kv3"><div><small>${L("الكمية", "Quantity")}</small><b>${num(nf(a.t))}</b> <small>${L("طن", "t")}</small></div><div><small>${L("الحد الأدنى للعطاء", "Min bid")}</small><b>${a.divisible ? num(nf(a.minLots)) + L(" لوت", " lots") : L("كامل الدفعة", "Whole lot")}</b></div><div><small>${L("البائع", "Seller")}</small><b><span class="code">${a.seller}</span></b></div></div>
            <div class="xs muted">${esc(a.grade)} · ${esc(T.wilName(a.wil))} · ${L("معاينة", "Inspection")} ${num(dt(a.insp))}</div>
            <div class="auc-cd"><span class="xs muted">${s === "soon" ? L("يفتح خلال", "Opens in") : s === "live" ? L("يُغلق خلال", "Closes in") : L("أُغلق", "Closed")} ${s !== "done" ? "" : num(dt(a.close))}</span>${s !== "done" ? `<b class="num" dir="ltr" data-cd="${s === "soon" ? a.open : a.close}">${cd((s === "soon" ? a.open : a.close) - now)}</b>` : ""}</div>
            ${mine.length ? `<div class="sealed">${icon("shield")} ${L("عطاؤك مختوم", "Your bid is sealed")} · <span dir="ltr">${mine[0].receipt}</span></div>` : ""}
            ${s === "live" ? `<button class="btn btn-primary btn-sm" data-bid="${a.id}">${L("قدّم عطاءً مختوماً", "Submit a sealed bid")}</button>` : s === "done" ? `<button class="btn btn-ghost btn-sm" data-res="${a.id}">${L("النتائج", "Results")}</button>` : `<span class="small muted">${L("سجّل اهتمامك من صفحة العضوية", "Register interest via Membership")}</span>`}
          </div></div>`;
      };
      return `<div class="page"><div class="wrap">
        ${head(L("المزادات", "Auctions"), L("مزادات بعطاءات مختومة للدفعات الكبيرة", "Sealed-bid auctions for large lots"), L("حين يحتاج محجر لتصفية ساحته أو يملك دفعة أكبر من سيولة الدفتر اليومية، تُطرح في مزاد مجدول: معاينة، عطاءات مختومة لا يراها أحد، ثم فتح العطاءات وتخصيص الكمية بالأعلى سعراً فالأسبق وقتاً.", "When a quarry must clear its yard, or holds a lot larger than daily book liquidity, it goes to a scheduled auction: inspection, sealed bids nobody can see, then opening and allocation by highest price, then earliest time."), sim())}
        <div class="grid g2 auc-grid">${as.map(card).join("")}</div>
        <div class="grid g3 mt3">
          <div class="card"><h3>${L("نوع المزاد", "Format")}</h3><p class="small mb0">${L("عطاء مختوم بالسعر الأول (يدفع كل فائز سعر عطائه). للدفعات القابلة للتجزئة يُخصَّص بالأعلى سعراً حتى نفاد الكمية؛ وعند التساوي يتقدّم الأسبق.", "First-price sealed bid (each winner pays their bid). Divisible lots are allocated from the highest bid down until exhausted; ties go to the earliest bid.")}</p></div>
          <div class="card"><h3>${L("السعر الاحتياطي وضمان العطاء", "Reserve & bid bond")}</h3><p class="small mb0">${L("للبائع سعر احتياطي غير معلن. يُحجز ضمان عطاء 5% من قيمة العطاء في حساب الضمان ويُعاد لغير الفائزين فور الفتح.", "The seller sets an undisclosed reserve. A 5% bid bond is held in escrow and released to non-winners at opening.")}</p></div>
          <div class="card"><h3>${L("بعد الترسية", "After award")}</h3><p class="small mb0">${L("تتحوّل الترسية إلى صفقات عادية تمر بالمقاصة: تمويل الضمان خلال 24 ساعة، بيان بيئة لكل شحنة، وتسليم وفق جدول المزاد.", "Awards become ordinary trades that clear normally: escrow funded within 24 h, a be'ah manifest per truck, delivery per the auction schedule.")}</p></div>
        </div>
      </div></div>`;
    },
    mount(root) {
      const iv = setInterval(() => { const now = Date.now(); $$("[data-cd]", root).forEach((el) => { const ms = +el.dataset.cd - now; el.textContent = cd(ms); if (ms <= 0) { clearInterval(iv); TDA.render(); } }); }, 1000);
      root.addEventListener("click", (e) => {
        const b = e.target.closest("[data-bid]"), r = e.target.closest("[data-res]");
        if (b) {
          const a = auctions().find((x) => x.id === b.dataset.bid), i = X.instr(a.sym), lots = a.t / i.lot, ref = X.quote(a.sym).last;
          modal(`<h3>${L("عطاء مختوم", "Sealed bid")} · <span dir="ltr">${a.id}</span></h3><p class="small muted">${esc(a.title)}</p>
            <form id="bf"><div class="frow"><div class="field"><label>${L("السعر ر.ع/طن", "Price OMR/t")}</label><input class="inp" type="number" name="p" step="${i.tick}" value="${pf(ref)}" required></div><div class="field"><label>${L("الكمية (لوت)", "Quantity (lots)")}</label><input class="inp" type="number" name="lots" min="${a.divisible ? a.minLots : lots}" max="${lots}" value="${a.divisible ? a.minLots : lots}" ${a.divisible ? "" : "readonly"} required></div></div>
            <p class="small" id="bfv"></p><p class="xs muted">${L("لا يرى أحد عطاءك — ولا البائع — حتى موعد الفتح. يُحجز ضمان 5% من القيمة.", "Nobody — not even the seller — sees your bid until opening. A 5% bond is held.")}</p>
            <div class="row"><button class="btn btn-primary" type="submit">${icon("shield")} ${L("ختم وإرسال", "Seal & submit")}</button><button class="btn btn-ghost" type="button" data-close>${L("إلغاء", "Cancel")}</button></div></form>`, (card) => {
            const f = $("#bf", card); const upd = () => { const v = +f.p.value * +f.lots.value * i.lot; $("#bfv", card).innerHTML = `${L("قيمة العطاء", "Bid value")} <b>${num(nf(v))}</b> ${L("ر.ع · ضمان", "OMR · bond")} <b>${num(nf(v * 0.05))}</b> ${L("ر.ع", "OMR")}`; }; f.addEventListener("input", upd); upd();
            f.addEventListener("submit", (ev) => { ev.preventDefault(); const bids = store.get("tdx_bids", []); const receipt = "SB-" + (T.hash(a.id + f.p.value + f.lots.value + Date.now()) % 1e8).toString(16).toUpperCase().padStart(7, "0"); bids.unshift({ auc: a.id, p: +f.p.value, lots: +f.lots.value, ts: Date.now(), receipt }); store.set("tdx_bids", bids); closeModal(); toast(L("خُتم العطاء — الإيصال ", "Bid sealed — receipt ") + receipt); TDA.render(); });
          });
        }
        if (r) {
          const a = auctions().find((x) => x.id === r.dataset.res), res = aucResult(a), i = X.instr(a.sym);
          modal(`<h3>${L("نتائج", "Results")} · <span dir="ltr">${a.id}</span></h3><p class="small muted">${esc(a.title)} · ${L("السعر الاحتياطي (يُعلن بعد الفتح)", "Reserve (disclosed after opening)")}: <b>${num(pf(res.reserve))}</b></p>
            <div class="tbl-wrap"><table class="tbl mini"><thead><tr><th>${L("المزايد", "Bidder")}</th><th class="n">${L("السعر", "Price")}</th><th class="n">${L("مطلوب (لوت)", "Bid lots")}</th><th class="n">${L("مخصّص", "Awarded")}</th></tr></thead><tbody>${res.bids.map((b) => `<tr class="${b.alloc ? "" : "muted"}"><td><span class="code">${b.who}</span></td><td class="n">${num(pf(b.p))}</td><td class="n">${num(nf(b.lots))}</td><td class="n">${b.alloc ? `<b>${num(nf(b.alloc))}</b>` : b.below ? L("دون الاحتياطي", "below reserve") : "—"}</td></tr>`).join("")}</tbody></table></div>
            <p class="small mt1">${L("المباع", "Sold")} <b>${num(nf(res.sold * i.lot))}</b> ${L("من", "of")} ${num(nf(a.t))} ${L("طن", "t")} ${sim()}</p><div class="row"><button class="btn btn-ghost" data-close>${L("إغلاق", "Close")}</button></div>`);
        }
      });
      return () => clearInterval(iv);
    }
  };

  /* ================= CLEARING & SETTLEMENT ================= */
  const STEPS = [
    ["تأكيد الصفقة", "Trade confirmation", "تُصدر البورصة تأكيداً للطرفين بالرمز والكمية والسعر والدرجة وأساس التسليم، مع رمزَي الطرفين فقط.", "The exchange confirms symbol, quantity, price, grade and delivery basis to both sides, showing only member codes."],
    ["تمويل حساب الضمان", "Escrow funding", "يموّل المشتري خلال 24 ساعة حساب ضمان لدى بنك أو مزوّد دفع مرخّص. البورصة لا تحتفظ بالأموال.", "Within 24 h the buyer funds an escrow at a licensed bank or payment provider. The exchange never holds the money."],
    ["بيان نقل بيئة", "be'ah manifest", "يُدخل البائع رقم بيان نقل المخلّفات الصادر من منظومة بيئة. لا شحنة بدون مانيفست.", "The seller enters the waste-transport manifest number issued in be'ah's system. No manifest, no shipment."],
    ["الإرسال وتذكرة الميزان", "Dispatch & weighbridge", "تُوزن الشاحنة على ميزان معتمد (إجمالي − فارغ = صافي). سماح ±2%، وما زاد يُسوّى بسعر الصفقة.", "The truck is weighed on a certified bridge (gross − tare = net). ±2% tolerance; beyond that, settled at trade price."],
    ["الاستلام والفحص", "Receipt & inspection", "يؤكد المشتري الاستلام. للمشتري 48 ساعة لرفع مطالبة جودة مدعومة بنتيجة مختبر شريك.", "The buyer confirms receipt and has 48 h to raise a quality claim backed by a partner-lab result."],
    ["التسوية T+2", "T+2 settlement", "بعد يومي عمل من الاستلام يُفرج عن المبلغ للبائع ناقصاً الرسوم، وتُصدر فاتورة وكشف تسوية.", "Two business days after receipt, funds are released to the seller net of fees, with invoice and settlement statement."]
  ];
  function demoFill() {
    const q = X.quote("MRB-FIN"), c = X.costs({ sym: "MRB-FIN", price: q.last, grade: "B", km: 38, tonnes: 50 });
    return { id: "DEMO-1", demo: true, sym: "MRB-FIN", side: "buy", price: q.last, lots: 2, t: 50, grade: "B", incoterm: "FCA", window: "14", cp: "S-011", cpWil: "المضيبي", km: 38, ts: Date.now(), c, clr: { stage: 1 } };
  }
  S.clearing = {
    html(params) {
      const my = X.my(), fills = my.fills;
      return `<div class="page"><div class="wrap">
        ${head(L("المقاصة والتسوية", "Clearing & settlement"), L("من الصفقة إلى الدفع: ستّ خطوات مضمونة", "From trade to payment: six secured steps"), L("المقاصة هي ما يجعل البورصة أسهل للشركات من منصّة إعلانات: الطرفان لا يتعاملان بالثقة الشخصية بل بقواعد ثابتة، وحساب ضمان، ووزن معتمد، وبيان نقل نظامي.", "Clearing is what makes an exchange easier for companies than a listings platform: counterparties rely on fixed rules, escrow, certified weights and a lawful manifest — not personal trust."), sim())}
        <div class="clr-steps">${STEPS.map((s, k) => `<div class="clr-step"><span class="k">${k + 1}</span><h4>${L(s[0], s[1])}</h4><p>${L(s[2], s[3])}</p></div>`).join("")}</div>
        <div class="split-r mt3">
          <div class="card" id="clrSim"></div>
          <div><div class="card"><div class="field mb0"><label>${L("اختر صفقة للمتابعة", "Choose a trade to follow")}</label><select class="inp" id="fillSel">${fills.map((f) => `<option value="${f.id}">${f.sym} · ${f.side === "buy" ? L("شراء", "buy") : L("بيع", "sell")} ${nf(f.t)} ${L("ط", "t")} @ ${pf(f.price)} · ${X.hhmm(f.ts)}</option>`).join("")}<option value="DEMO-1">${L("صفقة تجريبية: شراء 50 طن MRB-FIN", "Demo trade: buy 50 t MRB-FIN")}</option></select></div>${fills.length ? "" : `<p class="xs muted mt1 mb0">${L("لا صفقات لك بعد — نعرض صفقة تجريبية. نفّذ أمراً من", "You have no trades yet — showing a demo trade. Execute one from")} <a href="#/trade">${L("إدخال أمر", "Order entry")}</a>.</p>`}</div>
            <div class="card mt2"><h3>${L("حساب الضمان", "Escrow")}</h3><p class="small mb0">${L("يُفتح حساب الضمان لدى بنك عُماني أو مزوّد دفع مرخّص من البنك المركزي العُماني، باسم الصفقة. البورصة تُصدر التعليمات (حجز/إفراج/ردّ) ولا تلمس الأموال. هذا نموذج تصوّري يتطلّب اتفاقية مع جهة مرخّصة.", "Escrow sits with an Omani bank or a CBO-licensed payment provider, per trade. The exchange issues instructions (hold/release/refund) and never touches funds. This is a concept that requires an agreement with a licensed provider.")}</p></div>
            <div class="card mt2"><h3>${L("النزاعات ومطالبات الجودة", "Disputes & quality claims")}</h3><ol class="small mb0"><li>${L("مطالبة خلال 48 ساعة مع صور وتذكرة الميزان.", "Claim within 48 h with photos and weighbridge ticket.")}</li><li>${L("عيّنة ثانية يفحصها مختبر شريك مستقل؛ نتيجته ملزمة فنياً.", "A second sample tested by an independent partner lab; its result is technically binding.")}</li><li>${L("اختلاف الدرجة يُسوّى آلياً بجدول علاوات/خصومات الدرجات.", "Grade differences settle automatically via the grade premium/discount table.")}</li><li>${L("ما لا يُحل خلال 5 أيام عمل يُحال إلى لجنة فض النزاعات ثم التحكيم وفق القانون العُماني.", "Unresolved after 5 business days → disputes committee, then arbitration under Omani law.")}</li></ol></div>
            <div class="card mt2"><h3>${L("التعثّر", "Defaults")}</h3><ul class="small mb0"><li>${L("مشترٍ لم يموّل الضمان خلال 24 ساعة: تُلغى الصفقة، غرامة 5% للبائع، وتعليق مؤقت.", "Buyer fails to fund within 24 h: trade void, 5% penalty to seller, temporary suspension.")}</li><li>${L("بائع لم يسلّم في النافذة: شراء بديل من الدفتر على حسابه ومصادرة ضمان الأداء.", "Seller fails to deliver in the window: buy-in from the book at their cost, performance bond forfeited.")}</li></ul></div>
          </div>
        </div></div></div>`;
    },
    mount(root) {
      const sel = $("#fillSel", root);
      let demo = demoFill();
      const get = () => (sel.value === "DEMO-1" ? demo : X.my().fills.find((f) => f.id === sel.value));
      const persist = () => { if (sel.value !== "DEMO-1") X.save(); };
      const draw = () => {
        const f = get(), c = f.clr, i = X.instr(f.sym);
        const bizDays = (ts, n) => { let t = ts; let k = 0; while (k < n) { t += 864e5; const dow = new Date(t + 4 * 3600e3).getUTCDay(); if (dow !== 5 && dow !== 6) k++; } return t; };
        const net = c.net != null ? c.net : f.t;
        const qtyAdj = Math.abs(net - f.t) / f.t > 0.02 ? net : f.t;
        const grade = c.lab || f.grade;
        const P = X.gradePrice(f.sym, f.price, grade);
        const value = P * qtyAdj, fee = X.feePerT(f.sym, P) * qtyAdj, freight = f.incoterm === "DAP" ? f.km * X.RATE * qtyAdj : 0;
        const stepState = (k) => (c.stage > k + 1 ? "done" : c.stage === k + 1 ? "cur" : "");
        const manOK = /^[A-Za-z0-9\-\/]{6,}$/.test(c.manifest || "");
        let body = "";
        if (c.stage === 1) body = `<p class="small">${L("صفقة مؤكَّدة. الطرف المقابل:", "Confirmed trade. Counterparty:")} <span class="code">${f.cp}</span> (${esc(T.wilName(f.cpWil))}).</p><button class="btn btn-dark btn-sm" data-go="2">${L("متابعة إلى تمويل الضمان", "Proceed to escrow funding")}</button>`;
        if (c.stage === 2) body = `<p class="small">${L("المبلغ المطلوب في حساب الضمان:", "Amount to fund in escrow:")} <b>${num(nf(f.price * f.t + X.feePerT(f.sym, f.price) * f.t + (f.incoterm === "DAP" ? f.km * X.RATE * f.t : 0), 2))}</b> ${L("ر.ع (القيمة + رسوم المشتري", "OMR (value + buyer fee")}${f.incoterm === "DAP" ? L(" + النقل", " + freight") : ""}).</p><button class="btn btn-dark btn-sm" data-go="3">${icon("shield")} ${L("تأكيد التمويل (محاكاة بنكية)", "Confirm funding (simulated bank)")}</button>`;
        if (c.stage === 3) body = `<div class="field"><label>${L("رقم بيان نقل المخلّفات (بيئة)", "be'ah waste-transport manifest no.")}</label><input class="inp" id="manIn" placeholder="${L("مثال تجريبي: MNF-2026-118204", "Demo example: MNF-2026-118204")}" value="${esc(c.manifest || "")}" dir="ltr"></div>
          <div class="no-man ${manOK ? "ok" : ""}">${manOK ? icon("check") + " " + L("البيان مسجّل — يمكن إرسال الشحنة", "Manifest recorded — dispatch allowed") : icon("shield") + " " + L("لا شحنة بدون مانيفست", "No manifest, no shipment")}</div>
          <button class="btn btn-dark btn-sm mt1" data-go="4" ${manOK ? "" : "disabled"}>${icon("truck")} ${L("إرسال الشحنة", "Dispatch")}</button><p class="xs muted mt1 mb0">${L("الرقم يُتحقّق منه مستقبلاً عبر تكامل مع منظومة بيئة؛ في هذا النموذج نتحقّق من الصيغة فقط.", "In production the number would be verified via integration with be'ah; this prototype only checks the format.")}</p>`;
        if (c.stage === 4) { const g = c.gross || +(f.t + 15.2).toFixed(2), ta = c.tare || 15.2; body = `<div class="frow"><div class="field"><label>${L("الوزن الإجمالي (طن)", "Gross (t)")}</label><input class="inp" type="number" step="0.01" id="gIn" value="${g}"></div><div class="field"><label>${L("وزن الفارغ (طن)", "Tare (t)")}</label><input class="inp" type="number" step="0.01" id="tIn" value="${ta}"></div></div><p class="small" id="wbOut"></p><button class="btn btn-dark btn-sm" data-go="5">${L("اعتماد تذكرة الميزان", "Accept weighbridge ticket")}</button>`; }
        if (c.stage === 5) body = `<div class="field"><label>${L("نتيجة فحص المختبر الشريك", "Partner-lab result")}</label><div class="seg" id="labSeg">${["A", "B", "C"].map((g) => `<button type="button" data-lab="${g}" class="${grade === g ? "on" : ""}">${g}</button>`).join("")}</div></div><p class="small">${grade !== f.grade ? L("اختلاف الدرجة يُسوّى آلياً: السعر المعدّل ", "Grade difference settles automatically: adjusted price ") + `<b>${num(pf(P, 3))}</b>` : L("مطابق للدرجة المتعاقد عليها.", "Matches the contracted grade.")}</p><div class="row"><button class="btn btn-dark btn-sm" data-go="6">${icon("check")} ${L("تأكيد الاستلام", "Confirm receipt")}</button><button class="btn btn-ghost btn-sm" data-dispute>${L("رفع مطالبة جودة", "Raise quality claim")}</button></div>${c.disputed ? `<p class="xs mt1" style="color:var(--red)">${L("المطالبة مسجّلة: يُحجز المبلغ المتنازع عليه حتى نتيجة العيّنة الثانية (محاكاة).", "Claim logged: disputed amount held until the second sample's result (simulated).")}</p>` : ""}`;
        if (c.stage >= 6) { const rel = bizDays(c.recvTs || Date.now(), 2); body = `<div class="stmt"><div class="row between"><b>${L("كشف التسوية", "Settlement statement")}</b><span class="badge gr">${L("يُفرج عنه", "Release")} ${num(new Date(rel + 4 * 3600e3).toISOString().slice(0, 10))}</span></div>
          <div class="costrows"><div><span>${L("الكمية المسوّاة", "Settled quantity")}</span><b>${num(nf(qtyAdj, 2))} ${L("طن", "t")}</b></div><div><span>${L("السعر بعد الدرجة", "Price after grade")} (${grade})</span><b>${num(pf(P, 3))}</b></div><div><span>${L("قيمة البضاعة", "Goods value")}</span><b>${num(nf(value, 2))}</b></div><div><span>${L("رسوم البائع", "Seller fee")}</span><b>−${num(nf(fee, 2))}</b></div><div><span>${L("رسوم المشتري", "Buyer fee")}</span><b>${num(nf(fee, 2))}</b></div>${freight ? `<div><span>${L("نقل (DAP)", "Freight (DAP)")}</span><b>${num(nf(freight, 2))}</b></div>` : ""}
          <div class="tot"><span>${L("يُحوَّل للبائع", "Paid to seller")}</span><b>${num(nf(value - fee + freight, 2))} ${L("ر.ع", "OMR")}</b></div><div class="tot alt"><span>${L("إجمالي ما دفعه المشتري", "Total paid by buyer")}</span><b>${num(nf(value + fee + freight, 2))} ${L("ر.ع", "OMR")}</b></div></div>
          <p class="xs muted mb0">${L("بيان", "Manifest")} <span dir="ltr">${esc(c.manifest || "—")}</span> · ${L("تذكرة ميزان صافي", "Weighbridge net")} ${num(nf(net, 2))} ${L("طن", "t")}</p></div>`; }
        $("#clrSim", root).innerHTML = `<div class="card-head"><div><h3>${L("متابعة الصفقة", "Trade tracker")} ${f.demo ? `<span class="badge cu">${L("تجريبية", "Demo")}</span>` : ""}</h3><p class="sub">${f.sym} · ${f.side === "buy" ? L("شراء", "Buy") : L("بيع", "Sell")} ${num(nf(f.t))} ${L("طن @", "t @")} ${num(pf(f.price))} · ${L("درجة", "grade")} ${f.grade} · ${f.incoterm === "DAP" ? L("تسليم موقع المشتري", "DAP") : L("أرض المحجر", "FCA quarry")}</p></div>${sim()}</div>
          <div class="trk">${STEPS.map((s, k) => `<div class="trk-s ${stepState(k)}"><span>${stepState(k) === "done" ? icon("check") : k + 1}</span><b>${L(s[0], s[1])}</b></div>`).join("")}</div>
          <div class="trk-body">${body}</div>`;
        const g = $("#gIn", root), t = $("#tIn", root);
        if (g) { const wb = () => { const n = (+g.value || 0) - (+t.value || 0), dv = ((n - f.t) / f.t) * 100; c.gross = +g.value; c.tare = +t.value; c.net = +n.toFixed(2); $("#wbOut", root).innerHTML = `${L("الصافي", "Net")} <b>${num(nf(n, 2))}</b> ${L("طن", "t")} · ${L("الفرق عن المتعاقد", "vs contracted")} <b class="pct ${Math.abs(dv) > 2 ? "dn" : "up"}">${sgn(dv, 2, "%")}</b> — ${Math.abs(dv) > 2 ? L("خارج السماح: تُسوّى الكمية الفعلية", "outside tolerance: actual quantity is settled") : L("ضمن سماح ±2%: تُسوّى الكمية المتعاقد عليها", "within ±2%: contracted quantity settles")}`; }; g.addEventListener("input", wb); t.addEventListener("input", wb); wb(); }
        const mi = $("#manIn", root); if (mi) mi.addEventListener("input", () => { c.manifest = mi.value.trim(); const ok = /^[A-Za-z0-9\-\/]{6,}$/.test(c.manifest); const box = $(".no-man", root); box.className = "no-man" + (ok ? " ok" : ""); box.innerHTML = ok ? icon("check") + " " + L("البيان مسجّل — يمكن إرسال الشحنة", "Manifest recorded — dispatch allowed") : icon("shield") + " " + L("لا شحنة بدون مانيفست", "No manifest, no shipment"); $('[data-go="4"]', root).disabled = !ok; persist(); });
      };
      root.addEventListener("click", (e) => {
        const f = get(); if (!f) return;
        const go = e.target.closest("[data-go]"), lab = e.target.closest("[data-lab]"), dsp = e.target.closest("[data-dispute]");
        if (go && !go.disabled) { f.clr.stage = +go.dataset.go; if (f.clr.stage === 6) f.clr.recvTs = Date.now(); persist(); draw(); }
        if (lab) { f.clr.lab = lab.dataset.lab; persist(); draw(); }
        if (dsp) { f.clr.disputed = true; persist(); draw(); toast(L("سُجّلت مطالبة الجودة", "Quality claim logged")); }
      });
      sel.addEventListener("change", draw);
      draw();
    }
  };

  /* ================= MEMBERSHIP & LISTING ================= */
  S.membership = {
    html() {
      const types = [
        ["quarry", "بائع (منتج مادة ثانوية)", "Seller (by-product producer)", "محاجر، كسارات، مصانع قص الرخام، ورش معادن وبلاستيك وخشب.", "Quarries, crushers, marble-cutting plants, metal/plastic/wood shops."],
        ["factory", "مشترٍ صناعي", "Industrial buyer", "مصانع البلوك والخرسانة والأسمنت والدهانات والزراعة وإعادة التدوير.", "Block, concrete, cement, paint, agriculture and recycling plants."],
        ["truck", "ناقل معتمد", "Approved transporter", "شركات نقل مرخّصة لنقل المخلّفات الصناعية ومسجّلة لدى بيئة.", "Licensed haulers registered with be'ah for industrial waste."],
        ["passport", "مختبر معتمد", "Accredited lab", "يفحص العيّنات ويصدر شهادات الجودة التي تُدرج بها المواد.", "Tests samples and issues the quality certificates used for listing."],
        ["coin", "وسيط / عضو تداول", "Broker / trading member", "ينفّذ أوامر لعملاء صغار أو يجمّع كميات عدة ورش في لوت واحد.", "Executes for small clients or pools several workshops into one lot."]
      ];
      const fees = X.INSTR.map((i) => `<tr><td dir="ltr"><b>${i.sym}</b></td><td>${esc(U.iname(i.sym))}</td><td class="n">${num(nf(i.lot))}</td><td class="n">${num(pf(i.tick))}</td><td class="n"><b>${X.feeLabel(i.sym)}</b></td></tr>`).join("");
      return `<div class="page"><div class="wrap">
        ${head(L("العضوية والإدراج", "Membership & listing"), L("من يتداول في البورصة، وكيف تُدرج مادة جديدة", "Who trades on the exchange, and how a new material is listed"), L("العضوية للشركات فقط. كل عضو يُعرَّف داخلياً بهويته الكاملة، ويظهر في الدفتر برمز مجهّل كما في البورصات.", "Membership is for companies only. Each member is fully identified internally but appears in the book under an anonymised code, as on any exchange."))}
        <div class="grid mem-types">${types.map((t) => `<div class="mem"><div class="av">${icon(t[0])}</div><h3>${L(t[1], t[2])}</h3><p class="small muted mb0">${L(t[3], t[4])}</p></div>`).join("")}</div>
        <div class="grid g2 mt3">
          <div class="card"><h3>${L("خطوات الانضمام", "Onboarding")}</h3><ol class="steps-v">${[
            [L("طلب العضوية", "Application"), L("نوع العضوية، النشاط، المواقع، والمواد المتوقعة.", "Member type, activity, sites, expected materials.")],
            [L("التحقق من المنشأة (KYB)", "Business verification (KYB)"), L("السجل التجاري، الترخيص الصناعي أو ترخيص التعدين، التسجيل في أنظمة بيئة، وتفويض المخوّل بالتوقيع.", "Commercial registration, industrial or mining licence, be'ah e-system registration, signatory authorisation.")],
            [L("اتفاقية العضوية", "Membership agreement"), L("الالتزام بقواعد البورصة وجدول الرسوم وإجراءات النزاع.", "Commitment to the rulebook, fee schedule and dispute procedures.")],
            [L("ربط التسوية", "Settlement link"), L("حساب بنكي للتسوية وتفويض حساب الضمان لدى الجهة المرخّصة.", "Settlement bank account and escrow mandate with the licensed provider.")],
            [L("التفعيل", "Activation"), L("رمز عضو، مستخدمون بصلاحيات، وتدريب قصير على الدفتر.", "Member code, user roles, short training on the order book.")]
          ].map((s) => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join("")}</ol></div>
          <div class="card"><h3>${L("المستندات المطلوبة", "Required documents")}</h3><div class="tbl-wrap"><table class="tbl wrapcells"><thead><tr><th>${L("المستند", "Document")}</th><th>${L("بائع", "Seller")}</th><th>${L("مشترٍ", "Buyer")}</th><th>${L("ناقل", "Hauler")}</th><th>${L("مختبر", "Lab")}</th></tr></thead><tbody>${[
            [L("السجل التجاري", "Commercial registration"), 1, 1, 1, 1], [L("ترخيص تعدين أو ترخيص صناعي", "Mining or industrial licence"), 1, 1, 0, 0], [L("تسجيل المنشأة لدى بيئة", "be'ah facility registration"), 1, 1, 1, 0],
            [L("ترخيص نقل المخلّفات", "Waste-transport licence"), 0, 0, 1, 0], [L("اعتماد المختبر (ISO/IEC 17025)", "Lab accreditation (ISO/IEC 17025)"), 0, 0, 0, 1], [L("تفويض المخوّل بالتوقيع", "Signatory authorisation"), 1, 1, 1, 1], [L("حساب بنكي للتسوية", "Settlement bank account"), 1, 1, 1, 1]
          ].map((r) => `<tr><td>${r[0]}</td>${r.slice(1).map((v) => `<td>${v ? `<span class="badge gr">${icon("check")}</span>` : `<span class="muted">—</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
        </div>
        <div class="card mt2"><div class="card-head"><div><h3>${L("إدراج مادة جديدة عبر شهادة الجودة", "Listing a new material via the quality certificate")}</h3><p class="sub">${L("كل رمز في البورصة يبدأ بشهادة جودة (جواز المادة)", "Every symbol starts with a quality certificate (material passport)")}</p></div><a class="btn btn-primary btn-sm" href="#/passport">${icon("passport")} ${L("أنشئ شهادة جودة", "Create a certificate")}</a></div>
          <div class="list-flow">${[[L("عيّنة", "Sample"), L("يأخذ المختبر المعتمد عيّنة ممثِّلة من الكومة.", "An accredited lab samples the stockpile.")], [L("شهادة الجودة", "Certificate"), L("CaCO₃، رطوبة، تدرّج، شوائب ← درجة A/B/C.", "CaCO₃, moisture, grading, impurities → grade A/B/C.")], [L("لجنة الإدراج", "Listing committee"), L("تراجع المواصفة وتحدّد اللوت والحدّ الأدنى للسعر والسماحات.", "Reviews the spec, sets lot, tick and tolerances.")], [L("رمز وعقد قياسي", "Symbol & contract"), L("يُخصَّص رمز (مثل MRB-FIN) أو تُضاف الدفعة كدرجة لرمز قائم.", "A symbol is assigned (e.g. MRB-FIN), or the batch joins an existing symbol as a grade.")], [L("التداول", "Trading"), L("يدخل البائع أوامر البيع؛ إعادة الفحص كل 6 أشهر أو عند تغيّر المصدر.", "The seller enters sell orders; re-test every 6 months or on source change.")]].map((s, k) => `<div><span class="k">${k + 1}</span><b>${s[0]}</b><p class="xs muted mb0">${s[1]}</p></div>`).join("")}</div></div>
        <div class="grid g2 mt2">
          <div class="card"><h3>${L("رسوم التداول لكل رمز", "Trading fees per symbol")}</h3><p class="small muted">${L("للمواد المعدنية اللافلزية رسوم ثابتة لكل طن (لا نسبة) لأن قيمة الطن منخفضة ويهمّ المصنع وضوح الكلفة؛ وللمعادن والبلدائن نسبة من القيمة.", "Industrial minerals pay a fixed fee per tonne (not a %) because value per tonne is low and plants need cost clarity; metals and plastics pay a % of value.")}</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L("الرمز", "Symbol")}</th><th>${L("المادة", "Material")}</th><th class="n">${L("لوت (طن)", "Lot (t)")}</th><th class="n">${L("التك", "Tick")}</th><th class="n">${L("الرسم لكل طرف", "Fee per side")}</th></tr></thead><tbody>${fees}</tbody></table></div></div>
          <div class="card"><h3>${L("العضوية والرسوم الأخرى", "Membership & other fees")}</h3>
            <div class="tiers">${[[L("أساسي", "Basic"), "120", L("ر.ع/سنة", "OMR/yr"), L("تداول على الدفتر، 3 مستخدمين، تقارير شهرية.", "Book trading, 3 users, monthly reports."), ""], [L("مهني", "Professional"), "600", L("ر.ع/سنة", "OMR/yr"), L("خصم 15% على رسوم التداول، عقود توريد، مزادات، بيانات يومية.", "15% off trading fees, term contracts, auctions, daily data."), "hl"], [L("مؤسسي", "Corporate"), "2,400", L("ر.ع/سنة", "OMR/yr"), L("خصم 30%، مواقع متعددة، واجهة برمجية، مدير حساب.", "30% off, multi-site, API access, account manager."), ""]].map((t) => `<div class="tier-c ${t[4]}"><b>${t[0]}</b><div class="tv">${num(t[1])} <small>${t[2]}</small></div><p class="xs mb0">${t[3]}</p></div>`).join("")}</div>
            <div class="tbl-wrap mt2"><table class="tbl wrapcells"><tbody>${[[L("رسم إدراج مادة/درجة جديدة", "New material/grade listing"), L("50 ر.ع لمرة واحدة", "50 OMR one-off")], [L("فحص مختبري لشهادة الجودة", "Lab test for certificate"), L("45 ر.ع للعيّنة (يُحصّل لصالح المختبر)", "45 OMR per sample (passed to the lab)")], [L("رسم المزاد", "Auction fee"), L("1% من قيمة الترسية على البائع", "1% of awarded value, seller-side")], [L("رسم المقاصة", "Clearing fee"), L("مشمول في رسم التداول", "Included in the trading fee")], [L("عقود التوريد الدوري", "Term contracts"), L("رسم التداول نفسه لكل شحنة شهرية", "Same trading fee per monthly shipment")], [L("لوحة الجهة المشغلة للمدينة الصناعية", "Industrial-city operator dashboard"), L("18,000 ر.ع/سنة", "18,000 OMR/yr")]].map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join("")}</tbody></table></div>
            <p class="xs muted mb0 mt1">${L("جدول رسوم مقترح للنموذج الأولي — يُعتمد بعد دراسة السوق وموافقة الجهات المختصة.", "Proposed schedule for the prototype — final after market study and regulatory sign-off.")}</p></div>
        </div>
        <form class="card mt2" id="appf"><div class="card-head"><div><h3>${L("طلب عضوية (تجريبي)", "Membership application (demo)")}</h3><p class="sub">${L("يُحفظ في متصفحك فقط", "Saved in your browser only")}</p></div></div>
          <div class="grid g3"><div class="field"><label>${L("اسم المنشأة", "Company")}</label><input class="inp" name="co" required placeholder="${L("مثال: مصنع تجريبي", "e.g. Demo plant")}"></div><div class="field"><label>${L("نوع العضوية", "Member type")}</label><select class="inp" name="type">${types.map((t) => `<option>${L(t[1], t[2])}</option>`).join("")}</select></div><div class="field"><label>${L("الولاية", "Wilayat")}</label><select class="inp" name="wil">${X.LOCAL_WILS.map((w) => `<option value="${w}">${esc(T.wilName(w))}</option>`).join("")}</select></div></div>
          <div class="row"><button class="btn btn-primary" type="submit">${icon("send")} ${L("إرسال الطلب", "Submit application")}</button><span class="small muted" id="appMsg"></span></div></form>
      </div></div>`;
    },
    mount(root) {
      $("#appf", root).addEventListener("submit", (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const apps = store.get("tdx_apps", []);
        const codeN = "M-" + (300 + apps.length + 1); apps.unshift(Object.assign(f, { code: codeN, at: Date.now() })); store.set("tdx_apps", apps);
        $("#appMsg", root).innerHTML = L("استُلم الطلب. رمز العضو المؤقت: ", "Received. Provisional member code: ") + `<span class="code">${codeN}</span> — ${L("الخطوة التالية: التحقق من المستندات.", "next: document verification.")}`;
      });
    }
  };

  /* ================= MARKET DATA ================= */
  function lastSessions(n) {
    const h0 = X.history(X.INSTR[0].sym); return h0.slice(-n).map((d) => d.k);
  }
  function weeklyText() {
    const ses = X.session(), ix = X.indexSeries(), keys = lastSessions(5), wkStart = keys[0];
    const ixStart = ix.pts.find((p) => p.k === wkStart) || ix.pts[ix.pts.length - 5];
    const rows = X.INSTR.map((i) => { const h = X.history(i.sym), q = X.quote(i.sym), s0 = h.find((d) => d.k === wkStart) || h[h.length - 5]; const vol = h.slice(-4).reduce((a, d) => a + d.t, 0) + q.t; return { i, q, chg: ((q.last - s0.o) / s0.o) * 100, vol }; });
    const up = rows.slice().sort((a, b) => b.chg - a.chg);
    const totV = rows.reduce((a, r) => a + r.vol, 0);
    const line = (r) => `${r.i.sym} (${U.iname(r.i.sym)}): ${nf(r.q.last, 2)} ${L("ر.ع/طن", "OMR/t")} (${r.chg >= 0 ? "+" : ""}${nf(r.chg, 1)}%)، ${L("حجم", "volume")} ${nf(r.vol)} ${L("طن", "t")}`;
    const realN = X.REAL && X.REAL.items ? X.REAL.items.length : 0;
    return [
      L("بورصة تدوير صناعي — التقرير الأسبوعي", "Tadweer Industrial By-products Exchange — Weekly report"),
      L("الفترة: ", "Period: ") + X.fmtKey(wkStart) + " – " + X.fmtKey(ses.key) + L(" (بتوقيت مسقط)", " (Muscat time)"),
      "",
      L("مؤشر تدوير للمواد الثانوية (TIX): ", "Tadweer By-products Index (TIX): ") + nf(ix.now, 2) + " (" + (ix.now >= ixStart.v ? "+" : "") + nf(((ix.now - ixStart.v) / ixStart.v) * 100, 2) + L("% خلال الأسبوع)", "% on the week)"),
      L("إجمالي الحجم: ", "Total volume: ") + nf(totV) + L(" طن", " t"),
      "",
      L("الأكثر ارتفاعاً: ", "Top gainers: ") + up.slice(0, 2).map(line).join(" | "),
      L("الأكثر انخفاضاً: ", "Top decliners: ") + up.slice(-2).reverse().map(line).join(" | "),
      "",
      L("الأسعار حسب الرمز:", "Prices by symbol:"),
      ...rows.map((r) => "• " + line(r)),
      "",
      L("ملاحظة: الأسعار والأحجام في هذا التقرير محاكاة لأغراض العرض داخل نطاقات مرجعية. ", "Note: prices and volumes in this report are simulated for the demo inside reference bands. ") + (realN ? L("النطاقات المرجعية الموسومة «حقيقية» ومؤشرات القطاع موثّقة بمصادرها في صفحة «بيانات القطاع والمراجع».", "Bands tagged “real” and sector indicators are sourced on the “Sector data & sources” page.") : "")
    ].join("\n");
  }
  S.data = {
    html() {
      const ses = X.session(), ix = X.indexSeries();
      const qs = X.INSTR.map((i) => ({ i, q: X.quote(i.sym), h: X.history(i.sym) }));
      const bulletin = qs.map(({ i, q, h }) => { const d = q.n ? { o: q.open, h: q.hi, l: q.lo, c: q.last, t: q.t, v: q.value, vw: q.vwap, n: q.n } : (() => { const x = h[h.length - 1]; return { o: x.o, h: x.h, l: x.l, c: x.c, t: x.t, v: x.t * (x.o + x.c) / 2, vw: (x.o + x.h + x.l + x.c) / 4, n: Math.max(0, Math.round(x.lots / 2)) }; })(); return `<tr><td dir="ltr"><a href="#/sym/${i.sym}"><b>${i.sym}</b></a></td><td class="hide-s">${esc(U.iname(i.sym))}</td><td class="n">${num(pf(d.o))}</td><td class="n">${num(pf(d.h))}</td><td class="n">${num(pf(d.l))}</td><td class="n"><b>${num(pf(d.c))}</b></td><td class="n"><span class="pct ${dirCls(q.chg)}">${sgn(q.pct, 2, "%")}</span></td><td class="n">${num(nf(d.t))}</td><td class="n hide-s">${num(nf(d.v))}</td><td class="n hide-s">${num(pf(d.vw, 3))}</td><td class="n hide-s">${num(nf(d.n))}</td></tr>`; }).join("");
      const keys5 = lastSessions(5);
      const volMat = qs.map(({ i, h, q }) => ({ label: i.sym, value: h.slice(-4).reduce((a, d) => a + d.t, 0) + q.t, color: TD.matMeta[i.mat].color })).sort((a, b) => b.value - a.value);
      const wil = {};
      qs.forEach(({ i, h }) => { const pool = X.SELLERS.filter((p) => p.site && (T.site(p.site).wastes || []).some((w) => w.material === i.mat)); const ps = pool.length ? pool : X.SELLERS.slice(7); const tot = h.slice(-20).reduce((a, d) => a + d.t, 0); ps.forEach((p) => (wil[p.wil] = (wil[p.wil] || 0) + tot / ps.length)); });
      const allReal = X.REAL && Array.isArray(X.REAL.items) ? X.REAL.items : [];
      const real = (X.REAL && X.REAL.featured ? X.REAL.featured.map((id) => allReal.find((x) => x.id === id)).filter(Boolean) : allReal).slice(0, 6);
      return `<div class="page"><div class="wrap">
        ${head(L("بيانات السوق", "Market data"), L("النشرة اليومية والمؤشر والأحجام", "Daily bulletin, index and volumes"), L("بيانات البورصة الرسمية لكل جلسة: افتتاح وأعلى وأدنى وإقفال وحجم وقيمة ومتوسط مرجّح، ومؤشر تدوير، وتقرير أسبوعي جاهز للنسخ.", "The exchange's session data: open, high, low, close, volume, value and VWAP, the Tadweer index, and a weekly report ready to copy."), U.statusPill(ses) + sim())}
        <div class="card"><div class="card-head"><div><h3>${L("النشرة اليومية", "Daily bulletin")} — ${X.fmtKey(ses.key, true)}</h3><p class="sub">${L("ر.ع/طن · الحجم بالطن · القيمة بالريال", "OMR/t · volume in t · value in OMR")}</p></div></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L("الرمز", "Symbol")}</th><th class="hide-s">${L("المادة", "Material")}</th><th class="n">${L("افتتاح", "Open")}</th><th class="n">${L("أعلى", "High")}</th><th class="n">${L("أدنى", "Low")}</th><th class="n">${L("إقفال/آخر", "Close/last")}</th><th class="n">${L("التغيّر", "Chg")}</th><th class="n">${L("الحجم", "Vol")}</th><th class="n hide-s">${L("القيمة", "Value")}</th><th class="n hide-s">VWAP</th><th class="n hide-s">${L("صفقات", "Trades")}</th></tr></thead><tbody>${bulletin}</tbody></table></div></div>
        <div class="grid g2 mt2">
          <div class="card"><div class="card-head"><div><h3>${L("مؤشر TIX — 6 أشهر", "TIX index — 6 months")}</h3><p class="sub">${L("الأساس 1000", "Base 1000")}</p></div><b class="num" dir="ltr">${nf(ix.now, 2)}</b></div>${T.lineChart({ w: innerWidth < 640 ? 420 : 560, h: 240, yMin: Math.floor(Math.min(...ix.pts.map((p) => p.v)) / 20) * 20, series: [{ name: "TIX", color: "#B8742A", area: true, width: 2.2, pts: ix.pts.map((p, k) => [k, p.v]).concat([[ix.pts.length, ix.now]]) }], xTicks: [0, 33, 66, 99, 131], xLabels: [0, 33, 66, 99, 131].map((k) => { const p = ix.pts[Math.min(k, ix.pts.length - 1)]; const d = new Date(Date.parse(p.k + "T12:00:00Z")); return d.getUTCDate() + "/" + (d.getUTCMonth() + 1); }), label: "TIX" })}</div>
          <div class="card"><div class="card-head"><div><h3>${L("الحجم حسب المادة — آخر 5 جلسات", "Volume by material — last 5 sessions")}</h3><p class="sub">${L("طن", "tonnes")} · ${X.fmtKey(keys5[0])} – ${X.fmtKey(ses.key)}</p></div></div>${T.barChart({ w: innerWidth < 640 ? 420 : 560, items: volMat, labelW: 90, rowH: 28 })}</div>
          <div class="card"><div class="card-head"><div><h3>${L("الحجم حسب ولاية البائع — 20 جلسة", "Volume by seller wilayat — 20 sessions")}</h3><p class="sub">${L("طن · توزيع تقديري حسب مواقع الأعضاء البائعين", "t · estimated split by seller-member locations")}</p></div></div>${T.barChart({ w: innerWidth < 640 ? 420 : 560, items: Object.entries(wil).sort((a, b) => b[1] - a[1]).map(([w, v]) => ({ label: T.wilName(w), value: Math.round(v), color: "#1E2227" })), labelW: 110, rowH: 30 })}</div>
          <div class="card"><div class="card-head"><div><h3>${L("التقرير الأسبوعي", "Weekly report")}</h3><p class="sub">${L("انسخه إلى بريد أو تقرير شركتك", "Copy it into your company email or report")}</p></div><button class="btn btn-dark btn-sm" id="cpy">${L("نسخ", "Copy")}</button></div><textarea class="inp report" id="wk" rows="14" readonly dir="auto">${esc(weeklyText())}</textarea></div>
        </div>
        ${real.length ? `<div class="card mt2"><div class="card-head"><div><h3>${L("أرقام القطاع الموثّقة", "Sourced sector figures")}</h3><p class="sub">${L("بيانات حقيقية بمصادرها", "Real data with sources")}</p></div><a class="btn btn-ghost btn-sm" href="#/refs">${L("كل البيانات والمراجع", "All data & sources")}</a></div><div class="real-grid">${real.map(realItem).join("")}</div></div>` : ""}
      </div></div>`;
    },
    mount(root) {
      $("#cpy", root).addEventListener("click", () => copyText($("#wk", root).value));
    }
  };

  /* ================= SECTOR DATA & SOURCES ================= */
  function realItem(it) {
    const v = it.value != null ? (typeof it.value === "number" ? nf(it.value, Math.abs(it.value) < 10 && it.value % 1 ? 2 : 0) : esc(it.value)) : "—";
    const long = String(it.value == null ? "" : it.value).length > 16;
    return `<div class="real-item"><div class="row between"><span class="real-tag">${L("حقيقي", "Real")}</span>${U.confTag(it.confidence)}</div><div class="rv${long ? " long" : ""}" dir="auto">${num(v)} <small>${esc(it.unit || "")}</small></div><p class="small mb0">${esc(L(it.label_ar || it.label_en || it.label || "", it.label_en || it.label_ar || it.label || ""))}</p><div class="xs muted mt1">${it.as_of ? L("بتاريخ ", "As of ") + esc(it.as_of) + " · " : ""}${U.srcLink(it.source_url, it.source_name || it.source || null)}</div>${it.note || it.notes ? `<div class="xs muted">${esc(it.note || it.notes)}</div>` : ""}</div>`;
  }
  window.TDrealItem = realItem;
  const CATS = { mudhaibi_ic: ["مدينة المضيبي الصناعية", "Al Mudhaibi Industrial City"], north_sharqiyah: ["شمال الشرقية والمضيبي", "North Al Sharqiyah & Al Mudhaibi"], marble: ["الرخام", "Marble"], beah: ["بيئة والمخلّفات", "be'ah & waste"], policy: ["السياسات والتنظيم", "Policy & regulation"], madayn: ["مدائن", "Madayn"], mining_national: ["التعدين — وطنياً", "Mining — national"], mining_regional: ["التعدين — مقارنة إقليمية", "Mining — regional comparison"], gypsum: ["الجبس", "Gypsum"], limestone: ["الحجر الجيري", "Limestone"], cement: ["الأسمنت", "Cement"], construction_prices: ["أسعار مواد البناء", "Construction prices"], transport: ["النقل", "Transport"] };
  const catLabel = (c) => (CATS[c] ? L(CATS[c][0], CATS[c][1]) : esc(c || L("أخرى", "Other")));
  function groups(items) { const order = Object.keys(CATS); const m = {}; items.forEach((it) => (m[it.category || "other"] = m[it.category || "other"] || []).push(it)); return Object.entries(m).sort((a, b) => (order.indexOf(a[0]) + 99) % 99 - (order.indexOf(b[0]) + 99) % 99); }
  S.refs = {
    html() {
      const R = X.REAL;
      const items = R && Array.isArray(R.items) ? R.items : [];
      const pi = R && Array.isArray(R.price_index) ? R.price_index : [];
      return `<div class="page"><div class="wrap">
        ${head(L("بيانات القطاع والمراجع", "Sector data & sources"), L("ما هو حقيقي، ومن أين جاء", "What is real, and where it came from"), L("المبدأ: كل رقم حقيقي يُعرض مع مصدره وتاريخه ودرجة الثقة فيه، وكل ما هو محاكاة يُوسَم «محاكاة». لا تظهر أي شركة حقيقية وهي تضع أوامر وهمية؛ المشاركون في الدفتر مُرمَّزون.", "Principle: every real figure is shown with its source, date and confidence; everything simulated is tagged “Simulation”. No real company is shown placing fake orders; book participants are coded."), (R ? U.realTag() : "") + sim())}
        ${items.length ? `<p class="small muted">${L("جُمعت بتاريخ", "Collected on")} ${num(esc(R.generated || ""))} · ${items.length} ${L("مؤشراً", "indicators")} · ${pi.length} ${L("سعراً مرجعياً", "reference prices")}${R.fx_note ? " · " + esc(R.fx_note) : ""}</p>` + groups(items).map(([c, arr]) => `<h3 class="mt2">${catLabel(c)} <span class="xs muted">(${arr.length})</span></h3><div class="real-grid">${arr.map(realItem).join("")}</div>`).join("") : `<div class="empty">${L("لم تُضف بيانات القطاع الموثّقة بعد. المراجع العامة أدناه.", "Sourced sector data has not been added yet. General references below.")}</div>`}
        <div class="card mt2"><div class="card-head"><div><h3>${L("مرجع الأسعار وربطه بالرموز", "Price references mapped to symbols")}</h3><p class="sub">${L("النطاق المرجعي لكل رمز ← أسعار الافتتاح ونطاق المحاكاة", "Each symbol's reference band → opening prices and simulation range")}</p></div></div>
          <div class="tbl-wrap"><table class="tbl wrapcells"><thead><tr><th>${L("الرمز", "Symbol")}</th><th>${L("المادة", "Material")}</th><th class="n">${L("النطاق ر.ع/طن", "Band OMR/t")}</th><th>${L("الأساس", "Basis")}</th><th>${L("المنهجية والمراجع", "Method & references")}</th></tr></thead><tbody>${X.INSTR.map((i) => { const b = X.band(i.sym); return `<tr><td dir="ltr"><a href="#/sym/${i.sym}"><b>${i.sym}</b></a></td><td>${esc(U.iname(i.sym))}</td><td class="n">${num(pf(b.lo) + " – " + pf(b.hi))}</td><td>${U.kindTag(b.kind)}</td><td class="xs">${b.note ? `<div>${esc(b.note)}</div>` : ""}${U.refList(b.refs) || (b.real ? U.srcLink(b.src) : L("نموذج العرض", "Demo model"))}</td></tr>`; }).join("")}</tbody></table></div>
          ${pi.length ? `<details class="mt1"><summary class="small">${L("مؤشر الأسعار الخام كما جُمع", "Raw price index as collected")} (${pi.length})</summary><div class="tbl-wrap mt1"><table class="tbl wrapcells"><thead><tr><th>${L("المادة", "Material")}</th><th class="n">${L("أدنى", "Low")}</th><th class="n">${L("أعلى", "High")}</th><th>${L("الوحدة", "Unit")}</th><th>${L("ملاحظات", "Notes")}</th><th>${L("المصدر", "Source")}</th></tr></thead><tbody>${pi.map((p) => `<tr><td>${esc(p.material || p.material_ar || "")}${(() => { const used = Object.entries((R && R.anchors) || {}).filter(([, a]) => (a.refs || []).some((r) => r.material === p.material)).map(([k]) => k); return used.length ? ` <span class="xs muted" dir="ltr">→ ${used.join(", ")}</span>` : ""; })()}</td><td class="n">${p.price_low == null ? "—" : num(pf(+p.price_low, 3))}</td><td class="n">${p.price_high == null ? "—" : num(pf(+p.price_high, 3))}</td><td class="xs">${esc(p.unit || "")}</td><td class="xs">${esc(p.note || p.notes || p.basis || "")}</td><td class="xs">${U.srcLink(p.source_url)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
        </div>
        <div class="grid g2 mt2">
          <div class="card"><h3>${L("ما هو محاكاة؟", "What is simulated?")}</h3><ul class="small mb0"><li>${L("كل أسعار الصفقات والأوامر والأحجام وتاريخ الأسعار والمؤشر TIX.", "All trade and order prices, volumes, price history and the TIX index.")}</li><li>${L("رموز المشاركين (S-011، B-022…) وهويّاتهم.", "Participant codes (S-011, B-022…) and identities.")}</li><li>${L("المنشآت في دليل الأعضاء وكمياتها — أسماء افتراضية.", "Companies in the member directory and their volumes — fictional names.")}</li><li>${L("المزادات وعقود التوريد المعروضة.", "Displayed auctions and term contracts.")}</li></ul></div>
          <div class="card"><h3>${L("مراجع عامة", "General references")}</h3><ol class="srcs small mb0">${TD.sources.map((s) => `<li>${esc(s.t)} — ${U.srcLink(s.url)}</li>`).join("")}</ol></div>
        </div>
      </div></div>`;
    }
  };

  /* ================= RULEBOOK ================= */
  S.rules = {
    html() {
      const art = [
        [L("النطاق والتعريفات", "Scope & definitions"), [L("تنظّم هذه القواعد التداول الفوري والآجل والمزادات للمواد الثانوية غير الخطرة الناتجة عن المحاجر والكسارات والمصانع.", "These rules govern spot, term and auction trading of non-hazardous by-products from quarries, crushers and plants."), L("«الرمز» عقد قياسي لمادة محدّدة. «اللوت» أصغر كمية قابلة للتداول. «الدرجة» تصنيف جودة A/B/C وفق شهادة الجودة.", "A “symbol” is a standard contract for one material. A “lot” is the smallest tradable quantity. A “grade” is the A/B/C quality class per the quality certificate."), L("المخلّفات الخطرة لا تُدرج إطلاقاً.", "Hazardous waste is never listed.")]],
        [L("العضوية", "Membership"), [L("التداول حصري للأعضاء المعتمدين بعد التحقق من السجل التجاري والتراخيص والتسجيل لدى بيئة.", "Trading is restricted to approved members after verification of CR, licences and be'ah registration."), L("يظهر العضو في الدفتر برمز مجهّل؛ تُكشف هوية الطرف المقابل للطرفين بعد التنفيذ لأغراض التسليم فقط.", "Members appear in the book under anonymised codes; counterparties' identities are revealed to both sides after execution, for delivery only.")]],
        [L("أوقات التداول", "Trading hours"), [L("الأحد إلى الخميس بتوقيت مسقط: ما قبل الافتتاح 08:30–09:00 (عرض الدفتر وإعلانات الإدراج، دون مطابقة)، والتداول المستمر 09:00–13:30.", "Sunday to Thursday, Muscat time: pre-open 08:30–09:00 (book view and listing notices, no matching), continuous trading 09:00–13:30."), L("تُعلّق البورصة التداول في العطل الرسمية وعند الظروف الاستثنائية بإعلان مسبق.", "Trading is suspended on public holidays and in exceptional circumstances by prior notice.")]],
        [L("العقود واللوتات والدرجات", "Contracts, lots & grades"), [L("لكل رمز حجم لوت ثابت (مثلاً 25 طناً للمعادن اللافلزية) وحدّ أدنى لتغيّر السعر 0.05 ر.ع (0.50 ر.ع للمعادن والبلدائن، و0.01 ر.ع للمواد منخفضة القيمة: طين الرخام والردم).", "Each symbol has a fixed lot (e.g. 25 t for industrial minerals) and a tick of 0.05 OMR (0.50 OMR for metals and plastics; 0.01 OMR for low-value slurry and overburden)."), L("الدرجة القياسية B؛ يجوز تسليم A بعلاوة وC بخصم وفق جدول الدرجات المعلن لكل رمز.", "The deliverable grade is B; A may be delivered at a premium and C at a discount per each symbol's published table.")]],
        [L("الأوامر والمطابقة", "Orders & matching"), [L("أنواع الأوامر: محدد السعر، وسعر السوق (ينفّذ فوراً ويُلغى الباقي). كل الأوامر يومية.", "Order types: limit, and market (immediate, remainder cancelled). All orders are day orders."), L("المطابقة بأولوية السعر ثم الوقت، وتُنفّذ الصفقة بسعر الأمر القائم في الدفتر.", "Matching is price-then-time priority; a trade executes at the resting order's price."), L("يُمنع التداول الذاتي: لا يُطابَق أمر مع أمر قائم لنفس العضو.", "Self-trading is prevented: an order never matches the same member's resting order."), L(`حدّ التذبذب اليومي ±${X.LIMIT_PCT}% حول سعر الإقفال السابق؛ تُرفض الأوامر خارجه.`, `Daily price limit ±${X.LIMIT_PCT}% around the previous close; orders outside it are rejected.`)]],
        [L("التسليم والفحص", "Delivery & inspection"), [L("أساس التسليم القياسي: أرض المحجر محمَّلاً على شاحنة المشتري. يجوز الاتفاق في الأمر على التسليم في موقع المشتري بفرق نقل معلن.", "Standard basis: FCA quarry, loaded on the buyer's truck. DAP buyer's site may be chosen with a published freight differential."), L("لا تخرج شحنة دون رقم بيان نقل صادر من منظومة بيئة، وتذكرة ميزان معتمد. سماح الوزن ±2%.", "No load leaves without a be'ah manifest number and a certified weighbridge ticket. Weight tolerance ±2%."), L("للمشتري 48 ساعة لرفع مطالبة جودة؛ تُحسم بعيّنة ثانية لدى مختبر شريك مستقل.", "The buyer has 48 h to raise a quality claim, resolved by a second sample at an independent partner lab.")]],
        [L("المقاصة والتسوية", "Clearing & settlement"), [L("يموّل المشتري حساب الضمان لدى جهة مرخّصة خلال 24 ساعة من التنفيذ.", "The buyer funds escrow at a licensed provider within 24 h of execution."), L("التسوية T+2 أيام عمل بعد تأكيد الاستلام، صافية من الرسوم.", "Settlement T+2 business days after receipt confirmation, net of fees.")]],
        [L("التعثّر", "Defaults"), [L("عدم تمويل الضمان في المهلة: إلغاء الصفقة وغرامة 5% لصالح الطرف الملتزم وتعليق العضو.", "Failure to fund escrow in time: trade void, 5% penalty to the performing party, member suspended."), L("عدم التسليم في النافذة: شراء بديل من الدفتر على حساب البائع، ومصادرة ضمان الأداء في العقود الآجلة.", "Failure to deliver in the window: buy-in from the book at the seller's cost; performance bond forfeited on term contracts.")]],
        [L("سلوك السوق", "Market conduct"), [L("يُحظر: الصفقات الصورية، ووضع أوامر بنيّة إلغائها للتأثير على السعر، والتواطؤ، والإفصاح عن هويات الأطراف المجهّلة.", "Prohibited: wash trades, placing orders intended to be cancelled to move prices (spoofing), collusion, and disclosing anonymised identities."), L("تراقب البورصة الأوامر والصفقات آلياً، ولها التحقيق وفرض الغرامات أو الإيقاف.", "The exchange monitors orders and trades automatically and may investigate, fine or suspend.")]],
        [L("النزاعات", "Disputes"), [L("مطالبة ← وساطة خلال 5 أيام عمل ← لجنة فنية ← تحكيم وفق القانون العُماني.", "Claim → mediation within 5 business days → technical committee → arbitration under Omani law.")]],
        [L("الامتثال البيئي والتنظيمي", "Environmental & regulatory compliance"), [L("البورصة تكمّل منظومة بيئة لبيانات نقل المخلّفات ولا تحلّ محلّها، وتتعامل فقط مع ناقلين مرخّصين.", "The exchange complements be'ah's manifest system and never replaces it, and works only with licensed hauliers."), L("هذا كتاب قواعد مقترح لنموذج أولي؛ يتطلب الإطلاق الفعلي تأكيد الإطار التنظيمي مع الجهات المختصة (منها وزارة التجارة والصناعة وترويج الاستثمار، وهيئة البيئة، وبيئة، وهيئة الخدمات المالية إن لزم).", "This is a proposed rulebook for a prototype; a real launch requires confirming the regulatory framework with the competent authorities (including the Ministry of Commerce, Industry & Investment Promotion, the Environment Authority, be'ah, and the Financial Services Authority if applicable).")]]
      ];
      return `<div class="page"><div class="wrap">
        ${head(L("قواعد البورصة", "Rulebook"), L("قواعد مختصرة وواضحة لكل من يتداول", "Short, clear rules for everyone who trades"), L("البورصة أسهل على الشركات لأن القواعد مكتوبة سلفاً: مواعيد ولوتات ودرجات وتسوية وتعثّر وسلوك. لا تفاوض على كل صفقة من الصفر.", "An exchange is easier for companies because the rules are written in advance: hours, lots, grades, settlement, defaults, conduct. No negotiating every deal from scratch."), `<button class="btn btn-ghost btn-sm" onclick="window.print()">${icon("print")} ${L("طباعة", "Print")}</button>`)}
        <div class="rules-layout"><nav class="rules-toc">${art.map((a, k) => `<a href="#/rules" data-art="${k}"><span>${k + 1}</span>${a[0]}</a>`).join("")}</nav>
          <div class="rules">${art.map((a, k) => `<section class="rule" id="art${k}"><h3><span>${L("المادة", "Article")} ${k + 1}</span>${a[0]}</h3><ol>${a[1].map((p, j) => `<li><span class="rn" dir="ltr">${k + 1}.${j + 1}</span>${p}</li>`).join("")}</ol></section>`).join("")}</div></div>
      </div></div>`;
    },
    mount(root) {
      root.addEventListener("click", (e) => { const a = e.target.closest("[data-art]"); if (!a) return; e.preventDefault(); const el = $("#art" + a.dataset.art, root); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 140, behavior: "smooth" }); });
    }
  };
})();
