/* Tadweer Exchange — screens part 1: home, quality certificate, supply & demand map, net-back calculator */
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

  /* ================= HOME (exchange) ================= */
  S[""] = {
    html() {
      const U = window.TDXUI, X = window.TDX, ses = X.session();
      const qs = X.INSTR.map((i) => ({ i, q: X.quote(i.sym) }));
      const vol = qs.reduce((a, x) => a + x.q.t, 0), val = qs.reduce((a, x) => a + x.q.value, 0);
      const real = X.REAL && Array.isArray(X.REAL.items) ? X.REAL.items : [];
      const feat = X.REAL && X.REAL.featured ? X.REAL.featured.map((id) => real.find((x) => x.id === id)).filter(Boolean) : real.slice(0, 9);
      const realBandsN = X.INSTR.filter((i) => X.band(i.sym).real).length;
      const rows = ["MRB-FIN", "CRD-DST", "LMS-FIN", "MRB-SLR", "STL-SCR", "MRB-BLK"].map((s) => { const q = X.quote(s); return `<a class="hb-row" href="#/sym/${s}"><span class="s"><b dir="ltr">${s}</b><span>${esc(U.iname(s))}</span></span><span class="p">${U.num(U.pf(q.last))}</span><span class="pct ${U.dirCls(q.chg)}">${U.sgn(q.pct, 2, "%")}</span>${U.spark(q.spark, 64, 22)}</a>`; }).join("");
      const vsRow = (t) => `<li>${icon("check")}<span>${t}</span></li>`;
      return `
      <section class="hero">
        <canvas id="heroCanvas" aria-hidden="true"></canvas>
        <div class="hero-in">
          <div>
            <span class="eyebrow">${L("بورصة للمواد الثانوية · المضيبي، شمال الشرقية", "By-products exchange · Al Mudhaibi, N. Sharqiyah")}</span>
            <h1>${L("مخلّفات المحاجر والمصانع… <em>سلعة</em> بسعرٍ معلن.", "Quarry and factory by-products, traded as a <em>commodity</em> with a public price.")}</h1>
            <p class="lead">${L("بورصة تدوير صناعي سوقٌ منظّم: لكل مادة رمز وعقد قياسي ودرجة جودة، ودفتر أوامر بأولوية السعر والوقت، ومقاصة عبر حساب ضمان، وبيان نقل من بيئة قبل خروج أي شحنة. الشركة لا تبحث عن مشترٍ — بل تضع أمراً.", "Tadweer is an organised market: every material has a symbol, a standard contract and a quality grade; a price-time order book; escrow-based clearing; and a be'ah manifest before any load leaves. A company doesn't hunt for a buyer — it places an order.")}</p>
            <div class="hero-cta">
              <a class="btn btn-primary" href="#/board">${icon("board")} ${L("شاشة التداول", "Trading board")}</a>
              <a class="btn btn-light" href="#/trade">${icon("order")} ${L("أدخل أمراً", "Place an order")}</a>
              <a class="btn btn-light" href="#/rules">${icon("book")} ${L("قواعد البورصة", "Rulebook")}</a>
            </div>
            <p class="hero-note">${U.sim()} ${L("الأسعار والصفقات محاكاة", "prices & trades simulated")} ${realBandsN || real.length ? `· ${U.realTag()} ${L("أرقام القطاع ونطاقات الأسعار المرجعية من مصادر منشورة", "sector figures & reference bands from published sources")}` : ""}</p>
          </div>
          <div class="hero-board"><div class="row between" style="margin-bottom:10px">${U.statusPill(ses)}<span class="xs" style="color:rgba(243,240,234,.55)">${L("مسقط", "Muscat")} ${U.num(X.hhmm())}</span></div>
            <div id="heroIx"></div>
            <div class="hb-rows">${rows}</div>
            <div class="hb-foot"><span>${U.sessionLine(ses)}</span><a class="btn btn-light btn-xs" href="#/board">${L("كل الرموز", "All symbols")}</a></div>
          </div>
        </div>
      </section>
      <section class="stats-band" aria-label="${L("مؤشرات الجلسة", "Session figures")}">
        <div class="wrap">
          <div class="stat"><b><span data-count="${Math.round(vol)}">${nf(vol)}</span><small>${L("طن", "t")}</small></b><span>${L("حجم الجلسة", "Session volume")} · ${L("محاكاة", "sim.")}</span></div>
          <div class="stat"><b><span data-count="${Math.round(val)}">${nf(val)}</span><small>${L("ر.ع", "OMR")}</small></b><span>${L("قيمة التداول", "Traded value")} · ${L("محاكاة", "sim.")}</span></div>
          <div class="stat"><b><span data-count="${X.INSTR.length}">${X.INSTR.length}</span><small>${L("رموز", "symbols")}</small></b><span>${L("مواد مدرجة بعقود قياسية", "Materials listed with standard contracts")}</span></div>
          <div class="stat"><b><span>${nf(X.indexSeries().now, 1)}</span><small>TIX</small></b><span>${L("مؤشر تدوير للمواد الثانوية", "Tadweer By-products Index")}</span></div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("لماذا بورصة؟", "Why an exchange?")}</span><h2>${L("المنصّة تعرض إعلانات… البورصة تُنجز صفقات", "A platform shows listings… an exchange closes deals")}</h2><p>${L("الشركات تتعامل بسهولة مع ما هو موحّد: عقد معروف، وسعر معلن، وقواعد مكتوبة، وطرف ثالث يضمن الدفع والتسليم.", "Companies deal easily with what is standardised: a known contract, a public price, written rules, and a third party securing payment and delivery.")}</p></div>
          <div class="why-grid">
            <div class="vs reveal"><b class="small muted">${L("منصّة إعلانات", "Listings platform")}</b><h3 class="mt1">${L("تفاوض من الصفر في كل مرة", "Negotiate from scratch every time")}</h3><ul>${[L("سعر غير معروف حتى تسأل", "No price until you ask"), L("مواصفات تختلف من بائع لآخر", "Specs differ by seller"), L("الثقة شخصية والدفع على المسؤولية", "Trust is personal, payment at your risk"), L("لا تاريخ أسعار ولا مؤشر", "No price history, no index")].map((t) => `<li>${icon("more")}<span>${t}</span></li>`).join("")}</ul></div>
            <div class="vs ex reveal"><b class="small muted">${L("بورصة تدوير صناعي", "Tadweer Exchange")}</b><h3 class="mt1">${L("عقد قياسي، سعر معلن، تسوية مضمونة", "Standard contract, public price, secured settlement")}</h3><ul>${[L("رموز بلوتات ودرجات A/B/C وسماحات مكتوبة", "Symbols with lots, A/B/C grades and written tolerances"), L("دفتر أوامر مجهّل: أفضل سعر يُنفّذ أولاً", "Anonymised order book: best price executes first"), L("حساب ضمان لدى جهة مرخّصة وتسوية T+2", "Escrow at a licensed provider, T+2 settlement"), L("نشرة يومية ومؤشر وتقرير أسبوعي", "Daily bulletin, index and weekly report"), L("لا شحنة بدون بيان نقل من بيئة", "No shipment without a be'ah manifest")].map(vsRow).join("")}</ul></div>
          </div>
        </div>
      </section>

      <section class="section alt">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("أرقام القطاع", "Sector figures")}</span><h2>${L("حجم المورد الذي نحوّله إلى سوق", "The size of the resource we turn into a market")}</h2><p>${real.length ? L("أرقام حقيقية من مصادر منشورة، مع التاريخ ودرجة الثقة.", "Real figures from published sources, with date and confidence.") : L("أرقام من مصادر منشورة؛ كل رقم غير منسوب تقدير.", "Figures from published sources; unattributed numbers are estimates.")}</p></div>
          ${real.length ? `<div class="real-grid reveal">${feat.map(window.TDrealItem).join("")}</div><p class="mt2"><a class="btn btn-ghost btn-sm" href="#/refs">${icon("refs")} ${L("كل البيانات والمراجع", "All data & sources")}</a></p>` : `
          <div class="problem-grid">
            <div class="pcard big reveal">${T.texture("marble_block_offcuts", "prob", 600, 500)}
              <div><div class="big-n">5–6<small> ${L("ملايين طن", "million t")}</small></div><p class="mt1">${L("تقدير مخلّفات الرخام في عُمان سنوياً — كتل وبودرة وطين قص تتراكم حول المحاجر.", "Estimated marble waste in Oman per year — offcuts, powder and cutting slurry piling up around quarries.")}</p></div>
              <span class="src">${L("المصدر: Oman Observer، مارس 2025", "Source: Oman Observer, Mar 2025")}</span></div>
            <div class="pcard reveal"><div class="n">9 ${L("ملايين م²", "million m²")}</div><p>${L("مساحة المدينة الصناعية بالمضيبي.", "Mudhaibi Industrial City.")}</p><span class="src">${L("مدائن، أكتوبر 2024", "Madayn, Oct 2024")}</span></div>
            <div class="pcard reveal"><div class="n">14 · 15m</div><p>${L("مشروعاً بقيمة 15 مليون ر.ع ونحو 7% إنجاز للبنية الأساسية.", "projects worth 15m OMR, ~7% infrastructure completion.")}</p><span class="src">${L("يوليو 2026", "Jul 2026")}</span></div>
            <div class="pcard reveal"><div class="n">${L("بيان نقل", "Manifest")}</div><p>${L("مدائن × بيئة: بيان نقل قبل نقل أي مخلّف صناعي.", "Madayn × be'ah: a manifest before moving any industrial waste.")}</p><span class="src">${L("مدائن وبيئة", "Madayn & be'ah")}</span></div>
          </div>`}
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("كيف تعمل البورصة", "How the exchange works")}</span><h2>${L("من الكومة إلى التسوية في أربع خطوات", "From stockpile to settlement in four steps")}</h2></div>
          <div class="steps">
            ${[["passport", "الإدراج بشهادة جودة", "List with a quality certificate", "مختبر معتمد يحدّد درجة المادة A/B/C، فتُدرج تحت رمز بعقد قياسي ولوت ثابت.", "An accredited lab grades the material A/B/C; it is listed under a symbol with a standard contract and lot."],
               ["board", "التداول في الدفتر", "Trade on the book", "أوامر شراء وبيع مجهّلة تُطابق بأولوية السعر ثم الوقت؛ مع الكلفة الواصلة وصافي العائد قبل الإرسال.", "Anonymised buy/sell orders matched by price then time; landed cost and net-back shown before sending."],
               ["bank", "المقاصة والضمان", "Clearing & escrow", "يموّل المشتري حساب ضمان لدى جهة مرخّصة، ويُدخل البائع رقم بيان بيئة قبل الإرسال.", "The buyer funds escrow at a licensed provider; the seller enters the be'ah manifest number before dispatch."],
               ["truck", "التسليم والتسوية T+2", "Delivery & T+2", "تذكرة ميزان، فحص خلال 48 ساعة، ثم إفراج عن المبلغ للبائع بعد يومي عمل.", "Weighbridge ticket, 48-h inspection, then funds released to the seller after two business days."]]
              .map((s, i) => `<div class="step reveal" style="transition-delay:${i * 80}ms"><span class="k">0${i + 1}</span><div class="ic">${icon(s[0])}</div><h3>${L(s[1], s[2])}</h3><p>${L(s[3], s[4])}</p></div>`).join("")}
          </div>
        </div>
      </section>

      <section class="section alt">
        <div class="wrap">
          <div class="section-head reveal"><span class="eyebrow">${L("خدمات البورصة", "Exchange services")}</span><h2>${L("كل ما تحتاجه شركة لتشتري أو تبيع مادة ثانوية", "Everything a company needs to buy or sell a by-product")}</h2></div>
          <div class="mods">${[["board", "board", "شاشة التداول", "Trading board", "أسعار مباشرة لعشرة رموز ومؤشر TIX.", "Live prices for ten symbols and the TIX index."], ["order", "trade", "إدخال أمر", "Order entry", "محدد السعر أو سعر السوق، بالدرجة والموقع.", "Limit or market, by grade and location."], ["contract", "forwards", "عقود التوريد", "Term contracts", "توريد شهري بسعر ثابت أو مربوط بالمؤشر.", "Monthly supply, fixed or index-linked."], ["gavel", "auctions", "المزادات", "Auctions", "عطاءات مختومة للدفعات الكبيرة.", "Sealed bids for large lots."], ["bank", "clearing", "المقاصة والتسوية", "Clearing", "ضمان، بيان بيئة، ميزان، فحص، T+2.", "Escrow, be'ah manifest, weighbridge, inspection, T+2."], ["data", "data", "بيانات السوق", "Market data", "نشرة يومية وتقرير أسبوعي.", "Daily bulletin and weekly report."], ["match", "map", "خريطة العرض والطلب", "Supply & demand map", "أين المعروض والطلب وكلفة التسليم.", "Where supply and demand sit, and delivered cost."], ["members", "membership", "العضوية والإدراج", "Membership", "أنواع الأعضاء والمستندات والرسوم.", "Member types, documents and fees."]].map((m) => `<a class="mod reveal" href="#/${m[1]}"><span class="ic">${icon(m[0])}</span><b>${L(m[2], m[3])}</b><span>${L(m[4], m[5])}</span></a>`).join("")}</div>
          <div class="cta-band mt3 reveal">${T.texture("slab_offcuts", "cta", 1200, 300)}
            <div><h2>${L("انضم كعضو وابدأ التداول", "Become a member and start trading")}</h2><p>${L("بائع أو مشترٍ أو ناقل أو مختبر — العضوية للشركات، والإدراج عبر شهادة الجودة.", "Seller, buyer, hauler or lab — membership is for companies; listing goes through the quality certificate.")}</p></div>
            <div class="row"><a class="btn btn-primary" href="#/membership">${icon("members")} ${L("العضوية والإدراج", "Membership & listing")}</a><a class="btn btn-light" href="#/invest">${L("للمستثمرين", "For investors")}</a></div>
          </div>
        </div>
      </section>`;
    },
    mount(root) {
      const stop = particles($("#heroCanvas", root));
      const U = window.TDXUI, X = window.TDX;
      const drawIx = () => { const el = $("#heroIx", root); if (!el) return; el.innerHTML = (function () { const ix = X.indexSeries(), chg = ix.now - ix.prev, pct = (chg / ix.prev) * 100, pts = ix.pts.slice(-60).map((p) => p.v).concat([ix.now]); return `<div class="index-card compact"><div class="row between"><div><div class="ix-name">${L("مؤشر تدوير للمواد الثانوية", "Tadweer By-products Index")} <span class="ix-code" dir="ltr">TIX</span></div><div class="ix-v">${U.num(nf(ix.now, 2))} <span class="pct ${U.dirCls(chg)}">${U.sgn(chg, 2)} (${U.sgn(pct, 2, "%")})</span></div></div>${U.sim()}</div>${U.spark(pts, 320, 54, "ix " + (chg >= 0 ? "up" : "dn"))}</div>`; })(); };
      drawIx();
      const band = $(".stats-band", root);
      const run = () => $$("[data-count]", band).forEach((el) => countUp(el, +el.dataset.count));
      if ("IntersectionObserver" in window) { const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) { run(); o.disconnect(); } }); o.observe(band); } else run();
      const off = X.onTick(drawIx);
      return () => { stop(); off(); };
    }
  };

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
    const sym = window.TDX ? TDX.symOf(p.material) : "", ins = sym ? TDX.instr(sym) : null;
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
      ${ins ? `<div class="pp-list-info"><div><small>${L("رمز الإدراج", "Listing symbol")}</small><b dir="ltr">${sym}</b></div><div><small>${L("درجة التسليم", "Delivery grade")}</small><b>${gr.g} ${gr.g === "B" ? L("(قياسية)", "(standard)") : `<span class="xs muted" dir="ltr">${ins.prem[gr.g] > 0 ? "+" : "−"}${nf(Math.abs(ins.prem[gr.g] * 100))}%</span>`}</b></div><div><small>${L("لوتات/شهر", "Lots/month")}</small><b>${nf(Math.floor((+p.qty || 0) / ins.lot))}</b> <small>× ${ins.lot} ${L("طن", "t")}</small></div><div><small>${L("آخر سعر", "Last price")}</small><b>${nf(TDX.quote(sym).last, 2)}</b> <small>${L("ر.ع/طن", "OMR/t")}</small></div></div>` : ""}
      <div class="pp-uses"><b class="small">${L("الاستخدامات المقترحة", "Suggested uses")}</b><ol class="small mt1">${adv.map((a) => `<li>${esc(L(a.pr.ar, a.pr.en))} <span class="muted">— ${a.score}/100</span></li>`).join("") || `<li>${L("لا يوجد اقتراح", "No suggestion")}</li>`}</ol></div>
      <div class="pp-foot"><span>${L("قواعد الدرجة: CaCO₃ (40) + الرطوبة (30) + النعومة (30). A ≥ 80، B ≥ 55.", "Grade rules: CaCO₃ (40) + moisture (30) + fineness (30). A ≥ 80, B ≥ 55.")}</span><span>${L("صادر", "Issued")} ${new Date(p.at || Date.now()).toLocaleDateString("en-GB")} · ${L("تجريبي", "Demo")}</span></div>
    </div>`;
  }

  S.passport = {
    html() {
      const saved = store.get("td_passports", []);
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("شهادة الجودة / جواز المادة", "Quality certificate / material passport")}</span><h1>${L("الدرجة التي تُدرج بها مادتك في البورصة", "The grade your material is listed with")}</h1><p>${L("كل رمز في البورصة يبدأ بشهادة جودة: تُحسب درجة A/B/C من نسبة CaCO₃ والرطوبة والنعومة، وتحدّد علاوة أو خصم التسليم. احفظ الشهادة أو اطبعها أو أدرجها مباشرة كأمر بيع.", "Every symbol starts with a quality certificate: an A/B/C grade from CaCO₃, moisture and fineness, which sets the delivery premium or discount. Save, print, or list it straight away as a sell order.")}</p></div><div class="row">${demoTag()}<a class="btn btn-ghost btn-sm" href="#/membership">${L("مسار الإدراج", "Listing path")}</a></div></div>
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
            <div class="row"><button class="btn btn-primary" type="submit">${icon("check")} ${L("حفظ الشهادة", "Save certificate")}</button><button class="btn btn-ghost" type="button" id="ppPrint">${icon("print")} ${L("طباعة", "Print")}</button><button class="btn btn-dark" type="button" id="ppPublish">${icon("order")} ${L("أدرج كأمر بيع", "List as sell order")}</button></div>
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
        const p = read();
        const sym = TDX.symOf(p.material), ins = TDX.instr(sym);
        store.set("tdx_prefill", { side: "sell", grade: T.grade(p).g, lots: Math.max(1, Math.min(20, Math.floor((+p.qty || 0) / ins.lot / 4) || 1)) });
        toast(L("جاهز للإدراج: أكمل أمر البيع على " + sym, "Ready to list: complete the sell order on " + sym));
        setTimeout(() => (location.hash = "#/trade/" + sym + "/sell"), 500);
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
  const ROADF = 1.3;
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
    // delivered-cost contours around the selected supply point
    if (selSrc && window.TDX && !OFFMAP[selSrc.id]) {
      const mat = (selSrc.wastes[0] || {}).material, sym = TDX.symOf(mat);
      if (sym) {
        const P = TDX.quote(sym).last, fee = TDX.feePerT(sym, P), a = pos[selSrc.id], c0 = proj(selSrc.lat, selSrc.lng);
        [15, 35, 70].forEach((km, k) => {
          const st = km / ROADF, pts = [];
          for (let b = 0; b < 36; b++) { const th = (b / 36) * 2 * Math.PI; const p = proj(selSrc.lat + (st * Math.cos(th)) / 110.6, selSrc.lng + (st * Math.sin(th)) / 102.9); pts.push([p[0] - c0[0] + a.x, p[1] - c0[1] + a.y]); }
          const landed = P + fee + km * A.transport_omr_per_tonne_km;
          const top = pts.reduce((m, p) => (p[1] < m[1] ? p : m), pts[0]);
          g += `<path class="ring r${k}" d="${smooth(pts, true)}"/><text class="ringl" x="${top[0]}" y="${top[1] - 5}" text-anchor="middle">${nf(km)} ${L("كم", "km")} · ${nf(landed, 2)} ${L("ر.ع/ط", "OMR/t")}</text>`;
        });
      }
    }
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
      g += `<g class="mk${dim ? " dim" : ""}${isSel ? " sel" : ""}" data-site="${s.id}" tabindex="0" role="button" aria-label="${TDX.siteCode(s)}"><circle class="o" cx="${p.x}" cy="${p.y}" r="${isSel ? 19 : 15}" fill="${fill}" stroke="#fff" stroke-width="2.5"/><text x="${p.x}" y="${p.y + 0.5}" text-anchor="middle" dominant-baseline="middle">${rank >= 0 ? rank + 1 : s.id.length > 3 ? "U" : s.id}</text></g>`;
    });
    return `<svg viewBox="0 0 ${VB.w} ${VB.h}" id="mapsvg" role="img" aria-label="${L("خريطة مبسّطة لشمال الشرقية", "Stylised map of North Al Sharqiyah")}">${g}</svg>`;
  }

  S.map = {
    html(params) {
      const opts = T.sources().flatMap((s) => s.wastes.map((w, i) => ({ v: s.id + "-" + i, s, w })));
      const sel = params[0] && opts.find((o) => o.v === params[0]) ? params[0] : "S2-0";
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("خريطة العرض والطلب", "Supply & demand map")}</span><h1>${L("أين المعروض، وأين الطلب، وكم كلفة التسليم", "Where supply and demand sit — and what delivery costs")}</h1><p>${L("اختر عضواً بائعاً ومادته. تُظهر الحلقات الكلفة الواصلة للمشتري (سعر البورصة + الرسوم + النقل) حسب المسافة، ونرتّب أفضل 3 أعضاء مشترين بالملاءمة (40%) والمسافة (25%) وصافي السعر (20%) والكمية (15%).", "Pick a seller member and material. Rings show the buyer's landed cost (exchange price + fee + freight) by distance; the top 3 buyer members are ranked by fit (40%), distance (25%), net price (20%) and volume (15%).")}</p></div><div class="row">${demoTag()}<span class="badge">${L("الأعضاء برموز مجهّلة", "Members shown by code")}</span></div></div>
        <div class="split-r">
          <div><div class="mapbox" id="mapbox"></div><div class="kpis mt2" id="matchKpis"></div>
            <p class="xs muted mt1">${L("خريطة مُبسَّطة غير مرسومة بمقياس: إسقاط «عين السمكة» يُكبّر محيط المضيبي لتمييز المواقع المتقاربة. المسافات محسوبة بصيغة هافرساين × 1.3 كمعامل طرق.", "Stylised, not to scale: a fisheye projection enlarges the Mudhaibi cluster. Distances use haversine × 1.3 road factor.")}</p></div>
          <div class="sticky">
            <div class="card">
              <div class="field"><label>${L("المخلّف المصدر", "Source waste")}</label><select class="inp" id="srcSel">${opts.map((o) => `<option value="${o.v}" ${o.v === sel ? "selected" : ""}>${TDX.siteCode(o.s)} · ${esc(T.matName(o.w.material))} (${nf(o.w.tonnes_month)} ${L("ط/ش", "t/mo")})</option>`).join("")}</select></div>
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
        $("#mapbox").innerHTML = `<div class="mapscroll">${mapSVG(src, top)}</div>` + `<div class="map-legend"><span><i style="background:#B8742A"></i>${L("عرض (بائع)", "Supply (seller)")}</span><span><i style="background:#1E2227"></i>${L("طلب (مشترٍ)", "Demand (buyer)")}</span><span><i style="background:#2F7D5B"></i>${L("أفضل 3", "Top 3")}</span><span><i class="ring-i"></i>${L("كلفة واصلة ر.ع/طن", "Landed OMR/t")}</span></div>`;
        $("#mapbox").appendChild(tip);
        const sym = TDX.symOf(w.material), mkt = TDX.quote(sym).last;
        const be = (disp + mkt - A.loading_omr_per_tonne - TDX.feePerT(sym, mkt)) / A.transport_omr_per_tonne_km;
        $("#matches").innerHTML = top.length ? top.map((c, i) => `<div class="match" style="animation-delay:${i * 90}ms">
          <div class="row between"><div class="row" style="flex-wrap:nowrap"><span class="rank" style="background:${c.net >= 0 ? "#2F7D5B" : "#A4473A"}">${i + 1}</span><div><b><span class="code">${TDX.siteCode(c.buyer)}</span> ${esc(window.TDtype(c.buyer.type))}</b><div class="xs muted">${esc(T.wilName(c.buyer.wilayat))} · ${nf(c.km)} ${L("كم", "km")} · ${esc(T.matName(c.need.material))}</div></div></div><div class="sc">${c.score}<span class="xs muted">/100</span></div></div>
          <div class="parts">${[["fit", L("الملاءمة", "Fit")], ["distS", L("المسافة", "Distance")], ["priceS", L("السعر", "Price")], ["qtyS", L("الكمية", "Volume")]].map((p) => `<div>${p[1]}<div class="scorebar"><i style="width:${Math.round(c.parts[p[0]] * 100)}%"></i></div></div>`).join("")}</div>
          <div class="row between small"><span>${nf(c.qty)} ${L("طن/شهر بسعر", "t/mo at")} ${nf(c.price, 2)} ${L("ر.ع/طن", "OMR/t")}</span><span>${L("صافي البائع", "Seller net")}: <span class="net ${c.net >= 0 ? "pos" : "neg"}">${c.net >= 0 ? "+" : "−"}${omr(Math.abs(c.net))}/${L("شهر", "mo")}</span></span></div>
          ${c.notes.length ? `<div class="xs muted mt1">${c.notes.map(esc).join(" · ")}</div>` : ""}
          ${c.net < 0 ? `<div class="xs mt1" style="color:var(--red)">${L("المسافة تتجاوز نقطة التعادل — فرصة لجذب مشترٍ أقرب داخل المدينة الصناعية.", "Beyond break-even distance — an opportunity to attract a closer buyer into the industrial city.")}</div>` : ""}
        </div>`).join("") + `<p class="xs muted">${L("صافي البائع/طن (تسليم موقع المشتري) = التخلّص المتجنَّب + السعر − المسافة×0.08 − التحميل 0.4 − رسوم البورصة. السعر = آخر سعر في البورصة بحد أقصى سعر المشتري.", "Seller net/t (DAP) = avoided disposal + price − km×0.08 − loading 0.4 − exchange fee. Price = last exchange price, capped at the buyer's max.")}</p>`
          : `<div class="empty">${L("لا يوجد مشترٍ مناسب في البيانات الحالية — راجع فرص الاستثمار في لوحة الجهة المشغلة.", "No matching buyer in current data — see investment opportunities on the operator dashboard.")}<br><a class="btn btn-ghost btn-sm mt1" href="#/city">${L("لوحة الجهة المشغلة", "Operator dashboard")}</a></div>`;
        const best = top[0];
        const kk = (cls, l, v, u, d) => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}<small>${u}</small></div>${d ? `<div class="d">${d}</div>` : ""}</div>`;
        $("#matchKpis").innerHTML = kk("dark", L("المعروض", "Supply"), nf(w.tonnes_month), L(" طن/شهر", " t/mo"), esc(T.matName(w.material))) +
          kk(best && best.net >= 0 ? "pos" : "neg", L("صافي أفضل مطابقة", "Best match net"), best ? nf(best.net) : "—", L(" ر.ع/شهر", " OMR/mo"), best ? TDX.siteCode(best.buyer) : "") +
          kk("cu", L("مسافة التعادل", "Break-even distance"), nf(Math.max(0, be)), L(" كم", " km"), L("بسعر البورصة ", "at exchange price ") + nf(mkt, 2)) +
          kk("", L("CO₂ متجنَّب (أفضل 3)", "CO₂ avoided (top 3)"), nf(top.filter((c) => c.net >= 0).reduce((a, c) => a + c.qty * ((TD.matMeta[w.material] || {}).co2 || 30) - c.qty * c.km * A.co2_kg_per_tonne_km_truck, 0) / 1000, 1), L(" طن/شهر", " t/mo"), L("تقدير", "estimate"));
        const ms = $(".mapscroll"); if (ms && ms.scrollWidth > ms.clientWidth) { const p = $("#mapsvg .mk.sel circle"); const fx = p ? +p.getAttribute("cx") / 1000 : 0.5; ms.scrollLeft = Math.max(0, fx * ms.scrollWidth - ms.clientWidth / 2); }
        $$("#mapsvg .mk").forEach((m) => {
          const s = T.site(m.dataset.site);
          m.addEventListener("mouseenter", () => { tip.innerHTML = `<b>${TDX.siteCode(s)}</b> · ${esc(window.TDtype(s.type))} · ${esc(T.wilName(s.wilayat))}`; tip.style.opacity = 1; });
          m.addEventListener("mousemove", (e) => { const r = $("#mapbox").getBoundingClientRect(); tip.style.left = e.clientX - r.left + "px"; tip.style.top = e.clientY - r.top + "px"; });
          m.addEventListener("mouseleave", () => (tip.style.opacity = 0));
          const pick = () => { if (s.role === "source") { $("#srcSel").value = s.id + "-0"; draw(); history.replaceState(null, "", "#/map/" + s.id + "-0"); } else location.hash = "#/company/" + s.id; };
          m.addEventListener("click", pick);
          m.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(); });
        });
      };
      $("#srcSel").addEventListener("change", () => { history.replaceState(null, "", "#/map/" + $("#srcSel").value); draw(); });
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
    ["fee", "رسوم البورصة", "Exchange fee", "ر.ع/طن", "OMR/t", 0, 2, 0.05, 0.1],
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
    const be = (v.disposal + v.price - v.loading - v.fee - labYear / (12 * Math.max(1, v.qty))) / v.rate;
    return { perT, monthly, annual, buyerSave, platform, co2, be, labYear, c };
  }
  window.TDcalc = calcCompute;

  S.calc = {
    html() {
      return `<div class="page"><div class="wrap">
        <div class="page-head"><div><span class="eyebrow">${L("حاسبة صافي العائد", "Net-back calculator")}</span><h1>${L("كم يبقى للبائع بعد النقل والرسوم؟", "What does the seller keep after freight and fees?")}</h1><p>${L("للبائع الذي يسلّم في موقع المشتري (DAP): صافي العائد مقارنةً بدفع كلفة المكب. السعر الافتراضي = آخر سعر في البورصة، والرسوم = رسم البورصة للرمز. المثال: 200 طن/شهر طين قص رخام إلى مصنع على بعد 25 كم.", "For a seller delivering to the buyer's site (DAP): net-back versus paying the dump. Default price = last exchange price, fee = the symbol's exchange fee. Example: 200 t/month marble slurry to a plant 25 km away.")}</p></div>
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
          ["cu", L("رسوم البورصة/شهر", "Exchange fees/mo"), nf(r.platform, 1), L("ر.ع", "OMR"), L("الطرفان + اختبارات", "both sides + lab")],
          ["", L("CO₂ متجنَّب/شهر", "CO₂ avoided/mo"), sign(r.co2, 1), L("طن", "t")],
          ["dark", L("مسافة التعادل", "Break-even distance"), r.be > 0 ? nf(r.be, 1) : "0", L("كم", "km"), L("صافي = صفر", "net = 0")]
        ].map((k) => `<div class="kpi ${k[0]}"><div class="l">${k[1]}</div><div class="v">${k[2]}<small>${k[3]}</small></div>${k[4] ? `<div class="d">${k[4]}</div>` : ""}</div>`).join("");
        $("#rKpis").style.gridTemplateColumns = "repeat(auto-fit, minmax(122px, 1fr))";
        const parts = [[L("تخلّص متجنَّب", "Avoided disposal"), v.disposal], [L("سعر البيع", "Sale price"), v.price], [L("النقل", "Transport") + ` (${nf(v.km)}×${v.rate})`, -v.km * v.rate], [L("التحميل", "Loading"), -v.loading], [L("رسوم البورصة", "Exchange fee"), -v.fee], [L("الصافي/طن", "Net/t"), r.perT]];
        const mx = Math.max(...parts.map((p) => Math.abs(p[1]))) || 1;
        $("#rWaterfall").innerHTML = parts.map((p, i) => `<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><span class="small" style="width:150px;flex-shrink:0">${esc(p[0])}</span><div style="flex:1;height:22px;background:var(--marble);border-radius:6px;overflow:hidden"><div style="height:100%;width:${(Math.abs(p[1]) / mx) * 100}%;background:${i === parts.length - 1 ? (p[1] >= 0 ? "var(--graphite)" : "var(--red)") : p[1] >= 0 ? "var(--green)" : "var(--copper)"};border-radius:6px;transition:width .5s var(--ease)"></div></div><b class="small tnum" style="width:64px;text-align:end">${p[1] >= 0 ? "+" : "−"}${nf(Math.abs(p[1]), 2)}</b></div>`).join("");
        const xMax = Math.max(100, Math.ceil((r.be * 1.4) / 10) * 10, v.km + 10);
        const sc = (D, color, name, width) => ({ name, color, width, pts: Array.from({ length: 21 }, (_, i) => { const km = (xMax * i) / 20; return [km, T.netPerT(Object.assign({}, v, { disposal: D, km })) * v.qty]; }) });
        const DS = A.landfill_or_dump_cost_omr_per_tonne;
        $("#rChart").innerHTML = T.lineChart({ w: innerWidth < 640 ? 400 : 680, h: innerWidth < 640 ? 300 : 280, xMin: 0, xMax, series: [sc(DS.low, "#8A929A", "low", 1.6), sc(DS.high, "#2F7D5B", "high", 1.6), Object.assign(sc(v.disposal, "#B8742A", "cur", 3), { area: true })],
          markers: [{ x: v.km, y: r.monthly, color: "#1E2227", label: L("الحالي ", "Now ") + nf(v.km) + L(" كم", " km") }, { x: r.be, y: 0, color: "#A4473A", label: L("التعادل ", "Break-even ") + nf(r.be, 1) + L(" كم", " km"), row: 1 }],
          xTitle: L("المسافة (كم)", "Distance (km)"), yTitle: L("ر.ع/شهر", "OMR/month"), label: "sensitivity" });
        $("#rFormula").innerHTML =
          `<span class="m">// seller net-back per tonne (DAP), vs paying the dump</span><br>net/t = D + P − d×r − L − fee<br>` +
          `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;= <span class="c">${v.disposal}</span> + <span class="c">${v.price}</span> − <span class="c">${v.km}</span>×<span class="c">${v.rate}</span> − <span class="c">${v.loading}</span> − <span class="c">${v.fee}</span> = <span class="g">${nf(r.perT, 3)} OMR/t</span><br>` +
          `monthly = net/t × Q = ${nf(r.perT, 3)} × ${nf(v.qty)} = <span class="g">${nf(r.monthly, 2)} OMR</span><br>` +
          `<span class="m">// = (D + P − d×r − L) × Q − fee×Q = ${nf((v.disposal + v.price - v.km * v.rate - v.loading) * v.qty, 2)} − ${nf(v.fee * v.qty, 2)}</span><br>` +
          `annual = monthly × 12 − lab × tests = ${nf(r.monthly * 12, 2)} − ${nf(r.labYear, 2)} = <span class="g">${nf(r.annual, 2)} OMR</span><br>` +
          `break-even d* = (D + P − L − fee − lab×tests/(12Q)) / r = <span class="g">${nf(r.be, 2)} km</span><br>` +
          `buyer saving = (virgin − P) × Q = (${v.virgin} − ${v.price}) × ${nf(v.qty)} = <span class="g">${nf(r.buyerSave, 2)} OMR/mo</span>`;
      };
      CALC_FIELDS.forEach((x) => {
        f[x[0] + "_r"].addEventListener("input", (e) => { f[x[0]].value = e.target.value; upd(); });
        f[x[0]].addEventListener("input", (e) => { f[x[0] + "_r"].value = e.target.value; upd(); });
      });
      const mktPx = (m) => { const sy = TDX.symOf(m); return sy ? +TDX.quote(sy).last.toFixed(2) : T.midPrice(m); };
      const setMat = (m) => { const px = mktPx(m), sy = TDX.symOf(m); syncFrom("price", px); syncFrom("fee", +TDX.feePerT(sy, px).toFixed(2)); syncFrom("virgin", (TD.matMeta[m] || {}).virgin || 3); };
      f.material.addEventListener("change", () => { setMat(f.material.value); upd(); });
      $$("#scen button").forEach((b) => b.addEventListener("click", () => { $$("#scen button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); syncFrom("disposal", A.landfill_or_dump_cost_omr_per_tonne[b.dataset.v]); upd(); }));
      $("#cReset").addEventListener("click", () => { CALC_FIELDS.forEach((x) => syncFrom(x[0], x[8])); f.material.value = "marble_slurry"; setMat("marble_slurry"); $$("#scen button").forEach((x) => x.classList.toggle("on", x.dataset.v === "base")); upd(); });
      setMat("marble_slurry");
      upd();
    }
  };
})();
