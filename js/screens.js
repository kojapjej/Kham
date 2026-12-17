/* Tadweer — quality passport (grades A/B/C) and net-benefit calculator */
(function () {
  "use strict";
  const T = TDL, { L, nf, omr, esc, clamp, store } = TDL;
  const { $, $$, icon, modal, closeModal, toast, countUp } = TDA;
  const A = TD.assumptions;
  const S = window.SCREENS;
  const demoTag = () => `<span class="demo-tag">${L("بيانات تجريبية افتراضية", "Fictional demo data")}</span>`;
  window.TDdemoTag = demoTag;

  const TYPE = {
    marble_quarry: ["محجر رخام", "Marble quarry"], marble_processing: ["مصنع قص رخام", "Marble cutting"], crusher: ["كسارة ركام", "Aggregate crusher"],
    limestone_quarry: ["محجر حجر جيري", "Limestone quarry"], metal_fabrication: ["هياكل معدنية", "Metal fabrication"], plastics: ["أنابيب بلاستيكية", "Plastic pipes"],
    furniture: ["أثاث خشبي", "Wood furniture"], block_factory: ["مصنع طابوق وبلوك", "Block factory"], ready_mix: ["خرسانة جاهزة", "Ready-mix concrete"],
    paints_fillers: ["دهانات ومعاجين", "Paints & fillers"], agriculture: ["جمعية زراعية", "Farmers co-op"], artisans: ["حرفيون", "Artisans"],
    cement: ["أسمنت", "Cement"], steel_recycler: ["إعادة صهر حديد", "Steel remelt"], plastic_recycler: ["إعادة تدوير بلاستيك", "Plastic recycling"], user: ["منشأة مضافة", "Added company"]
  };
  window.TDtype = (t) => L((TYPE[t] || ["", ""])[0], (TYPE[t] || ["", ""])[1]);
  const DEF_PARTICLE = { marble_block_offcuts: 100000, quarry_fines: 75, marble_slurry: 20, slab_offcuts: 50000, crusher_dust_fines: 4750, limestone_fines: 300, overburden: 50000, steel_offcuts: 0, pvc_hdpe_scrap: 0, sawdust_wood_chips: 3000 };
  const DEF_MOIST = { marble_slurry: 32, quarry_fines: 4, crusher_dust_fines: 3, limestone_fines: 4, overburden: 8, sawdust_wood_chips: 12 };
  window.TDdef = { DEF_PARTICLE, DEF_MOIST };

  /* ================= LISTINGS (used by certificates & directory) ================= */
  function listings() {
    const out = [];
    TD.sites.filter((s) => s.role === "source").forEach((s) => s.wastes.forEach((w, i) => {
      const moist = w.moisture_pct != null ? w.moisture_pct : DEF_MOIST[w.material] || 5;
      const hasPP = w.caco3_pct != null;
      const gr = hasPP ? T.grade({ material: w.material, caco3: w.caco3_pct, moisture: moist, particle: DEF_PARTICLE[w.material] }) : null;
      out.push({ id: s.id + "-" + i, site: s, material: w.material, qty: w.tonnes_month, price: T.midPrice(w.material), caco3: w.caco3_pct, moisture: moist, grade: gr && gr.g, passport: hasPP, wilayat: s.wilayat });
    }));
    T.userListings().forEach((u) => { const s = T.site(u.id); out.unshift({ id: u.id + "-0", site: s, material: u.material, qty: +u.qty, price: +u.price, caco3: u.caco3, moisture: u.moisture, grade: u.grade, passport: !!u.grade, wilayat: u.wilayat, user: true }); });
    return out;
  }
  window.TDlistings = listings;

  const WILS = ["المضيبي", "سناو", "إبراء", "القابل", "بدية", "سمد الشأن"];
  function addListing(o) {
    const list = T.userListings();
    const c = T.wilCenters[o.wilayat] || T.wilCenters["المضيبي"];
    const R = T.rng(Date.now() % 100000);
    const id = "U" + (Date.now() % 100000);
    const gr = o.caco3 ? T.grade({ material: o.material, caco3: o.caco3, moisture: o.moisture || DEF_MOIST[o.material] || 5, particle: o.particle || DEF_PARTICLE[o.material] }).g : null;
    list.push(Object.assign({ id, lat: c[0] + (R() - 0.5) * 0.03, lng: c[1] + (R() - 0.5) * 0.03, grade: o.grade || gr }, o));
    store.set("td_listings", list); T.resetAlloc();
    return id;
  }
  window.TDaddListing = addListing;

  /* ================= PASSPORT ================= */
  function passportCard(p) {
    const gr = T.grade(p);
    const adv = T.advise(p).slice(0, 3);
    const M = window.TDM, mm = M ? M.mat(p.material) : null;
    const id = p.pid || "WP-2026-" + String(T.hash(JSON.stringify([p.company, p.material, p.qty, p.caco3, p.wilayat])) % 100000).padStart(5, "0");
    const isMin = (TD.matMeta[p.material] || {}).cat === "mineral";
    return `<div class="passport" id="ppCard">
      <div class="pp-top">${T.texture(p.material, id, 600, 120)}<div><small>${L("شهادة جودة · جواز المادة", "Quality certificate · material passport")}</small><h3>${esc(T.matName(p.material))}</h3><small>${esc(p.company || "—")} · ${esc(T.wilName(p.wilayat))}</small></div><span class="badge dk" style="background:rgba(255,255,255,.12)">${id}</span></div>
      <div class="pp-body">
        <div>
          <div class="pp-grid">
            <div><small>${L("الكمية الشهرية", "Monthly volume")}</small><b class="tnum">${nf(p.qty)} ${L("طن", "t")}</b></div>
            <div><small>${isMin ? "CaCO₃" : L("النقاوة", "Purity")}</small><b class="tnum">${p.caco3 !== "" && p.caco3 != null ? nf(p.caco3, 0) + "%" : "—"}</b></div>
            <div><small>${L("الرطوبة", "Moisture")}</small><b class="tnum">${p.moisture !== "" && p.moisture != null ? nf(p.moisture, 0) + "%" : "—"}</b></div>
            <div><small>${L("حجم الحبيبات", "Particle size")}</small><b class="tnum">${isMin && p.particle ? (+p.particle >= 1000 ? nf(p.particle / 1000, 1) + L(" مم", " mm") : nf(p.particle) + L(" ميكرون", " µm")) : "—"}</b></div>
          </div>
          <div class="pp-grade"><span class="grade ${gr.g}">${gr.g}</span><div style="flex:1"><b>${L("درجة الجودة", "Quality grade")} ${gr.g}</b> <span class="muted small">(${gr.s}/100)</span><div class="scorebar mt1"><i style="width:${gr.s}%"></i></div></div></div>
        </div>
        <div class="pp-qr">${T.pseudoQR(id, 128)}<small>${L("رمز تجريبي للعرض — ليس QR حقيقياً", "Demo pattern — not a real QR")}</small></div>
      </div>
      ${mm ? `<div class="pp-list-info"><div><small>${L("درجة المزاد", "Auction grade")}</small><b>${gr.g} ${gr.g === "B" ? L("(قياسية)", "(standard)") : `<span class="xs muted" dir="ltr">${M.prem(p.material, gr.g) > 0 ? "+" : "−"}${nf(Math.abs(M.prem(p.material, gr.g) * 100))}%</span>`}</b></div><div><small>${L("الحد الأدنى للوت", "Minimum lot")}</small><b>${mm.minLot}</b> <small>${L("طن", "t")}</small></div><div><small>${L("لوتات ممكنة/شهر", "Possible lots/month")}</small><b>${nf(Math.floor((+p.qty || 0) / mm.minLot))}</b></div><div><small>${L("السعر المرجعي", "Reference price")}</small><b>${nf(M.refPrice(p.material, gr.g), 2)}</b> <small>${L("ر.ع/طن", "OMR/t")}</small></div></div>` : ""}
      <div class="pp-uses"><b class="small">${L("الاستخدامات المقترحة", "Suggested uses")}</b><ol class="small mt1">${adv.map((a) => `<li>${esc(L(a.pr.ar, a.pr.en))} <span class="muted">— ${a.score}/100</span></li>`).join("") || `<li>${L("لا يوجد اقتراح", "No suggestion")}</li>`}</ol></div>
      <div class="pp-foot"><span>${L("قواعد الدرجة: CaCO₃ (40) + الرطوبة (30) + النعومة (30). A ≥ 80، B ≥ 55.", "Grade rules: CaCO₃ (40) + moisture (30) + fineness (30). A ≥ 80, B ≥ 55.")}</span><span>${L("صادر", "Issued")} ${new Date(p.at || Date.now()).toLocaleDateString("en-GB")} · ${L("تجريبي", "Demo")}</span></div>
    </div>`;
  }

  S.passport = {
    html() {
      const saved = store.get("td_passports", []);
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("شهادة الجودة / جواز المادة", "Quality certificate / material passport")}</span><h1>${L("درجة مادتك قبل أن تعرضها", "Your material's grade before you list it")}</h1><p>${L("كل لوت في المزاد يحمل شهادة جودة: درجة A أو B أو C من نسبة CaCO₃ والرطوبة والنعومة، فيعرف المشتري ما يشتري. احفظها أو اطبعها أو اعرضها مباشرة في مزاد الأحد.", "Every auction lot carries a quality passport: grade A, B or C from CaCO₃, moisture and fineness, so the buyer knows what they buy. Save it, print it, or list it straight into Sunday's auction.")}</p></div><div class="row">${demoTag()}<a class="btn btn-ghost btn-sm" href="#/rules">${L("القواعد", "Rules")}</a></div></div>
        <div class="split">
          <form class="card no-print" id="ppf">
            <div class="field"><label>${L("اسم المنشأة", "Company")}</label><input class="inp" name="company" value="${L("محاجر الصخرة البيضاء", "White Rock Quarries")}"></div>
            <div class="frow"><div class="field"><label>${L("المادة", "Material")}</label><select class="inp" name="material">${Object.keys(TD.materials).map((m) => `<option value="${m}" ${m === "quarry_fines" ? "selected" : ""}>${esc(T.matName(m))}</option>`).join("")}</select></div>
            <div class="field"><label>${L("الموقع (الولاية)", "Location (wilayat)")}</label><select class="inp" name="wilayat">${WILS.map((w) => `<option value="${w}">${esc(T.wilName(w))}</option>`).join("")}</select></div></div>
            <div class="field"><label>${L("الكمية الشهرية", "Monthly qty")} <span class="v" data-o="qty"></span></label><div class="inp-wrap"><input class="inp" type="number" name="qty" min="1" value="580"><span class="unit">${L("طن/شهر", "t/month")}</span></div></div>
            <div class="field"><label><span id="caLbl">CaCO₃</span> <span class="v" data-o="caco3"></span></label><input type="range" name="caco3" min="50" max="100" value="96"></div>
            <div class="field"><label>${L("الرطوبة", "Moisture")} <span class="v" data-o="moisture"></span></label><input type="range" name="moisture" min="0" max="60" value="4"></div>
            <div class="field" id="psField"><label>${L("حجم الحبيبات (D97)", "Particle size (D97)")} <span class="v" data-o="particle"></span></label><select class="inp" name="particle"><option value="20">&lt; 20 µm</option><option value="45">&lt; 45 µm</option><option value="75" selected>&lt; 75 µm</option><option value="300">&lt; 0.3 mm</option><option value="4750">&lt; 4.75 mm</option><option value="50000">${L("قطع/كتل", "Lumps / pieces")}</option></select></div>
            <div class="field"><label>${L("صور الدفعة", "Batch photos")}</label><label class="dropzone" style="cursor:pointer">${L("اسحب الصور هنا أو اضغط للاختيار (لا تُرفع — عرض فقط)", "Drop photos or click (not uploaded — demo)")}<input type="file" accept="image/*" multiple hidden id="ppPhotos"><span id="ppPhotoN" class="badge mt1"></span></label></div>
            <div class="row"><button class="btn btn-primary" type="submit">${icon("check")} ${L("حفظ الشهادة", "Save certificate")}</button><button class="btn btn-ghost" type="button" id="ppPrint">${icon("print")} ${L("طباعة", "Print")}</button><button class="btn btn-dark" type="button" id="ppPublish">${icon("gavel")} ${L("اعرض في مزاد الأحد", "List in Sunday's auction")}</button></div>
          </form>
          <div><div id="ppPreview"></div>
            <div class="card mt2 no-print"><div class="card-head"><h3>${L("الشهادات المحفوظة", "Saved certificates")}</h3><span class="badge">${saved.length}</span></div><div class="pp-list" id="ppList">${saved.length ? saved.map((p, i) => `<button class="pp-mini" data-load="${i}"><span class="grade ${T.grade(p).g}">${T.grade(p).g}</span><span style="flex:1"><b class="small">${esc(T.matName(p.material))}</b><br><span class="xs muted">${esc(p.pid)} · ${nf(p.qty)} ${L("طن/شهر", "t/mo")}</span></span></button>`).join("") : `<p class="muted small mb0">${L("لم تحفظ أي شهادة بعد.", "No saved certificates yet.")}</p>`}</div></div>
          </div>
        </div></div></div>`;
    },
    mount(root) {
      const f = $("#ppf", root);
      const read = () => Object.fromEntries(new FormData(f));
      const upd = () => {
        const p = read();
        const isMin = (TD.matMeta[p.material] || {}).cat === "mineral";
        $("#caLbl").textContent = isMin ? "CaCO₃" : L("النقاوة", "Purity");
        $("#psField").style.display = isMin ? "" : "none";
        $('[data-o="caco3"]').textContent = p.caco3 + "%";
        $('[data-o="moisture"]').textContent = p.moisture + "%";
        $("#ppPreview").innerHTML = passportCard(p);
      };
      f.addEventListener("input", upd);
      f.material.addEventListener("change", () => {
        const m = f.material.value;
        if (DEF_MOIST[m] != null) f.moisture.value = DEF_MOIST[m];
        const ps = DEF_PARTICLE[m]; if (ps) { const opts = [20, 45, 75, 300, 4750, 50000]; f.particle.value = opts.reduce((a, b) => (Math.abs(b - ps) < Math.abs(a - ps) ? b : a)); }
        upd();
      });
      $("#ppPhotos").addEventListener("change", (e) => { $("#ppPhotoN").textContent = L(e.target.files.length + " صورة مختارة", e.target.files.length + " photo(s) selected"); });
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const p = read(); p.at = new Date().toISOString();
        p.pid = "WP-2026-" + String(T.hash(JSON.stringify([p.company, p.material, p.qty, p.caco3, p.wilayat])) % 100000).padStart(5, "0");
        const all = store.get("td_passports", []); all.unshift(p); store.set("td_passports", all.slice(0, 30));
        toast(L("حُفظت الشهادة " + p.pid, "Certificate " + p.pid + " saved")); TDA.render();
      });
      $("#ppPrint").addEventListener("click", () => window.print());
      $("#ppPublish").addEventListener("click", () => {
        const p = read(), M = TDM, mm = M.mat(p.material), g = T.grade(p).g;
        const step = mm.minLot >= 25 ? 25 : 5, t = Math.max(mm.minLot, Math.min(600, Math.round(((+p.qty || 0) * 0.25) / step) * step));
        let res; try { res = M.addLot({ mat: p.material, grade: g, tonnes: t, reserve: M.snap(M.refPrice(p.material, g) * 0.85), place: M.placeOf(p.wilayat), pickup: p.company }); } catch (err) { res = { error: L("تعذّر الحفظ.", "Could not save.") }; }
        if (res.error) return toast(res.error);
        toast(L(`أُضيف لوت ${res.lot.id}: ${t} طن، درجة ${g} إلى مزاد الأحد`, `Lot ${res.lot.id} added: ${t} t, grade ${g}, to Sunday's auction`));
        setTimeout(() => (location.hash = "#/"), 600);
      });
      const onLoad = (e) => {
        const b = e.target.closest("[data-load]"); if (!b) return;
        const p = store.get("td_passports", [])[+b.dataset.load];
        ["company", "material", "wilayat", "qty", "caco3", "moisture", "particle"].forEach((k) => { if (f[k] && p[k] != null) f[k].value = p[k]; });
        upd(); window.scrollTo({ top: 0, behavior: "smooth" });
      };
      root.addEventListener("click", onLoad);
      upd();
      return () => root.removeEventListener("click", onLoad);
    }
  };

  /* ================= CALCULATOR ================= */
  const CALC_FIELDS = [
    ["qty", "الكمية الشهرية", "Monthly quantity", "طن/شهر", "t/month", 10, 3000, 10, 200],
    ["disposal", "كلفة التخلّص الحالية", "Current disposal cost", "ر.ع/طن", "OMR/t", 0, 10, 0.1, 3],
    ["price", "سعر البيع", "Sale price", "ر.ع/طن", "OMR/t", 0, 30, 0.1, 1],
    ["km", "المسافة إلى المشتري", "Distance to buyer", "كم", "km", 0, 150, 1, 25],
    ["rate", "أجرة النقل", "Transport rate", "ر.ع/طن/كم", "OMR/t/km", 0.02, 0.2, 0.005, 0.08],
    ["loading", "التحميل والمناولة", "Loading & handling", "ر.ع/طن", "OMR/t", 0, 2, 0.05, 0.4],
    ["sorting", "الفرز والتنظيف", "Sorting & cleaning", "ر.ع/طن", "OMR/t", 0, 5, 0.05, 0.5],
    ["processing", "المعالجة (تجفيف/طحن/نزح)", "Processing (drying/milling/dewatering)", "ر.ع/طن", "OMR/t", 0, 10, 0.1, 0.8],
    ["lab", "الاختبار المختبري", "Lab test", "ر.ع/اختبار", "OMR/test", 0, 200, 5, 45],
    ["tests", "عدد الاختبارات سنوياً", "Lab tests per year", "اختبار", "tests", 0, 12, 1, 1],
    ["fee", "رسم السوق", "Market fee", "ر.ع/طن", "OMR/t", 0, 2, 0.05, 0.1],
    ["virgin", "سعر المادة البكر للمشتري", "Buyer's virgin-material price", "ر.ع/طن", "OMR/t", 0, 40, 0.5, 3]
  ];
  function calcCompute(v) {
    const c = 0;
    const perT = T.netPerT(Object.assign({}, v, { commission: 0 }));
    const monthly = perT * v.qty;
    const labYear = v.lab * v.tests;
    const annual = monthly * 12 - labYear;
    const buyerSave = (v.virgin - v.price) * v.qty;
    const platform = 2 * v.fee * v.qty + labYear / 12;
    const co2f = (TD.matMeta[v.material] || {}).co2 || 35;
    const co2 = (v.qty * co2f - v.qty * v.km * A.co2_kg_per_tonne_km_truck) / 1000;
    const be = (v.disposal + v.price - v.loading - (v.sorting || 0) - (v.processing || 0) - v.fee - labYear / (12 * Math.max(1, v.qty))) / v.rate;
    return { perT, monthly, annual, buyerSave, platform, co2, be, labYear, c };
  }
  window.TDcalc = calcCompute;

  S.calc = {
    html() {
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("حاسبة صافي العائد", "Net-benefit calculator")}</span><h1>${L("كم تساوي المخلّفات بدل أن تكون كلفة تخلّص؟", "What is the waste worth instead of a disposal cost?")}</h1><p>${L("صافي القيمة = سعر البيع + كلفة التخلّص المتجنَّبة − النقل (المسافة × الأجرة + التحميل) − الفرز − المعالجة − رسم السوق. كل الافتراضات قابلة للتعديل، والقيم الافتراضية تقديرات تجريبية وليست أسعاراً منشورة.", "Net value = sale price + avoided disposal − transport (distance × rate + loading) − sorting − processing − market fee. Every assumption is editable; defaults are demo estimates, not published prices.")}</p>${window.TDcrit ? TDcrit("calc") : ""}<div id="cDeal"></div></div>
          <div class="row"><span class="small muted">${L("سيناريو كلفة التخلّص", "Disposal scenario")}</span><div class="seg" id="scen"><button data-v="low">${L("منخفض 2", "Low 2")}</button><button data-v="base" class="on">${L("أساسي 3", "Base 3")}</button><button data-v="high">${L("مرتفع 5", "High 5")}</button></div></div></div>
        <div class="split">
          <form class="card" id="cf">
            <div class="calc-sticky" id="cSticky"></div>
            <div class="field"><label>${L("المادة", "Material")}</label><select class="inp" name="material">${Object.keys(TD.materials).map((m) => `<option value="${m}" ${m === "marble_slurry" ? "selected" : ""}>${esc(T.matName(m))}</option>`).join("")}</select></div>
            ${CALC_FIELDS.map((f) => `<div class="field"><label>${L(f[1], f[2])} <span class="v" data-o="${f[0]}"></span></label><div class="row" style="flex-wrap:nowrap"><input type="range" name="${f[0]}_r" min="${f[5]}" max="${f[6]}" step="${f[7]}" value="${f[8]}" style="flex:1" aria-label="${L(f[1], f[2])}"><div class="inp-wrap" style="width:128px"><input class="inp" type="number" name="${f[0]}" min="${f[5]}" step="${f[7]}" value="${f[8]}"><span class="unit">${L(f[3], f[4])}</span></div></div></div>`).join("")}
            <button class="btn btn-ghost btn-sm" type="button" id="cReset">${icon("reset")} ${L("المثال الافتراضي", "Default example")}</button>
          </form>
          <div>
            <div class="card"><div class="row between"><div><div class="small muted">${L("صافي العائد الشهري", "Net return / month")}</div><div class="res-big" id="rMonthly"></div></div><div style="text-align:end"><div class="small muted">${L("سنوياً (بعد الاختبارات)", "Annual (after lab tests)")}</div><div class="res-big" style="font-size:28px" id="rAnnual"></div></div></div>
              <div class="kpis mt2" id="rKpis"></div></div>
            <div class="card mt2"><div class="card-head"><div><h3>${L("تفكيك الطن الواحد", "Per-tonne breakdown")}</h3><p class="sub">${L("ر.ع لكل طن", "OMR per tonne")}</p></div></div><div id="rWaterfall"></div></div>
            <div class="card mt2"><div class="card-head"><div><h3>${L("الحساسية للمسافة", "Sensitivity to distance")}</h3><p class="sub">${L("صافي البائع الشهري مقابل المسافة لكل سيناريو", "Monthly seller net vs distance, per scenario")}</p></div><div class="legend"><span><i style="background:#8A929A"></i>${L("منخفض", "Low")}</span><span><i style="background:#B8742A;height:4px"></i>${L("أساسي/الحالي", "Current")}</span><span><i style="background:#2F7D5B"></i>${L("مرتفع", "High")}</span></div></div><div id="rChart"></div></div>
            <div class="card mt2"><h3>${L("الصيغة", "Formula")}</h3><div class="formula" id="rFormula"></div><p class="xs muted mt1">${L("ثاني أكسيد الكربون: معامل استبدال المادة البكر (تقدير) ناقص انبعاثات الشاحنة 0.09 كغ/طن·كم. النتائج تقديرية لأغراض العرض.", "CO₂: virgin-substitution factor (estimate) minus truck emissions 0.09 kg/t·km. Indicative results for demo.")}</p></div>
          </div>
        </div></div></div>`;
    },
    mount(root, params) {
      const f = $("#cf", root);
      const vals = () => { const v = { material: f.material.value }; CALC_FIELDS.forEach((x) => (v[x[0]] = parseFloat(f[x[0]].value) || 0)); return v; };
      const syncFrom = (name, val) => { if (f[name]) f[name].value = val; if (f[name + "_r"]) f[name + "_r"].value = val; };
      const upd = () => {
        const v = vals(), r = calcCompute(v);
        CALC_FIELDS.forEach((x) => ($(`[data-o="${x[0]}"]`, f).textContent = ""));
        const sign = (n, d) => (n < 0 ? "−" : "") + nf(Math.abs(n), d);
        $("#rMonthly").innerHTML = `<span style="color:${r.monthly >= 0 ? "var(--green)" : "var(--red)"}">${sign(r.monthly)}</span> <small>${L("ر.ع/شهر", "OMR/mo")}</small>`;
        $("#cSticky").innerHTML = `<span>${L("الصافي", "Net")}: <b style="color:${r.monthly >= 0 ? "#8FD3B0" : "#F0A193"}">${sign(r.monthly)}</b> ${L("ر.ع/شهر", "OMR/mo")}</span><span>${L("التعادل", "Break-even")}: <b>${nf(Math.max(0, r.be), 1)}</b> ${L("كم", "km")}</span>`;
        $("#rAnnual").innerHTML = `${sign(r.annual)} <small>${L("ر.ع", "OMR")}</small>`;
        $("#rKpis").innerHTML = [
          ["", L("صافي القيمة لكل طن", "Net value per tonne"), sign(r.perT, 2), L("ر.ع", "OMR")],
          ["pos", L("التوفير من التخلّص/شهر", "Disposal saving/mo"), nf(v.disposal * v.qty), L("ر.ع", "OMR"), L("كلفة مكب لم تُدفع", "dump cost not paid")],
          ["pos", L("وفر المشتري/شهر", "Buyer saving/mo"), sign(r.buyerSave), L("ر.ع", "OMR"), L("مقابل المادة البكر", "vs virgin material")],
          ["cu", L("رسوم السوق/شهر", "Market fees/mo"), nf(r.platform, 1), L("ر.ع", "OMR"), L("الطرفان + اختبارات", "both sides + lab")],
          ["", L("CO₂ متجنَّب/شهر", "CO₂ avoided/mo"), sign(r.co2, 1), L("طن", "t")],
          ["dark", L("مسافة التعادل", "Break-even distance"), r.be > 0 ? nf(r.be, 1) : "0", L("كم", "km"), L("صافي = صفر", "net = 0")]
        ].map((k) => `<div class="kpi ${k[0]}"><div class="l">${k[1]}</div><div class="v">${k[2]}<small>${k[3]}</small></div>${k[4] ? `<div class="d">${k[4]}</div>` : ""}</div>`).join("");
        $("#rKpis").style.gridTemplateColumns = "repeat(auto-fit, minmax(122px, 1fr))";
        const parts = [[L("سعر البيع", "Sale price"), v.price], [L("تخلّص متجنَّب", "Avoided disposal"), v.disposal], [L("النقل", "Transport") + ` (${nf(v.km)}×${v.rate})`, -v.km * v.rate], [L("التحميل", "Loading"), -v.loading], [L("الفرز", "Sorting"), -v.sorting], [L("المعالجة", "Processing"), -v.processing], [L("رسم السوق", "Market fee"), -v.fee], [L("صافي القيمة/طن", "Net value/t"), r.perT]];
        const mx = Math.max(...parts.map((p) => Math.abs(p[1]))) || 1;
        $("#rWaterfall").innerHTML = parts.map((p, i) => `<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><span class="small" style="width:150px;flex-shrink:0">${esc(p[0])}</span><div style="flex:1;height:22px;background:var(--marble);border-radius:6px;overflow:hidden"><div style="height:100%;width:${(Math.abs(p[1]) / mx) * 100}%;background:${i === parts.length - 1 ? (p[1] >= 0 ? "var(--graphite)" : "var(--red)") : p[1] >= 0 ? "var(--green)" : "var(--copper)"};border-radius:6px;transition:width .5s var(--ease)"></div></div><b class="small tnum" style="width:64px;text-align:end">${p[1] >= 0 ? "+" : "−"}${nf(Math.abs(p[1]), 2)}</b></div>`).join("");
        const xMax = Math.max(100, Math.ceil((r.be * 1.4) / 10) * 10, v.km + 10);
        const sc = (D, color, name, width) => ({ name, color, width, pts: Array.from({ length: 21 }, (_, i) => { const km = (xMax * i) / 20; return [km, T.netPerT(Object.assign({}, v, { disposal: D, km })) * v.qty]; }) });
        const DS = A.landfill_or_dump_cost_omr_per_tonne;
        $("#rChart").innerHTML = T.lineChart({ w: innerWidth < 640 ? 400 : 680, h: innerWidth < 640 ? 300 : 280, xMin: 0, xMax, series: [sc(DS.low, "#8A929A", "low", 1.6), sc(DS.high, "#2F7D5B", "high", 1.6), Object.assign(sc(v.disposal, "#B8742A", "cur", 3), { area: true })],
          markers: [{ x: v.km, y: r.monthly, color: "#1E2227", label: L("الحالي ", "Now ") + nf(v.km) + L(" كم", " km") }, { x: r.be, y: 0, color: "#A4473A", label: L("التعادل ", "Break-even ") + nf(r.be, 1) + L(" كم", " km"), row: 1 }],
          xTitle: L("المسافة (كم)", "Distance (km)"), yTitle: L("ر.ع/شهر", "OMR/month"), label: "sensitivity" });
        $("#rFormula").innerHTML =
          `<span class="m">// net value per tonne = sale + avoided disposal − transport (distance × rate + loading) − sorting − processing − fee</span><br>net/t = P + D − (d×r + L) − S − Pr − fee<br>` +
          `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;= <span class="c">${v.price}</span> + <span class="c">${v.disposal}</span> − (<span class="c">${v.km}</span>×<span class="c">${v.rate}</span> + <span class="c">${v.loading}</span>) − <span class="c">${v.sorting}</span> − <span class="c">${v.processing}</span> − <span class="c">${v.fee}</span> = <span class="g">${nf(r.perT, 3)} OMR/t</span><br>` +
          `monthly = net/t × Q = ${nf(r.perT, 3)} × ${nf(v.qty)} = <span class="g">${nf(r.monthly, 2)} OMR</span><br>` +
          
          `annual = monthly × 12 − lab × tests = ${nf(r.monthly * 12, 2)} − ${nf(r.labYear, 2)} = <span class="g">${nf(r.annual, 2)} OMR</span><br>` +
          `break-even d* = (P + D − L − S − Pr − fee − lab×tests/(12Q)) / r = <span class="g">${nf(r.be, 2)} km</span><br>` +
          `buyer saving = (virgin − P) × Q = (${v.virgin} − ${v.price}) × ${nf(v.qty)} = <span class="g">${nf(r.buyerSave, 2)} OMR/mo</span>`;
      };
      CALC_FIELDS.forEach((x) => {
        f[x[0] + "_r"].addEventListener("input", (e) => { f[x[0]].value = e.target.value; upd(); });
        f[x[0]].addEventListener("input", (e) => { f[x[0] + "_r"].value = e.target.value; upd(); });
      });
      const mktPx = (m) => (TDM.mat(m) ? TDM.refPrice(m) : T.midPrice(m));
      const setMat = (m) => { const px = mktPx(m); syncFrom("price", px); syncFrom("fee", TDM.mat(m) ? TDM.feePerT(m) : 0.2); syncFrom("virgin", (TD.matMeta[m] || {}).virgin || 3); };
      f.material.addEventListener("change", () => { setMat(f.material.value); upd(); });
      $$("#scen button").forEach((b) => b.addEventListener("click", () => { $$("#scen button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); syncFrom("disposal", A.landfill_or_dump_cost_omr_per_tonne[b.dataset.v]); upd(); }));
      $("#cReset").addEventListener("click", () => { CALC_FIELDS.forEach((x) => syncFrom(x[0], x[8])); f.material.value = "marble_slurry"; setMat("marble_slurry"); $$("#scen button").forEach((x) => x.classList.toggle("on", x.dataset.v === "base")); upd(); });
      setMat("marble_slurry");
      const deal = (params && params[0] === "deal" && window.TDscn) ? TDscn.dealInputs() : null;
      if (deal) {
        f.material.value = deal.material;
        CALC_FIELDS.forEach((x) => { if (deal[x[0]] != null) syncFrom(x[0], deal[x[0]]); });
        $("#cDeal").innerHTML = `<div class="scn-note mt1">${icon("check")} ${L("القيم محمّلة من صفقة سيناريو العرض — عدّل أي افتراض وشاهد أثره.", "Values loaded from the demo-scenario deal — change any assumption to see its effect.")}</div>`;
      }
      upd();
    }
  };
})();
