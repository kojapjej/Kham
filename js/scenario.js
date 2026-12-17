/* Tadweer — the end-to-end demo scenario (#/demo), the matching screen (#/match) and the rule-based advisor (#/advisor).
   Everything here runs on fictional demo data and editable assumptions; no AI model and no external integration. */
(function () {
  "use strict";
  const T = TDL, { L, nf, esc, store, clamp } = TDL;
  const { $, $$, icon, toast } = TDA;
  const M = TDM;
  const A = TD.assumptions;
  const S = window.SCREENS;
  const demoTag = () => window.TDdemoTag();
  const KEY = "td_scn";
  const DISPOSAL = A.landfill_or_dump_cost_omr_per_tonne.base;

  /* ---------- labels ---------- */
  const asmTag = () => `<span class="badge cu" title="${L("قيمة افتراضية قابلة للتعديل", "Editable assumption")}">${L("افتراض", "Assumption")}</span>`;
  const ruleTag = () => `<span class="badge dk">${L("محرّك قواعد — ليس ذكاءً اصطناعياً", "Rule engine — not AI")}</span>`;
  const CRIT = () => ({
    calc: [L("معيار هذه الشاشة: القيمة الاقتصادية", "This screen's criterion: economic value"), L("صافي القيمة لكل طن، التوفير من التخلّص، وصافي العائد الشهري والسنوي.", "Net value per tonne, disposal savings, monthly and annual net return.")],
    match: [L("معيار هذه الشاشة: الكفاءة الفنية", "This screen's criterion: technical efficiency"), L("مطابقة المواصفات، الجودة، تكلفة النقل، والسعة المتبقية لدى المنشأة المستفيدة.", "Spec fit, quality, transport cost and the buyer's remaining capacity.")],
    advisor: [L("معيار هذه الشاشة: ملاءمة المادة للاستخدام", "This screen's criterion: fitness for use"), L("المواصفة المطلوبة، متطلبات التحويل، والاختبارات قبل الاعتماد.", "Required spec, conversion steps and tests before approval.")],
    city: [L("معيار هذه الشاشة: الاستدامة والقيمة المضافة", "This screen's criterion: sustainability & value added"), L("الأطنان المحوَّلة عن المكب، CO₂ المتجنَّب، القيمة المضافة، والفرص الاستثمارية.", "Tonnes diverted from the dump, CO₂ avoided, value added and investment opportunities.")]
  });
  window.TDcrit = (k) => { const c = CRIT()[k]; return `<div class="crit"><b>${c[0]}</b><span>${c[1]}</span></div>`; };

  /* ---------- demo inputs (fictional) ---------- */
  const DEF = { company: "", wilayat: "المضيبي", material: "quarry_fines", qty: 200, caco3: 96, moisture: 4, particle: 75 };
  const defCompany = () => L("منشأة تجريبية (أ) — محجر رخام", "Demo facility A — marble quarry");
  /* processing a seller needs to meet a use's spec — OMR/t, demo assumptions */
  const PROC = { caco3_filler: 2.0, white_blocks: 0.8, terrazzo: 1.5, agri_lime: 0.6, pcc_fert: 2.5, cement_rep: 0.5, mosaic: 1.0, steel_remelt: 0.5, plastic_regrind: 1.5, kiln_fuel: 0.8, fill: 0.2 };
  const PROC_WHAT = {
    caco3_filler: ["طحن وتصنيف إلى أقل من 45 ميكرون", "milling & classifying to < 45 µm"], white_blocks: ["نزح الماء وتجانس الخلطة", "dewatering & mix homogenising"],
    terrazzo: ["تكسير وتدريج 3–12 مم", "crushing & grading 3–12 mm"], agri_lime: ["غربلة أقل من 2 مم", "screening < 2 mm"], pcc_fert: ["تكليس وكربنة (تجريبي)", "calcining & carbonation (pilot)"],
    cement_rep: ["تجفيف وغربلة", "drying & screening"], mosaic: ["قصّ وتشكيل", "cutting & shaping"], steel_remelt: ["فرز وكبس", "sorting & baling"],
    plastic_regrind: ["تقطيع وغسيل وفصل", "shredding, washing, separation"], kiln_fuel: ["تجفيف وكبس", "drying & pelletising"], fill: ["غربلة", "screening"]
  };
  /* tests before approval — indicative lists for the demo, not a certified protocol */
  const TESTS = {
    caco3_filler: [["نسبة CaCO₃ (معايرة أو XRF)", "CaCO₃ content (titration or XRF)"], ["توزيع حجم الحبيبات D97 (حيود الليزر)", "Particle size D97 (laser diffraction)"], ["درجة البياض", "Whiteness"], ["أكاسيد الحديد Fe₂O₃", "Iron oxide Fe₂O₃"], ["الرطوبة", "Moisture"]],
    white_blocks: [["مقاومة الضغط للبلوك (عينة تجريبية)", "Block compressive strength (trial batch)"], ["امتصاص الماء", "Water absorption"], ["التدرج الحبيبي", "Grading"]],
    terrazzo: [["التدرج الحبيبي", "Grading"], ["مقاومة البري والانحناء للبلاط", "Tile abrasion & flexural strength"], ["خلوّ الطين والشوائب", "Clay & impurity content"]],
    agri_lime: [["نسبة CaCO₃", "CaCO₃ content"], ["المعادن الثقيلة", "Heavy metals"], ["النعومة (أقل من 2 مم)", "Fineness (< 2 mm)"]],
    pcc_fert: [["نقاوة CaCO₃", "CaCO₃ purity"], ["معدل الإطلاق (مختبري)", "Release rate (lab)"], ["المعادن الثقيلة", "Heavy metals"]],
    cement_rep: [["خلطات تجريبية ومقاومة الضغط 7 و28 يوماً", "Trial mixes, 7- and 28-day strength"], ["الكلوريدات والكبريتات", "Chlorides & sulphates"], ["التدرج والنعومة", "Grading & fineness"]],
    mosaic: [["الفحص البصري للتشققات واللون", "Visual check for cracks & colour"]], steel_remelt: [["فرز المعادن غير الحديدية", "Non-ferrous separation"]],
    plastic_regrind: [["تحديد نوع البوليمر", "Polymer identification"], ["مؤشر الانصهار", "Melt flow index"]], kiln_fuel: [["القيمة الحرارية", "Calorific value"], ["الرطوبة", "Moisture"], ["الكلور", "Chlorine"]],
    fill: [["المواد العضوية", "Organic content"], ["التدرج", "Grading"]]
  };
  const QF = { A: 1, B: 0.85, C: 0.65 };

  /* ---------- state ---------- */
  const get = () => store.get(KEY, { step: 1 });
  const put = (s) => store.set(KEY, s);
  function particleOf(l) { return l.particle != null && l.particle !== "" ? +l.particle : (window.TDdef.DEF_PARTICLE[l.material] || 0); }
  function gradeOf(l) {
    const isMin = (TD.matMeta[l.material] || {}).cat === "mineral";
    if (isMin && (l.caco3 == null || l.caco3 === "")) return null;
    return T.grade({ material: l.material, caco3: l.caco3, moisture: l.moisture, particle: particleOf(l) });
  }
  const pointOf = (w) => { const c = T.wilCenters[w] || T.wilCenters["المضيبي"]; return { lat: c[0], lng: c[1] }; };

  /* buyer capacity left after the baseline allocation of the demo region (optionally ignoring one seller's own flows) */
  function capLeft(buyerId, needMat, exceptSite) {
    const b = T.site(buyerId), n = b.needs.find((x) => x.material === needMat);
    const used = T.allocate().flows.filter((f) => f.b.id === buyerId && f.needMat === needMat && f.s.id !== exceptSite).reduce((a, f) => a + f.t, 0);
    return Math.max(0, n.tonnes_month - used);
  }

  /* ---------- matching: spec fit × quality × transport × capacity ---------- */
  function match(l, exceptSite) {
    const src = Object.assign({ id: exceptSite || "SCN" }, l.lat != null ? { lat: l.lat, lng: l.lng } : pointOf(l.wilayat));
    const w = { material: l.material, tonnes_month: +l.qty, caco3_pct: l.caco3 === "" || l.caco3 == null ? undefined : +l.caco3, moisture_pct: l.moisture === "" || l.moisture == null ? undefined : +l.moisture };
    const g = gradeOf(l), q = g ? QF[g.g] : 0.85;
    return T.candidates(src, w).map((c) => {
      const left = capLeft(c.buyer.id, c.need.material, exceptSite);
      const qty = Math.min(+l.qty, left);
      const transport = c.km * A.transport_omr_per_tonne_km + A.loading_omr_per_tonne;
      const tech = c.fit, trS = clamp(1 - c.km / 150, 0, 1), capS = +l.qty ? clamp(qty / +l.qty, 0, 1) : 0;
      let score = 100 * (0.35 * tech + 0.2 * q + 0.25 * trS + 0.2 * capS);
      const flags = c.notes.slice();
      if (left <= 0.5) { score *= 0.3; flags.push(L("لا توجد سعة متبقية لدى المشتري هذا الشهر", "No remaining buyer capacity this month")); }
      if (c.perT <= 0) { score *= 0.6; flags.push(L("غير مجدية بعد كلفة النقل", "Not viable after transport cost")); }
      return { buyer: c.buyer, need: c.need, km: c.km, price: c.price, fee: c.fee, perT: c.perT, qty, left, transport, grade: g ? g.g : null, parts: { tech, q, trS, capS }, score: Math.round(score), flags, ok: left > 0.5 && c.perT > 0 };
    }).sort((a, b) => b.score - a.score);
  }

  /* ---------- advisor: rule-based uses with conversion steps and tests ---------- */
  function advise(l, buyerId) {
    return T.advise({ material: l.material, caco3: l.caco3, moisture: l.moisture, particle: particleOf(l), qty: l.qty }).map((a) => Object.assign({}, a, {
      linked: !!(buyerId && a.pr.buyers.includes(buyerId)), tests: TESTS[a.pr.id] || [], proc: PROC[a.pr.id] || 0.5, procWhat: PROC_WHAT[a.pr.id]
    })).sort((a, b) => (b.linked - a.linked) || (b.score - a.score));
  }

  /* ---------- deal economics (uses the calculator's formula) ---------- */
  function dealInputs(st) {
    st = st || get();
    if (!st.listing || !st.match) return null;
    const m = st.match, l = st.listing, o = st.over || {};
    const v = { material: l.material, qty: Math.round(m.qty), disposal: DISPOSAL, price: m.price, km: Math.round(m.km * 10) / 10, rate: A.transport_omr_per_tonne_km, loading: A.loading_omr_per_tonne,
      sorting: 0.5, processing: PROC[st.use] != null ? PROC[st.use] : 0.5, lab: A.lab_test_fee_omr, tests: 2, fee: m.fee || 0.2, virgin: (TD.matMeta[l.material] || {}).virgin || 3 };
    Object.keys(o).forEach((k) => { if (o[k] != null && !isNaN(o[k])) v[k] = +o[k]; });
    return v;
  }
  function dealResult(st) { const v = dealInputs(st); return v ? { v, r: window.TDcalc(v) } : null; }

  /* ---------- impact on the opportunities board ---------- */
  function impact(t0) {
    const st = get();
    if (!st.confirmed || !st.listing || !st.match) return null;
    const d = dealResult(st), v = d.v, r = d.r, l = st.listing;
    const b = T.site(st.match.buyerId);
    const site = { id: "SCN", user: true, role: "source", name_ar: l.company, name_en: l.company, wilayat: l.wilayat, wastes: [{ material: l.material, tonnes_month: +l.qty }] };
    const co2 = (v.qty * ((TD.matMeta[l.material] || {}).co2 || 35) - v.qty * v.km * A.co2_kg_per_tonne_km_truck);
    const flow = { s: site, b, mat: l.material, needMat: st.match.needMat, t: v.qty, price: v.price, fee: v.fee, km: v.km, perT: r.perT, net: r.monthly, value: v.price * v.qty, buyerSave: Math.max(0, v.virgin - v.price) * v.qty, co2, score: st.match.score, scn: true };
    const rest = Math.max(0, +l.qty - v.qty);
    const t = Object.assign({}, t0, {
      waste: t0.waste + +l.qty, diverted: t0.diverted + v.qty, value: t0.value + flow.value, sellerNet: t0.sellerNet + r.monthly,
      saved: t0.saved + v.qty * v.disposal + flow.buyerSave, commission: t0.commission + 2 * v.fee * v.qty, co2: t0.co2 + co2 / 1000,
      flows: t0.flows.concat([flow]), unmatched: rest > 0.5 ? t0.unmatched.concat([{ s: site, mat: l.material, t: rest }]) : t0.unmatched, companies: t0.companies + 1
    });
    t.rate = t.diverted / t.waste;
    return { t, t0, flow, site, v, r, rest, st };
  }

  window.TDscn = { get, put, match, advise, dealInputs, dealResult, impact, gradeOf, DEF, defCompany, KEY };

  /* ---------- scenario bar on every other page ---------- */
  const STEPS = [
    ["إدراج المخلفات", "List the waste"], ["المواصفات والكمية", "Specs & quantity"], ["المطابقة", "Matching"],
    ["الاستخدام الصناعي", "Industrial use"], ["القيمة الاقتصادية", "Economic value"], ["الأثر في لوحة الفرص", "Impact on the board"]
  ];
  window.TDscnBar = (rn) => {
    if (rn === "demo") return "";
    const st = get();
    const step = st.confirmed ? 6 : st.step || 1;
    return `<div class="scn-bar no-print"><div class="wrap row between"><span class="small">${icon("play")} <b>${L("سيناريو العرض", "Demo scenario")}</b> · ${st.confirmed ? L("اكتمل — الصفقة ظاهرة في لوحة الفرص", "Done — the deal shows on the board") : L(`الخطوة ${step} من 6: `, `Step ${step} of 6: `) + L(STEPS[step - 1][0], STEPS[step - 1][1])}</span>
      <span class="row"><a class="btn btn-light btn-xs" href="#/demo">${st.listing ? L("متابعة السيناريو", "Resume scenario") : L("ابدأ السيناريو", "Start scenario")}</a><button class="btn btn-ghost btn-xs" type="button" data-reset>${icon("reset")} ${L("إعادة ضبط السيناريو", "Reset scenario")}</button></span></div></div>`;
  };

  /* ---------- shared renderers ---------- */
  const bar = (label, v) => `<div><span>${label}</span><div class="scorebar"><i style="width:${Math.round(clamp(v, 0, 1) * 100)}%"></i></div></div>`;
  const code = (s) => M.siteCode(s);
  function matchCard(c, i, sel, pickable) {
    const col = i === 0 ? "var(--green)" : i === 1 ? "var(--copper)" : "var(--slate-2)";
    return `<div class="match${sel ? " sel" : ""}">
      <div class="row between" style="flex-wrap:nowrap"><div class="row" style="flex-wrap:nowrap"><span class="rank" style="background:${col}">${i + 1}</span><div><b>${esc(window.TDtype(c.buyer.type))}</b> <span class="code" dir="ltr">${esc(code(c.buyer))}</span><div class="xs muted">${esc(T.wilName(c.buyer.wilayat))} · ${L("يطلب", "Needs")} ${esc(T.matName(c.need.material))}${c.need.spec ? ` · <span dir="ltr">${esc(c.need.spec)}</span>` : ""}</div></div></div>
        <div style="text-align:end"><div class="sc">${c.score}<small class="xs muted">/100</small></div>${c.ok ? `<span class="badge gr">${L("مطابقة صالحة", "Valid match")}</span>` : `<span class="badge rd">${L("غير صالحة الآن", "Not valid now")}</span>`}</div></div>
      <div class="parts">${bar(L("المواصفات (35%)", "Spec fit (35%)"), c.parts.tech)}${bar(L("الجودة (20%)", "Quality (20%)"), c.parts.q)}${bar(L("قرب النقل (25%)", "Transport (25%)"), c.parts.trS)}${bar(L("السعة (20%)", "Capacity (20%)"), c.parts.capS)}</div>
      <div class="kv3 small"><div><small>${L("المسافة", "Distance")}</small><b class="tnum">${nf(c.km, 1)}</b> ${L("كم", "km")}</div><div><small>${L("كلفة النقل", "Transport cost")}</small><b class="tnum">${nf(c.transport, 2)}</b> ${L("ر.ع/طن", "OMR/t")}</div><div><small>${L("سعة متبقية", "Capacity left")}</small><b class="tnum">${nf(c.left)}</b> ${L("طن/شهر", "t/mo")}</div><div><small>${L("سعر استرشادي", "Indicative price")}</small><b class="tnum">${nf(c.price, 2)}</b> ${L("ر.ع/طن", "OMR/t")}</div></div>
      ${c.flags.length ? `<ul class="xs muted mb0 mt1">${c.flags.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      ${pickable && c.ok ? `<button class="btn ${sel ? "btn-dark" : "btn-ghost"} btn-sm mt1" type="button" data-pick="${c.buyer.id}|${c.need.material}">${sel ? icon("check") + " " + L("المختارة", "Selected") : L("اختر هذه المنشأة", "Choose this buyer")}</button>` : ""}
    </div>`;
  }
  function useCard(a, sel, pickable) {
    const pr = a.pr;
    return `<div class="use${sel ? " sel" : ""}">
      <div class="row between" style="flex-wrap:nowrap"><div><b>${esc(L(pr.ar, pr.en))}</b> ${a.linked ? `<span class="badge gr">${L("يطلبه المشتري المطابَق", "Wanted by the matched buyer")}</span>` : ""}<div class="xs muted">${L("النضج التقني", "Maturity")}: ${esc(L(pr.trl, pr.trlEn))} · ${L("قيمة مضافة", "Value added")}: ${["", L("منخفضة", "low"), L("متوسطة", "medium"), L("عالية", "high")][pr.tier]}</div></div><div class="sc">${a.score}<small class="xs muted">/100</small></div></div>
      <div class="scorebar mt1"><i style="width:${a.score}%"></i></div>
      <div class="use-g mt1">
        <div><b class="small">${L("المواصفة المطلوبة", "Required spec")}</b><p class="small mb0">${esc(pr.spec)}</p></div>
        <div><b class="small">${L("متطلبات التحويل", "Conversion steps")}</b><ul class="small mb0">${a.why.map((x) => `<li class="ok">${esc(x)}</li>`).join("")}${a.gaps.map((x) => `<li class="gap">${esc(x)}</li>`).join("")}${a.procWhat ? `<li>${esc(L(a.procWhat[0], a.procWhat[1]))} — ${L("كلفة تقديرية", "est. cost")} ${nf(a.proc, 1)} ${L("ر.ع/طن", "OMR/t")} ${asmTag()}</li>` : ""}<li class="xs muted">${L("المعدات", "Equipment")}: ${esc(pr.equip)}</li></ul></div>
        <div><b class="small">${L("اختبارات قبل الاعتماد", "Tests before approval")}</b><ul class="small mb0">${a.tests.map((x) => `<li>${esc(L(x[0], x[1]))}</li>`).join("")}</ul><p class="xs muted mb0">${L("قائمة إرشادية؛ الاعتماد النهائي من مختبر معتمد ووفق مواصفات المشتري.", "Indicative list; final approval by an accredited lab and the buyer's spec.")}</p></div>
      </div>
      ${pickable ? `<button class="btn ${sel ? "btn-dark" : "btn-ghost"} btn-sm mt1" type="button" data-use="${pr.id}">${sel ? icon("check") + " " + L("المختار", "Selected") : L("اختر هذا الاستخدام", "Choose this use")}</button>` : ""}
    </div>`;
  }
  const MATS = () => Object.keys(TD.materials);
  const WILS = ["المضيبي", "سناو", "إبراء", "القابل", "بدية", "سمد الشأن"];
  const PART = [[20, "< 20 µm"], [45, "< 45 µm"], [75, "< 75 µm"], [300, "< 0.3 mm"], [4750, "< 4.75 mm"], [50000, null]];
  const partOpts = (v) => PART.map((p) => `<option value="${p[0]}" ${+v === p[0] ? "selected" : ""}>${p[1] || L("قطع/كتل", "Lumps / pieces")}</option>`).join("");
  const specGrid = (l) => {
    const g = gradeOf(l), isMin = (TD.matMeta[l.material] || {}).cat === "mineral", ps = particleOf(l);
    return `<div class="pp-grid">
      <div><small>${L("المادة", "Material")}</small><b>${esc(T.matName(l.material))}</b></div>
      <div><small>${L("الكمية", "Quantity")}</small><b class="tnum">${nf(l.qty)} ${L("طن/شهر", "t/mo")}</b></div>
      <div><small>${isMin ? "CaCO₃" : L("النقاوة", "Purity")}</small><b class="tnum">${l.caco3 !== "" && l.caco3 != null ? nf(l.caco3) + "%" : "—"}</b></div>
      <div><small>${L("الرطوبة", "Moisture")}</small><b class="tnum">${l.moisture !== "" && l.moisture != null ? nf(l.moisture) + "%" : "—"}</b></div>
      <div><small>${L("حجم الحبيبات", "Particle size")}</small><b class="tnum">${isMin && ps ? (ps >= 1000 ? nf(ps / 1000, 1) + L(" مم", " mm") : nf(ps) + L(" ميكرون", " µm")) : "—"}</b></div>
      <div><small>${L("درجة الجودة", "Quality grade")}</small><b>${g ? `<span class="grade ${g.g}">${g.g}</span> <span class="xs muted">${g.s}/100</span>` : "—"}</b></div>
    </div>`;
  };
  const listingForm = (l, id) => `<form class="card" id="${id}">
      <div class="frow"><div class="field"><label>${L("اسم المنشأة (تجريبي)", "Facility name (demo)")}</label><input class="inp" name="company" value="${esc(l.company || defCompany())}"></div>
      <div class="field"><label>${L("الولاية", "Wilayat")}</label><select class="inp" name="wilayat">${WILS.map((w) => `<option value="${w}" ${w === l.wilayat ? "selected" : ""}>${esc(T.wilName(w))}</option>`).join("")}</select></div></div>
      <div class="frow"><div class="field"><label>${L("نوع المخلّف", "Waste type")}</label><select class="inp" name="material">${MATS().map((m) => `<option value="${m}" ${m === l.material ? "selected" : ""}>${esc(T.matName(m))}</option>`).join("")}</select></div>
      <div class="field"><label>${L("الكمية الشهرية", "Monthly quantity")}</label><div class="inp-wrap"><input class="inp" type="number" name="qty" min="1" step="1" value="${esc(l.qty)}"><span class="unit">${L("طن/شهر", "t/mo")}</span></div></div></div>
      <div class="frow"><div class="field"><label>CaCO₃ / ${L("النقاوة", "purity")} (%)</label><input class="inp" type="number" name="caco3" min="0" max="100" value="${esc(l.caco3)}"></div>
      <div class="field"><label>${L("الرطوبة", "Moisture")} (%)</label><input class="inp" type="number" name="moisture" min="0" max="80" value="${esc(l.moisture)}"></div>
      <div class="field"><label>${L("حجم الحبيبات", "Particle size")}</label><select class="inp" name="particle">${partOpts(l.particle)}</select></div></div>
      <slot></slot>
    </form>`;
  const readListing = (f) => {
    const o = Object.fromEntries(new FormData(f));
    o.qty = Math.max(1, Math.round(+o.qty || 0)); o.caco3 = o.caco3 === "" ? "" : clamp(+o.caco3, 0, 100); o.moisture = o.moisture === "" ? "" : clamp(+o.moisture, 0, 80); o.particle = +o.particle;
    if (!String(o.company || "").trim()) o.company = defCompany();
    return o;
  };

  /* ================= DEMO SCENARIO ================= */
  S.demo = {
    html() {
      const st = get();
      const step = st.confirmed ? 6 : clamp(st.step || 1, 1, 6);
      const prog = `<ol class="scn-steps">${STEPS.map((s, i) => `<li class="${i + 1 < step || (st.confirmed && i === 5) ? "done" : i + 1 === step ? "cur" : ""}"><button type="button" data-go="${i + 1}" ${i + 1 > (st.maxStep || 1) && !st.confirmed ? "disabled" : ""}><span>${i + 1}</span>${L(s[0], s[1])}</button></li>`).join("")}</ol>`;
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("سيناريو العرض — من مخلّف إلى صفقة", "Demo scenario — from waste to deal")}</span><h1>${L("من عبء مالي إلى مورد اقتصادي", "From a cost burden to an economic resource")}</h1><p>${L("ست خطوات: منشأة تُدرج مخلّفاتها، تُعرض مواصفاتها، تُطابَق مع منشأة مستفيدة، يُقترح لها استخدام صناعي، تُحسب قيمة الصفقة، ثم يظهر أثرها في لوحة الفرص. كل المنشآت والأرقام تجريبية، والافتراضات معلَّمة وقابلة للتعديل.", "Six steps: a facility lists its waste, its specs are shown, it is matched to a beneficiary plant, an industrial use is suggested, the deal is valued, and its impact shows on the opportunities board. All facilities and figures are demo data; assumptions are labelled and editable.")}</p></div>
          <div class="row">${demoTag()}<button class="btn btn-ghost btn-sm" type="button" data-reset>${icon("reset")} ${L("إعادة ضبط السيناريو", "Reset scenario")}</button></div></div>
        ${prog}
        <div id="scnBody">${body(st, step)}</div>
      </div></div>`;
    },
    mount(root) {
      const st0 = get();
      const step = st0.confirmed ? 6 : clamp(st0.step || 1, 1, 6);
      const go = (n) => { const s = get(); s.step = n; s.maxStep = Math.max(s.maxStep || 1, n); put(s); TDA.render(); window.scrollTo({ top: 0 }); };
      const onClick = (e) => {
        const g = e.target.closest("[data-go]"); if (g && !g.disabled) { const s = get(); if (s.confirmed && +g.dataset.go < 6) { s.confirmed = false; put(s); } return go(+g.dataset.go); }
        const n = e.target.closest("[data-next]"); if (n) return go(+n.dataset.next);
        const p = e.target.closest("[data-pick]");
        if (p) { const [bid, nm] = p.dataset.pick.split("|"); const s = get(); const c = s.listing && match(s.listing).find((x) => x.buyer.id === bid && x.need.material === nm); if (!c) return TDA.render(); s.match = { buyerId: bid, needMat: nm, qty: c.qty, km: c.km, price: c.price, fee: c.fee, score: c.score }; s.use = null; s.over = {}; put(s); return TDA.render(); }
        const u = e.target.closest("[data-use]"); if (u) { const s = get(); s.use = u.dataset.use; s.over = {}; put(s); return TDA.render(); }
        if (e.target.closest("#scnConfirm")) { const s = get(); s.confirmed = true; s.step = 6; s.maxStep = 6; put(s); toast(L("أُكّدت الصفقة التجريبية وأُضيفت إلى لوحة الفرص", "Demo deal confirmed and added to the board")); TDA.render(); window.scrollTo({ top: 0 }); }
      };
      root.addEventListener("click", onClick);
      if (step === 1) {
        const f = $("#scnF", root);
        f.addEventListener("submit", (e) => {
          e.preventDefault();
          const l = readListing(f), s = get();
          s.listing = l; s.match = null; s.use = null; s.over = {}; s.confirmed = false; s.step = 2; s.maxStep = 2; put(s);
          toast(L("أُدرجت المخلّفات", "Waste listed")); TDA.render(); window.scrollTo({ top: 0 });
        });
      }
      if (step === 5) {
        const f = $("#scnCalc", root);
        const upd = () => {
          const s = get(); s.over = {}; $$("input[name]", f).forEach((i) => (s.over[i.name] = parseFloat(i.value))); put(s);
          $("#scnRes").innerHTML = econ(dealResult(s));
        };
        f.addEventListener("input", upd);
      }
      return () => root.removeEventListener("click", onClick);
    }
  };

  function nav(back, next, nextLabel, disabled) {
    return `<div class="row between mt2">${back ? `<button class="btn btn-ghost" type="button" data-next="${back}">${L("السابق", "Back")}</button>` : "<span></span>"}${next ? `<button class="btn btn-primary" type="button" data-next="${next}" ${disabled ? "disabled" : ""}>${nextLabel || L("التالي", "Next")}</button>` : ""}</div>`;
  }
  function econ(d) {
    const { v, r } = d;
    const rows = [[L("سعر البيع", "Sale price"), v.price], [L("كلفة تخلّص متجنَّبة", "Avoided disposal"), v.disposal], [L("النقل والتحميل", "Transport & loading"), -(v.km * v.rate + v.loading)], [L("الفرز", "Sorting"), -v.sorting], [L("المعالجة", "Processing"), -v.processing], [L("رسم السوق", "Market fee"), -v.fee]];
    const sg = (n, dd) => (n < 0 ? "−" : "") + nf(Math.abs(n), dd);
    return `<div class="kpis k3">
        <div class="kpi dark"><div class="l">${L("صافي القيمة لكل طن", "Net value per tonne")}</div><div class="v">${sg(r.perT, 2)}<small>${L("ر.ع", "OMR")}</small></div><div class="d">${L("بدل كلفة تخلّص", "instead of a disposal cost of")} −${nf(v.disposal, 1)}</div></div>
        <div class="kpi ${r.monthly >= 0 ? "pos" : "neg"}"><div class="l">${L("صافي العائد الشهري", "Monthly net return")}</div><div class="v">${sg(r.monthly)}<small>${L("ر.ع", "OMR")}</small></div><div class="d">${nf(v.qty)} ${L("طن/شهر", "t/mo")}</div></div>
        <div class="kpi ${r.annual >= 0 ? "pos" : "neg"}"><div class="l">${L("صافي العائد السنوي", "Annual net return")}</div><div class="v">${sg(r.annual)}<small>${L("ر.ع", "OMR")}</small></div><div class="d">${L("بعد اختبارات المختبر", "after lab tests")}</div></div>
        <div class="kpi"><div class="l">${L("التوفير من التخلّص", "Disposal saving")}</div><div class="v">${nf(v.disposal * v.qty * 12)}<small>${L("ر.ع/سنة", "OMR/yr")}</small></div></div>
        <div class="kpi"><div class="l">${L("وفر المشتري مقابل المادة البكر", "Buyer saving vs virgin")}</div><div class="v">${nf(Math.max(0, r.buyerSave) * 12)}<small>${L("ر.ع/سنة", "OMR/yr")}</small></div></div>
        <div class="kpi"><div class="l">${L("CO₂ متجنَّب", "CO₂ avoided")}</div><div class="v">${nf(r.co2 * 12, 1)}<small>${L("طن/سنة", "t/yr")}</small></div><div class="d">${L("تقدير", "estimate")}</div></div>
      </div>
      <div class="card mt2"><b class="small">${L("تفكيك الطن الواحد (ر.ع)", "Per-tonne breakdown (OMR)")}</b>${rows.map((p) => `<div class="row between small mt1"><span>${p[0]}</span><b class="tnum" style="color:${p[1] >= 0 ? "var(--green)" : "var(--copper-d)"}">${p[1] >= 0 ? "+" : "−"}${nf(Math.abs(p[1]), 2)}</b></div>`).join("")}<div class="row between mt1" style="border-top:1px solid var(--line);padding-top:6px"><b>${L("صافي القيمة/طن", "Net value/t")}</b><b class="tnum">${sg(r.perT, 2)}</b></div></div>`;
  }

  function body(st, step) {
    const l = st.listing || Object.assign({}, DEF, { company: defCompany() });
    if (step === 1) {
      return `<div class="split"><div>${listingForm(l, "scnF").replace("<slot></slot>", `<div class="row"><button class="btn btn-primary" type="submit">${icon("plus")} ${L("أدرج المخلّفات", "List the waste")}</button><span class="xs muted">${L("القيم معبّأة مسبقاً لمنشأة تجريبية — يمكن تعديلها.", "Pre-filled for a demo facility — you can edit.")}</span></div>`)}</div>
        <div class="card"><h3>${L("الخطوة 1: منشأة تُدرج مخلّفاتها", "Step 1: a facility lists its waste")}</h3><p class="small">${L("محجر رخام تجريبي لديه بودرة رخام يدفع اليوم كلفة لنقلها إلى المكب. الهدف: تحويلها إلى مادة خام لمصنع آخر.", "A demo marble quarry has marble powder it pays to dump today. Goal: turn it into raw material for another plant.")}</p><p class="xs muted mb0">${L("لا تُرسل أي بيانات خارج المتصفح؛ تُحفظ محلياً ويمكن مسحها بزر إعادة الضبط.", "Nothing leaves the browser; it is stored locally and cleared by the reset button.")}</p></div></div>`;
    }
    if (!st.listing) return `<div class="card"><p>${L("ابدأ بإدراج المخلّفات.", "Start by listing the waste.")}</p>${nav(0, 1, L("الخطوة 1", "Step 1"))}</div>`;
    if (step === 2) {
      const g = gradeOf(l);
      const burden = +l.qty * DISPOSAL;
      return `<div class="split"><div class="card"><div class="row between"><h3>${esc(l.company)}</h3>${demoTag()}</div><p class="small muted">${esc(T.wilName(l.wilayat))}</p>${specGrid(l)}
          <p class="xs muted mt1 mb0">${L("قواعد الدرجة: CaCO₃ (40) + الرطوبة (30) + النعومة (30). A ≥ 80، B ≥ 55.", "Grade rules: CaCO₃ (40) + moisture (30) + fineness (30). A ≥ 80, B ≥ 55.")}</p></div>
        <div class="card"><h3>${L("الوضع الحالي: عبء مالي", "Today: a cost burden")}</h3>
          <div class="kpis k2"><div class="kpi neg"><div class="l">${L("كلفة التخلّص الحالية", "Current disposal cost")}</div><div class="v">−${nf(burden)}<small>${L("ر.ع/شهر", "OMR/mo")}</small></div><div class="d">${nf(DISPOSAL, 1)} ${L("ر.ع/طن", "OMR/t")} ${asmTag()}</div></div>
          <div class="kpi"><div class="l">${L("الكمية السنوية", "Annual volume")}</div><div class="v">${nf(l.qty * 12)}<small>${L("طن", "t")}</small></div></div></div>
          <p class="small mt2 mb0">${g ? L(`درجة الجودة ${g.g} تفتح استخدامات ذات قيمة أعلى إذا تحققت المواصفة.`, `Grade ${g.g} opens higher-value uses if the spec is met.`) : L("لا توجد نسبة نقاوة؛ تُقدّر الجودة بعد الفحص.", "No purity value; quality is assessed after testing.")}</p></div></div>
        ${nav(1, 3, L("طابِق مع منشأة مستفيدة", "Match with a beneficiary plant"))}`;
    }
    if (step === 3) {
      const ms = match(l);
      if (!st.match) { const top = ms.find((c) => c.ok); if (top) { st.match = { buyerId: top.buyer.id, needMat: top.need.material, qty: top.qty, km: top.km, price: top.price, fee: top.fee, score: top.score }; put(st); } }
      return `${window.TDcrit("match")}<p class="small">${L("رُتّبت المنشآت المستفيدة حسب: مطابقة المواصفات، والجودة، وتكلفة النقل، والسعة المتبقية بعد طلبات الأعضاء الحاليين. الأعلى نقاطاً مختار تلقائياً، ويمكن تغييره.", "Beneficiary plants ranked by spec fit, quality, transport cost and capacity left after current members. The top one is pre-selected; you can change it.")} ${ruleTag()}</p>
        ${ms.length ? ms.slice(0, 4).map((c, i) => matchCard(c, i, st.match && st.match.buyerId === c.buyer.id && st.match.needMat === c.need.material, true)).join("") : `<div class="card"><p class="mb0">${L("لا توجد منشأة مستفيدة لهذه المادة في البيانات التجريبية. جرّب مادة أخرى في الخطوة 1.", "No beneficiary plant for this material in the demo data. Try another material in step 1.")}</p></div>`}
        ${ms.length && !ms.some((c) => c.ok) ? `<div class="card warn-card"><p class="small mb0">${L("لا توجد مطابقة صالحة الآن لهذه المادة: إما لا سعة متبقية لدى المشترين، أو كلفة النقل أعلى من القيمة. هذه نتيجة صادقة وليست خطأ — ارجع للخطوة 1 وجرّب «ناعم المحاجر (بودرة رخام)» لرؤية صفقة مجدية.", "No valid match for this material right now: either buyers have no capacity left or transport costs exceed the value. That is an honest result, not an error — go back to step 1 and try “Quarry fines (marble powder)” to see a viable deal.")}</p></div>` : ""}
        ${nav(2, 4, L("اقترح الاستخدام الصناعي", "Suggest the industrial use"), !st.match)}`;
    }
    if (step === 4) {
      const as = advise(l, st.match && st.match.buyerId);
      if (!st.use && as.length) { st.use = as[0].pr.id; put(st); }
      return `${window.TDcrit("advisor")}<p class="small">${L("المستشار يطبّق قواعد ثابتة على المواصفات (CaCO₃، الرطوبة، النعومة، الكمية) ويقارنها بمتطلبات كل استخدام. يُقدَّم أولاً الاستخدام الذي يطلبه المشتري المطابَق.", "The advisor applies fixed rules to the specs (CaCO₃, moisture, fineness, quantity) against each use's requirements. The use wanted by the matched buyer comes first.")} ${ruleTag()}</p>
        <div class="uses">${as.slice(0, 3).map((a) => useCard(a, st.use === a.pr.id, true)).join("")}</div>
        ${nav(3, 5, L("احسب القيمة الاقتصادية", "Value the deal"), !st.use)}`;
    }
    if (step === 5) {
      if (!st.match) return nav(3, 0);
      const d = dealResult(st), v = d.v, b = T.site(st.match.buyerId), pr = TD.products.find((p) => p.id === st.use);
      const fld = (k, ar, en, unit, stp) => `<div class="field"><label>${L(ar, en)} ${asmTag()}</label><div class="inp-wrap"><input class="inp" type="number" name="${k}" step="${stp}" min="0" value="${v[k]}"><span class="unit">${unit}</span></div></div>`;
      return `${window.TDcrit("calc")}
        <div class="card"><div class="row between"><div><b>${L("الصفقة", "The deal")}:</b> ${esc(l.company)} ← ${esc(window.TDtype(b.type))} <span class="code" dir="ltr">${esc(code(b))}</span> · ${nf(v.qty)} ${L("طن/شهر", "t/mo")} ${esc(T.matName(l.material))}${pr ? ` · ${L("للاستخدام", "for")}: ${esc(L(pr.ar, pr.en))}` : ""}</div>${demoTag()}</div>
        ${v.qty < +l.qty ? `<p class="xs muted mb0 mt1">${L(`سعة المشتري المتبقية ${nf(v.qty)} طن/شهر؛ الباقي ${nf(l.qty - v.qty)} طن يظهر في لوحة الفرص كمعروض بلا مشترٍ.`, `Buyer capacity left is ${nf(v.qty)} t/mo; the other ${nf(l.qty - v.qty)} t shows on the board as unsold supply.`)}</p>` : ""}</div>
        <div class="split mt2"><form class="card" id="scnCalc"><h3>${L("الافتراضات (قابلة للتعديل)", "Assumptions (editable)")}</h3>
          <div class="frow">${fld("price", "سعر البيع", "Sale price", L("ر.ع/طن", "OMR/t"), 0.05)}${fld("disposal", "كلفة التخلّص المتجنَّبة", "Avoided disposal", L("ر.ع/طن", "OMR/t"), 0.1)}</div>
          <div class="frow">${fld("km", "المسافة", "Distance", L("كم", "km"), 0.5)}${fld("rate", "أجرة النقل", "Transport rate", L("ر.ع/طن/كم", "OMR/t/km"), 0.005)}</div>
          <div class="frow">${fld("loading", "التحميل", "Loading", L("ر.ع/طن", "OMR/t"), 0.05)}${fld("sorting", "الفرز", "Sorting", L("ر.ع/طن", "OMR/t"), 0.05)}</div>
          <div class="frow">${fld("processing", "المعالجة", "Processing", L("ر.ع/طن", "OMR/t"), 0.1)}${fld("fee", "رسم السوق", "Market fee", L("ر.ع/طن", "OMR/t"), 0.05)}</div>
          <p class="xs muted mb0">${L("السعر الافتراضي = السعر المرجعي للشهر في السوق (محاكاة) ضمن سقف المشتري. المسافة طرقية تقريبية.", "Default price = this month's simulated reference price, capped at the buyer's maximum. Distance is an approximate road distance.")}</p>
          <a class="btn btn-ghost btn-sm mt1" href="#/calc/deal">${icon("calc")} ${L("افتح في الحاسبة الكاملة", "Open in the full calculator")}</a></form>
          <div id="scnRes">${econ(d)}</div></div>
        <div class="row between mt2"><button class="btn btn-ghost" type="button" data-next="4">${L("السابق", "Back")}</button><button class="btn btn-primary" type="button" id="scnConfirm">${icon("check")} ${L("أكّد الصفقة واعرض أثرها", "Confirm the deal and show its impact")}</button></div>`;
    }
    /* step 6 */
    if (!st.confirmed) return `<div class="card"><p>${L("أكّد الصفقة في الخطوة 5 أولاً.", "Confirm the deal in step 5 first.")}</p>${nav(5, 0)}</div>`;
    const im = impact(T.totals());
    const k = (l1, a, b, u, dd) => `<div class="kpi"><div class="l">${l1}</div><div class="v">${nf(b, dd || 0)}<small>${u}</small></div><div class="d">${L("قبل", "Before")} ${nf(a, dd || 0)} · <b style="color:var(--green)">+${nf(b - a, dd || 0)}</b></div></div>`;
    return `${window.TDcrit("city")}
      <div class="card scn-win"><h3>${L("تحوّل الطن من كلفة إلى إيراد", "Each tonne turned from a cost into revenue")}</h3>
        <div class="flipper"><div class="neg"><small>${L("قبل", "Before")}</small><b>−${nf(im.v.disposal, 2)}</b><small>${L("ر.ع/طن كلفة تخلّص", "OMR/t disposal cost")}</small></div><span aria-hidden="true">${icon("arrow")}</span><div class="pos"><small>${L("بعد", "After")}</small><b>+${nf(im.r.perT, 2)}</b><small>${L("ر.ع/طن صافي قيمة", "OMR/t net value")}</small></div></div>
        <p class="small mb0">${L(`صفقة تجريبية: ${nf(im.v.qty)} طن/شهر، صافي عائد ${nf(im.r.annual)} ر.ع/سنة للمنشأة، ووفر ${nf(Math.max(0, im.r.buyerSave) * 12)} ر.ع/سنة للمشتري.`, `Demo deal: ${nf(im.v.qty)} t/month, ${nf(im.r.annual)} OMR/yr net return for the facility and ${nf(Math.max(0, im.r.buyerSave) * 12)} OMR/yr saving for the buyer.`)}</p></div>
      <div class="kpis mt2">
        ${k(L("مطابَق ومحوَّل عن المكب", "Matched & diverted"), im.t0.diverted, im.t.diverted, L(" طن/شهر", " t/mo"))}
        ${k(L("قيمة المبادلات", "Traded value"), im.t0.value, im.t.value, L(" ر.ع/شهر", " OMR/mo"))}
        ${k(L("وفورات إجمالية", "Total savings"), im.t0.saved, im.t.saved, L(" ر.ع/شهر", " OMR/mo"))}
        ${k(L("CO₂ متجنَّب (تقدير)", "CO₂ avoided (est.)"), im.t0.co2, im.t.co2, L(" طن/شهر", " t/mo"), 1)}
      </div>
      <div class="row mt2"><a class="btn btn-primary" href="#/city">${icon("city")} ${L("افتح لوحة الفرص", "Open the opportunities board")}</a><a class="btn btn-ghost" href="#/calc/deal">${icon("calc")} ${L("الحاسبة", "Calculator")}</a><button class="btn btn-ghost" type="button" data-reset>${icon("reset")} ${L("إعادة ضبط السيناريو", "Reset scenario")}</button></div>`;
  }

  /* ================= MATCHING (standalone) ================= */
  S.match = {
    html(params) {
      const st = get();
      const ls = window.TDlistings().filter((x) => !x.user);
      const opts = (st.listing ? [`<option value="SCN">${esc(st.listing.company)} — ${esc(T.matName(st.listing.material))} (${L("السيناريو", "scenario")})</option>`] : []).concat(ls.map((x) => `<option value="${x.id}">${esc(M.siteCode(x.site))} · ${esc(window.TDtype(x.site.type))} — ${esc(T.matName(x.material))} (${nf(x.qty)} ${L("طن", "t")})</option>`));
      const sel = params[0] || (st.listing ? "SCN" : ls[0].id);
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("المطابقة", "Matching")}</span><h1>${L("من يحتاج هذه المادة، وبأي كفاءة؟", "Who needs this material, and how well does it fit?")}</h1><p>${L("لكل مخلّف مُدرج: المنشآت المستفيدة مرتّبة حسب مطابقة المواصفات (35%) والجودة (20%) وقرب النقل (25%) والسعة المتبقية (20%)، مع كلفة النقل لكل طن.", "For each listed waste: beneficiary plants ranked by spec fit (35%), quality (20%), transport proximity (25%) and remaining capacity (20%), with transport cost per tonne.")}</p>${window.TDcrit("match")}</div><div class="row">${demoTag()}${ruleTag()}</div></div>
        <div class="card"><div class="field mb0"><label>${L("المخلّف المُدرج", "Listed waste")}</label><select class="inp" id="mSel">${opts.join("").replace(`value="${sel}"`, `value="${sel}" selected`)}</select></div><div id="mSpec" class="mt1"></div></div>
        <div id="mList" class="mt2"></div>
      </div></div>`;
    },
    mount(root) {
      const sel = $("#mSel", root);
      const draw = () => {
        let l, except;
        if (sel.value === "SCN") l = get().listing;
        else { const x = window.TDlistings().find((y) => y.id === sel.value); except = x.site.id; l = { company: M.siteCode(x.site), wilayat: x.site.wilayat, lat: x.site.lat, lng: x.site.lng, material: x.material, qty: x.qty, caco3: x.caco3 == null ? "" : x.caco3, moisture: x.moisture == null ? "" : x.moisture, particle: window.TDdef.DEF_PARTICLE[x.material] }; }
        $("#mSpec", root).innerHTML = specGrid(l);
        const ms = match(l, except);
        $("#mList", root).innerHTML = ms.length ? ms.map((c, i) => matchCard(c, i, false, false)).join("") : `<div class="card"><p class="mb0">${L("لا توجد منشأة مستفيدة لهذه المادة في البيانات التجريبية — تظهر كفرصة في لوحة الفرص.", "No beneficiary plant for this material in the demo data — it shows as an opportunity on the board.")}</p></div>`;
      };
      sel.addEventListener("change", draw);
      draw();
    }
  };

  /* ================= ADVISOR (standalone, rule-based) ================= */
  S.advisor = {
    html() {
      const st = get();
      const l = st.listing || Object.assign({}, DEF, { company: defCompany() });
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("المستشار الفني", "Technical advisor")}</span><h1>${L("ما أنسب استخدام صناعي لهذه المادة؟", "What is the best industrial use for this material?")}</h1><p>${L("أدخل مواصفات المادة؛ يقارنها المستشار بقواعد ثابتة مع متطلبات كل استخدام، ويعرض ما يلزم للتحويل والاختبارات المطلوبة قبل الاعتماد. هذا محرّك قواعد شفاف وليس نموذج ذكاء اصطناعي.", "Enter the material's specs; the advisor compares them with each use's requirements using fixed rules, and shows the conversion steps and tests needed before approval. A transparent rule engine, not an AI model.")}</p>${window.TDcrit("advisor")}</div><div class="row">${demoTag()}${ruleTag()}</div></div>
        <div class="split"><div>${listingForm(l, "advF").replace("<slot></slot>", `<p class="xs muted mb0">${L("تتحدّث النتائج فوراً عند التعديل.", "Results update as you edit.")}</p>`)}</div><div id="advOut"></div></div>
      </div></div>`;
    },
    mount(root) {
      const f = $("#advF", root);
      const draw = () => { const l = readListing(f); const as = advise(l); $("#advOut", root).innerHTML = as.length ? `<div class="uses">${as.slice(0, 4).map((a) => useCard(a, false, false)).join("")}</div>` : `<div class="card"><p class="mb0">${L("لا يوجد استخدام معروف لهذه المادة في قواعد المستشار.", "No known use for this material in the advisor's rules.")}</p></div>`; };
      f.addEventListener("input", draw); f.addEventListener("change", draw); f.addEventListener("submit", (e) => e.preventDefault());
      draw();
    }
  };
})();
