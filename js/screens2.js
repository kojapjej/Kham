/* Tadweer Sinaei — screens part 2: advisor, city dashboard, investors, directory, company, about */
(function () {
  "use strict";
  const T = TDL, { L, nf, omr, esc, clamp, store } = TDL;
  const { $, $$, icon, toast } = TDA;
  const A = TD.assumptions;
  const S = window.SCREENS;
  const demoTag = window.TDdemoTag;
  const mcode = (x) => TDX.siteCode(x);
  const { DEF_PARTICLE, DEF_MOIST } = window.TDdef;
  const tierHTML = (n) => `<span class="tier" aria-label="tier ${n}/3">${"●".repeat(n)}<span class="off">${"●".repeat(3 - n)}</span></span>`;
  const tierName = (n) => [L("منخفضة", "Low"), L("متوسطة", "Medium"), L("عالية", "High")][n - 1];
  const capex = (c) => `${nf(c[0] / 1000)}–${nf(c[1] / 1000)}k ${L("ر.ع", "OMR")}`;
  const ring = (score, color) => { const r = 22, c = 2 * Math.PI * r; return `<svg class="sc" viewBox="0 0 54 54"><circle cx="27" cy="27" r="${r}" fill="none" stroke="#EAE5DB" stroke-width="5"/><circle cx="27" cy="27" r="${r}" fill="none" stroke="${color || "#B8742A"}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * score) / 100} ${c}" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-family="Segoe UI,Tahoma,sans-serif" font-weight="800" font-size="14" fill="#1E2227">${score}</text></svg>`; };

  /* ================= ADVISOR ================= */
  const KW = [
    [/طين|slurry|حمأة/i, "marble_slurry"], [/بودرة|ناعم المحاجر|quarry fines|powder/i, "quarry_fines"], [/قصاصات|ألواح|slab/i, "slab_offcuts"], [/كتل|بلوكات رخام|offcut|block/i, "marble_block_offcuts"],
    [/كسار|غبار|crusher|dust/i, "crusher_dust_fines"], [/جير|جيري|limestone/i, "limestone_fines"], [/ردم|تربة|overburden/i, "overburden"], [/حديد|steel|معدن/i, "steel_offcuts"], [/بلاستيك|plastic|pvc|hdpe/i, "pvc_hdpe_scrap"], [/نشارة|خشب|saw|wood/i, "sawdust_wood_chips"]
  ];
  function answer(q, ctx) {
    let mat = ctx.material;
    KW.forEach(([re, m]) => { if (re.test(q)) mat = m; });
    const p = Object.assign({}, ctx, { material: mat });
    const res = T.advise(p), top = res[0];
    const name = T.matName(mat);
    if (!top) return { mat, html: L(`لا توجد لدي مسارات معروفة لـ «${esc(name)}» بعد.`, `No known pathways for “${esc(name)}” yet.`) };
    const li = (arr) => `<ul>${arr.join("")}</ul>`;
    if (/تكلف|استثمار|رأس|كم يكلف|capex|cost|invest/i.test(q))
      return { mat, html: L(`تقديرات رأس المال لمسارات «${esc(name)}»:`, `CAPEX estimates for “${esc(name)}”:`) + li(res.slice(0, 4).map((r) => `<li><b>${esc(L(r.pr.ar, r.pr.en))}</b>: ${capex(r.pr.capex)} — ${esc(r.pr.equip)}</li>`)) + `<span class="xs muted">${L("أرقام تقديرية للعرض تحتاج دراسة جدوى.", "Indicative only; needs a feasibility study.")}</span>` };
    if (/مواصف|نقاو|ميكرون|جودة|spec|quality|micron/i.test(q))
      return { mat, html: L("المواصفات المطلوبة عادةً:", "Typical required specs:") + li(res.slice(0, 3).map((r) => `<li><b>${esc(L(r.pr.ar, r.pr.en))}</b>: ${esc(r.pr.spec)}${r.gaps.length ? `<br><span class="xs" style="color:var(--red)">${esc(r.gaps.join(" · "))}</span>` : ""}</li>`)) };
    if (/مشتر|يشتري|عميل|buyer|who/i.test(q)) {
      const srcs = T.sources().filter((s) => s.wastes.some((w) => w.material === mat));
      const src = srcs[0] || T.site("S1");
      const c = T.candidates(src, { material: mat, tonnes_month: +p.qty || 100, caco3_pct: +p.caco3 }).slice(0, 3);
      return { mat, html: c.length ? L("أقرب المشترين المناسبين (بيانات تجريبية، برموز الأعضاء):", "Best-fit nearby buyers (demo data, member codes):") + li(c.map((x) => `<li><a href="#/company/${x.buyer.id}"><span dir="ltr">${mcode(x.buyer)}</span> ${esc(window.TDtype(x.buyer.type))}</a> — ${nf(x.km)} ${L("كم", "km")}، ${L("حتى", "up to")} ${nf(x.need.tonnes_month)} ${L("طن/شهر", "t/mo")}</li>`)) + `<a href="#/map">${L("افتح خريطة العرض والطلب ←", "Open supply & demand map →")}</a> · <a href="#/trade">${L("أدخل أمر بيع", "Place a sell order")}</a>` : L("لا يوجد مشترٍ في البيانات الحالية — هذه فرصة استثمارية.", "No buyer in current data — an investment opportunity.") };
    }
    if (/بحث|علمي|مثبت|مرجع|دليل|research|proof|reference/i.test(q))
      return { mat, html: L("مراجع ومستوى الجاهزية:", "References & readiness:") + li(res.slice(0, 3).map((r) => `<li><b>${esc(L(r.pr.ar, r.pr.en))}</b> — ${esc(L(r.pr.trl, r.pr.trlEn))}<br><span class="xs muted">${esc(r.pr.ref)}</span></li>`)) };
    if (/نقل|بيان|بيئة|ترخيص|قانون|manifest|transport|legal|be'ah/i.test(q))
      return { mat, html: L("النقل النظامي للمخلّف الصناعي:", "Compliant transport of industrial waste:") + li([L("<li>تسجيل المنشأة في الأنظمة الإلكترونية لبيئة (ضمن برنامج مدائن × بيئة).</li>", "<li>Register the facility in be'ah's e-systems (Madayn × be'ah programme).</li>"), L("<li>إصدار بيان نقل قبل خروج الشحنة — البورصة تجهّز بياناته ولا تحلّ محلّه — لا شحنة بدون مانيفست.</li>", "<li>Issue a manifest before the load leaves — the exchange pre-fills it, never replaces it — no load without a manifest.</li>"), L("<li>تأكيد الاستلام لدى المشتري وإغلاق البيان، مع قابلية التفتيش المشترك.</li>", "<li>Buyer confirms receipt and the manifest is closed; open to joint inspection.</li>")]) };
    return { mat, html: L(`أفضل استخدامات «${esc(name)}» بحسب خصائصك:`, `Best uses for “${esc(name)}” given your properties:`) + li(res.slice(0, 3).map((r, i) => `<li><b>${i + 1}. ${esc(L(r.pr.ar, r.pr.en))}</b> (${r.score}/100) — ${L("قيمة", "value")} ${tierName(r.pr.tier)}، ${esc(L(r.pr.trl, r.pr.trlEn))}</li>`)) + L("اسألني عن التكلفة أو المواصفات أو المشترين.", "Ask me about cost, specs or buyers.") };
  }

  S.advisor = {
    html() {
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("المستشار الذكي", "Value-added advisor")}</span><h1>${L("ماذا يمكن أن يصبح مخلّفك؟", "What could your waste become?")}</h1><p>${L("محرّك قواعد (بلا ذكاء اصطناعي خارجي) يقارن خصائص المخلّف بمواصفات المنتجات، ويرتّب الفرص حسب الملاءمة والقيمة والجاهزية.", "A rule engine (no external AI) compares waste properties with product specs and ranks opportunities by fit, value and readiness.")}</p></div><div class="row">${demoTag()}<span class="badge">${L("التكاليف تقديرية", "CAPEX = estimates")}</span></div></div>
        <div class="split">
          <div>
            <form class="card" id="af">
              <div class="field"><label>${L("المخلّف", "Waste")}</label><select class="inp" name="material">${Object.keys(TD.materials).map((m) => `<option value="${m}" ${m === "marble_slurry" ? "selected" : ""}>${esc(T.matName(m))}</option>`).join("")}</select></div>
              <div class="frow"><div class="field"><label>CaCO₃ / ${L("نقاوة", "purity")} %</label><input class="inp" type="number" name="caco3" min="0" max="100" value="95"></div><div class="field"><label>${L("الرطوبة", "Moisture")} %</label><input class="inp" type="number" name="moisture" min="0" max="80" value="32"></div></div>
              <div class="frow"><div class="field"><label>${L("الحبيبات µm", "Particle µm")}</label><input class="inp" type="number" name="particle" min="0" value="20"></div><div class="field"><label>${L("طن/شهر", "t/month")}</label><input class="inp" type="number" name="qty" min="0" value="420"></div></div>
            </form>
            <div class="card mt2 chat"><div class="card-head"><h3>${L("اسأل المستشار", "Ask the advisor")}</h3><span class="badge">${L("قوالب قواعدية", "Rule-based")}</span></div>
              <div class="chat-log" id="clog"></div>
              <div class="chips" id="chips">${[["ما أفضل استخدام لمخلّفي؟", "Best use for my waste?"], ["كم يكلّف خط الإنتاج؟", "What does a line cost?"], ["ما المواصفات المطلوبة؟", "Which specs are needed?"], ["من المشتري المحتمل؟", "Who could buy it?"], ["هل هو مثبت علمياً؟", "Is it proven?"], ["كيف أنقله نظامياً؟", "How to transport legally?"]].map((c) => `<button type="button">${L(c[0], c[1])}</button>`).join("")}</div>
              <form class="chat-in" id="cin"><input class="inp" name="q" placeholder="${L("مثال: ماذا أفعل بنشارة الخشب؟", "e.g. What to do with sawdust?")}" autocomplete="off"><button class="btn btn-dark" aria-label="${L("إرسال", "Send")}">${icon("send")}</button></form>
            </div>
          </div>
          <div><div class="card-head"><h3 style="margin:0">${L("الفرص مرتّبة", "Ranked opportunities")}</h3><span class="small muted" id="acount"></span></div><div id="ares"></div></div>
        </div></div></div>`;
    },
    mount(root) {
      const f = $("#af", root);
      const ctx = () => Object.fromEntries(new FormData(f));
      const draw = () => {
        const res = T.advise(ctx());
        $("#acount").textContent = L(`${res.length} مسارات`, `${res.length} pathways`);
        $("#ares").innerHTML = res.length ? res.map((r, i) => `<div class="pcard2" style="animation-delay:${i * 60}ms"><div class="top">${ring(r.score, r.score >= 70 ? "#2F7D5B" : r.score >= 45 ? "#B8742A" : "#8A929A")}<div style="flex:1"><h4>${esc(L(r.pr.ar, r.pr.en))}</h4><div class="row mt1" style="gap:6px"><span class="badge">${L("القيمة", "Value")} ${tierHTML(r.pr.tier)}</span><span class="badge ${r.pr.trlN >= 7 ? "gr" : "cu"}">${esc(L(r.pr.trl, r.pr.trlEn))}</span></div></div></div>
          <dl><dt>${L("المعدّات", "Equipment")}</dt><dd>${esc(r.pr.equip)}</dd><dt>${L("رأس المال", "CAPEX")}</dt><dd>${capex(r.pr.capex)} <span class="xs muted">(${L("تقدير", "estimate")})</span></dd><dt>${L("المواصفة", "Spec")}</dt><dd>${esc(r.pr.spec)}</dd>
          <dt>${L("مشترٍ مثال", "Example buyer")}</dt><dd>${r.pr.buyers.map((b) => `<a href="#/company/${b}" dir="ltr">${mcode(T.site(b))}</a>`).join("، ")}</dd>
          ${r.why.length ? `<dt>${L("لماذا", "Why")}</dt><dd style="color:var(--green)">${esc(r.why.join(" · "))}</dd>` : ""}${r.gaps.length ? `<dt>${L("فجوات", "Gaps")}</dt><dd style="color:var(--red)">${esc(r.gaps.join(" · "))}</dd>` : ""}
          <dt>${L("مرجع", "Reference")}</dt><dd class="small muted">${esc(r.pr.ref)}</dd></dl></div>`).join("") : `<div class="empty">${L("لا مسارات معروفة لهذه المادة.", "No known pathways.")}</div>`;
      };
      const log = $("#clog");
      const push = (cls, html) => { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
      const ask = (q) => {
        if (!q.trim()) return;
        push("me", esc(q));
        const t = push("bot typing", "<span></span><span></span><span></span>");
        setTimeout(() => {
          const a = answer(q, ctx());
          if (a.mat !== f.material.value) { f.material.value = a.mat; draw(); }
          t.className = "msg bot"; t.innerHTML = a.html; log.scrollTop = log.scrollHeight;
        }, 550);
      };
      push("bot", L("مرحباً 👋 أنا مستشار القيمة المضافة. عدّل خصائص المخلّف في الأعلى أو اسألني مباشرة.", "Hi — I'm the value-added advisor. Adjust the waste properties above or ask me directly.").replace("👋 ", ""));
      $("#chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ask(b.textContent); });
      $("#cin").addEventListener("submit", (e) => { e.preventDefault(); const q = e.target.q.value; e.target.q.value = ""; ask(q); });
      f.addEventListener("input", draw);
      f.material.addEventListener("change", () => { const m = f.material.value; if (DEF_MOIST[m] != null) f.moisture.value = DEF_MOIST[m]; else f.moisture.value = 5; f.particle.value = DEF_PARTICLE[m] || ""; const s = T.sources().find((x) => x.wastes.some((w) => w.material === m)); if (s) { const w = s.wastes.find((w) => w.material === m); f.qty.value = w.tonnes_month; f.caco3.value = w.caco3_pct || (TD.matMeta[m].cat === "mineral" ? 85 : 90); } draw(); });
      draw();
    }
  };

  /* ================= CITY DASHBOARD ================= */
  const OPP_MARGIN = { caco3_filler: 15, terrazzo: 9, white_blocks: 3.5, fill: 0.8, mosaic: 40, kiln_fuel: 8 };
  function opportunities(t) {
    const un = {}; t.unmatched.forEach((u) => (un[u.mat] = (un[u.mat] || 0) + u.t));
    const lowValueFines = t.flows.filter((f) => f.mat === "quarry_fines" && f.needMat !== "quarry_fines").reduce((a, f) => a + f.t, 0);
    const prod = (id) => TD.products.find((p) => p.id === id);
    const out = [
      { id: "caco3_filler", ar: "مطحنة كربونات كالسيوم دقيقة (Micronising)", en: "CaCO₃ micronising mill", t: Math.round((un.marble_block_offcuts || 0) * 0.5 + lowValueFines), why: L("كتل رخام بلا مشترٍ + بودرة تُباع حالياً كمالئ منخفض القيمة", "Unsold marble offcuts + fines now sold as low-value filler") },
      { id: "white_blocks", ar: "مصنع بلوك وإنترلوك داخل المدينة الصناعية", en: "Block & interlock plant inside the industrial city", t: Math.round((un.crusher_dust_fines || 0) + (un.marble_slurry || 0)), why: L("مصنع البلوك الحالي في القابل أبعد من مسافة التعادل", "Existing block plant (Al Qabil) is beyond break-even distance") },
      { id: "terrazzo", ar: "مصنع بلاط تيرازو", en: "Terrazzo tile plant", t: Math.round((un.marble_block_offcuts || 0) * 0.5 + (un.slab_offcuts || 0)), why: L("كسر رخام وقصاصات ألواح متراكمة", "Accumulating marble offcuts and slab scraps") },
      { id: "fill", ar: "مقاول ردم وإعادة تأهيل مواقع", en: "Fill & site-rehabilitation contractor", t: Math.round(un.overburden || 0), why: L("تربة غطائية بلا استخدام", "Unused overburden") }
    ].filter((o) => o.t > 0);
    return out.map((o) => { const p = prod(o.id); const cap = (p.capex[0] + p.capex[1]) / 2; const yearly = o.t * 12 * OPP_MARGIN[o.id]; return Object.assign(o, { capex: p.capex, payback: cap / yearly, margin: OPP_MARGIN[o.id] }); }).sort((a, b) => b.t * b.margin - a.t * a.margin);
  }

  S.city = {
    html() {
      const t = T.totals();
      const flows = t.flows.slice().sort((a, b) => b.t - a.t);
      const manifests = flows.map((f, i) => ({ f, no: "MNF-26-" + String(1040 + i * 7), st: 1 + (T.hash(f.s.id + f.b.id + f.mat) % 3) }));
      const comp = manifests.filter((m) => m.st >= 2).length / (manifests.length || 1);
      const mats = [...new Set(T.sources().flatMap((s) => s.wastes.map((w) => w.material)))];
      const srcIds = [...new Set(T.sources().map((s) => s.id))];
      const byMat = (m) => t.flows.filter((f) => f.mat === m).reduce((a, f) => a + f.t, 0) + t.unmatched.filter((u) => u.mat === m).reduce((a, u) => a + u.t, 0);
      const col0 = srcIds.map((id) => { const s = T.site(id); return { id: "s" + id, label: s.user ? L("منشأتك", "Your site") : mcode(s), value: s.wastes.reduce((a, w) => a + w.tonnes_month, 0), color: s.user ? "#2F6F8F" : "#B8742A" }; });
      const col1 = mats.map((m) => ({ id: "m" + m, label: T.matName(m).replace(/\s*\(.*\)/, ""), value: byMat(m), color: TD.matMeta[m].color }));
      const mIdx = (m) => mats.indexOf(m);
      const buyerIds = [...new Set(t.flows.map((f) => f.b.id))].sort((a, b) => { const av = (id) => { const fs = t.flows.filter((f) => f.b.id === id); return fs.reduce((x, f) => x + mIdx(f.mat) * f.t, 0) / fs.reduce((x, f) => x + f.t, 0); }; return av(a) - av(b); });
      const col2 = buyerIds.map((id) => ({ id: "b" + id, label: mcode(T.site(id)), value: t.flows.filter((f) => f.b.id === id).reduce((a, f) => a + f.t, 0), color: "#2F7D5B" }));
      col2.push({ id: "bNONE", label: L("بلا مشترٍ (مكب) ← فرصة", "No buyer (dump) → opportunity"), value: t.unmatched.reduce((a, u) => a + u.t, 0), color: "#A4473A" });
      const links = [];
      T.sources().forEach((s) => s.wastes.forEach((w) => links.push({ from: "s" + s.id, to: "m" + w.material, value: w.tonnes_month, color: TD.matMeta[w.material].color, title: `${mcode(s)} → ${T.matName(w.material)}: ${nf(w.tonnes_month)} t` })));
      t.flows.forEach((f) => links.push({ from: "m" + f.mat, to: "b" + f.b.id, value: f.t, color: TD.matMeta[f.mat].color, title: `${T.matName(f.mat)} → ${mcode(f.b)}: ${nf(f.t)} t` }));
      t.unmatched.forEach((u) => links.push({ from: "m" + u.mat, to: "bNONE", value: u.t, color: "#A4473A", title: `${T.matName(u.mat)}: ${nf(u.t)} t` }));
      // merge duplicate material links into same node pairs
      const merged = {}; links.forEach((l) => { const k = l.from + ">" + l.to; if (merged[k]) merged[k].value += l.value; else merged[k] = Object.assign({}, l); });
      const byWil = {}; T.sources().forEach((s) => { const w = s.wilayat.replace(/\s*\(.*\)/, ""); byWil[w] = (byWil[w] || 0) + s.wastes.reduce((a, x) => a + x.tonnes_month, 0); });
      const R = T.rng(7), months = isEnM();
      const trend = months.map((m, i) => { const ramp = 0.18 + (0.82 * i) / 11; return [i, Math.round(t.diverted * ramp * (0.92 + R() * 0.14))]; });
      trend[11][1] = Math.round(t.diverted);
      const opps = opportunities(t);
      const k = (cls, l, v, u, d) => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}<small>${u || ""}</small></div>${d ? `<div class="d">${d}</div>` : ""}</div>`;
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("لوحة الجهة المشغلة للمدينة الصناعية", "Industrial-city operator dashboard")}</span><h1>${L("ما يتداوله أعضاء البورصة في المضيبي ومحيطها", "What exchange members trade in and around Al Mudhaibi")}</h1><p>${L("لوحة للجهة المشغلة لمدينة صناعية (مثل مدائن): الأطنان المتداولة عبر البورصة، وما يبقى بلا مشترٍ، والامتثال لبيان النقل، وأيّ مصانع يجب جذبها. المنشآت معروضة برموز الأعضاء.", "A dashboard for an industrial-city operator (such as Madayn): tonnes traded through the exchange, what remains unsold, manifest compliance, and which factories to attract. Sites are shown by member code.")}</p></div><div class="row">${demoTag()}</div></div>
        <div class="kpis">
          ${k("dark", L("إجمالي المخلّفات", "Total waste"), nf(t.waste), L(" طن/شهر", " t/mo"), L(T.sources().length + " مصادر", T.sources().length + " sources"))}
          ${k("pos", L("مطابَق ومحوَّل", "Matched & diverted"), nf(t.diverted), L(" طن/شهر", " t/mo"), nf(t.rate * 100) + "% " + L("من الإجمالي", "of total"))}
          ${k("cu", L("قيمة المبادلات", "Traded value"), nf(t.value), L(" ر.ع/شهر", " OMR/mo"), L("رسوم البورصة ", "Exchange fees ") + nf(t.commission) + L(" ر.ع", " OMR"))}
          ${k("", L("CO₂ متجنَّب", "CO₂ avoided"), nf(t.co2), L(" طن/شهر", " t/mo"), L("تقدير", "estimate"))}
          ${k("", L("صافي فائدة البائعين", "Sellers' net benefit"), nf(t.sellerNet), L(" ر.ع/شهر", " OMR/mo"))}
          ${k("", L("وفورات إجمالية", "Total savings"), nf(t.saved), L(" ر.ع/شهر", " OMR/mo"), L("تخلّص متجنَّب + فرق المادة البكر", "avoided disposal + virgin gap"))}
          ${k("", L("أعضاء نشطون", "Active members"), nf(t.companies), "", L("بائعون ومشترون", "sellers & buyers"))}
          ${k(comp >= 0.8 ? "pos" : "cu", L("الامتثال لبيان النقل", "Manifest compliance"), nf(comp * 100), "%", L("محاكاة", "simulated"))}
        </div>
        <div class="card mt2"><div class="card-head"><div><h3>${L("مخطط التدفّق: الأعضاء البائعون ← المواد ← الأعضاء المشترون", "Flow: seller members → materials → buyer members")}</h3><p class="sub">${L("طن/شهر · الشريط الأحمر = ما يذهب للمكب اليوم", "t/month · red = goes to dump today")}</p></div></div>
          <div style="overflow-x:auto"><div style="min-width:860px">${T.sankey({ w: 1140, h: 520, rtl: !T.isEn(), columns: [col0, col1, col2], links: Object.values(merged), label: "sankey" })}</div></div></div>
        <div class="grid g2 mt2">
          <div class="card"><div class="card-head"><div><h3>${L("المخلّفات حسب الولاية", "Waste by wilayat")}</h3><p class="sub">${L("طن/شهر", "t/month")}</p></div></div>${T.barChart({ w: innerWidth < 640 ? 400 : 560, items: Object.entries(byWil).sort((a, b) => b[1] - a[1]).map(([w, v]) => ({ label: T.wilName(w), value: v, color: "#B8742A" })), labelW: 110 })}</div>
          <div class="card"><div class="card-head"><div><h3>${L("المحوَّل شهرياً — 2026", "Diverted per month — 2026")}</h3><p class="sub">${L("محاكاة تجريبية لنموّ التداول في البورصة", "Simulated exchange ramp-up (demo)")}</p></div></div>${T.lineChart({ w: innerWidth < 640 ? 400 : 560, h: 240, series: [{ name: "t", color: "#2F7D5B", pts: trend, area: true, dots: true, width: 2.5 }], xTicks: [0, 2, 4, 6, 8, 10], xLabels: [0, 2, 4, 6, 8, 10].map((i) => months[i]), yTitle: L("طن", "t"), label: "trend" })}</div>
        </div>
        <div class="section-head mt3"><span class="eyebrow">${L("فرص الاستثمار", "Investment opportunities")}</span><h2>${L("حيث يتجاوز المعروض الطلب المحلي", "Where supply exceeds local demand")}</h2><p>${L("فجوات محسوبة من المخلّفات غير المطابَقة — مصانع مقترح جذبها إلى المدينة الصناعية. رأس المال وفترة الاسترداد تقديرات أولية.", "Gaps computed from unmatched waste — factories to attract into the industrial city. CAPEX and payback are rough estimates.")}</p></div>
        <div class="grid g2">${opps.map((o) => `<div class="opp"><div class="row between"><h4>${esc(L(o.ar, o.en))}</h4><span class="badge cu">${L("تقدير", "Estimate")}</span></div><p class="small muted mb0">${esc(o.why)}</p>
          <div class="kv"><div><small>${L("المعروض المتاح", "Available supply")}</small><b>${nf(o.t)}</b> <small>${L("طن/شهر", "t/mo")}</small></div><div><small>${L("رأس المال التقديري", "Indicative CAPEX")}</small><b>${capex(o.capex)}</b></div><div><small>${L("الاسترداد", "Payback")}</small><b>${o.payback < 1 ? "< 1" : nf(o.payback, 1)}</b> <small>${L("سنة", "yrs")}</small></div></div>
          <p class="xs muted mt1 mb0">${L("هامش افتراضي", "Assumed margin")} ${nf(o.margin, 1)} ${L("ر.ع/طن", "OMR/t")}</p></div>`).join("")}</div>
        <div class="card mt3"><div class="card-head"><div><h3>${L("متتبّع الامتثال لبيان النقل", "Manifest compliance tracker")}</h3><p class="sub">${L("محاكاة — يتكامل مع منظومة بيئة للبيانات، ولا يحلّ محلّها", "Simulated — integrates with be'ah's manifest system, never replaces it")}</p></div><div class="legend"><span><i class="dot" style="background:var(--green)"></i>${L("مكتمل", "Done")}</span><span><i class="dot" style="background:var(--copper)"></i>${L("جارٍ", "In progress")}</span></div></div>
          <div class="tbl-wrap"><table class="tbl wrapcells"><thead><tr><th>${L("رقم البيان", "Manifest")}</th><th>${L("البائع", "Seller")}</th><th>${L("المشتري", "Buyer")}</th><th>${L("المادة", "Material")}</th><th class="n">${L("طن/شهر", "t/mo")}</th><th>${L("مسجَّل في بيئة", "be'ah registered")}</th><th>${L("بيان صادر", "Manifest issued")}</th><th>${L("مُسلَّم", "Delivered")}</th></tr></thead><tbody>
          ${manifests.map((m) => `<tr><td class="tnum">${m.no}</td><td><a href="#/company/${m.f.s.id}" dir="ltr">${mcode(m.f.s)}</a></td><td><a href="#/company/${m.f.b.id}" dir="ltr">${mcode(m.f.b)}</a></td><td>${esc(T.matName(m.f.mat))}</td><td class="n">${nf(m.f.t)}</td>${[1, 2, 3].map((s) => `<td>${m.st >= s ? `<span class="badge gr">${icon("check")} ${L("نعم", "Yes")}</span>` : m.st + 1 === s ? `<span class="badge cu">${L("جارٍ", "Pending")}</span>` : `<span class="badge">—</span>`}</td>`).join("")}</tr>`).join("")}
          </tbody></table></div></div>
      </div></div>`;
    }
  };
  function isEnM() { return T.isEn() ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]; }

  /* ================= INVESTORS ================= */
  const INV = [
    ["src0", "أعضاء بائعون — السنة 1", "Seller members — Y1", 12, 1], ["buy0", "أعضاء مشترون — السنة 1", "Buyer members — Y1", 20, 1], ["growth", "نمو الأعضاء سنوياً %", "Member growth %/yr", 60, 1],
    ["tps", "طن متداول/بائع/شهر", "Traded t / seller / month", 350, 10], ["minFee", "رسم المعادن اللافلزية ر.ع/طن/طرف", "Mineral fee OMR/t/side", 0.18, 0.01], ["metShare", "حصة المعادن والبلدائن من الأطنان %", "Metals & plastics share of tonnes %", 3, 0.5],
    ["metPrice", "متوسط سعر المعادن/البلدائن ر.ع/طن", "Avg metal/plastic price OMR/t", 100, 5], ["metFee", "رسم المعادن/البلدائن %/طرف", "Metal/plastic fee %/side", 0.85, 0.05], ["pro", "نسبة العضوية المهنية %", "Professional tier %", 30, 5],
    ["corp", "نسبة العضوية المؤسسية %", "Corporate tier %", 5, 1], ["auc", "مزادات/سنة — السنة 1", "Auctions/yr — Y1", 4, 1], ["city0", "لوحات جهات مشغلة — السنة 1", "Operator dashboards — Y1", 1, 1],
    ["opex0", "مصاريف تشغيل السنة 1 (ر.ع)", "Opex Y1 (OMR)", 110000, 5000], ["opexg", "نمو المصاريف %", "Opex growth %", 30, 5]
  ];
  const TIER = { basic: 120, pro: 600, corp: 2400 };
  function project(a) {
    const rows = [];
    const cities = [a.city0, a.city0 + 1, a.city0 + 2, a.city0 + 4, a.city0 + 6];
    let prevSrc = 0;
    for (let y = 0; y < 5; y++) {
      const g = Math.pow(1 + a.growth / 100, y);
      const src = Math.round(a.src0 * g), buy = Math.round(a.buy0 * g), members = src + buy;
      const tonnes = src * a.tps * 12, metT = tonnes * a.metShare / 100, minT = tonnes - metT;
      const disc = (a.pro / 100) * 0.15 + (a.corp / 100) * 0.30;
      const feesMin = minT * a.minFee * 2 * (1 - disc);
      const feesMet = metT * a.metPrice * (a.metFee / 100) * 2 * (1 - disc);
      const memb = members * ((1 - a.pro / 100 - a.corp / 100) * TIER.basic + (a.pro / 100) * TIER.pro + (a.corp / 100) * TIER.corp);
      const listing = Math.max(0, src - prevSrc) * 50 + src * 4 * 10;
      const aucN = Math.round(a.auc * Math.pow(1.5, y)), auctions = aucN * 3000 * 2.5 * 0.01;
      const city = cities[y] * TD.assumptions.industrial_city_dashboard_omr_per_year;
      const rev = feesMin + feesMet + memb + listing + auctions + city;
      const opex = a.opex0 * Math.pow(1 + a.opexg / 100, y);
      rows.push({ y: y + 1, src, buy, tonnes, feesMin, feesMet, memb, listing, auctions, city, cities: cities[y], rev, opex, ebitda: rev - opex });
      prevSrc = src;
    }
    return rows;
  }
  S.invest = {
    html() {
      const ass = store.get("td_inv", null);
      const fund = [[L("محرّك التداول والمقاصة", "Trading & clearing engine"), 35, "#B8742A"], [L("ضمّ الأعضاء والتشغيل الميداني", "Member onboarding & field ops"), 25, "#1E2227"], [L("المختبرات وشهادات الجودة", "Labs & quality certificates"), 15, "#2F7D5B"], [L("التنظيم والامتثال والضمان البنكي", "Regulation, compliance & escrow"), 15, "#2F6F8F"], [L("احتياطي", "Reserve"), 10, "#8A929A"]];
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("للمستثمرين", "Investors")}</span><h1>${L("نموذج عمل البورصة: رسوم على كل طن يُتداول", "The exchange model: a fee on every tonne traded")}</h1><p>${L("دخل البورصة من رسوم التداول (ر.ع/طن للمعادن اللافلزية، ونسبة للمعادن والبلدائن)، والعضويات السنوية، ورسوم الإدراج والمزادات، وخدمات البيانات للجهات المشغلة للمدن الصناعية. كل التوقعات محسوبة من افتراضات قابلة للتعديل.", "Revenue comes from trading fees (OMR/t on industrial minerals, a % on metals and plastics), annual memberships, listing and auction fees, and data services for industrial-city operators. All projections compute from editable assumptions.")}</p></div><div class="row">${demoTag()}<span class="badge">${L("توقعات افتراضية", "Hypothetical projections")}</span></div></div>
        <section class="dark-sec">
          <div class="price-cards">
            <div class="price"><span class="small muted">${L("رسوم تداول المعادن اللافلزية", "Mineral trading fee")}</span><b><span dir="ltr">0.05–0.30</span> <small>${L("ر.ع/طن/طرف", "OMR/t/side")}</small></b><p>${L("رسم ثابت لكل طن بدل النسبة: واضح للمصنع ومناسب للمواد منخفضة القيمة.", "A fixed fee per tonne instead of a %: clear for plants, fit for low-value materials.")}</p></div>
            <div class="price"><span class="small muted">${L("المعادن والبلدائن", "Metals & plastics")}</span><b><span dir="ltr">0.75–1.0%</span> <small>${L("لكل طرف", "per side")}</small></b><p>${L("نسبة من القيمة لأن سعر الطن أعلى بكثير.", "A % of value since price per tonne is much higher.")}</p></div>
            <div class="price"><span class="small muted">${L("العضوية السنوية", "Annual membership")}</span><b><span dir="ltr">120 / 600 / 2,400</span> <small>${L("ر.ع", "OMR")}</small></b><p>${L("أساسي · مهني (خصم 15%) · مؤسسي (خصم 30%).", "Basic · Professional (15% off) · Corporate (30% off).")}</p></div>
            <div class="price"><span class="small muted">${L("لوحة الجهة المشغلة", "Operator dashboard")}</span><b>${nf(A.industrial_city_dashboard_omr_per_year)} <small>${L("ر.ع/سنة", "OMR/yr")}</small></b><p>${L("لكل مدينة صناعية: تدفّقات، امتثال، وفرص استثمار.", "Per industrial city: flows, compliance, investment gaps.")}</p></div>
          </div>
        </section>
        <div class="split mt3">
          <form class="card" id="invf"><div class="card-head"><h3>${L("الافتراضات", "Assumptions")}</h3><button class="btn btn-ghost btn-sm" type="button" id="invReset">${icon("reset")}</button></div>
            ${INV.map((x) => `<div class="field"><label>${L(x[1], x[2])}</label><input class="inp" type="number" name="${x[0]}" step="${x[4]}" value="${ass && ass[x[0]] != null ? ass[x[0]] : x[3]}"></div>`).join("")}
          </form>
          <div>
            <div class="card"><div class="card-head"><div><h3>${L("توقعات 5 سنوات", "5-year projection")}</h3><p class="sub">${L("ر.ع — إيرادات مقابل مصاريف التشغيل", "OMR — revenue vs operating costs")}</p></div><div class="legend"><span><i class="dot" style="background:#B8742A"></i>${L("الإيرادات", "Revenue")}</span><span><i class="dot" style="background:#4A5560"></i>${L("المصاريف", "Opex")}</span><span><i class="dot" style="background:#2F7D5B"></i>EBITDA</span></div></div><div id="invChart"></div></div>
            <div class="tbl-wrap mt2"><table class="tbl" id="invTbl"></table></div>
            <div class="grid g2 mt2"><div class="card" id="unitEco"></div>
              <div class="card"><h3>${L("طلب التمويل", "Funding ask")}</h3><div class="res-big">120,000 <small>${L("ر.ع · جولة تأسيسية (مقترح)", "OMR · pre-seed (proposed)")}</small></div><p class="small muted">${L("لمدة 18 شهراً: إطلاق تجريبي في المضيبي ثم شمال الشرقية.", "18-month runway: Mudhaibi pilot, then North Sharqiyah.")}</p>
                <div class="funds">${fund.map((u) => `<i style="width:${u[1]}%;background:${u[2]}" title="${esc(u[0])}"></i>`).join("")}</div>
                <div class="legend" style="flex-direction:column;gap:4px">${fund.map((u) => `<span><i class="dot" style="background:${u[2]}"></i>${esc(u[0])} — ${u[1]}%</span>`).join("")}</div></div></div>
          </div>
        </div>
        <div class="section-head mt3"><span class="eyebrow">${L("من يستفيد وكيف", "Who benefits, how")}</span><h2>${L("ثلاث شخصيات، ثلاث قيم", "Three personas, three values")}</h2></div>
        <div class="grid g3">
          <div class="persona"><div class="av" style="background:#B8742A">${icon("quarry")}</div><h3>${L("مالك محجر", "Quarry owner")}</h3><p class="small muted">${L("عضو بائع", "Seller member")}</p><ul><li>${L("سعر معلن يومياً بدل التفاوض الفردي", "A daily public price instead of one-off haggling")}</li><li>${L("شهادة جودة ترفع الدرجة والسعر", "A quality certificate lifts grade and price")}</li><li>${L("دفع مضمون عبر حساب ضمان وتسوية T+2", "Payment secured by escrow, T+2 settlement")}</li></ul></div>
          <div class="persona"><div class="av" style="background:#1E2227">${icon("factory")}</div><h3>${L("مصنع مشترٍ", "Buyer factory")}</h3><p class="small muted">${L("عضو مشترٍ", "Buyer member")}</p><ul><li>${L("كلفة واصلة معروفة قبل إرسال الأمر", "Landed cost known before sending the order")}</li><li>${L("عقد قياسي بدرجات وسماحات مكتوبة", "Standard contract with written grades and tolerances")}</li><li>${L("عقود توريد دوري بسعر ثابت أو مربوط بالمؤشر", "Term supply at fixed or index-linked prices")}</li></ul></div>
          <div class="persona"><div class="av" style="background:#2F7D5B">${icon("coin")}</div><h3>${L("مستثمر", "Investor")}</h3><p class="small muted">${L("صناديق ومستثمرون أفراد", "Funds and angels")}</p><ul><li>${L("رسوم على كل طن + عضويات سنوية متكررة", "A fee on every tonne + recurring memberships")}</li><li>${L("بيانات أسعار ومؤشر لا يملكها أحد غيرنا", "Price data and an index no one else has")}</li><li>${L("قابلية التوسّع لمدن مدائن الأخرى والخليج", "Scales to other Madayn cities and the GCC")}</li></ul></div>
        </div>
        <div class="card mt3"><h3>${L("مسارات تمويل عُمانية محتملة", "Possible Omani funding routes")}</h3><p class="small muted">${L("مسارات عامة للاستكشاف — دون افتراض أي مبالغ أو موافقات:", "General routes to explore — no amounts or approvals assumed:")}</p>
          <div class="grid g3"><div><b>${L("هيئة تنمية المؤسسات الصغيرة والمتوسطة", "SME Development Authority")}</b><p class="small muted mb0">${L("برامج ريادة لدعم وتأهيل رواد الأعمال.", "Riyada programmes supporting entrepreneurs.")}</p></div><div><b>${L("بنك التنمية العُماني", "Oman Development Bank")}</b><p class="small muted mb0">${L("تمويل المشاريع الصناعية — مناسب للمصانع التي تكشفها بيانات البورصة.", "Project finance — relevant for factories the exchange's data surfaces.")}</p></div><div><b>${L("صندوق عُمان المستقبل / صندوق عُمان التقني", "Oman Future Fund / Oman Technology Fund")}</b><p class="small muted mb0">${L("استثمار في الشركات التقنية الناشئة.", "Investment in tech start-ups.")}</p></div></div></div>
      </div></div>`;
    },
    mount(root) {
      const f = $("#invf", root);
      const upd = () => {
        const a = {}; INV.forEach((x) => (a[x[0]] = parseFloat(f[x[0]].value) || 0));
        store.set("td_inv", a);
        const rows = project(a);
        $("#invChart").innerHTML = T.colChart({ w: innerWidth < 640 ? 400 : 680, h: 270, series: [{ name: L("الإيرادات", "Revenue"), color: "#B8742A" }, { name: L("المصاريف", "Opex"), color: "#4A5560" }, { name: "EBITDA", color: "#2F7D5B" }], groups: rows.map((r) => ({ label: L("س", "Y") + r.y, values: [r.rev, r.opex, r.ebitda] })), fmt: (v) => (Math.abs(v) >= 1000 ? nf(v / 1000) + "k" : nf(v)), label: "projection" });
        const tr = (l, k, cls) => `<tr><td>${l}</td>${rows.map((r) => `<td class="n ${cls || ""}" ${k === "ebitda" ? `style="color:${r.ebitda >= 0 ? "var(--green)" : "var(--red)"};font-weight:700"` : ""}><span dir="ltr">${nf(r[k])}</span></td>`).join("")}</tr>`;
        $("#invTbl").innerHTML = `<thead><tr><th>${L("ر.ع", "OMR")}</th>${rows.map((r) => `<th class="n">${L("السنة ", "Year ")}${r.y}</th>`).join("")}</tr></thead><tbody>${tr(L("أعضاء بائعون", "Seller members"), "src")}${tr(L("أعضاء مشترون", "Buyer members"), "buy")}${tr(L("أطنان متداولة/سنة", "Tonnes traded/yr"), "tonnes")}${tr(L("رسوم تداول — معادن لافلزية", "Trading fees — minerals"), "feesMin")}${tr(L("رسوم تداول — معادن وبلدائن", "Trading fees — metals & plastics"), "feesMet")}${tr(L("العضويات", "Memberships"), "memb")}${tr(L("الإدراج والفحص", "Listing & lab coordination"), "listing")}${tr(L("المزادات", "Auctions"), "auctions")}${tr(L("لوحات الجهات المشغلة", "Operator dashboards"), "city")}<tr><td><b>${L("إجمالي الإيرادات", "Total revenue")}</b></td>${rows.map((r) => `<td class="n"><b>${nf(r.rev)}</b></td>`).join("")}</tr>${tr(L("المصاريف", "Opex"), "opex")}${tr("EBITDA", "ebitda")}</tbody>`;
        const disc = (a.pro / 100) * 0.15 + (a.corp / 100) * 0.30;
        const tY = a.tps * 12, feeMin = tY * (1 - a.metShare / 100) * a.minFee * 2 * (1 - disc), feeMet = tY * (a.metShare / 100) * a.metPrice * (a.metFee / 100) * 2 * (1 - disc);
        const memb = 2 * ((1 - a.pro / 100 - a.corp / 100) * TIER.basic + (a.pro / 100) * TIER.pro + (a.corp / 100) * TIER.corp) * (a.buy0 / (a.src0 + a.buy0)) * ((a.src0 + a.buy0) / a.src0) / 2;
        const perSrc = feeMin + feeMet + memb + 40;
        const cac = 400;
        $("#unitEco").innerHTML = `<h3>${L("اقتصاديات الوحدة", "Unit economics")}</h3><p class="small muted">${L("لكل عضو بائع نشط سنوياً (مع رسوم الطرف المشتري في صفقاته)", "Per active seller member per year (incl. buyer-side fees on its trades)")}</p><div class="res-big">${nf(perSrc)} <small>${L("ر.ع", "OMR")}</small></div>
          <ul class="small mt1"><li>${L("رسوم المعادن اللافلزية", "Mineral fees")}: ${nf(feeMin)}</li><li>${L("رسوم المعادن والبلدائن", "Metal/plastic fees")}: ${nf(feeMet)}</li><li>${L("العضويات (حصة مرجّحة)", "Memberships (weighted share)")}: ${nf(memb)}</li><li>${L("تنسيق الفحص", "Lab coordination")}: 40</li></ul>
          <p class="small mb0">${L("كلفة الاستحواذ المفترضة", "Assumed CAC")} ${cac} ${L("ر.ع ← الاسترداد خلال", "OMR → payback in")} <b>${nf((cac / perSrc) * 12, 1)}</b> ${L("شهراً", "months")}</p>`;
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
        <div class="page-head"><div><span class="eyebrow">${L("دليل الأعضاء", "Member directory")}</span><h1>${L("أعضاء البورصة (بيانات تجريبية)", "Exchange members (demo data)")}</h1><p>${L("الأعضاء البائعون والمشترون في نموذج العرض. جميع الأسماء افتراضية، وفي دفتر الأوامر يظهر كل عضو برمزه فقط (مثل S-011 أو B-022).", "Seller and buyer members in the demo model. All names are fictional; in the order book each member appears only by code (e.g. S-011 or B-022).")}</p></div><div class="row">${demoTag()}</div></div>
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
        listingsHTML = (window.TDlistings() || []).filter((l) => l.site.id === s.id).map((l) => `<div class="pp-mini" style="cursor:default"><div style="width:54px;height:44px;border-radius:10px;overflow:hidden;flex-shrink:0">${T.texture(l.material, l.id, 108, 88)}</div><div style="flex:1"><b class="small">${esc(T.matName(l.material))}</b><div class="xs muted">${nf(l.qty)} ${L("طن/شهر", "t/mo")} · ${nf(l.price, 1)} ${L("ر.ع/طن", "OMR/t")}${l.passport ? " · " + L("جواز", "Passport") + " " + l.grade : ""}</div></div><a class="btn btn-ghost btn-sm" href="#/sym/${TDX.symOf(l.material) || ""}">${TDX.symOf(l.material) || ""}</a></div>`).join("");
      }
      return `<div class="page"><div class="wrap">
        <p class="small"><a href="#/members">${L("← دليل الأعضاء", "← Member directory")}</a></p>
        <div class="co-hero"><div class="info"><div class="row"><span class="badge ${isSrc ? "cu" : "gr"}">${isSrc ? L("عضو بائع", "Seller member") : L("عضو مشترٍ", "Buyer member")}</span><span class="badge" dir="ltr">${mcode(s)}</span><span class="badge">${esc(window.TDtype(s.type))}</span>${demoTag()}</div>
          <h1 style="font-size:clamp(26px,3vw,38px);margin:12px 0 6px">${esc(T.siteName(s))}</h1><p class="muted mb0">${esc(T.isEn() ? s.name_ar : s.name_en)} · ${esc(T.wilName(s.wilayat))} · <span dir="ltr">${nf(s.lat, 3)}°N, ${nf(s.lng, 3)}°E</span></p></div>
          <div class="ph">${T.texture(mainMat(s), s.id + "hero", 640, 400)}</div></div>
        <div class="kpis mt2">${isSrc ? k(L("الموظفون", "Employees"), s.employees ? nf(s.employees) : "—") + k(L("الإنتاج الشهري", "Monthly output"), s.monthly_output_tonnes ? nf(s.monthly_output_tonnes) : "—", L(" طن", " t")) + k(L("نسبة المخلّفات", "Waste share"), s.waste_pct != null ? nf(s.waste_pct) : "—", "%") + k(L("مخلّفات شهرية", "Monthly waste"), nf(tot), L(" طن", " t"))
          : k(L("طلب شهري", "Monthly demand"), nf(tot), L(" طن", " t")) + k(L("مواد مطلوبة", "Materials needed"), s.needs.length) + k(L("مورَّد عبر البورصة", "Supplied via exchange"), nf(myFlows.reduce((a, f) => a + f.t, 0)), L(" طن", " t")) + k(L("وفر مقابل البكر", "Saving vs virgin"), nf(myFlows.reduce((a, f) => a + f.buyerSave, 0)), L(" ر.ع/شهر", " OMR/mo"))}</div>
        <div class="grid g2 mt2">
          <div class="card"><h3>${isSrc ? L("تركيب المخلّفات", "Waste composition") : L("تركيب الطلب", "Demand composition")}</h3><div class="row" style="gap:22px;flex-wrap:wrap">${T.donut({ items, size: 200, center: nf(tot), centerLabel: L("طن/شهر", "t/month") })}<div class="legend" style="flex-direction:column;gap:8px;flex:1;min-width:180px">${items.map((i) => `<span><i class="dot" style="background:${i.color}"></i>${esc(i.label)} — <b>${nf(i.value)}</b> (${nf((i.value / tot) * 100)}%)</span>`).join("")}</div></div>
            ${!isSrc ? `<div class="mt2">${s.needs.map((n) => `<div class="small">• ${esc(T.matName(n.material))}: ${L("حتى", "up to")} ${nf(n.max_price_omr_t, 1)} ${L("ر.ع/طن", "OMR/t")}${n.spec ? " — " + esc(n.spec) : ""}${n.use ? " — " + esc(n.use) : ""}</div>`).join("")}</div>` : ""}</div>
          <div class="card"><h3>${isSrc ? L("المواد المدرجة", "Listed materials") : L("المورِّدون المطابَقون", "Matched suppliers")}</h3>
            ${isSrc ? `<div class="pp-list">${listingsHTML}</div>` : myFlows.length ? myFlows.map((f) => `<div class="pp-mini" style="cursor:default"><span class="badge cu" dir="ltr">${mcode(f.s)}</span><div style="flex:1"><a href="#/company/${f.s.id}"><b class="small">${esc(window.TDtype(f.s.type))}</b></a><div class="xs muted">${esc(T.matName(f.mat))} · ${nf(f.t)} ${L("طن/شهر", "t/mo")} · ${nf(f.km)} ${L("كم", "km")}</div></div></div>`).join("") : `<p class="muted small">${L("لا مطابقات اقتصادية حالياً (المسافة أو المواصفة).", "No economic matches currently (distance or spec).")}</p>`}</div>
        </div>
        ${isSrc ? `<div class="card mt2"><div class="card-head"><h3>${L("أفضل المطابقات لكل مخلّف", "Best matches per waste")}</h3><a class="btn btn-ghost btn-sm" href="#/map/${s.id}-0">${icon("match")} ${L("على الخريطة", "On map")}</a></div>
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
        [L("تذبذب جودة المخلّف", "Inconsistent waste quality"), L("شهادة جودة لكل إدراج، ومختبرات شريكة، ودرجات A/B/C بعلاوات وخصومات معلنة، ومطالبات جودة خلال 48 ساعة.", "A quality certificate for every listing, partner labs, A/B/C grades with published premiums/discounts, and 48-hour quality claims.")],
        [L("كلفة النقل تأكل القيمة", "Transport eats the value"), L("الكلفة الواصلة تظهر قبل كل أمر، وخريطة العرض والطلب بمنحنيات الكلفة، وتجميع الشحنات.", "Landed cost shown before every order, a supply-demand map with cost contours, and load pooling.")],
        [L("الامتثال التنظيمي", "Regulatory compliance"), L("لا شحنة بدون مانيفست بيئة، وأعضاء مسجّلون، وكتاب قواعد يُراجَع مع الجهات المختصة.", "No load without a be'ah manifest, registered members, and a rulebook reviewed with the authorities.")],
        [L("التفاف الطرفين حول البورصة", "Disintermediation"), L("قيمة لا تتوفر خارجها: ضمان الدفع، تسوية T+2، وزن معتمد، سعر مرجعي، وتقارير أثر.", "Value unavailable outside: payment guarantee, T+2 settlement, certified weights, a reference price, impact reports.")],
        [L("سيولة منخفضة في البداية", "Thin early liquidity"), L("مزادات مختومة للكميات الكبيرة، وعقود توريد آجلة، وصانعو سوق من المصانع الكبرى.", "Sealed-bid auctions for large lots, term contracts, and anchor plants acting as market makers.")],
        [L("تبنٍّ بطيء من المحاجر", "Slow quarry adoption"), L("تجربة مجانية، زيارات ميدانية، وشراكة مع إدارة المدينة الصناعية.", "Free tier, field visits, partnership with the industrial-city operator.")]
      ];
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("عن البورصة", "About the exchange")}</span><h1>${L("بورصة تدوير صناعي: من المضيبي إلى الخليج", "Tadweer Industrial By-products Exchange: from Mudhaibi to the GCC")}</h1><p>${L("سوق منظّم للمواد الثانوية من المحاجر والكسارات والمصانع: رموز وعقود قياسية، ودفتر أوامر، ومقاصة بحساب ضمان، ونقل نظامي ببيان بيئة. هذا نموذج أولي يعمل بالكامل في المتصفح، وكل الأسعار والصفقات فيه محاكاة.", "An organised market for by-products of quarries, crushers and plants: symbols and standard contracts, an order book, escrow clearing and lawful transport under be'ah manifests. This prototype runs entirely in the browser; all prices and trades are simulated.")}</p></div><div class="row">${demoTag()}</div></div>
        <div class="card"><h3>${L("خارطة الطريق", "Roadmap")}</h3><div class="roadmap mt2">
          ${[[L("النموذج الأولي", "MVP"), L("المضيبي: 10 رموز، 15–30 عضواً مؤسِّساً، تداول يومي، شهادات جودة، مقاصة عبر حساب ضمان.", "Mudhaibi: 10 symbols, 15–30 founding members, daily sessions, quality certificates, escrow clearing."), "2026"], [L("شمال الشرقية", "North Sharqiyah"), L("سناو، إبراء، القابل، بدية — عقود آجلة ومزادات وتكامل آلي مع بيان نقل بيئة.", "Sinaw, Ibra, Al Qabil, Bidiyah — term contracts, auctions and automated be'ah manifest integration."), "2027"], [L("مدن صناعية أخرى", "Other industrial cities"), L("ربط المدن الصناعية الأخرى في عُمان بنفس الدفتر ومؤشر TIX.", "Connect other Omani industrial cities to the same book and the TIX index."), "2028"], [L("الخليج", "GCC"), L("رموز للمواد الثانوية الخليجية ومؤشر مرجعي إقليمي.", "GCC by-product symbols and a regional reference index."), "2029+"]].map((r, i) => `<div class="rm ${i === 0 ? "now" : ""}"><span class="dot">${i + 1}</span><h4>${r[0]}</h4><p class="mb0">${r[1]}</p><span class="xs muted">${r[2]}</span></div>`).join("")}
        </div></div>
        <div class="grid g2 mt2">
          <div class="card"><h3>${L("المخاطر والتخفيف", "Risks & mitigations")}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L("الخطر", "Risk")}</th><th>${L("التخفيف", "Mitigation")}</th></tr></thead><tbody>${risks.map((r) => `<tr><td><b>${r[0]}</b></td><td style="white-space:normal">${r[1]}</td></tr>`).join("")}</tbody></table></div></div>
          <div class="card"><h3>${L("المنهجية والافتراضات", "Method & assumptions")}</h3><ul class="small">
            <li>${L("النقل", "Transport")} ${A.transport_omr_per_tonne_km} ${L("ر.ع/طن/كم؛ التحميل", "OMR/t/km; loading")} ${A.loading_omr_per_tonne} ${L("ر.ع/طن", "OMR/t")}.</li>
            <li>${L("كلفة التخلّص: منخفض/أساسي/مرتفع", "Disposal cost low/base/high")} = 2 / 3 / 5 ${L("ر.ع/طن", "OMR/t")}.</li>
            <li>${L("المسافة = هافرساين × 1.3 (معامل طرق).", "Distance = haversine × 1.3 road factor.")}</li>
            <li>${L("سعر الدفتر = تسليم أرض المحجر محمَّلاً؛ الكلفة الواصلة = السعر + الرسوم + النقل؛ صافي العائد للبائع = السعر − الرسوم − التحميل، ويُقارَن بكلفة التخلّص المتجنَّبة.", "Book price = FCA quarry, loaded; landed cost = price + fees + freight; seller net-back = price − fees − loading, compared with avoided disposal cost.")}</li>
            <li>${L("النطاقات المرجعية للأسعار مبنية على أسعار منشورة حيث توجد (انظر «بيانات القطاع والمراجع»)، وإلا فهي تقدير موسوم.", "Reference price bands are built on published prices where they exist (see “Sector data & sources”); otherwise they are tagged estimates.")}</li>
            <li>${L("CO₂: 35 كغ/طن لاستبدال المالئ البكر بناعم الرخام، و0.09 كغ/طن·كم للشاحنات؛ عوامل المعادن والبلاستيك تقديرية.", "CO₂: 35 kg/t for marble fines replacing virgin filler; 0.09 kg/t·km trucking; metal/plastic factors are estimates.")}</li>
            <li>${L("كل الشركات والكميات والأسعار والصفقات افتراضية لأغراض العرض؛ المشاركون في الدفتر مرمَّزون.", "All companies, volumes, prices and trades are fictional for the demo; order-book participants are coded.")}</li></ul>
            <p class="small muted mb0">${L("البورصة مصمَّمة لتخدم المدن الصناعية مثل مدائن وتتكامل مع أنظمة بيئة؛ ولا تمثّل أياً منهما.", "The exchange is designed to serve industrial cities such as Madayn and to integrate with be'ah systems; it does not represent either.")}</p></div>
        </div>
        <div class="card mt2"><h3>${L("الفريق", "Team")}</h3><div class="team mt1">${[L("قائد المشروع", "Project lead"), L("مهندس تعدين/مواد", "Mining / materials engineer"), L("مطوّر برمجيات", "Software developer"), L("تطوير الأعمال", "Business development")].map((r) => `<div class="member"><div class="av">${icon("about")}</div><b>${L("اسم العضو", "Member name")}</b><div class="small muted">${r}</div></div>`).join("")}</div></div>
        <div class="card mt2"><div class="row between"><h3 class="mb0">${L("المصادر", "Sources")}</h3><a class="btn btn-ghost btn-sm" href="#/refs">${L("بيانات القطاع والمراجع", "Sector data & sources")}</a></div><ol class="srcs small">${TD.sources.map((s) => `<li>${esc(s.t)} — <a href="${s.url}" target="_blank" rel="noopener">${esc(s.url.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a></li>`).join("")}</ol><p class="xs muted mb0">${L("الروابط تشير إلى المواقع الرئيسية للجهات؛ ابحث فيها عن الخبر المذكور.", "Links point to each organisation's main site; search there for the cited item.")}</p></div>
        <div class="card mt2"><div class="row between"><div><h3 class="mb0">${L("بيانات العرض", "Demo data")}</h3><p class="small muted mb0">${L("أوامرك وصفقاتك وعقودك وعطاءاتك وطلبات العضوية وشهادات الجودة تُحفظ في هذا المتصفح فقط.", "Your orders, fills, contracts, bids, membership applications and quality certificates are stored in this browser only.")}</p></div><button class="btn btn-dark" data-reset>${icon("reset")} ${L("إعادة ضبط العرض", "Reset demo")}</button></div></div>
      </div></div>`;
    }
  };
})();
