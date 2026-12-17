/* Tadweer — operator dashboard, investors, member directory, company page, about */
(function () {
  "use strict";
  const T = TDL, { L, nf, omr, esc, clamp, store } = TDL;
  const { $, $$, icon, toast } = TDA;
  const A = TD.assumptions;
  const S = window.SCREENS;
  const demoTag = window.TDdemoTag;
  const mcode = (x) => TDM.siteCode(x);
  const capex = (c) => `${nf(c[0] / 1000)}–${nf(c[1] / 1000)}k ${L("ر.ع", "OMR")}`;

  /* ================= CITY DASHBOARD ================= */
  const OPP_MARGIN = { caco3_filler: 15, terrazzo: 9, white_blocks: 3.5, fill: 0.8, mosaic: 40, kiln_fuel: 8 };
  function opportunities(t) {
    const un = {}; t.unmatched.forEach((u) => (un[u.mat] = (un[u.mat] || 0) + u.t));
    const lowValueFines = t.flows.filter((f) => f.mat === "quarry_fines" && f.needMat !== "quarry_fines").reduce((a, f) => a + f.t, 0);
    const prod = (id) => TD.products.find((p) => p.id === id);
    const out = [
      { id: "caco3_filler", ar: "مطحنة كربونات كالسيوم دقيقة (Micronising)", en: "CaCO₃ micronising mill", t: Math.round((un.marble_block_offcuts || 0) * 0.5 + lowValueFines + (un.quarry_fines || 0)), why: L("كتل رخام بلا مشترٍ + بودرة تُباع حالياً كمالئ منخفض القيمة", "Unsold marble offcuts + fines now sold as low-value filler") },
      { id: "white_blocks", ar: "مصنع بلوك وإنترلوك داخل المدينة الصناعية", en: "Block & interlock plant inside the industrial city", t: Math.round((un.crusher_dust_fines || 0) + (un.marble_slurry || 0)), why: L("مصنع البلوك الحالي في القابل أبعد من مسافة التعادل", "Existing block plant (Al Qabil) is beyond break-even distance") },
      { id: "terrazzo", ar: "مصنع بلاط تيرازو", en: "Terrazzo tile plant", t: Math.round((un.marble_block_offcuts || 0) * 0.5 + (un.slab_offcuts || 0)), why: L("كسر رخام وقصاصات ألواح متراكمة", "Accumulating marble offcuts and slab scraps") },
      { id: "fill", ar: "مقاول ردم وإعادة تأهيل مواقع", en: "Fill & site-rehabilitation contractor", t: Math.round(un.overburden || 0), why: L("تربة غطائية بلا استخدام", "Unused overburden") }
    ].filter((o) => o.t > 0);
    return out.map((o) => { const p = prod(o.id); const cap = (p.capex[0] + p.capex[1]) / 2; const yearly = o.t * 12 * OPP_MARGIN[o.id]; return Object.assign(o, { capex: p.capex, payback: cap / yearly, margin: OPP_MARGIN[o.id] }); }).sort((a, b) => b.t * b.margin - a.t * a.margin);
  }

  const dl = (a, b) => (b - a > 0.05 ? ` · <b style="color:var(--green)">+${nf(b - a, b - a < 10 ? 1 : 0)} ${L("من الصفقة", "from deal")}</b>` : "");
  S.city = {
    html() {
      const t0 = T.totals();
      const im = window.TDscn ? TDscn.impact(t0) : null;
      const t = im ? im.t : t0;
      const SRC = T.sources().concat(im ? [im.site] : []);
      const flows = t.flows.slice().sort((a, b) => b.t - a.t);
      const manifests = flows.map((f, i) => ({ f, no: "MNF-26-" + String(1040 + i * 7), st: 1 + (T.hash(f.s.id + f.b.id + f.mat) % 3) }));
      const comp = manifests.filter((m) => m.st >= 2).length / (manifests.length || 1);
      const mats = [...new Set(SRC.flatMap((s) => s.wastes.map((w) => w.material)))];
      const srcIds = [...new Set(SRC.map((s) => s.id))];
      const byMat = (m) => t.flows.filter((f) => f.mat === m).reduce((a, f) => a + f.t, 0) + t.unmatched.filter((u) => u.mat === m).reduce((a, u) => a + u.t, 0);
      const col0 = srcIds.map((id) => { const s = SRC.find((x) => x.id === id); return { id: "s" + id, label: s.user ? L("منشأتك", "Your site") : mcode(s), value: s.wastes.reduce((a, w) => a + w.tonnes_month, 0), color: s.user ? "#2F6F8F" : "#B8742A" }; });
      const col1 = mats.map((m) => ({ id: "m" + m, label: T.matName(m).replace(/\s*\(.*\)/, ""), value: byMat(m), color: TD.matMeta[m].color }));
      const mIdx = (m) => mats.indexOf(m);
      const buyerIds = [...new Set(t.flows.map((f) => f.b.id))].sort((a, b) => { const av = (id) => { const fs = t.flows.filter((f) => f.b.id === id); return fs.reduce((x, f) => x + mIdx(f.mat) * f.t, 0) / fs.reduce((x, f) => x + f.t, 0); }; return av(a) - av(b); });
      const col2 = buyerIds.map((id) => ({ id: "b" + id, label: mcode(T.site(id)), value: t.flows.filter((f) => f.b.id === id).reduce((a, f) => a + f.t, 0), color: "#2F7D5B" }));
      col2.push({ id: "bNONE", label: L("بلا مشترٍ (مكب) ← فرصة", "No buyer (dump) → opportunity"), value: t.unmatched.reduce((a, u) => a + u.t, 0), color: "#A4473A" });
      const links = [];
      SRC.forEach((s) => s.wastes.forEach((w) => links.push({ from: "s" + s.id, to: "m" + w.material, value: w.tonnes_month, color: TD.matMeta[w.material].color, title: `${mcode(s)} → ${T.matName(w.material)}: ${nf(w.tonnes_month)} t` })));
      t.flows.forEach((f) => links.push({ from: "m" + f.mat, to: "b" + f.b.id, value: f.t, color: TD.matMeta[f.mat].color, title: `${T.matName(f.mat)} → ${mcode(f.b)}: ${nf(f.t)} t` }));
      t.unmatched.forEach((u) => links.push({ from: "m" + u.mat, to: "bNONE", value: u.t, color: "#A4473A", title: `${T.matName(u.mat)}: ${nf(u.t)} t` }));
      // merge duplicate material links into same node pairs
      const merged = {}; links.forEach((l) => { const k = l.from + ">" + l.to; if (merged[k]) merged[k].value += l.value; else merged[k] = Object.assign({}, l); });
      const byWil = {}; SRC.forEach((s) => { const w = s.wilayat.replace(/\s*\(.*\)/, ""); byWil[w] = (byWil[w] || 0) + s.wastes.reduce((a, x) => a + x.tonnes_month, 0); });
      const R = T.rng(7), months = isEnM();
      const trend = months.map((m, i) => { const ramp = 0.18 + (0.82 * i) / 11; return [i, Math.round(t.diverted * ramp * (0.92 + R() * 0.14))]; });
      trend[11][1] = Math.round(t.diverted);
      const opps = opportunities(t);
      const k = (cls, l, v, u, d) => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}<small>${u || ""}</small></div>${d ? `<div class="d">${d}</div>` : ""}</div>`;
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("لوحة الفرص والمؤشرات", "Opportunities & indicators board")}</span><h1>${L("المخلّفات كمورد اقتصادي وفرصة استثمارية", "Waste as an economic resource and an investment opportunity")}</h1><p>${L("لوحة لإدارة مدينة صناعية أو جهة تنمية: الأطنان المحوَّلة عن المكب، والقيمة المضافة، وما يبقى بلا مشترٍ، وأيّ مصانع يجب جذبها. المنشآت معروضة برموز الأعضاء، وكل الأرقام تجريبية.", "A board for an industrial-city or development authority: tonnes diverted from the dump, value added, what remains unsold, and which plants to attract. Sites are shown by member code; all figures are demo data.")}</p>${window.TDcrit ? TDcrit("city") : ""}</div><div class="row">${demoTag()}</div></div>
        ${im ? `<div class="card scn-win mb2"><div class="row between"><h3>${L("أثر صفقة سيناريو العرض", "Impact of the demo-scenario deal")}</h3><span class="badge gr">${L("مضافة للوحة", "Added to the board")}</span></div>
          <p class="small mb0">${esc(im.site.name_ar)} ← ${esc(window.TDtype(im.flow.b.type))} <span class="code" dir="ltr">${esc(mcode(im.flow.b))}</span>: ${nf(im.v.qty)} ${L("طن/شهر", "t/mo")} ${esc(T.matName(im.flow.mat))}. ${L("الطن انتقل من كلفة تخلّص", "Each tonne moved from a disposal cost of")} <b>−${nf(im.v.disposal, 2)}</b> ${L("إلى صافي قيمة", "to a net value of")} <b style="color:var(--green)">+${nf(im.r.perT, 2)}</b> ${L("ر.ع", "OMR")}.${im.rest > 0.5 ? " " + L(`الباقي ${nf(im.rest)} طن/شهر بلا مشترٍ ويغذّي فرصة الاستثمار أدناه.`, `The remaining ${nf(im.rest)} t/mo has no buyer and feeds the investment opportunity below.`) : ""}</p></div>` : `<div class="card mb2"><p class="small mb0">${L("لم تُضف صفقة السيناريو بعد. ", "The scenario deal has not been added yet. ")}<a href="#/demo">${L("نفّذ سيناريو العرض", "Run the demo scenario")}</a> ${L("لترى أثرها هنا.", "to see its impact here.")}</p></div>`}
        <div class="kpis">
          ${k("dark", L("إجمالي المخلّفات", "Total waste"), nf(t.waste), L(" طن/شهر", " t/mo"), L(SRC.length + " مصادر", SRC.length + " sources") + dl(t0.waste, t.waste))}
          ${k("pos", L("مطابَق ومحوَّل", "Matched & diverted"), nf(t.diverted), L(" طن/شهر", " t/mo"), nf(t.rate * 100) + "% " + L("من الإجمالي", "of total") + dl(t0.diverted, t.diverted))}
          ${k("cu", L("قيمة المبادلات", "Traded value"), nf(t.value), L(" ر.ع/شهر", " OMR/mo"), L("رسوم السوق ", "Market fees ") + nf(t.commission) + L(" ر.ع", " OMR") + dl(t0.value, t.value))}
          ${k("", L("CO₂ متجنَّب", "CO₂ avoided"), nf(t.co2), L(" طن/شهر", " t/mo"), L("تقدير", "estimate") + dl(t0.co2, t.co2))}
          ${k("", L("صافي فائدة البائعين", "Sellers' net benefit"), nf(t.sellerNet), L(" ر.ع/شهر", " OMR/mo"), dl(t0.sellerNet, t.sellerNet))}
          ${k("", L("وفورات إجمالية", "Total savings"), nf(t.saved), L(" ر.ع/شهر", " OMR/mo"), L("تخلّص متجنَّب + فرق المادة البكر", "avoided disposal + virgin gap") + dl(t0.saved, t.saved))}
          ${k("", L("أعضاء نشطون", "Active members"), nf(t.companies), "", L("بائعون ومشترون", "sellers & buyers"))}
          ${k(comp >= 0.8 ? "pos" : "cu", L("الامتثال لبيان النقل", "Manifest compliance"), nf(comp * 100), "%", L("محاكاة", "simulated"))}
        </div>
        <div class="section-head mt3"><span class="eyebrow">${L("الاستدامة والقيمة المضافة", "Sustainability & value added")}</span><h2>${L("ماذا يعني ذلك سنوياً", "What it means per year")}</h2><p>${L("مشتقة من الأرقام أعلاه × 12. تقديرات تجريبية.", "Derived from the figures above × 12. Demo estimates.")}</p></div>
        <div class="kpis">
          ${k("pos", L("أطنان لم تذهب للمكب", "Tonnes kept out of the dump"), nf(t.diverted * 12), L(" طن/سنة", " t/yr"), dl(t0.diverted * 12, t.diverted * 12))}
          ${k("pos", L("CO₂ متجنَّب", "CO₂ avoided"), nf(t.co2 * 12), L(" طن/سنة", " t/yr"), L("تقدير", "estimate") + dl(t0.co2 * 12, t.co2 * 12))}
          ${k("cu", L("القيمة المضافة للطن المحوَّل", "Value added per diverted tonne"), nf((t.value + t.diverted * A.landfill_or_dump_cost_omr_per_tonne.base) / Math.max(1, t.diverted), 2), L(" ر.ع/طن", " OMR/t"), L("سعر البيع + كلفة تخلّص متجنَّبة", "sale price + avoided disposal"))}
          ${k("dark", L("قيمة اقتصادية سنوية", "Annual economic value"), nf((t.value + t.saved) * 12), L(" ر.ع/سنة", " OMR/yr"), L("مبادلات + وفورات", "trades + savings") + dl((t0.value + t0.saved) * 12, (t.value + t.saved) * 12))}
        </div>
        <div class="card mt2"><div class="card-head"><div><h3>${L("مخطط التدفّق: الأعضاء البائعون ← المواد ← الأعضاء المشترون", "Flow: seller members → materials → buyer members")}</h3><p class="sub">${L("طن/شهر · الشريط الأحمر = ما يذهب للمكب اليوم", "t/month · red = goes to dump today")}</p></div></div>
          <div style="overflow-x:auto"><div style="min-width:860px">${T.sankey({ w: 1140, h: 520, rtl: !T.isEn(), columns: [col0, col1, col2], links: Object.values(merged), label: "sankey" })}</div></div></div>
        <div class="grid g2 mt2">
          <div class="card"><div class="card-head"><div><h3>${L("المخلّفات حسب الولاية", "Waste by wilayat")}</h3><p class="sub">${L("طن/شهر", "t/month")}</p></div></div>${T.barChart({ w: innerWidth < 640 ? 400 : 560, items: Object.entries(byWil).sort((a, b) => b[1] - a[1]).map(([w, v]) => ({ label: T.wilName(w), value: v, color: "#B8742A" })), labelW: 110 })}</div>
          <div class="card"><div class="card-head"><div><h3>${L("المحوَّل شهرياً — 2026", "Diverted per month — 2026")}</h3><p class="sub">${L("محاكاة تجريبية لنموّ السوق", "Simulated market ramp-up (demo)")}</p></div></div>${T.lineChart({ w: innerWidth < 640 ? 400 : 560, h: 240, series: [{ name: "t", color: "#2F7D5B", pts: trend, area: true, dots: true, width: 2.5 }], xTicks: [0, 2, 4, 6, 8, 10], xLabels: [0, 2, 4, 6, 8, 10].map((i) => months[i]), yTitle: L("طن", "t"), label: "trend" })}</div>
        </div>
        <div class="section-head mt3"><span class="eyebrow">${L("فرص الاستثمار", "Investment opportunities")}</span><h2>${L("حيث يتجاوز المعروض الطلب المحلي", "Where supply exceeds local demand")}</h2><p>${L("فجوات محسوبة من المخلّفات غير المطابَقة — مصانع مقترح جذبها إلى المدينة الصناعية. رأس المال وفترة الاسترداد تقديرات أولية.", "Gaps computed from unmatched waste — factories to attract into the industrial city. CAPEX and payback are rough estimates.")}</p></div>
        <div class="grid g2">${opps.map((o) => `<div class="opp"><div class="row between"><h4>${esc(L(o.ar, o.en))}</h4><span class="badge cu">${L("تقدير", "Estimate")}</span></div><p class="small muted mb0">${esc(o.why)}</p>
          <div class="kv"><div><small>${L("المعروض المتاح", "Available supply")}</small><b>${nf(o.t)}</b> <small>${L("طن/شهر", "t/mo")}</small></div><div><small>${L("رأس المال التقديري", "Indicative CAPEX")}</small><b>${capex(o.capex)}</b></div><div><small>${L("الاسترداد", "Payback")}</small><b>${o.payback < 1 ? "< 1" : nf(o.payback, 1)}</b> <small>${L("سنة", "yrs")}</small></div></div>
          <p class="xs muted mt1 mb0">${L("هامش افتراضي", "Assumed margin")} ${nf(o.margin, 1)} ${L("ر.ع/طن", "OMR/t")}</p></div>`).join("")}</div>
        <div class="card mt3"><div class="card-head"><div><h3>${L("متتبّع الامتثال لبيان النقل", "Manifest compliance tracker")}</h3><p class="sub">${L("محاكاة بالكامل — لا يوجد ربط فعلي بأي نظام حكومي", "Fully simulated — no live link to any government system")}</p></div><div class="legend"><span><i class="dot" style="background:var(--green)"></i>${L("مكتمل", "Done")}</span><span><i class="dot" style="background:var(--copper)"></i>${L("جارٍ", "In progress")}</span></div></div>
          <div class="tbl-wrap"><table class="tbl wrapcells"><thead><tr><th>${L("رقم البيان", "Manifest")}</th><th>${L("البائع", "Seller")}</th><th>${L("المشتري", "Buyer")}</th><th>${L("المادة", "Material")}</th><th class="n">${L("طن/شهر", "t/mo")}</th><th>${L("المنشأة مسجّلة", "Facility registered")}</th><th>${L("بيان صادر", "Manifest issued")}</th><th>${L("مُسلَّم", "Delivered")}</th></tr></thead><tbody>
          ${manifests.map((m) => `<tr><td class="tnum">${m.no}</td><td>${m.f.scn ? `<span class="code" dir="ltr">${mcode(m.f.s)}</span> <span class="badge gr">${L("السيناريو", "Scenario")}</span>` : `<a href="#/company/${m.f.s.id}" dir="ltr">${mcode(m.f.s)}</a>`}</td><td><a href="#/company/${m.f.b.id}" dir="ltr">${mcode(m.f.b)}</a></td><td>${esc(T.matName(m.f.mat))}</td><td class="n">${nf(m.f.t)}</td>${[1, 2, 3].map((s) => `<td>${m.st >= s ? `<span class="badge gr">${icon("check")} ${L("نعم", "Yes")}</span>` : m.st + 1 === s ? `<span class="badge cu">${L("جارٍ", "Pending")}</span>` : `<span class="badge">—</span>`}</td>`).join("")}</tr>`).join("")}
          </tbody></table></div></div>
      </div></div>`;
    }
  };
  function isEnM() { return T.isEn() ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]; }


  /* ================= INVESTORS ================= */
  const INV = [
    ["src0", "أعضاء بائعون — السنة 1", "Seller members — Y1", 12, 1], ["buy0", "أعضاء مشترون — السنة 1", "Buyer members — Y1", 20, 1], ["growth", "نمو الأعضاء سنوياً %", "Member growth %/yr", 50, 5],
    ["tps", "طن مُرسى في المزاد/بائع/شهر", "Cleared t / seller / month", 250, 10], ["fee", "رسم السوق ر.ع/طن/طرف", "Market fee OMR/t/side", 0.2, 0.01],
    ["pro", "مشتركون مهنيون % (25 ر.ع/شهر)", "Pro subscribers % (25 OMR/mo)", 30, 5], ["ent", "مشتركون مؤسسيون % (120 ر.ع/شهر)", "Enterprise subscribers % (120 OMR/mo)", 5, 1],
    ["labs", "فحوص مختبر/بائع/سنة (45 ر.ع)", "Lab tests / seller / yr (45 OMR)", 4, 1], ["city0", "لوحات جهات مشغلة — السنة 1", "Operator dashboards — Y1", 1, 1],
    ["opex0", "مصاريف تشغيل السنة 1 (ر.ع)", "Opex Y1 (OMR)", 90000, 5000], ["opexg", "نمو المصاريف %", "Opex growth %", 25, 5]
  ];
  const SUB = A.subscription_omr_per_month;
  function project(a) {
    const rows = [], cities = [a.city0, a.city0 + 1, a.city0 + 2, a.city0 + 3, a.city0 + 5];
    for (let y = 0; y < 5; y++) {
      const g = Math.pow(1 + a.growth / 100, y);
      const src = Math.round(a.src0 * g), buy = Math.round(a.buy0 * g), members = src + buy;
      const tonnes = src * a.tps * 12;
      const fees = tonnes * a.fee * 2;
      const subs = members * 12 * ((a.pro / 100) * SUB.pro + (a.ent / 100) * SUB.enterprise);
      const labs = src * a.labs * A.lab_test_fee_omr;
      const city = cities[y] * A.industrial_city_dashboard_omr_per_year;
      const rev = fees + subs + labs + city, opex = a.opex0 * Math.pow(1 + a.opexg / 100, y);
      rows.push({ y: y + 1, src, buy, tonnes, fees, subs, labs, city, rev, opex, ebitda: rev - opex });
    }
    return rows;
  }
  S.invest = {
    html() {
      const ass = store.get("td_inv2", null);
      const fund = [[L("المنصة والمزاد والمؤشر", "Platform, auction & index"), 30, "#B8742A"], [L("ضمّ الأعضاء والتشغيل الميداني", "Member onboarding & field ops"), 30, "#1E2227"], [L("المختبرات وشهادات الجودة", "Labs & quality passports"), 15, "#2F7D5B"], [L("التنظيم والامتثال والشراكة البنكية", "Regulation, compliance & bank partner"), 15, "#2F6F8F"], [L("احتياطي", "Reserve"), 10, "#8A929A"]];
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("للمستثمرين", "Investors")}</span><h1>${L("نموذج العمل: رسم صغير على كل طن يُرسى في المزاد", "The model: a small fee on every tonne cleared at auction")}</h1><p>${L("أربعة مصادر دخل بسيطة: رسم لكل طن على اللوتات المُرساة، واشتراكات شهرية، وفحوص المختبر لشهادات الجودة، ولوحة البيانات للجهة المشغلة للمدينة الصناعية. التوقعات محسوبة من افتراضات قابلة للتعديل.", "Four simple revenue lines: a per-tonne fee on cleared auction lots, monthly subscriptions, lab tests for quality passports, and the data dashboard for the industrial-city operator. Projections compute from editable assumptions.")}</p></div><div class="row">${demoTag()}</div></div>
        <section class="dark-sec">
          <div class="price-cards">
            <div class="price"><span class="small muted">${L("رسم على اللوتات المُرساة", "Fee on cleared lots")}</span><b><span dir="ltr">0.20</span> <small>${L("ر.ع/طن من كل طرف", "OMR/t per side")}</small></b><p>${L("لا رسم إذا لم يُبع اللوت. المعادن والبلدائن 1 ر.ع/طن.", "No fee if the lot does not sell. Metals & plastics 1 OMR/t.")}</p></div>
            <div class="price"><span class="small muted">${L("الاشتراكات", "Subscriptions")}</span><b><span dir="ltr">0 / ${SUB.pro} / ${SUB.enterprise}</span> <small>${L("ر.ع/شهر", "OMR/mo")}</small></b><p>${L("مجاني · مهني (تنبيهات وأسعار تفصيلية) · مؤسسي (عقود وتقارير).", "Free · Pro (alerts, detailed prices) · Enterprise (contracts, reports).")}</p></div>
            <div class="price"><span class="small muted">${L("فحوص المختبر", "Lab tests")}</span><b>${nf(A.lab_test_fee_omr)} <small>${L("ر.ع/فحص", "OMR/test")}</small></b><p>${L("عبر مختبرات شريكة لإصدار شهادة الجودة وتجديدها.", "Through partner labs to issue and renew the quality passport.")}</p></div>
            <div class="price"><span class="small muted">${L("لوحة الجهة المشغلة", "Operator dashboard")}</span><b>${nf(A.industrial_city_dashboard_omr_per_year)} <small>${L("ر.ع/سنة", "OMR/yr")}</small></b><p>${L("لكل مدينة صناعية: تدفّقات، امتثال، وفرص استثمار.", "Per industrial city: flows, compliance, investment gaps.")}</p></div>
          </div>
        </section>
        <div class="split mt3">
          <form class="card" id="invf"><div class="card-head"><h3>${L("الافتراضات", "Assumptions")}</h3><button class="btn btn-ghost btn-sm" type="button" id="invReset" aria-label="${L("إعادة", "Reset")}">${icon("reset")}</button></div>
            ${INV.map((x) => `<div class="field"><label for="inv_${x[0]}">${L(x[1], x[2])}</label><input class="inp" id="inv_${x[0]}" type="number" name="${x[0]}" step="${x[4]}" value="${ass && ass[x[0]] != null ? ass[x[0]] : x[3]}"></div>`).join("")}
          </form>
          <div>
            <div class="card"><div class="card-head"><div><h3>${L("توقعات 5 سنوات", "5-year projection")}</h3><p class="sub">${L("ر.ع — إيرادات مقابل مصاريف التشغيل", "OMR — revenue vs operating costs")}</p></div><div class="legend"><span><i class="dot" style="background:#B8742A"></i>${L("الإيرادات", "Revenue")}</span><span><i class="dot" style="background:#4A5560"></i>${L("المصاريف", "Opex")}</span><span><i class="dot" style="background:#2F7D5B"></i>EBITDA</span></div></div><div id="invChart"></div></div>
            <div class="tbl-wrap mt2"><table class="tbl" id="invTbl"></table></div>
            <div class="card mt2"><h3>${L("طلب التمويل", "Funding ask")}</h3><div class="res-big">100,000 <small>${L("ر.ع · جولة تأسيسية (مقترح)", "OMR · pre-seed (proposed)")}</small></div><p class="small muted">${L("لمدة 18 شهراً: مزاد أسبوعي في المضيبي، ثم باقي ولايات شمال الشرقية.", "18-month runway: a weekly auction in Al Mudhaibi, then the rest of North Al Sharqiyah.")}</p>
              <div class="funds">${fund.map((u) => `<i style="width:${u[1]}%;background:${u[2]}" title="${esc(u[0])}"></i>`).join("")}</div>
              <div class="legend" style="flex-direction:column;gap:4px">${fund.map((u) => `<span><i class="dot" style="background:${u[2]}"></i>${esc(u[0])} — ${u[1]}%</span>`).join("")}</div></div>
          </div>
        </div>
        <div class="section-head mt3"><span class="eyebrow">${L("من يستفيد وكيف", "Who benefits, how")}</span><h2>${L("ثلاث شخصيات، ثلاث قيم", "Three personas, three values")}</h2></div>
        <div class="grid g3">
          <div class="persona"><div class="av" style="background:#B8742A">${icon("quarry")}</div><h3>${L("مالك محجر", "Quarry owner")}</h3><p class="small muted">${L("بائع", "Seller")}</p><ul><li>${L("موعد بيع ثابت كل أحد بدل البحث عن مشترٍ", "A fixed selling day every Sunday instead of hunting for buyers")}</li><li>${L("حد أدنى لسعره، فلا يبيع بأقل مما يقبل", "A reserve price, so he never sells below what he accepts")}</li><li>${L("دفع عبر البنك قبل خروج الشاحنة", "Paid through the bank before the truck leaves")}</li></ul></div>
          <div class="persona"><div class="av" style="background:#1E2227">${icon("factory")}</div><h3>${L("مصنع مشترٍ", "Buyer plant")}</h3><p class="small muted">${L("مشترٍ", "Buyer")}</p><ul><li>${L("يعرف الكلفة الواصلة لولايته قبل أن يقدّم سعره", "Knows the delivered cost to his wilayat before bidding")}</li><li>${L("شهادة جودة بدرجة واضحة لكل لوت", "A clear quality grade on every lot")}</li><li>${L("عقد توريد 6 أو 12 شهراً عند الحاجة", "A 6- or 12-month supply contract when needed")}</li></ul></div>
          <div class="persona"><div class="av" style="background:#2F7D5B">${icon("coin")}</div><h3>${L("مستثمر", "Investor")}</h3><p class="small muted">${L("صناديق ومستثمرون أفراد", "Funds and angels")}</p><ul><li>${L("رسم على كل طن مُرسى + اشتراكات متكررة", "A fee on every cleared tonne + recurring subscriptions")}</li><li>${L("مؤشر أسعار شهري لا يملكه أحد غيرنا", "A monthly price index no one else has")}</li><li>${L("يتوسّع ولاية بعد ولاية ثم لمدن صناعية أخرى", "Expands wilayat by wilayat, then to other industrial cities")}</li></ul></div>
        </div>
        <div class="card mt3"><h3>${L("مسارات تمويل عُمانية محتملة", "Possible Omani funding routes")}</h3><p class="small muted">${L("مسارات عامة للاستكشاف — دون افتراض أي مبالغ أو موافقات:", "General routes to explore — no amounts or approvals assumed:")}</p>
          <div class="grid g3"><div><b>${L("هيئة تنمية المؤسسات الصغيرة والمتوسطة", "SME Development Authority")}</b><p class="small muted mb0">${L("برامج ريادة لدعم وتأهيل رواد الأعمال.", "Riyada programmes supporting entrepreneurs.")}</p></div><div><b>${L("بنك التنمية العُماني", "Oman Development Bank")}</b><p class="small muted mb0">${L("تمويل المشاريع الصناعية — مناسب للمصانع التي تكشفها بيانات السوق.", "Project finance — relevant for factories the market's data surfaces.")}</p></div><div><b>${L("صندوق عُمان المستقبل / صندوق عُمان التقني", "Oman Future Fund / Oman Technology Fund")}</b><p class="small muted mb0">${L("استثمار في الشركات التقنية الناشئة.", "Investment in tech start-ups.")}</p></div></div></div>
        <p class="xs muted mt2">${L("ملف العرض والنموذج المالي في docs/investor أُعدّا لنموذج سابق (عمولة نسبية)؛ هذه الصفحة تعرض النموذج الحالي.", "The pitch deck and financial model in docs/investor were prepared for an earlier model (percentage commission); this page shows the current model.")}</p>
      </div></div>`;
    },
    mount(root) {
      const f = $("#invf", root);
      const upd = () => {
        const a = {}; INV.forEach((x) => (a[x[0]] = parseFloat(f[x[0]].value) || 0));
        store.set("td_inv2", a);
        const rows = project(a);
        $("#invChart").innerHTML = T.colChart({ w: innerWidth < 640 ? 400 : 680, h: 270, series: [{ name: L("الإيرادات", "Revenue"), color: "#B8742A" }, { name: L("المصاريف", "Opex"), color: "#4A5560" }, { name: "EBITDA", color: "#2F7D5B" }], groups: rows.map((r) => ({ label: L("س", "Y") + r.y, values: [r.rev, r.opex, r.ebitda] })), fmt: (v) => (Math.abs(v) >= 1000 ? nf(v / 1000) + "k" : nf(v)), label: "projection" });
        const tr = (l, k) => `<tr><td>${l}</td>${rows.map((r) => `<td class="n" ${k === "ebitda" ? `style="color:${r.ebitda >= 0 ? "var(--green)" : "var(--red)"};font-weight:700"` : ""}><span dir="ltr">${nf(r[k])}</span></td>`).join("")}</tr>`;
        $("#invTbl").innerHTML = `<thead><tr><th>${L("ر.ع", "OMR")}</th>${rows.map((r) => `<th class="n">${L("السنة ", "Year ")}${r.y}</th>`).join("")}</tr></thead><tbody>${tr(L("بائعون", "Sellers"), "src")}${tr(L("مشترون", "Buyers"), "buy")}${tr(L("أطنان مُرساة/سنة", "Tonnes cleared/yr"), "tonnes")}${tr(L("رسوم اللوتات المُرساة", "Fees on cleared lots"), "fees")}${tr(L("الاشتراكات", "Subscriptions"), "subs")}${tr(L("فحوص المختبر", "Lab tests"), "labs")}${tr(L("لوحات الجهات المشغلة", "Operator dashboards"), "city")}<tr><td><b>${L("إجمالي الإيرادات", "Total revenue")}</b></td>${rows.map((r) => `<td class="n"><b dir="ltr">${nf(r.rev)}</b></td>`).join("")}</tr>${tr(L("مصاريف التشغيل", "Opex"), "opex")}${tr("EBITDA", "ebitda")}</tbody>`;
      };
      f.addEventListener("input", upd);
      $("#invReset").addEventListener("click", () => { INV.forEach((x) => (f[x[0]].value = x[3])); upd(); });
      upd();
    }
  };

  /* ================= DIRECTORY ================= */
  const mainMat = (s) => (s.role === "source" ? s.wastes.slice().sort((a, b) => b.tonnes_month - a.tonnes_month)[0].material : s.needs.slice().sort((a, b) => b.tonnes_month - a.tonnes_month)[0].material);
  const dirCard = (s) => `<a class="dir-card" href="#/company/${s.id}"><div class="ph">${T.texture(mainMat(s), s.id, 128, 128)}</div><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><span class="badge ${s.role === "source" ? "cu" : "gr"}" dir="ltr">${mcode(s)}</span><span class="xs muted">${esc(window.TDtype(s.type))}</span></div><h4>${esc(T.siteName(s))}</h4><div class="xs muted">${esc(T.wilName(s.wilayat))} · ${s.role === "source" ? nf(s.wastes.reduce((a, w) => a + w.tonnes_month, 0)) + L(" طن مخلّفات/شهر", " t waste/mo") : nf(s.needs.reduce((a, n) => a + n.tonnes_month, 0)) + L(" طن طلب/شهر", " t demand/mo")}</div></div></a>`;
  S.members = {
    html() {
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("دليل الأعضاء", "Member directory")}</span><h1>${L("أعضاء السوق (بيانات تجريبية)", "Market members (demo data)")}</h1><p>${L("البائعون والمشترون في نموذج العرض. جميع الأسماء افتراضية، وفي المزاد يظهر كل عضو برمزه فقط (مثل S-011 أو B-022).", "Sellers and buyers in the demo model. All names are fictional; in the auction each member appears only by code (e.g. S-011 or B-022).")}</p></div><div class="row">${demoTag()}</div></div>
        <h3>${L("أعضاء بائعون", "Seller members")}</h3><div class="grid g3">${T.sources().map(dirCard).join("")}</div>
        <h3 class="mt3">${L("أعضاء مشترون", "Buyer members")}</h3><div class="grid g3">${T.buyers().map(dirCard).join("")}</div>
      </div></div>`;
    }
  };

  S.company = {
    html(params) {
      const s = T.site(params[0]);
      if (!s) return `<div class="page"><div class="wrap"><div class="empty">${L("العضو غير موجود.", "Member not found.")} <a href="#/members">${L("دليل الأعضاء", "Member directory")}</a></div></div></div>`;
      const isSrc = s.role === "source";
      const items = isSrc ? s.wastes.map((w) => ({ label: T.matName(w.material), value: w.tonnes_month, color: TD.matMeta[w.material].color, m: w.material })) : s.needs.map((n) => ({ label: T.matName(n.material), value: n.tonnes_month, color: TD.matMeta[n.material].color, m: n.material }));
      const tot = items.reduce((a, i) => a + i.value, 0);
      const t = T.totals();
      const myFlows = t.flows.filter((f) => (isSrc ? f.s.id === s.id : f.b.id === s.id));
      const k = (l, v, u) => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}<small>${u || ""}</small></div></div>`;
      let listingsHTML = "";
      if (isSrc) {
        listingsHTML = (window.TDlistings() || []).filter((l) => l.site.id === s.id).map((l) => `<div class="pp-mini" style="cursor:default"><div style="width:54px;height:44px;border-radius:10px;overflow:hidden;flex-shrink:0">${T.texture(l.material, l.id, 108, 88)}</div><div style="flex:1"><b class="small">${esc(T.matName(l.material))}</b><div class="xs muted">${nf(l.qty)} ${L("طن/شهر", "t/mo")} · ${nf(l.price, 1)} ${L("ر.ع/طن", "OMR/t")}${l.passport ? " · " + L("جواز", "Passport") + " " + l.grade : ""}</div></div><a class="btn btn-ghost btn-sm" href="#/areas/${l.material}/${TDM.placeOf(l.wilayat)}">${L("الأسعار", "Prices")}</a></div>`).join("");
      }
      return `<div class="page"><div class="wrap">
        <p class="small"><a href="#/members">${L("← دليل الأعضاء", "← Member directory")}</a></p>
        <div class="co-hero"><div class="info"><div class="row"><span class="badge ${isSrc ? "cu" : "gr"}">${isSrc ? L("عضو بائع", "Seller member") : L("عضو مشترٍ", "Buyer member")}</span><span class="badge" dir="ltr">${mcode(s)}</span><span class="badge">${esc(window.TDtype(s.type))}</span>${demoTag()}</div>
          <h1 style="font-size:clamp(26px,3vw,38px);margin:12px 0 6px">${esc(T.siteName(s))}</h1><p class="muted mb0">${esc(T.isEn() ? s.name_ar : s.name_en)} · ${esc(T.wilName(s.wilayat))} · <span dir="ltr">${nf(s.lat, 3)}°N, ${nf(s.lng, 3)}°E</span></p></div>
          <div class="ph">${T.texture(mainMat(s), s.id + "hero", 640, 400)}</div></div>
        <div class="kpis mt2">${isSrc ? k(L("الموظفون", "Employees"), s.employees ? nf(s.employees) : "—") + k(L("الإنتاج الشهري", "Monthly output"), s.monthly_output_tonnes ? nf(s.monthly_output_tonnes) : "—", L(" طن", " t")) + k(L("نسبة المخلّفات", "Waste share"), s.waste_pct != null ? nf(s.waste_pct) : "—", "%") + k(L("مخلّفات شهرية", "Monthly waste"), nf(tot), L(" طن", " t"))
          : k(L("طلب شهري", "Monthly demand"), nf(tot), L(" طن", " t")) + k(L("مواد مطلوبة", "Materials needed"), s.needs.length) + k(L("مورَّد عبر السوق", "Supplied via the market"), nf(myFlows.reduce((a, f) => a + f.t, 0)), L(" طن", " t")) + k(L("وفر مقابل البكر", "Saving vs virgin"), nf(myFlows.reduce((a, f) => a + f.buyerSave, 0)), L(" ر.ع/شهر", " OMR/mo"))}</div>
        <div class="grid g2 mt2">
          <div class="card"><h3>${isSrc ? L("تركيب المخلّفات", "Waste composition") : L("تركيب الطلب", "Demand composition")}</h3><div class="row" style="gap:22px;flex-wrap:wrap">${T.donut({ items, size: 200, center: nf(tot), centerLabel: L("طن/شهر", "t/month") })}<div class="legend" style="flex-direction:column;gap:8px;flex:1;min-width:180px">${items.map((i) => `<span><i class="dot" style="background:${i.color}"></i>${esc(i.label)} — <b>${nf(i.value)}</b> (${nf((i.value / tot) * 100)}%)</span>`).join("")}</div></div>
            ${!isSrc ? `<div class="mt2">${s.needs.map((n) => `<div class="small">• ${esc(T.matName(n.material))}: ${L("حتى", "up to")} ${nf(n.max_price_omr_t, 1)} ${L("ر.ع/طن", "OMR/t")}${n.spec ? " — " + esc(n.spec) : ""}${n.use ? " — " + esc(n.use) : ""}</div>`).join("")}</div>` : ""}</div>
          <div class="card"><h3>${isSrc ? L("المواد المدرجة", "Listed materials") : L("المورِّدون المطابَقون", "Matched suppliers")}</h3>
            ${isSrc ? `<div class="pp-list">${listingsHTML}</div>` : myFlows.length ? myFlows.map((f) => `<div class="pp-mini" style="cursor:default"><span class="badge cu" dir="ltr">${mcode(f.s)}</span><div style="flex:1"><a href="#/company/${f.s.id}"><b class="small">${esc(window.TDtype(f.s.type))}</b></a><div class="xs muted">${esc(T.matName(f.mat))} · ${nf(f.t)} ${L("طن/شهر", "t/mo")} · ${nf(f.km)} ${L("كم", "km")}</div></div></div>`).join("") : `<p class="muted small">${L("لا مطابقات اقتصادية حالياً (المسافة أو المواصفة).", "No economic matches currently (distance or spec).")}</p>`}</div>
        </div>
        ${isSrc ? `<div class="card mt2"><div class="card-head"><h3>${L("أفضل المطابقات لكل مخلّف", "Best matches per waste")}</h3><a class="btn btn-ghost btn-sm" href="#/areas/${s.wastes[0].material}/${TDM.placeOf(s.wilayat)}">${icon("pin")} ${L("الأسعار حسب المنطقة", "Prices by area")}</a></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L("المخلّف", "Waste")}</th><th>${L("المشتري", "Buyer")}</th><th class="n">${L("الدرجة", "Score")}</th><th class="n">${L("كم", "km")}</th><th class="n">${L("صافي/شهر", "Net/mo")}</th></tr></thead><tbody>
          ${s.wastes.map((w) => { const c = T.candidates(s, w)[0]; return `<tr><td>${esc(T.matName(w.material))}</td><td>${c ? `<a href="#/company/${c.buyer.id}" dir="ltr">${mcode(c.buyer)}</a>` : `<span class="muted">${L("لا يوجد — فرصة استثمار", "None — investment gap")}</span>`}</td><td class="n">${c ? c.score : "—"}</td><td class="n">${c ? nf(c.km) : "—"}</td><td class="n"><span class="net ${c && c.net >= 0 ? "pos" : "neg"}">${c ? nf(c.net) : "—"}</span></td></tr>`; }).join("")}
          </tbody></table></div></div>` : ""}
      </div></div>`;
    }
  };


  /* ================= ABOUT ================= */
  S.about = {
    html() {
      const risks = [
        [L("مشاركون قليلون", "Few participants"), L("مزاد واحد أسبوعياً يجمع العرض والطلب في وقت واحد بدل سوق مفتوح طوال اليوم.", "One weekly auction pools supply and demand at one time instead of an all-day open market.")],
        [L("النقل أغلى من المادة", "Freight costs more than the material"), L("الأسعار حسب المنطقة تُظهر متى تستحق المسافة ومتى لا، قبل أن يقدّم أحد سعره.", "Prices by area show when distance is worth it and when not, before anyone bids.")],
        [L("تفاوت الجودة", "Uneven quality"), L("شهادة جودة بدرجة A/B/C لكل لوت، ومطالبة جودة خلال 48 ساعة.", "An A/B/C quality passport on every lot, and a 48-hour quality claim.")],
        [L("التعامل بالعلاقات", "Relationship-based trading"), L("عقود توريد 6 و12 شهراً للعلاقات الدائمة، والمزاد للكميات الإضافية.", "6- and 12-month supply contracts for standing relationships; the auction for extra volumes.")],
        [L("التنظيم", "Regulation"), L("سوق سلعي لمواد مادية وليس بورصة مالية؛ الدفع عبر بنك مرخّص؛ ولا شحنة بدون مانيفست بيئة.", "A physical commodities market, not a financial exchange; payment via a licensed bank; no load without a be'ah manifest.")]
      ];
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("عن السوق", "About")}</span><h1>${L("تدوير صناعي: سوق منظّم بصيغة البورصة", "Tadweer: a regulated market, exchange-style")}</h1><p>${L("مكان واحد يبيع فيه محجر أو مصنع في شمال الشرقية مخلّفاته المفيدة لمصنع يحتاجها: مزاد كل أحد، وأسعار واضحة حسب الولاية، ومؤشر شهري، وعقود توريد. هذا نموذج أولي يعمل في المتصفح، والمزادات والمؤشر فيه محاكاة.", "One place where a quarry or plant in North Al Sharqiyah sells useful by-products to a plant that needs them: an auction every Sunday, clear prices by wilayat, a monthly index, and supply contracts. This prototype runs in the browser; auctions and the index are simulated.")}</p></div><div class="row">${demoTag()}</div></div>
        <div class="grid g4 about-four">${[["gavel", "", "المزاد الأسبوعي", "Weekly auction", "كل أحد 12:00 بتوقيت مسقط، بعطاءات مختومة.", "Every Sunday 12:00 Muscat, sealed bids."], ["pin", "areas", "الأسعار حسب المنطقة", "Prices by area", "السعر الواصل لكل ولاية ومتى لا تستحق المسافة.", "Delivered price per wilayat, and when distance kills it."], ["data", "index", "المؤشر الشهري", "Monthly index", "نطاق سعري لكل مادة بمصادره.", "A sourced price band per material."], ["contract", "contracts", "عقود التوريد", "Supply contracts", "6 أو 12 شهراً، سعر ثابت أو بالمؤشر.", "6 or 12 months, fixed or index-linked."]].map((m) => `<a class="mod" href="#/${m[1]}"><span class="ic">${icon(m[0])}</span><b>${L(m[2], m[3])}</b><span>${L(m[4], m[5])}</span></a>`).join("")}</div>
        <p class="legal mt2">${icon("shield")}<span>${L("سوق سلعي لبيع وشراء مواد مادية، وليس بورصة أوراق مالية. أي مقاصة أو تسوية مالية تتم عبر بنك أو مزوّد دفع مرخّص.", "A commodities marketplace for physical materials, not a securities exchange. Any financial clearing or settlement goes through a licensed bank or payment provider.")}</span></p>
        <div class="card mt2"><h3>${L("خارطة الطريق", "Roadmap")}</h3><div class="roadmap mt2">
          ${[[L("المضيبي", "Al Mudhaibi"), L("مزاد أسبوعي، 15–30 عضواً مؤسِّساً، شهادات جودة، ودفع عبر بنك شريك.", "Weekly auction, 15–30 founding members, quality passports, payment via a partner bank."), "2026"], [L("شمال الشرقية", "North Al Sharqiyah"), L("إبراء، القابل، بدية، وادي بني خالد، دماء والطائيين — وعقود توريد.", "Ibra, Al Qabil, Bidiyah, Wadi Bani Khalid, Dima Wa Al Taiyyin — plus supply contracts."), "2027"], [L("ربط بيان النقل", "Manifest link"), L("تكامل آلي مع بيان نقل المخلّفات لدى بيئة.", "Automated link to be'ah's waste-transport manifest."), "2027"], [L("مدن صناعية أخرى", "Other industrial cities"), L("نفس المزاد والمؤشر في مدن صناعية أخرى في عُمان.", "The same auction and index in other Omani industrial cities."), "2028+"]].map((r, i) => `<div class="rm ${i === 0 ? "now" : ""}"><span class="dot">${i + 1}</span><h4>${r[0]}</h4><p class="mb0">${r[1]}</p><span class="xs muted">${r[2]}</span></div>`).join("")}
        </div></div>
        <div class="grid g2 mt2">
          <div class="card"><h3>${L("لماذا مزاد أسبوعي وليس بورصة مستمرة؟", "Why a weekly auction, not a continuous exchange?")}</h3><div class="tbl-wrap"><table class="tbl wrapcells"><thead><tr><th>${L("واقع السوق", "Market reality")}</th><th>${L("الحل", "Answer")}</th></tr></thead><tbody>${risks.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join("")}</tbody></table></div></div>
          <div class="card"><h3>${L("المنهجية والافتراضات", "Method & assumptions")}</h3><ul class="small">
            <li>${L("النقل", "Freight")} ${A.transport_omr_per_tonne_km} ${L("ر.ع/طن/كم؛ التحميل", "OMR/t/km; loading")} ${A.loading_omr_per_tonne} ${L("ر.ع/طن", "OMR/t")}.</li>
            <li>${L("كلفة المكب: منخفض/أساسي/مرتفع", "Dump fee low/base/high")} = 2 / 3 / 5 ${L("ر.ع/طن", "OMR/t")}.</li>
            <li>${L("المسافات بالطرق بين مراكز الولايات تقريبية؛ سناو نيابة تتبع ولاية المضيبي.", "Road distances between wilayat centres are approximate; Sinaw is a niyabah of Al Mudhaibi.")}</li>
            <li>${L("السعر الواصل = سعر أرض الموقع + المسافة × الأجرة + التحميل.", "Delivered price = ex-site price + distance × rate + loading.")}</li>
            <li>${L("النطاقات المرجعية مبنية على أسعار منشورة حيث توجد، وإلا فهي تقدير موسوم.", "Reference bands use published prices where they exist, otherwise tagged estimates.")}</li>
            <li>${L("كل الشركات والكميات والعطاءات افتراضية لأغراض العرض؛ المشاركون مرمَّزون.", "All companies, volumes and bids are fictional for the demo; participants are coded.")}</li></ul>
            <p class="small muted mb0">${L("مصمَّم ليخدم المدن الصناعية والجهات التنظيمية؛ لا يوجد حالياً أي ربط فعلي بأنظمتها، ولا يمثّل أي جهة.", "Designed to serve industrial cities and regulators; it has no live link to their systems today and represents no entity.")}</p></div>
        </div>
        <div class="card mt2"><div class="row between"><div><h3 class="mb0">${L("بيانات العرض", "Demo data")}</h3><p class="small muted mb0">${L("عطاءاتك ولوتاتك وعروض العقود وشهادات الجودة تُحفظ في هذا المتصفح فقط.", "Your bids, lots, contract offers and quality passports are stored in this browser only.")}</p></div><button class="btn btn-dark" data-reset>${icon("reset")} ${L("إعادة ضبط العرض", "Reset demo")}</button></div></div>
      </div></div>`;
    }
  };
})();
