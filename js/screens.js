/* Tadweer Sinaei — screens part 1: home, marketplace, passport, matching map, calculator */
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

  /* ================= HOME ================= */
  function flowSVG() {
    const rtl = !T.isEn();
    const W = 520, H = 400, fx = (x) => (rtl ? W - x : x);
    const srcs = [[L("طين قص الرخام", "Marble slurry"), "marble_slurry"], [L("ناعم المحاجر", "Quarry fines"), "quarry_fines"], [L("كسر وكتل الرخام", "Block offcuts"), "marble_block_offcuts"], [L("غبار الكسارات", "Crusher dust"), "crusher_dust_fines"]];
    const prods = [L("طابوق أبيض", "White blocks"), L("مالئ CaCO₃", "CaCO₃ filler"), L("بلاط تيرازو", "Terrazzo"), L("جير زراعي", "Agri-lime")];
    let g = `<defs><radialGradient id="hubg"><stop offset="0" stop-color="#B8742A" stop-opacity=".55"/><stop offset="1" stop-color="#B8742A" stop-opacity="0"/></radialGradient></defs>`;
    const hx = fx(260), hy = 200;
    g += `<circle cx="${hx}" cy="${hy}" r="92" fill="url(#hubg)"><animate attributeName="r" values="80;98;80" dur="4s" repeatCount="indefinite"/></circle>`;
    srcs.forEach((s, i) => {
      const y = 62 + i * 92, x = fx(70);
      const d = `M${fx(128)} ${y} C ${fx(190)} ${y}, ${fx(200)} ${hy}, ${fx(222)} ${hy}`;
      g += `<path id="fs${i}" d="${d}" stroke="rgba(233,199,158,.55)" stroke-width="1.6" fill="none" class="fv-path"/>`;
      g += `<circle r="3.2" fill="#E9C79E"><animateMotion dur="${2.6 + i * 0.35}s" repeatCount="indefinite" begin="${i * 0.4}s"><mpath href="#fs${i}"/></animateMotion></circle>`;
      g += `<g><clipPath id="cp${i}"><rect x="${x - 58}" y="${y - 24}" width="116" height="48" rx="12"/></clipPath><g clip-path="url(#cp${i})">${T.texture(s[1], "hero" + i, 116, 48).replace("<svg", `<svg x="${x - 58}" y="${y - 24}" width="116" height="48"`)}</g><rect x="${x - 58}" y="${y - 24}" width="116" height="48" rx="12" fill="rgba(20,22,26,.45)" stroke="rgba(255,255,255,.18)"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="fv-t">${esc(s[0])}</text></g>`;
    });
    prods.forEach((p, i) => {
      const y = 62 + i * 92, x = fx(450);
      const d = `M${fx(298)} ${hy} C ${fx(320)} ${hy}, ${fx(330)} ${y}, ${fx(392)} ${y}`;
      g += `<path id="fp${i}" d="${d}" stroke="rgba(143,211,176,.55)" stroke-width="1.6" fill="none" class="fv-path"/>`;
      g += `<circle r="3.2" fill="#8FD3B0"><animateMotion dur="${2.4 + i * 0.3}s" repeatCount="indefinite" begin="${0.6 + i * 0.3}s"><mpath href="#fp${i}"/></animateMotion></circle>`;
      g += `<rect x="${x - 58}" y="${y - 22}" width="116" height="44" rx="22" fill="rgba(47,125,91,.22)" stroke="rgba(143,211,176,.45)"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="fv-t">${esc(p)}</text>`;
    });
    g += `<circle cx="${hx}" cy="${hy}" r="40" fill="#1E2227" stroke="#B8742A" stroke-width="2"/><path d="M${hx - 13} ${hy + 7} ${hx} ${hy - 14} ${hx + 13} ${hy + 7}" fill="none" stroke="#F3F0EA" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M${hx - 8} ${hy + 13}h16" stroke="#B8742A" stroke-width="3" stroke-linecap="round"/>`;
    g += `<text x="${hx}" y="${hy + 62}" text-anchor="middle" class="fv-t">${L("جواز · مطابقة · بيان نقل", "Passport · Match · Manifest")}</text>`;
    g += `<text x="${fx(70)}" y="20" text-anchor="middle" class="fv-s">${L("مخلّفات", "Waste")}</text><text x="${fx(450)}" y="20" text-anchor="middle" class="fv-s">${L("منتجات ذات قيمة", "Value products")}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L("تدفق المخلفات إلى المنتجات", "Waste to product flow")}">${g}</svg>`;
  }

  function particles(canvas) {
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return () => {};
    let w, h, raf, ps = [];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const R = T.rng(42);
    function size() { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    for (let i = 0; i < 90; i++) ps.push({ x: R() * w, y: R() * h, r: 0.6 + R() * 2.4, vx: (R() - 0.5) * 0.15, vy: -0.05 - R() * 0.25, a: 0.15 + R() * 0.45, c: R() > 0.8 ? "233,199,158" : "243,240,234", ph: R() * 6.28 });
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      ps.forEach((p) => {
        if (!still) { p.x += p.vx + Math.sin(t / 3000 + p.ph) * 0.12; p.y += p.vy; }
        if (p.y < -5) { p.y = h + 5; p.x = R() * w; }
        if (p.x < -5) p.x = w + 5; if (p.x > w + 5) p.x = -5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = `rgba(${p.c},${p.a})`; ctx.fill();
      });
      if (!still) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }

  S[""] = {
    html() {
      const t = T.totals();
      return `
      <section class="hero">
        <canvas id="heroCanvas" aria-hidden="true"></canvas>
        <div class="hero-in">
          <div>
            <span class="eyebrow">${L("تكافل صناعي · المضيبي، شمال الشرقية", "Industrial symbiosis · Al Mudhaibi, N. Sharqiyah")}</span>
            <h1>${L("مخلّفات محجرك… <em>مادة خام</em> لمصنعٍ آخر.", "Your quarry's waste is <em>another factory's</em> raw material.")}</h1>
            <p class="lead">${L("منصّة B2B تربط مخلّفات المحاجر والمصانع حول المضيبي بالمصانع التي تحتاجها — بجواز جودة لكل دفعة، ومطابقة ذكية بحسب المسافة والسعر، وبيان نقل متوافق مع منظومة بيئة.", "A B2B platform connecting quarry and factory waste around Al Mudhaibi with the factories that need it — a quality passport for every batch, smart matching by distance and price, and a transport manifest aligned with be'ah's system.")}</p>
            <div class="hero-cta">
              <a class="btn btn-primary" href="#/market">${icon("market")} ${L("تصفّح السوق", "Browse marketplace")}</a>
              <a class="btn btn-light" href="#/calc">${icon("calc")} ${L("احسب وفرك", "Calculate savings")}</a>
              <a class="btn btn-light" href="#/match">${icon("match")} ${L("جرّب المطابقة", "Try matching")}</a>
            </div>
            <p class="hero-note">${demoTag()} ${L("الشركات والكميات في العرض افتراضية", "Companies & volumes are fictional")}</p>
          </div>
          <div class="flowviz">${flowSVG()}</div>
        </div>
      </section>
      <section class="stats-band" aria-label="${L("عدادات مباشرة", "Live counters")}">
        <div class="wrap">
          <div class="stat"><b><span data-count="${Math.round(t.diverted)}">${nf(t.diverted)}</span><small>${L("طن/شهر", "t/mo")}</small></b><span>${L("مخلّفات تُحوَّل عن المكبّات", "Waste diverted from dumps")}</span></div>
          <div class="stat"><b><span data-count="${Math.round(t.saved)}">${nf(t.saved)}</span><small>${L("ر.ع/شهر", "OMR/mo")}</small></b><span>${L("وفورات (تخلّص متجنَّب + فرق المادة البكر)", "Saved (avoided disposal + virgin-material gap)")}</span></div>
          <div class="stat"><b><span data-count="${Math.round(t.co2)}">${nf(t.co2)}</span><small>${L("طن CO₂e/شهر", "t CO₂e/mo")}</small></b><span>${L("انبعاثات متجنَّبة (تقدير)", "Emissions avoided (estimate)")}</span></div>
          <div class="stat"><b><span data-count="${Math.round(t.rate * 100)}">${nf(t.rate * 100)}</span><small>%</small></b><span>${L("نسبة المطابقة من إجمالي المخلّفات", "Share of waste matched")}</span></div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("المشكلة بالأرقام", "The problem in numbers")}</span><h2>${L("جبال من الرخام المهدَر… بجوار مصانع تشتري مواد بكراً", "Mountains of wasted marble… next to factories buying virgin material")}</h2><p>${L("المخلّف المعدني في عُمان كبير الحجم، منخفض القيمة للطن، ويُنقل عادةً إلى المكبّ. لكن قيمته تتغيّر جذرياً إذا عُرفت مواصفاته ووُجد مشترٍ قريب.", "Mineral waste in Oman is high-volume and low-value per tonne, usually trucked to dumps. Its value changes once its specs are known and a nearby buyer is found.")}</p></div>
          <div class="problem-grid">
            <div class="pcard big reveal">${T.texture("marble_block_offcuts", "prob", 600, 500)}
              <div><div class="big-n">5–6<small> ${L("ملايين طن", "million t")}</small></div><p class="mt1">${L("تقدير مخلّفات الرخام في عُمان سنوياً — كتل وبودرة وطين قص تتراكم حول المحاجر.", "Estimated marble waste in Oman per year — offcuts, powder and cutting slurry piling up around quarries.")}</p></div>
              <span class="src">${L("المصدر: Oman Observer، مارس 2025", "Source: Oman Observer, Mar 2025")}</span></div>
            <div class="pcard reveal"><div class="n">9 ${L("ملايين م²", "million m²")}</div><p>${L("مساحة المدينة الصناعية بالمضيبي — عند ملتقى الطرق إلى مسقط والداخلية وجنوب الشرقية والدقم.", "Mudhaibi Industrial City — at the crossroads to Muscat, Dakhiliyah, South Sharqiyah and Duqm.")}</p><span class="src">${L("مدائن، فتح طلبات الاستثمار أكتوبر 2024", "Madayn; applications opened Oct 2024")}</span></div>
            <div class="pcard reveal"><div class="n">14 · 15m</div><p>${L("مشروعاً بقيمة 15 مليون ر.ع ونحو 7% إنجاز للبنية الأساسية — مدينة تُبنى الآن ويمكن تخطيط تكافلها من البداية.", "projects worth 15m OMR and ~7% infrastructure completion — a city being built now, whose symbiosis can be planned from day one.")}</p><span class="src">${L("يوليو 2026", "Jul 2026")}</span></div>
            <div class="pcard reveal"><div class="n">${nf(t.waste)} ${L("طن/شهر", "t/mo")}</div><p>${L("مخلّفات 7 منشآت افتراضية في نموذجنا حول المضيبي — " + nf(100 - t.rate * 100) + "% منها لا تجد مشترياً اقتصادياً اليوم.", "Waste from 7 fictional sites in our model — " + nf(100 - t.rate * 100) + "% has no economic buyer today.")}</p><span class="src">${L("بيانات تجريبية افتراضية", "Fictional demo data")}</span></div>
            <div class="pcard reveal"><div class="n">${L("بيان نقل", "Manifest")}</div><p>${L("برنامج مدائن × بيئة: تسجيل المصانع إلكترونياً، وبيان نقل قبل نقل أي مخلّف صناعي، وتفتيش مشترك. منصّتنا تبني على ذلك ولا تتجاوزه.", "Madayn × be'ah: factories register electronically, a manifest is required before moving industrial waste, joint inspections. We build on it, never around it.")}</p><span class="src">${L("مدائن وبيئة", "Madayn & be'ah")}</span></div>
          </div>
        </div>
      </section>

      <section class="section alt">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("كيف تعمل المنصّة", "How it works")}</span><h2>${L("أربع خطوات من الكومة إلى الفاتورة", "Four steps from pile to invoice")}</h2></div>
          <div class="steps">
            ${[["passport", "سجّل المخلّف بجواز", "Register a waste passport", "الكمية، نسبة CaCO₃، الرطوبة، حجم الحبيبات، الموقع — تُحسب درجة جودة A/B/C تلقائياً.", "Quantity, CaCO₃, moisture, particle size, location — an A/B/C grade is computed."],
               ["match", "مطابقة ذكية", "Smart matching", "نرتّب المشترين حسب ملاءمة المادة والمسافة الفعلية والسعر والكمية، ونحسب صافي الفائدة.", "Buyers ranked by material fit, distance, price and volume, with net benefit per match."],
               ["shield", "صفقة وبيان نقل", "Deal & manifest", "عرض سعر، اختبار مختبري عند الحاجة، ثم بيان نقل عبر منظومة بيئة قبل خروج الشاحنة.", "Quote, optional lab test, then a be'ah manifest before the truck leaves."],
               ["leaf", "تتبّع الأثر", "Track impact", "أطنان محوَّلة، ريالات موفَّرة، انبعاثات متجنَّبة — للشركة وللمدينة الصناعية.", "Tonnes diverted, OMR saved, CO₂ avoided — per company and per industrial city."]]
              .map((s, i) => `<div class="step reveal" style="transition-delay:${i * 80}ms"><span class="k">0${i + 1}</span><div class="ic">${icon(s[0])}</div><h3>${L(s[1], s[2])}</h3><p>${L(s[3], s[4])}</p></div>`).join("")}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("لماذا نحن", "Our edge")}</span><h2>${L("متخصّصون في الحجر والتعدين — لا سوق خردة عامّاً", "Specialised in stone & mining — not a generic scrap market")}</h2><p>${L("أعلنت بيئة عن منصة لتداول المخلّفات القابلة للتدوير، وأطلقت الإمارات منصة «تحويل» عام 2025. نحن نكمّل هذه المنظومات بتخصّص عميق:", "be'ah announced a recyclable-waste trading platform, and the UAE launched Tahweel in 2025. We complement them with deep specialisation:")}</p></div>
          <div class="edge">
            <div class="card reveal"><h3>${L("مواصفات المعادن أولاً", "Mineral specs first")}</h3><p class="muted mb0">${L("جواز المخلّف يقيس ما يهمّ مصانع الدهانات والبلوك والأسمنت: CaCO₃، الرطوبة، النعومة.", "The passport measures what paint, block and cement plants care about: CaCO₃, moisture, fineness.")}</p></div>
            <div class="card reveal"><h3>${L("منتجات ذات قيمة مضافة", "Value-added pathways")}</h3><p class="muted mb0">${L("المستشار يقترح منتجات كالطابوق الأبيض ومالئ CaCO₃ والتيرازو مع المعدّات وتقدير الاستثمار.", "The advisor proposes white blocks, CaCO₃ filler, terrazzo — with equipment and CAPEX estimates.")}</p></div>
            <div class="card reveal"><h3>${L("بيانات لتخطيط المدينة الصناعية", "Planning data for industrial cities")}</h3><p class="muted mb0">${L("لوحة تكشف أين يزيد المعروض على الطلب المحلي — وأيّ مصنع يجب جذبه إلى المدينة.", "A dashboard showing where supply exceeds local demand — and which factory to attract.")}</p></div>
          </div>
          <div class="cta-band mt3 reveal">${T.texture("slab_offcuts", "cta", 1200, 300)}
            <div><h2>${L("ابدأ بجواز مخلّف واحد", "Start with one waste passport")}</h2><p>${L("دقيقتان لتسجيل دفعة، ونريك المشترين المحتملين وصافي الفائدة فوراً.", "Two minutes to register a batch — we show likely buyers and net benefit instantly.")}</p></div>
            <div class="row"><a class="btn btn-primary" href="#/passport">${icon("passport")} ${L("أنشئ جوازاً", "Create passport")}</a><a class="btn btn-light" href="#/invest">${L("للمستثمرين", "For investors")}</a></div>
          </div>
        </div>
      </section>`;
    },
    mount(root) {
      const stop = particles($("#heroCanvas", root));
      const band = $(".stats-band", root);
      const run = () => $$("[data-count]", band).forEach((el) => countUp(el, +el.dataset.count));
      if ("IntersectionObserver" in window) { const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) { run(); o.disconnect(); } }); o.observe(band); } else run();
      return stop;
    }
  };

  /* ================= MARKETPLACE ================= */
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

  function listingCard(l) {
    return `<article class="lcard">
      <div class="ph">${T.texture(l.material, l.id, 400, 170)}<div class="badges">${l.passport ? `<span class="badge pp">${icon("passport")} ${L("جواز المخلّف", "Waste passport")} · ${l.grade}</span>` : `<span class="badge">${L("بلا جواز بعد", "No passport yet")}</span>`}${l.user ? `<span class="badge cu">${L("أضفته أنت", "Yours")}</span>` : ""}</div></div>
      <div class="bd">
        <h3>${esc(T.matName(l.material))}</h3>
        <a class="co" href="#/company/${l.site.id}">${esc(T.siteName(l.site))} · ${esc(T.wilName(l.wilayat))}</a>
        <div class="facts"><div><small>${L("الكمية", "Volume")}</small><b>${nf(l.qty)}</b> <small>${L("طن/شهر", "t/mo")}</small></div><div><small>${L("السعر الاسترشادي", "Indicative")}</small><b>${nf(l.price, l.price < 10 ? 1 : 0)}</b> <small>${L("ر.ع/طن", "OMR/t")}</small></div><div><small>CaCO₃</small><b>${l.caco3 ? nf(l.caco3) + "%" : "—"}</b><small>${l.moisture != null && l.moisture !== "" ? L("رطوبة ", "moist. ") + nf(l.moisture) + "%" : "&nbsp;"}</small></div></div>
        <div class="ft"><a class="btn btn-ghost btn-sm" href="#/match/${l.id}">${icon("match")} ${L("المشترون", "Buyers")}</a><button class="btn btn-dark btn-sm" data-quote="${l.id}">${L("اطلب عرض سعر", "Request quote")}</button></div>
      </div></article>`;
  }

  const WILS = ["المضيبي", "سناو", "إبراء", "القابل", "بدية", "سمد الشأن"];
  function listingForm() {
    return `<h3>${L("أضف إعلان مخلّف", "Add a waste listing")}</h3><p class="muted small">${L("يُحفظ في متصفحك فقط (عرض تجريبي).", "Saved in your browser only (demo).")}</p>
      <form id="lf"><div class="field"><label>${L("اسم المنشأة", "Company")}</label><input class="inp" name="company" required value="${L("منشأتي التجريبية", "My demo company")}"></div>
      <div class="frow"><div class="field"><label>${L("المادة", "Material")}</label><select class="inp" name="material">${Object.keys(TD.materials).map((m) => `<option value="${m}">${esc(T.matName(m))}</option>`).join("")}</select></div>
      <div class="field"><label>${L("الولاية", "Wilayat")}</label><select class="inp" name="wilayat">${WILS.map((w) => `<option value="${w}">${esc(T.wilName(w))}</option>`).join("")}</select></div></div>
      <div class="frow"><div class="field"><label>${L("الكمية (طن/شهر)", "Qty (t/month)")}</label><input class="inp" type="number" min="1" name="qty" value="150" required></div>
      <div class="field"><label>${L("السعر (ر.ع/طن)", "Price (OMR/t)")}</label><input class="inp" type="number" step="0.1" min="0" name="price" value="1.5" required></div></div>
      <div class="frow"><div class="field"><label>CaCO₃ %</label><input class="inp" type="number" min="0" max="100" name="caco3" placeholder="—"></div><div class="field"><label>${L("الرطوبة %", "Moisture %")}</label><input class="inp" type="number" min="0" max="100" name="moisture" placeholder="—"></div></div>
      <div class="row mt1"><button class="btn btn-primary" type="submit">${icon("plus")} ${L("نشر الإعلان", "Publish listing")}</button><button class="btn btn-ghost" type="button" data-close>${L("إلغاء", "Cancel")}</button></div></form>`;
  }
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

  function quoteModal(l) {
    modal(`<h3>${L("طلب عرض سعر", "Request a quote")}</h3><p class="muted small">${esc(T.matName(l.material))} — ${esc(T.siteName(l.site))}</p>
      <form id="qf"><div class="field"><label>${L("اسم شركتك", "Your company")}</label><input class="inp" name="buyer" required placeholder="${L("مثال: مصنع البلوك", "e.g. Block factory")}"></div>
      <div class="frow"><div class="field"><label>${L("الكمية المطلوبة (طن/شهر)", "Qty (t/month)")}</label><input class="inp" type="number" min="1" max="${l.qty}" name="qty" value="${Math.min(100, l.qty)}"></div>
      <div class="field"><label>${L("ولاية التسليم", "Delivery wilayat")}</label><select class="inp" name="to">${WILS.map((w) => `<option value="${w}">${esc(T.wilName(w))}</option>`).join("")}</select></div></div>
      <div class="field"><label>${L("ملاحظات (مواصفات، اختبار مختبري…)", "Notes (spec, lab test…)")}</label><textarea class="inp" name="note" rows="2"></textarea></div>
      <p class="xs muted">${icon("shield")} ${L("عند قبول العرض يُصدر بيان نقل عبر منظومة بيئة قبل النقل — المنصّة تجهّز البيانات فقط.", "On acceptance, a be'ah manifest is issued before transport — the platform only prepares the data.")}</p>
      <div class="row"><button class="btn btn-primary" type="submit">${L("إرسال الطلب (تجريبي)", "Send request (demo)")}</button><button class="btn btn-ghost" type="button" data-close>${L("إلغاء", "Cancel")}</button></div></form>`, (card) => {
      $("#qf", card).addEventListener("submit", (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const q = store.get("td_quotes", []);
        q.unshift(Object.assign(f, { listing: l.id, material: l.material, seller: l.site.id, at: new Date().toISOString(), ref: "RFQ-" + (1000 + q.length + 1) }));
        store.set("td_quotes", q);
        closeModal(); toast(L("تم حفظ طلب عرض السعر " + q[0].ref + " (محلياً)", "Quote request " + q[0].ref + " saved (locally)"));
        const c = $("#quoteCount"); if (c) c.textContent = q.length;
      });
    });
  }

  S.market = {
    html() {
      const ls = listings();
      const qs = store.get("td_quotes", []);
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("السوق", "Marketplace")}</span><h1>${L("مخلّفات متاحة للشراء", "Waste available to buy")}</h1><p>${L("كل إعلان مولَّد من بيانات المنشآت. الإعلانات التي تحمل «جواز المخلّف» لها مواصفات مقاسة ودرجة جودة.", "Listings are generated from site data. Listings with a Waste Passport have measured specs and a quality grade.")}</p></div>
          <div class="row">${demoTag()}<button class="btn btn-ghost btn-sm" id="myQuotes">${L("طلباتي", "My requests")} (<span id="quoteCount">${qs.length}</span>)</button><button class="btn btn-primary btn-sm" id="addL">${icon("plus")} ${L("أضف إعلاناً", "Add listing")}</button></div></div>
        <div class="filters">
          <div class="field"><label>${L("بحث", "Search")}</label><input class="inp" id="fq" placeholder="${L("مادة أو شركة…", "Material or company…")}"></div>
          <div class="field"><label>${L("المادة", "Material")}</label><select class="inp" id="fm"><option value="">${L("الكل", "All")}</option>${Object.keys(TD.materials).map((m) => `<option value="${m}">${esc(T.matName(m))}</option>`).join("")}</select></div>
          <div class="field"><label>${L("الولاية", "Wilayat")}</label><select class="inp" id="fw"><option value="">${L("الكل", "All")}</option>${[...new Set(ls.map((l) => l.wilayat))].map((w) => `<option value="${w}">${esc(T.wilName(w))}</option>`).join("")}</select></div>
          <div class="field"><label>${L("أقصى سعر", "Max price")} <span class="v" id="fpv">${L("الكل", "All")}</span></label><input type="range" id="fp" min="1" max="121" value="121"></div>
          <div class="field"><label>${L("أدنى كمية", "Min qty")} <span class="v" id="fqv">0</span></label><input type="range" id="fqt" min="0" max="2000" step="10" value="0"></div>
          <div class="field"><label>${L("ترتيب", "Sort")}</label><select class="inp" id="fs"><option value="qty">${L("الكمية", "Volume")}</option><option value="price">${L("السعر", "Price")}</option><option value="grade">${L("الجودة", "Grade")}</option></select></div>
        </div>
        <p class="small muted" id="fcount"></p>
        <div class="listings" id="lgrid"></div>
      </div></div>`;
    },
    mount(root) {
      const ls = listings();
      const apply = () => {
        const q = $("#fq").value.trim().toLowerCase(), m = $("#fm").value, w = $("#fw").value, p = +$("#fp").value, mq = +$("#fqt").value, s = $("#fs").value;
        $("#fpv").textContent = p > 120 ? L("الكل", "All") : nf(p) + L(" ر.ع", " OMR");
        $("#fqv").textContent = nf(mq);
        let r = ls.filter((l) => (!m || l.material === m) && (!w || l.wilayat === w) && (p > 120 || l.price <= p) && l.qty >= mq &&
          (!q || (T.matName(l.material) + " " + l.site.name_ar + " " + l.site.name_en + " " + TD.materials[l.material].ar).toLowerCase().includes(q)));
        r.sort((a, b) => (s === "price" ? a.price - b.price : s === "grade" ? (a.grade || "Z").localeCompare(b.grade || "Z") : b.qty - a.qty));
        $("#fcount").textContent = L(`${r.length} إعلاناً · ${nf(r.reduce((a, l) => a + l.qty, 0))} طن/شهر`, `${r.length} listings · ${nf(r.reduce((a, l) => a + l.qty, 0))} t/month`);
        $("#lgrid").innerHTML = r.length ? r.map(listingCard).join("") : `<div class="empty">${L("لا نتائج — جرّب توسيع عوامل التصفية.", "No results — try widening the filters.")}</div>`;
      };
      $$(".filters input, .filters select", root).forEach((el) => el.addEventListener("input", apply));
      apply();
      root.addEventListener("click", (e) => {
        const b = e.target.closest("[data-quote]");
        if (b) quoteModal(ls.find((l) => l.id === b.dataset.quote));
      });
      $("#addL").addEventListener("click", () => modal(listingForm(), (card) => {
        $("#lf", card).addEventListener("submit", (e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.target));
          addListing(f); closeModal(); toast(L("تم نشر الإعلان (محلياً)", "Listing published (locally)")); TDA.render();
        });
      }));
      $("#myQuotes").addEventListener("click", () => {
        const qs = store.get("td_quotes", []);
        modal(`<h3>${L("طلبات عروض الأسعار", "Quote requests")}</h3>${qs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L("المرجع", "Ref")}</th><th>${L("المادة", "Material")}</th><th class="n">${L("طن/شهر", "t/mo")}</th><th>${L("الحالة", "Status")}</th></tr></thead><tbody>${qs.map((q) => `<tr><td>${esc(q.ref)}</td><td>${esc(T.matName(q.material))}</td><td class="n">${nf(q.qty)}</td><td><span class="badge cu">${L("بانتظار البائع", "Awaiting seller")}</span></td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">${L("لا توجد طلبات بعد.", "No requests yet.")}</p>`}<div class="row mt2"><button class="btn btn-ghost" data-close>${L("إغلاق", "Close")}</button></div>`);
      });
    }
  };

  /* ================= PASSPORT ================= */
  function passportCard(p) {
    const gr = T.grade(p);
    const adv = T.advise(p).slice(0, 3);
    const id = p.pid || "WP-2026-" + String(T.hash(JSON.stringify([p.company, p.material, p.qty, p.caco3, p.wilayat])) % 100000).padStart(5, "0");
    const isMin = (TD.matMeta[p.material] || {}).cat === "mineral";
    return `<div class="passport" id="ppCard">
      <div class="pp-top">${T.texture(p.material, id, 600, 120)}<div><small>${L("جواز المخلّف · Waste Passport", "Waste Passport · جواز المخلّف")}</small><h3>${esc(T.matName(p.material))}</h3><small>${esc(p.company || "—")} · ${esc(T.wilName(p.wilayat))}</small></div><span class="badge dk" style="background:rgba(255,255,255,.12)">${id}</span></div>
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
      <div class="pp-uses"><b class="small">${L("الاستخدامات المقترحة", "Suggested uses")}</b><ol class="small mt1">${adv.map((a) => `<li>${esc(L(a.pr.ar, a.pr.en))} <span class="muted">— ${a.score}/100</span></li>`).join("") || `<li>${L("لا يوجد اقتراح", "No suggestion")}</li>`}</ol></div>
      <div class="pp-foot"><span>${L("قواعد الدرجة: CaCO₃ (40) + الرطوبة (30) + النعومة (30). A ≥ 80، B ≥ 55.", "Grade rules: CaCO₃ (40) + moisture (30) + fineness (30). A ≥ 80, B ≥ 55.")}</span><span>${L("صادر", "Issued")} ${new Date(p.at || Date.now()).toLocaleDateString("en-GB")} · ${L("تجريبي", "Demo")}</span></div>
    </div>`;
  }

  S.passport = {
    html() {
      const saved = store.get("td_passports", []);
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("جواز المخلّف", "Waste Passport")}</span><h1>${L("هوية جودة لكل دفعة مخلّفات", "A quality ID for every waste batch")}</h1><p>${L("أدخل خصائص الدفعة، وتُحسب درجة الجودة والاستخدامات المقترحة فوراً. اطبع الجواز أو انشره في السوق.", "Enter batch properties; the grade and suggested uses update live. Print it or publish it to the marketplace.")}</p></div><div class="row">${demoTag()}</div></div>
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
            <div class="row"><button class="btn btn-primary" type="submit">${icon("check")} ${L("حفظ الجواز", "Save passport")}</button><button class="btn btn-ghost" type="button" id="ppPrint">${icon("print")} ${L("طباعة", "Print")}</button><button class="btn btn-ghost" type="button" id="ppPublish">${icon("market")} ${L("انشر في السوق", "Publish")}</button></div>
          </form>
          <div><div id="ppPreview"></div>
            <div class="card mt2 no-print"><div class="card-head"><h3>${L("الجوازات المحفوظة", "Saved passports")}</h3><span class="badge">${saved.length}</span></div><div class="pp-list" id="ppList">${saved.length ? saved.map((p, i) => `<button class="pp-mini" data-load="${i}"><span class="grade ${T.grade(p).g}">${T.grade(p).g}</span><span style="flex:1"><b class="small">${esc(T.matName(p.material))}</b><br><span class="xs muted">${esc(p.pid)} · ${nf(p.qty)} ${L("طن/شهر", "t/mo")}</span></span></button>`).join("") : `<p class="muted small mb0">${L("لم تحفظ أي جواز بعد.", "No saved passports yet.")}</p>`}</div></div>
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
        toast(L("تم حفظ الجواز " + p.pid, "Passport " + p.pid + " saved")); TDA.render();
      });
      $("#ppPrint").addEventListener("click", () => window.print());
      $("#ppPublish").addEventListener("click", () => {
        const p = read();
        addListing({ company: p.company, material: p.material, wilayat: p.wilayat, qty: p.qty, price: T.midPrice(p.material), caco3: p.caco3, moisture: p.moisture, particle: p.particle, grade: T.grade(p).g });
        toast(L("نُشر في السوق — افتح السوق لرؤيته", "Published — open the marketplace to see it"));
        setTimeout(() => (location.hash = "#/market"), 700);
      });
      root.addEventListener("click", (e) => {
        const b = e.target.closest("[data-load]"); if (!b) return;
        const p = store.get("td_passports", [])[+b.dataset.load];
        ["company", "material", "wilayat", "qty", "caco3", "moisture", "particle"].forEach((k) => { if (f[k] && p[k] != null) f[k].value = p[k]; });
        upd(); window.scrollTo({ top: 0, behavior: "smooth" });
      });
      upd();
    }
  };

  /* ================= MATCHING MAP ================= */
  const VB = { w: 1000, h: 640 };
  const C0 = { lat: 22.585, lng: 58.125 };
  function rawProj(lat, lng) {
    const x = (lng - C0.lng) * 102.9, y = (lat - C0.lat) * 110.6;
    const r = Math.hypot(x, y); const f = r > 0 ? Math.pow(r, 0.42) / r : 0;
    return [x * f, -y * f];
  }
  const REGION = [[23.08, 57.92], [23.18, 58.35], [23.02, 58.78], [22.82, 59.02], [22.52, 59.06], [22.28, 58.96], [22.22, 58.6], [22.27, 58.2], [22.3, 57.9], [22.55, 57.8], [22.88, 57.83]];
  let PJ = null;
  function proj(lat, lng) {
    if (!PJ) {
      const pts = REGION.map((p) => rawProj(p[0], p[1]));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const pad = 40, padL = 120;
      const k = Math.min((VB.w - pad - padL) / (maxX - minX), (VB.h - 2 * pad) / (maxY - minY));
      PJ = { k, ox: padL + (VB.w - pad - padL - k * (maxX - minX)) / 2 - k * minX, oy: pad + (VB.h - 2 * pad - k * (maxY - minY)) / 2 - k * minY };
    }
    const p = rawProj(lat, lng);
    return [PJ.ox + PJ.k * p[0], PJ.oy + PJ.k * p[1]];
  }
  function smooth(pts, closed) {
    const n = pts.length; let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    const P = (i) => pts[(i + n) % n];
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = closed ? P(i - 1) : pts[Math.max(0, i - 1)], p1 = P(i), p2 = closed ? P(i + 1) : pts[Math.min(n - 1, i + 1)], p3 = closed ? P(i + 2) : pts[Math.min(n - 1, i + 2)];
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + (closed ? "Z" : "");
  }
  const OFFMAP = { "B6": { x: 26, y: 400, label: ["أدم", "Adam"] }, "B7": { x: 26, y: 70, label: ["صحار", "Sohar"] } };
  function layout() {
    const sites = T.allSites();
    const pos = {};
    sites.forEach((s) => { if (OFFMAP[s.id]) pos[s.id] = { x: OFFMAP[s.id].x + 46, y: OFFMAP[s.id].y, off: true }; else { const p = proj(s.lat, s.lng); pos[s.id] = { x: p[0], y: p[1] }; } });
    const ids = Object.keys(pos).filter((k) => !pos[k].off), MIN = 36;
    for (let it = 0; it < 120; it++) {
      let moved = false;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = pos[ids[i]], b = pos[ids[j]]; let dx = b.x - a.x, dy = b.y - a.y; let d = Math.hypot(dx, dy);
        if (d < MIN) { if (d < 0.01) { dx = 1; dy = 0.3; d = 1; } const push = (MIN - d) / 2; a.x -= (dx / d) * push; a.y -= (dy / d) * push; b.x += (dx / d) * push; b.y += (dy / d) * push; moved = true; }
      }
      if (!moved) break;
    }
    return pos;
  }
  function mapSVG(selSrc, top) {
    const pos = layout();
    const sites = T.allSites();
    let g = `<rect width="${VB.w}" height="${VB.h}" fill="#EFEBE3"/>`;
    for (let i = 0; i < 26; i++) g += `<line x1="${i * 40}" y1="0" x2="${i * 40}" y2="${VB.h}" stroke="#E6E0D5" stroke-width="1"/>`;
    for (let i = 0; i < 17; i++) g += `<line x1="0" y1="${i * 40}" x2="${VB.w}" y2="${i * 40}" stroke="#E6E0D5" stroke-width="1"/>`;
    g += `<path class="region" d="${smooth(REGION.map((p) => proj(p[0], p[1])), true)}"/>`;
    const line = (pts, cls) => `<path class="${cls}" d="${smooth(pts.map((p) => proj(p[0], p[1])), false)}"/>`;
    g += line([[23.0, 58.22], [22.8, 58.18], [22.62, 58.14], [22.45, 58.12], [22.3, 58.17]], "wadi");
    g += line([[22.92, 58.62], [22.7, 58.6], [22.48, 58.68], [22.3, 58.86]], "wadi");
    g += line([[22.585, 58.125], [22.53, 58.06], [22.5, 58.03], [22.42, 57.95]], "road");
    g += line([[22.585, 58.125], [22.7, 58.14], [22.8, 58.15], [23.05, 58.12]], "road");
    g += line([[22.585, 58.125], [22.63, 58.3], [22.7, 58.52], [22.62, 58.69], [22.45, 58.8], [22.35, 58.95]], "road");
    g += line([[22.585, 58.125], [22.56, 57.97], [22.55, 57.83]], "road");
    TD.wilayatLabels.forEach((w) => { const p = proj(w.lat, w.lng); g += `<text class="wl${w.big ? " big" : ""}" x="${p[0] + (w.dx || 0)}" y="${p[1] + (w.dy != null ? w.dy : 30)}" text-anchor="middle">${esc(L(w.ar, w.en))}</text>`; });
    // industrial city ring
    const ic = ["B3", "B8"].map((k) => pos[k]).filter(Boolean);
    if (ic.length) { const cx = ic.reduce((a, p) => a + p.x, 0) / ic.length, cy = ic.reduce((a, p) => a + p.y, 0) / ic.length; g += `<circle class="ind" cx="${cx}" cy="${cy}" r="44"/><text class="indl" x="${cx + 40}" y="${cy - 52}" text-anchor="middle">${L("المدينة الصناعية بالمضيبي", "Mudhaibi Industrial City")}</text>`; }
    // off-map arrows
    Object.entries(OFFMAP).forEach(([id, o]) => {
      const s = T.site(id); const d = selSrc ? T.roadKm(selSrc, s) : T.roadKm(C0, s);
      g += `<g><path d="M${o.x + 16} ${o.y}h-14m6-6-6 6 6 6" stroke="#4A5560" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text class="off" x="${o.x + 22}" y="${o.y - 18}">${esc(L(o.label[0], o.label[1]))} · ~${nf(d)} ${L("كم", "km")}</text></g>`;
    });
    // flows
    const topIds = (top || []).map((c) => c.buyer.id);
    if (selSrc && top) top.forEach((c, i) => {
      const a = pos[selSrc.id], b = pos[c.buyer.id]; if (!a || !b) return;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const bend = Math.min(90, len * 0.25) * (i % 2 ? -1 : 1);
      const d = `M${a.x} ${a.y} Q${mx - (dy / len) * bend} ${my + (dx / len) * bend} ${b.x} ${b.y}`;
      const col = c.net >= 0 ? "#2F7D5B" : "#A4473A", w = 3 + Math.sqrt(c.qty) / 4;
      g += `<path class="flowbg" d="${d}" stroke="${col}" stroke-width="${w + 6}"/><path class="flow" d="${d}" stroke="${col}" stroke-width="${Math.max(3, w * 0.6)}" style="animation-duration:${1.4 - i * 0.2}s"/>`;
    });
    // markers
    sites.forEach((s) => {
      const p = pos[s.id]; if (!p) return;
      const isSrc = s.role === "source", isSel = selSrc && s.id === selSrc.id, rank = topIds.indexOf(s.id);
      const dim = selSrc && !isSel && rank < 0;
      const fill = isSrc ? (s.user ? "#2F6F8F" : "#B8742A") : rank >= 0 ? "#2F7D5B" : "#1E2227";
      g += `<g class="mk${dim ? " dim" : ""}${isSel ? " sel" : ""}" data-site="${s.id}" tabindex="0" role="button" aria-label="${esc(T.siteName(s))}"><circle class="o" cx="${p.x}" cy="${p.y}" r="${isSel ? 19 : 15}" fill="${fill}" stroke="#fff" stroke-width="2.5"/><text x="${p.x}" y="${p.y + 0.5}" text-anchor="middle" dominant-baseline="middle">${rank >= 0 ? rank + 1 : s.id.length > 3 ? "U" : s.id}</text></g>`;
    });
    return `<svg viewBox="0 0 ${VB.w} ${VB.h}" id="mapsvg" role="img" aria-label="${L("خريطة مبسّطة لشمال الشرقية", "Stylised map of North Al Sharqiyah")}">${g}</svg>`;
  }

  S.match = {
    html(params) {
      const opts = T.sources().flatMap((s) => s.wastes.map((w, i) => ({ v: s.id + "-" + i, s, w })));
      const sel = params[0] && opts.find((o) => o.v === params[0]) ? params[0] : "S2-0";
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("المطابقة الذكية", "Smart matching")}</span><h1>${L("أقرب مشترٍ مناسب… وصافي الفائدة", "The right nearby buyer — and the net benefit")}</h1><p>${L("اختر مخلّفاً. نرتّب أفضل 3 مشترين بحسب ملاءمة المادة (40%) والمسافة (25%) وصافي السعر (20%) والكمية (15%).", "Pick a waste. We rank the top 3 buyers by material fit (40%), distance (25%), net price (20%) and volume (15%).")}</p></div><div class="row">${demoTag()}</div></div>
        <div class="split-r">
          <div><div class="mapbox" id="mapbox"></div><div class="kpis mt2" id="matchKpis"></div>
            <p class="xs muted mt1">${L("خريطة مُبسَّطة غير مرسومة بمقياس: إسقاط «عين السمكة» يُكبّر محيط المضيبي لتمييز المواقع المتقاربة. المسافات محسوبة بصيغة هافرساين × 1.3 كمعامل طرق.", "Stylised, not to scale: a fisheye projection enlarges the Mudhaibi cluster. Distances use haversine × 1.3 road factor.")}</p></div>
          <div class="sticky">
            <div class="card">
              <div class="field"><label>${L("المخلّف المصدر", "Source waste")}</label><select class="inp" id="srcSel">${opts.map((o) => `<option value="${o.v}" ${o.v === sel ? "selected" : ""}>${esc(T.siteName(o.s))} — ${esc(T.matName(o.w.material))} (${nf(o.w.tonnes_month)} ${L("ط", "t")})</option>`).join("")}</select></div>
              <div class="row between"><span class="small muted">${L("كلفة التخلّص المتجنَّبة", "Avoided disposal cost")}</span><div class="seg" id="dispSeg"><button data-v="low">2</button><button data-v="base" class="on">3</button><button data-v="high">5</button></div></div>
            </div>
            <div id="matches" class="mt2"></div>
          </div>
        </div></div></div>`;
    },
    mount(root) {
      let disp = A.landfill_or_dump_cost_omr_per_tonne.base;
      const tip = document.createElement("div"); tip.className = "map-tip";
      const draw = () => {
        const [sid, wi] = $("#srcSel").value.split("-");
        const src = T.site(sid), w = src.wastes[+wi];
        const cands = T.candidates(src, w, { disposal: disp });
        const top = cands.slice(0, 3);
        $("#mapbox").innerHTML = `<div class="mapscroll">${mapSVG(src, top)}</div>` + `<div class="map-legend"><span><i style="background:#B8742A"></i>${L("مصدر مخلّف", "Waste source")}</span><span><i style="background:#1E2227"></i>${L("مشترٍ", "Buyer")}</span><span><i style="background:#2F7D5B"></i>${L("أفضل 3 مطابقات", "Top-3 match")}</span><span><i style="background:#2F6F8F"></i>${L("إعلان مضاف", "Added listing")}</span></div>`;
        $("#mapbox").appendChild(tip);
        const be = (disp + T.midPrice(w.material) - A.loading_omr_per_tonne) / A.transport_omr_per_tonne_km;
        $("#matches").innerHTML = top.length ? top.map((c, i) => `<div class="match" style="animation-delay:${i * 90}ms">
          <div class="row between"><div class="row" style="flex-wrap:nowrap"><span class="rank" style="background:${c.net >= 0 ? "#2F7D5B" : "#A4473A"}">${i + 1}</span><div><b>${esc(T.siteName(c.buyer))}</b><div class="xs muted">${esc(T.wilName(c.buyer.wilayat))} · ${nf(c.km)} ${L("كم", "km")} · ${esc(T.matName(c.need.material))}</div></div></div><div class="sc">${c.score}<span class="xs muted">/100</span></div></div>
          <div class="parts">${[["fit", L("الملاءمة", "Fit")], ["distS", L("المسافة", "Distance")], ["priceS", L("السعر", "Price")], ["qtyS", L("الكمية", "Volume")]].map((p) => `<div>${p[1]}<div class="scorebar"><i style="width:${Math.round(c.parts[p[0]] * 100)}%"></i></div></div>`).join("")}</div>
          <div class="row between small"><span>${nf(c.qty)} ${L("طن/شهر بسعر", "t/mo at")} ${nf(c.price, 2)} ${L("ر.ع/طن", "OMR/t")}</span><span>${L("صافي البائع", "Seller net")}: <span class="net ${c.net >= 0 ? "pos" : "neg"}">${c.net >= 0 ? "+" : "−"}${omr(Math.abs(c.net))}/${L("شهر", "mo")}</span></span></div>
          ${c.notes.length ? `<div class="xs muted mt1">${c.notes.map(esc).join(" · ")}</div>` : ""}
          ${c.net < 0 ? `<div class="xs mt1" style="color:var(--red)">${L("المسافة تتجاوز نقطة التعادل — فرصة لجذب مشترٍ أقرب داخل المدينة الصناعية.", "Beyond break-even distance — an opportunity to attract a closer buyer into the industrial city.")}</div>` : ""}
        </div>`).join("") + `<p class="xs muted">${L("صافي البائع/طن = التخلّص المتجنَّب + السعر − المسافة×0.08 − التحميل 0.4 − عمولة 6%. سعر الصفقة = 80% من أقصى سعر للمشتري.", "Seller net/t = avoided disposal + price − km×0.08 − loading 0.4 − 6% commission. Deal price = 80% of buyer max.")}</p>`
          : `<div class="empty">${L("لا يوجد مشترٍ مناسب في البيانات الحالية — راجع فرص الاستثمار في لوحة المدينة.", "No matching buyer in current data — see investment opportunities on the city dashboard.")}<br><a class="btn btn-ghost btn-sm mt1" href="#/city">${L("لوحة المدينة", "City dashboard")}</a></div>`;
        const best = top[0];
        const kk = (cls, l, v, u, d) => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}<small>${u}</small></div>${d ? `<div class="d">${d}</div>` : ""}</div>`;
        $("#matchKpis").innerHTML = kk("dark", L("المعروض", "Supply"), nf(w.tonnes_month), L(" طن/شهر", " t/mo"), esc(T.matName(w.material))) +
          kk(best && best.net >= 0 ? "pos" : "neg", L("صافي أفضل مطابقة", "Best match net"), best ? nf(best.net) : "—", L(" ر.ع/شهر", " OMR/mo"), best ? esc(T.siteName(best.buyer)) : "") +
          kk("cu", L("مسافة التعادل", "Break-even distance"), nf(Math.max(0, be)), L(" كم", " km"), L("بسعر استرشادي ", "at indicative price ") + nf(T.midPrice(w.material), 2)) +
          kk("", L("CO₂ متجنَّب (أفضل 3)", "CO₂ avoided (top 3)"), nf(top.filter((c) => c.net >= 0).reduce((a, c) => a + c.qty * ((TD.matMeta[w.material] || {}).co2 || 30) - c.qty * c.km * A.co2_kg_per_tonne_km_truck, 0) / 1000, 1), L(" طن/شهر", " t/mo"), L("تقدير", "estimate"));
        const ms = $(".mapscroll"); if (ms && ms.scrollWidth > ms.clientWidth) { const p = $("#mapsvg .mk.sel circle"); const fx = p ? +p.getAttribute("cx") / 1000 : 0.5; ms.scrollLeft = Math.max(0, fx * ms.scrollWidth - ms.clientWidth / 2); }
        $$("#mapsvg .mk").forEach((m) => {
          const s = T.site(m.dataset.site);
          m.addEventListener("mouseenter", () => { tip.innerHTML = `<b>${esc(T.siteName(s))}</b> · ${esc(T.wilName(s.wilayat))}`; tip.style.opacity = 1; });
          m.addEventListener("mousemove", (e) => { const r = $("#mapbox").getBoundingClientRect(); tip.style.left = e.clientX - r.left + "px"; tip.style.top = e.clientY - r.top + "px"; });
          m.addEventListener("mouseleave", () => (tip.style.opacity = 0));
          const pick = () => { if (s.role === "source") { $("#srcSel").value = s.id + "-0"; draw(); history.replaceState(null, "", "#/match/" + s.id + "-0"); } else location.hash = "#/company/" + s.id; };
          m.addEventListener("click", pick);
          m.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(); });
        });
      };
      $("#srcSel").addEventListener("change", () => { history.replaceState(null, "", "#/match/" + $("#srcSel").value); draw(); });
      $$("#dispSeg button").forEach((b) => b.addEventListener("click", () => { $$("#dispSeg button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); disp = A.landfill_or_dump_cost_omr_per_tonne[b.dataset.v]; draw(); }));
      draw();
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
    ["lab", "الاختبار المختبري", "Lab test", "ر.ع/اختبار", "OMR/test", 0, 200, 5, 45],
    ["tests", "عدد الاختبارات سنوياً", "Lab tests per year", "اختبار", "tests", 0, 12, 1, 1],
    ["commission", "عمولة المنصّة", "Platform commission", "%", "%", 0, 15, 0.5, 6],
    ["virgin", "سعر المادة البكر للمشتري", "Buyer's virgin-material price", "ر.ع/طن", "OMR/t", 0, 40, 0.5, 3]
  ];
  function calcCompute(v) {
    const c = v.commission / 100;
    const perT = T.netPerT(v);
    const monthly = perT * v.qty;
    const labYear = v.lab * v.tests;
    const annual = monthly * 12 - labYear;
    const buyerSave = (v.virgin - v.price) * v.qty;
    const platform = c * v.price * v.qty + labYear / 12;
    const co2f = (TD.matMeta[v.material] || {}).co2 || 35;
    const co2 = (v.qty * co2f - v.qty * v.km * A.co2_kg_per_tonne_km_truck) / 1000;
    const be = (v.disposal + v.price - v.loading - c * v.price - labYear / (12 * Math.max(1, v.qty))) / v.rate;
    return { perT, monthly, annual, buyerSave, platform, co2, be, labYear, c };
  }
  window.TDcalc = calcCompute;

  S.calc = {
    html() {
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("حاسبة الوفورات", "Savings calculator")}</span><h1>${L("هل تستحق الصفقة الرحلة؟", "Is the deal worth the trip?")}</h1><p>${L("كل الأرقام تُحسب أمامك بصيغة شفافة. المثال الافتراضي: 200 طن/شهر من طين قص الرخام إلى مصنع بلوك على بعد 25 كم.", "Every number is computed in the open. Default: 200 t/month of marble slurry to a block plant 25 km away.")}</p></div>
          <div class="row"><span class="small muted">${L("سيناريو كلفة التخلّص", "Disposal scenario")}</span><div class="seg" id="scen"><button data-v="low">${L("منخفض 2", "Low 2")}</button><button data-v="base" class="on">${L("أساسي 3", "Base 3")}</button><button data-v="high">${L("مرتفع 5", "High 5")}</button></div></div></div>
        <div class="split">
          <form class="card" id="cf">
            <div class="calc-sticky" id="cSticky"></div>
            <div class="field"><label>${L("المادة", "Material")}</label><select class="inp" name="material">${Object.keys(TD.materials).map((m) => `<option value="${m}" ${m === "marble_slurry" ? "selected" : ""}>${esc(T.matName(m))}</option>`).join("")}</select></div>
            ${CALC_FIELDS.map((f) => `<div class="field"><label>${L(f[1], f[2])} <span class="v" data-o="${f[0]}"></span></label><div class="row" style="flex-wrap:nowrap"><input type="range" name="${f[0]}_r" min="${f[5]}" max="${f[6]}" step="${f[7]}" value="${f[8]}" style="flex:1" aria-label="${L(f[1], f[2])}"><div class="inp-wrap" style="width:128px"><input class="inp" type="number" name="${f[0]}" min="${f[5]}" step="${f[7]}" value="${f[8]}"><span class="unit">${L(f[3], f[4])}</span></div></div></div>`).join("")}
            <button class="btn btn-ghost btn-sm" type="button" id="cReset">${icon("reset")} ${L("المثال الافتراضي", "Default example")}</button>
          </form>
          <div>
            <div class="card"><div class="row between"><div><div class="small muted">${L("صافي فائدة البائع الشهرية", "Seller net benefit / month")}</div><div class="res-big" id="rMonthly"></div></div><div style="text-align:end"><div class="small muted">${L("سنوياً (بعد الاختبارات)", "Annual (after lab tests)")}</div><div class="res-big" style="font-size:28px" id="rAnnual"></div></div></div>
              <div class="kpis mt2" id="rKpis"></div></div>
            <div class="card mt2"><div class="card-head"><div><h3>${L("تفكيك الطن الواحد", "Per-tonne breakdown")}</h3><p class="sub">${L("ر.ع لكل طن", "OMR per tonne")}</p></div></div><div id="rWaterfall"></div></div>
            <div class="card mt2"><div class="card-head"><div><h3>${L("الحساسية للمسافة", "Sensitivity to distance")}</h3><p class="sub">${L("صافي البائع الشهري مقابل المسافة لكل سيناريو", "Monthly seller net vs distance, per scenario")}</p></div><div class="legend"><span><i style="background:#8A929A"></i>${L("منخفض", "Low")}</span><span><i style="background:#B8742A;height:4px"></i>${L("أساسي/الحالي", "Current")}</span><span><i style="background:#2F7D5B"></i>${L("مرتفع", "High")}</span></div></div><div id="rChart"></div></div>
            <div class="card mt2"><h3>${L("الصيغة", "Formula")}</h3><div class="formula" id="rFormula"></div><p class="xs muted mt1">${L("ثاني أكسيد الكربون: معامل استبدال المادة البكر (تقدير) ناقص انبعاثات الشاحنة 0.09 كغ/طن·كم. النتائج تقديرية لأغراض العرض.", "CO₂: virgin-substitution factor (estimate) minus truck emissions 0.09 kg/t·km. Indicative results for demo.")}</p></div>
          </div>
        </div></div></div>`;
    },
    mount(root) {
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
          ["", L("صافي لكل طن", "Net per tonne"), sign(r.perT, 2), L("ر.ع", "OMR")],
          ["pos", L("وفر المشتري/شهر", "Buyer saving/mo"), sign(r.buyerSave), L("ر.ع", "OMR"), L("مقابل المادة البكر", "vs virgin material")],
          ["cu", L("إيراد المنصّة/شهر", "Platform revenue/mo"), nf(r.platform, 1), L("ر.ع", "OMR"), L("عمولة + اختبارات", "commission + lab")],
          ["", L("CO₂ متجنَّب/شهر", "CO₂ avoided/mo"), sign(r.co2, 1), L("طن", "t")],
          ["dark", L("مسافة التعادل", "Break-even distance"), r.be > 0 ? nf(r.be, 1) : "0", L("كم", "km"), L("صافي = صفر", "net = 0")]
        ].map((k) => `<div class="kpi ${k[0]}"><div class="l">${k[1]}</div><div class="v">${k[2]}<small>${k[3]}</small></div>${k[4] ? `<div class="d">${k[4]}</div>` : ""}</div>`).join("");
        $("#rKpis").style.gridTemplateColumns = "repeat(auto-fit, minmax(122px, 1fr))";
        const parts = [[L("تخلّص متجنَّب", "Avoided disposal"), v.disposal], [L("سعر البيع", "Sale price"), v.price], [L("النقل", "Transport") + ` (${nf(v.km)}×${v.rate})`, -v.km * v.rate], [L("التحميل", "Loading"), -v.loading], [L("العمولة", "Commission") + ` ${nf(v.commission, 1)}%`, -r.c * v.price], [L("الصافي/طن", "Net/t"), r.perT]];
        const mx = Math.max(...parts.map((p) => Math.abs(p[1]))) || 1;
        $("#rWaterfall").innerHTML = parts.map((p, i) => `<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><span class="small" style="width:150px;flex-shrink:0">${esc(p[0])}</span><div style="flex:1;height:22px;background:var(--marble);border-radius:6px;overflow:hidden"><div style="height:100%;width:${(Math.abs(p[1]) / mx) * 100}%;background:${i === parts.length - 1 ? (p[1] >= 0 ? "var(--graphite)" : "var(--red)") : p[1] >= 0 ? "var(--green)" : "var(--copper)"};border-radius:6px;transition:width .5s var(--ease)"></div></div><b class="small tnum" style="width:64px;text-align:end">${p[1] >= 0 ? "+" : "−"}${nf(Math.abs(p[1]), 2)}</b></div>`).join("");
        const xMax = Math.max(100, Math.ceil((r.be * 1.4) / 10) * 10, v.km + 10);
        const sc = (D, color, name, width) => ({ name, color, width, pts: Array.from({ length: 21 }, (_, i) => { const km = (xMax * i) / 20; return [km, T.netPerT(Object.assign({}, v, { disposal: D, km })) * v.qty]; }) });
        const DS = A.landfill_or_dump_cost_omr_per_tonne;
        $("#rChart").innerHTML = T.lineChart({ w: innerWidth < 640 ? 400 : 680, h: innerWidth < 640 ? 300 : 280, xMin: 0, xMax, series: [sc(DS.low, "#8A929A", "low", 1.6), sc(DS.high, "#2F7D5B", "high", 1.6), Object.assign(sc(v.disposal, "#B8742A", "cur", 3), { area: true })],
          markers: [{ x: v.km, y: r.monthly, color: "#1E2227", label: L("الحالي ", "Now ") + nf(v.km) + L(" كم", " km") }, { x: r.be, y: 0, color: "#A4473A", label: L("التعادل ", "Break-even ") + nf(r.be, 1) + L(" كم", " km"), row: 1 }],
          xTitle: L("المسافة (كم)", "Distance (km)"), yTitle: L("ر.ع/شهر", "OMR/month"), label: "sensitivity" });
        $("#rFormula").innerHTML =
          `<span class="m">// seller net per tonne</span><br>net/t = D + P − d×r − L − c×P<br>` +
          `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;= <span class="c">${v.disposal}</span> + <span class="c">${v.price}</span> − <span class="c">${v.km}</span>×<span class="c">${v.rate}</span> − <span class="c">${v.loading}</span> − <span class="c">${nf(r.c, 3)}</span>×<span class="c">${v.price}</span> = <span class="g">${nf(r.perT, 3)} OMR/t</span><br>` +
          `monthly = net/t × Q = ${nf(r.perT, 3)} × ${nf(v.qty)} = <span class="g">${nf(r.monthly, 2)} OMR</span><br>` +
          `<span class="m">// = (D + P − d×r − L) × Q − c×P×Q = ${nf((v.disposal + v.price - v.km * v.rate - v.loading) * v.qty, 2)} − ${nf(r.c * v.price * v.qty, 2)}</span><br>` +
          `annual = monthly × 12 − lab × tests = ${nf(r.monthly * 12, 2)} − ${nf(r.labYear, 2)} = <span class="g">${nf(r.annual, 2)} OMR</span><br>` +
          `break-even d* = (D + P − L − c×P − lab×tests/(12Q)) / r = <span class="g">${nf(r.be, 2)} km</span><br>` +
          `buyer saving = (virgin − P) × Q = (${v.virgin} − ${v.price}) × ${nf(v.qty)} = <span class="g">${nf(r.buyerSave, 2)} OMR/mo</span>`;
      };
      CALC_FIELDS.forEach((x) => {
        f[x[0] + "_r"].addEventListener("input", (e) => { f[x[0]].value = e.target.value; upd(); });
        f[x[0]].addEventListener("input", (e) => { f[x[0] + "_r"].value = e.target.value; upd(); });
      });
      f.material.addEventListener("change", () => { const m = f.material.value; syncFrom("price", T.midPrice(m)); syncFrom("virgin", (TD.matMeta[m] || {}).virgin || 3); upd(); });
      $$("#scen button").forEach((b) => b.addEventListener("click", () => { $$("#scen button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); syncFrom("disposal", A.landfill_or_dump_cost_omr_per_tonne[b.dataset.v]); upd(); }));
      $("#cReset").addEventListener("click", () => { CALC_FIELDS.forEach((x) => syncFrom(x[0], x[8])); f.material.value = "marble_slurry"; $$("#scen button").forEach((x) => x.classList.toggle("on", x.dataset.v === "base")); upd(); });
      upd();
    }
  };
})();
