/* Tadweer — page 3: المستشار الذكي. A rule-based guided chat (works offline):
   what you do + monthly need + wilayat → the best listing, why it helps, simple processing cost, and a saving vs buying new. */
(function () {
  "use strict";
  const { L, nf, esc, store, texture } = TDL;
  const { $, icon } = TDA;
  const M = TDM, U = TDU;
  const S = window.SCREENS;

  /* ---------- Arabic-friendly normalisation for keyword matching ---------- */
  const norm = (s) => String(s || "").toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/٫/g, ".");

  /* ---------- the rules: use cases → what helps them ----------
     proc: simple processing before use, cost OMR per tonne (estimate). newPrice overrides the material's "buy new" price for this use. */
  const CASES = [
    { k: "layer", ar: "مزرعة دجاج بيّاض", en: "Layer-hen farm", kw: ["دجاج", "بياض", "بيض", "دواجن", "فراخ", "poultry", "layer", "hen", "egg", "chicken"], qty: 2,
      need: [
        { mat: "marble_white", proc: [4, "غربلة لحجم الحبيبات وتجفيف", "screening to grit size and drying"], whyAr: "الدجاجة البيّاضة تحتاج كالسيوم كثير عشان قشرة البيضة تطلع قوية. بودرة الرخام الأبيض النظيف هي كربونات كالسيوم.", whyEn: "Laying hens need a lot of calcium for strong eggshells. Clean white marble powder is calcium carbonate." },
      ],
      caveatAr: "فقط بودرة جافة مطحونة من قصاصات رخام أبيض نظيفة. طين قص الرخام (السلج) مو للعلف أبداً، لأن فيه بقايا أدوات القص والراتنج. واطلب فحص مختبر لكل دفعة.",
      caveatEn: "Only dry-crushed powder from clean white marble offcuts. Marble cutting slurry is never for feed: it carries blade residue and resin. Ask for a lab test of every batch." },
    { k: "feed", ar: "مصنع أعلاف", en: "Feed mill", kw: ["اعلاف", "علف", "مطحنه", "طاحونه", "طحين", "مواشي", "feed", "mill", "fodder"], qty: 10,
      need: [
        { mat: "marble_white", proc: [2, "غربلة", "screening"], whyAr: "كالسيوم لخلطات الدواجن والمواشي.", whyEn: "Calcium for poultry and livestock mixes." }
      ],
      caveatAr: "وبودرة الرخام لازم تكون نظيفة وجافة، مو من طين القص.",
      caveatEn: "Marble powder must be clean and dry, never from cutting slurry." },
    { k: "brick", ar: "مصنع طابوق", en: "Block plant", kw: ["طابوق", "بلوك", "بلك", "طوب", "خرسانه", "اسمنت", "block", "brick", "concrete", "cement"], qty: 100,
      need: [
        { mat: "crusher_dust", proc: [0.6, "غربلة", "screening"], whyAr: "ناعم الكسارات يحل محل جزء من الرمل في خلطة الطابوق.", whyEn: "Crusher fines replace part of the sand in the block mix." },
        { mat: "marble_chips", proc: [1.5, "تكسير وغربلة", "crushing and screening"], whyAr: "كسر الرخام بعد التكسير ركام للطابوق والبلاط الديكوري.", whyEn: "Crushed marble chips make aggregate for decorative blocks and pavers.", newPrice: 6, newAr: "ركام جديد", newEn: "new aggregate" }
      ],
      caveatAr: "جرّب الخلطة بمختبر قبل الإنتاج الكامل، وخلّ نسبة الناعم في الحدود المسموحة للمواصفة.", caveatEn: "Test the mix in a lab before full production, and keep the fines within the standard's limits." },
    { k: "terrazzo", ar: "ورشة تيرازو", en: "Terrazzo workshop", kw: ["تيرازو", "موزاييك", "موزايك", "بلاط", "رخام", "terrazzo", "mosaic", "tile"], qty: 5,
      need: [{ mat: "marble_chips", proc: [5, "تكسير وغربلة حسب الحجم وغسيل", "crushing, grading by size and washing"], whyAr: "حبيبات الرخام هي قلب التيرازو. تشتريها من القصاصات بدل الحصى المعبّأ.", whyEn: "Marble grit is the heart of terrazzo. Buy it from offcuts instead of bagged grit." }],
      caveatAr: "افرز حسب اللون (أبيض أو داكن) قبل الخلط عشان يطلع اللون ثابت.", caveatEn: "Sort by colour (white or dark) before mixing so the colour stays even." },
    { k: "road", ar: "مقاول طرق", en: "Road contractor", kw: ["طرق", "طريق", "اسفلت", "ردم", "رصف", "مقاول", "شوارع", "road", "asphalt", "fill", "contractor", "paving"], qty: 400,
      need: [
        { mat: "cd_waste", proc: [2.5, "تكسير وغربلة بكسارة متنقلة", "crushing and screening with a mobile crusher"], whyAr: "ركام البناء والهدم بعد التكسير يصلح للردم وطبقة الأساس.", whyEn: "Crushed construction rubble works as fill and sub-base." },
        { mat: "crusher_dust", proc: [0, "بدون معالجة", "no processing"], whyAr: "ناعم الكسارات للردم وتسوية الطبقات.", whyEn: "Crusher fines for fill and levelling layers." }
      ],
      caveatAr: "الطبقات الإنشائية تحتاج موافقة المهندس وفحص تدرّج الحبيبات. ابدأ بالردم والطرق الترابية.", caveatEn: "Structural layers need the engineer's approval and a grading test. Start with fill and gravel roads." },
    /* added 19 Dec */
    { k: "interlock", ar: "مصنع إنترلوك وبلاط أرصفة", en: "Interlock & paver plant", kw: ["انترلوك", "انترلك", "ارصفه", "رصيف", "interlock", "paver"], qty: 60,
      need: [
        { mat: "crusher_dust", proc: [0.6, "غربلة 0–5 مم", "screening to 0–5 mm"], whyAr: "ناعم الكسارات ركام ناعم لطبقة الإنترلوك بدل جزء من الرمل المغسول.", whyEn: "Crusher fines are fine aggregate for pavers, replacing part of the washed sand." },
        { mat: "marble_chips", proc: [1.5, "تكسير وغربلة حسب اللون", "crushing and screening by colour"], whyAr: "كسر الرخام الأبيض أو الداكن يعطي الطبقة الوجهية لوناً ثابتاً بدون صبغة.", whyEn: "White or dark marble chips give the face layer a steady colour without pigment.", newPrice: 6, newAr: "ركام جديد", newEn: "new aggregate" }
      ],
      caveatAr: "افحص مقاومة الضغط والتآكل حسب المواصفة القياسية قبل البيع، وخلّ نسبة الناعم في الحدود المسموحة.", caveatEn: "Test compressive strength and abrasion to the standard before selling, and keep fines within limits." },
    { k: "readymix", ar: "مصنع خرسانة جاهزة", en: "Ready-mix plant", kw: ["خرسانه جاهزه", "جاهزه", "ريدي", "ريدمكس", "خلاطه", "readymix", "ready-mix", "ready mix"], qty: 120,
      need: [{ mat: "crusher_dust", proc: [0.6, "غربلة وغسيل خفيف", "screening and light washing"], whyAr: "ناعم الكسارات يحل محل جزء من الرمل في الخلطة ويخفّض تكلفة المتر المكعب.", whyEn: "Crusher fines replace part of the sand in the mix and cut the cost per cubic metre." }],
      caveatAr: "سوِّ خلطة تجريبية واختبر المكعبات بعد 7 و28 يوم، وافحص الطين والكلوريدات في الناعم.", caveatEn: "Run a trial mix and test cubes at 7 and 28 days, and check the fines for clay and chlorides." },
    { k: "paint", ar: "مصنع دهانات ومعاجين", en: "Paint & putty plant", kw: ["دهان", "دهانات", "معجون", "معاجين", "بويه", "صبغ", "paint", "putty", "filler"], qty: 15,
      need: [{ mat: "marble_white", proc: [8, "طحن ناعم جداً وتصنيف الحبيبات", "ultra-fine grinding and classifying"], whyAr: "بودرة الرخام الأبيض كربونات كالسيوم، وهي الحشوة الأساسية في المعاجين والدهانات المائية.", whyEn: "White marble powder is calcium carbonate, the main filler in putty and water-based paint.", newPrice: 60, newAr: "كربونات كالسيوم صناعية مطحونة", newEn: "industrial ground calcium carbonate" }],
      caveatAr: "اطلب عيّنة وافحص النقاوة (95% كربونات كالسيوم أو أكثر) والبياض ونعومة الحبيبات قبل أي طلبية.", caveatEn: "Get a sample and test purity (95% CaCO₃ or more), whiteness and fineness before any order." },
    { k: "garden", ar: "تنسيق حدائق", en: "Landscaping", kw: ["حدائق", "حديقه", "تنسيق", "لاندسكيب", "ممرات", "مشتل", "landscap", "garden", "nursery"], qty: 20,
      need: [
        { mat: "marble_chips", proc: [3, "غسيل وفرز حسب اللون والحجم", "washing and sorting by colour and size"], whyAr: "كسر الرخام المغسول حصى زينة للأحواض والممرات بدل الحصى المعبّأ.", whyEn: "Washed marble chips make decorative gravel for beds and paths instead of bagged gravel.", newPrice: 25, newAr: "حصى زينة معبّأ", newEn: "bagged decorative gravel" },
        { mat: "crusher_dust", proc: [0, "بدون معالجة", "no processing"], whyAr: "ناعم الكسارات طبقة أساس مدكوكة تحت الممرات والبلاط.", whyEn: "Crusher fines make a compacted base under paths and paving." }
      ],
      caveatAr: "اغسل الحصى من الغبار قبل الفرش، وابعده عن النباتات اللي تحتاج تربة حامضية لأن الرخام يرفع القلوية.", caveatEn: "Wash the gravel before laying, and keep it away from acid-loving plants: marble raises alkalinity." },
    { k: "farm", ar: "مزرعة: طرق وتصريف وتربة", en: "Farm: tracks, drainage and soil", kw: ["مزرعه", "مزارع", "زراعه", "زراعي", "تربه", "تصريف", "farm", "soil", "drainage"], qty: 30,
      need: [
        { mat: "cd_waste", proc: [2.5, "تكسير وغربلة", "crushing and screening"], whyAr: "ركام الهدم المكسّر يرصف طرق المزرعة الداخلية ويثبّتها وقت الأمطار.", whyEn: "Crushed rubble surfaces the farm's inner tracks and keeps them firm in the rain." },
        { mat: "crusher_dust", proc: [0, "بدون معالجة", "no processing"], whyAr: "ناعم الكسارات لفرشات التصريف تحت الأحواض وحول المضخات.", whyEn: "Crusher fines for drainage beds under planters and around pumps." }
      ],
      caveatAr: "تربة شمال الشرقية أغلبها جيرية قلوية أصلاً، فما ننصح بإضافة بودرة الرخام للتربة إلا إذا أثبت فحص الحموضة (pH) إنها حامضية.", caveatEn: "Most soil in North Al Sharqiyah is already calcareous and alkaline, so we don't advise adding marble powder unless a pH test shows the soil is acidic." },
    { k: "metal", ar: "ورشة حدادة", en: "Metal workshop", kw: ["حداده", "حداد", "لحام", "خرده", "سكراب", "ابواب", "شبابيك", "steel", "weld", "scrap", "metal", "smith"], qty: 2,
      need: [{ mat: "steel_scrap", proc: [10, "فرز حسب السماكة وقص وتنظيف الصدأ", "sorting by thickness, cutting and rust cleaning"], whyAr: "قطع الحديد الزايدة من الورش تكفي للأعمال الصغيرة: حوامل وبوابات ومظلات.", whyEn: "Leftover steel from workshops is enough for small jobs: brackets, gates and shades.", newPrice: 301, newAr: "حديد تسليح جديد في عُمان (GCC Pricing، نوفمبر 2026)", newEn: "new rebar in Oman (GCC Pricing, Nov 2026)" }],
      caveatAr: "الخردة ما تستخدم في الأعمال الإنشائية أو حديد التسليح. افحص السماكة والصدأ قبل الشراء.", caveatEn: "Scrap is never for structural work or rebar. Check thickness and rust before buying." },
  ];
  /* market material → reverse-market material, for «انشر طلب» */
  const TO_RMAT = { marble_white: "marble_powder", marble_chips: "stone_pieces", crusher_dust: "crusher_fines", cd_waste: "spare_stones" };
  CASES.forEach((c) => (c.nkw = c.kw.map((k) => ({ w: k[0] === "~" ? 0.5 : 1, k: norm(k.replace(/^~/, "")) }))));
  const OTHER = { k: "other", ar: "أخرى", en: "Something else" };

  const WIL_KW = { MUD: ["مضيبي", "سناو", "mudhaibi", "mudaybi", "sinaw"], IBR: ["ابرا", "ibra"], DIM: ["دما", "طائيين", "الطاييين", "dima", "taiyyin"], QAB: ["قابل", "qabil"], BID: ["بديه", "بديا", "bidiyah", "bidiya"], WBK: ["بني خالد", "bani khalid"] };

  function parse(text) {
    const t = norm(text);
    let best = null, bs = 0;
    CASES.forEach((c) => { const s = c.nkw.reduce((a, k) => a + (t.includes(k.k) ? k.w : 0), 0); if (s > bs) { bs = s; best = c; } });
    let w = null;
    Object.keys(WIL_KW).forEach((k) => { if (WIL_KW[k].some((x) => t.includes(norm(x)))) w = k; });
    let q = null;
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*(طن|t\b|ton|tonne|كيلو|كغ|kg|كيس|bag)?/);
    if (m) { const v = parseFloat(m[1].replace(",", ".")); const u = m[2] || ""; q = /كيلو|كغ|kg/.test(u) ? v / 1000 : /كيس|bag/.test(u) ? (v * 50) / 1000 : v; if (!(q > 0)) q = null; }
    return { c: best, w, q };
  }

  /* ---------- the answer: best listing + price breakdown + processing + saving ---------- */
  function advise(c, q, w) {
    return c.need.map((n) => {
      const mt = M.mat(n.mat);
      const newP = n.newPrice || mt.newPrice;
      const base = { n, mt, newP, newLabel: n.newPrice ? L(n.newAr, n.newEn) : L(mt.newAr, mt.newEn), proc: n.proc[0] };
      const cands = M.listings().filter((l) => l.mat === n.mat);
      if (!cands.length) return Object.assign(base, { none: true });
      const offers = cands.map((l) => { const p = M.price(l, q, w); return { l, p, ours: p.perT + n.proc[0], lead: l.lead || null }; })
        .sort((a, b) => a.ours - b.ours).slice(0, 3);
      const best = offers[0];
      const tag = (f) => offers.length > 1 ? offers.reduce((a, b) => (f(b) < f(a) ? b : a)) : null;
      const fast = tag((o) => (o.lead == null ? 99 : o.lead)), near = tag((o) => o.p.km);
      const save = newP ? 1 - best.ours / newP : null;
      return Object.assign(base, { l: best.l, p: best.p, ours: best.ours, offers, fast, near, save });
    });
  }

  const qtyTxt = (q) => U.qtyPlain(q * 1000);

  /* links out: post the need on the reverse market (prefilled), see the delivery route on the map */
  const reqLink = (c, mk, q, w) => TO_RMAT[mk] ? `#/requests/new/${TO_RMAT[mk]}/${Math.max(1, Math.round(q))}/${w}/${encodeURIComponent(c.ar + "|" + c.en)}` : null;
  const routeLink = (from, to) => `#/map/route/${from}/${to}`;

  const leadTxt = (d) => !d ? "—" : TDL.isEn() ? `in ${d} day${d === 1 ? "" : "s"}` : d === 1 ? "خلال يوم" : d === 2 ? "خلال يومين" : `خلال ${U.num(nf(d))} ${d > 10 ? "يوماً" : "أيام"}`;
  function compareTable(a) {
    const flag = (o) => [o === a.offers[0] ? `<span class="cmp-flag best">${L("الأوفر", "Best price")}</span>` : "", a.fast === o && o !== a.offers[0] ? `<span class="cmp-flag">${L("الأسرع", "Fastest")}</span>` : "", a.near === o && o !== a.offers[0] && o !== a.fast ? `<span class="cmp-flag">${L("الأقرب", "Nearest")}</span>` : ""].join("");
    return `<div class="cmp3" role="table" aria-label="${L("مقارنة العروض", "Offer comparison")}">
      <div class="cmp3-h" role="row"><span role="columnheader">${L("المورد", "Supplier")}</span><span role="columnheader">${L("المسافة", "Distance")}</span><span role="columnheader">${L("التوريد", "Delivery")}</span><span role="columnheader">${L("السعر الواصل", "Delivered")}</span></div>
      ${a.offers.map((o) => `<div class="cmp3-r${o === a.offers[0] ? " on" : ""}" role="row">
        <span role="cell"><b>${esc(L(o.l.sAr || "", o.l.sEn || o.l.sAr || ""))}</b><small>${esc(M.wilName(o.l.wil))} · ${esc(L(M.LEVELS[o.l.level || "none"].ar, M.LEVELS[o.l.level || "none"].en))}</small>${flag(o)}</span>
        <span role="cell">${U.num(nf(o.p.km))} ${L("كم", "km")}</span>
        <span role="cell">${leadTxt(o.lead)}</span>
        <span role="cell"><b>${U.num(U.pf(o.ours, 1))}</b> ${U.perT()}</span>
      </div>`).join("")}
      <p class="xs muted mb0">${L("السعر الواصل = المادة + النقل + عمولة المشغّل + المعالجة البسيطة. العروض أمثلة للعرض.", "Delivered = material + transport + operator fee + simple processing. Offers are demo examples.")}</p>
    </div>`;
  }

  function answerCard(a, q, c, w) {
    const { n, mt } = a;
    const rq = reqLink(c, n.mat, q, w);
    if (a.none) return `<div class="ans"><div class="ans-h"><div><b>${esc(L(mt.ar, mt.en))}</b></div></div>
      <p>${esc(L(n.whyAr, n.whyEn))}</p><p class="muted">${L("ما فيه عرض لهذي المادة في السوق الحين. انشر طلبك وخلّ الموردين يقدّمون لك.", "No listing for this material right now. Post your need and let suppliers come to you.")}</p>
      <div class="row">${rq ? `<a class="btn btn-sm btn-cu" href="${rq}">${icon("send")} ${L("انشر طلب في السوق العكسي", "Post on the reverse market")}</a>` : `<a class="btn btn-sm btn-ghost" href="#/">${icon("market")} ${L("شوف السوق", "See the market")}</a>`}</div></div>`;
    const { l, p } = a;
    const max = Math.max(a.newP || 0, a.ours);
    return `<div class="ans">
      <div class="ans-h"><span class="ans-tx">${texture(mt.tex, l.id + "a", 120, 120)}</span><div><b>${esc(L(mt.ar, mt.en))}</b><small>${icon("pin")} ${esc(L(l.sAr || "", l.sEn || l.sAr || ""))} · ${esc(M.wilName(l.wil))} · ${p.km} ${L("كم", "km")}</small></div>${l.demo ? U.demoTag() : ""}</div>
      <p>${esc(L(n.whyAr, n.whyEn))}</p>
      <div class="ans-rows">
        <div><span>${L("سعر المادة + النقل + عمولة المشغّل", "Material + transport + operator fee")}</span><b>${U.num(U.pf(p.perT, 1))} ${U.perT()}</b></div>
        <div><span>${icon("gear")} ${L("معالجة بسيطة", "Simple processing")}: ${esc(L(n.proc[1], n.proc[2]))}</span><b>${a.proc ? "+" + U.num(U.pf(a.proc, 1)) + " " + U.perT() : U.num("0")}</b></div>
      </div>
      ${a.offers.length > 1 ? compareTable(a) : ""}
      ${a.newP ? `<div class="cmp">
        <div class="cmp-r"><span>${L("لو اشتريتها من السوق جديدة", "If you bought it new")} <small>(${esc(a.newLabel)})</small></span><span class="cbar new"><i data-fill="${a.newP / max}"></i></span><b>~${U.num(U.pf(a.newP, 1))} ${U.perT()}</b></div>
        <div class="cmp-r"><span>${L("أوفر عرض مع النقل والعمولة والمعالجة", "Best offer with transport, fee and processing")}</span><span class="cbar ours"><i data-fill="${a.ours / max}"></i></span><b>~${U.num(U.pf(a.ours, 1))} ${U.perT()}</b></div>
        ${a.save > 0 ? `<p class="save">${L("توفّر", "You save")} <b>~${U.num(nf(a.save * 100))}%</b> · ${L("تقريباً", "about")} ${U.rial((a.newP - a.ours) * q)} ${L("في الشهر", "a month")}</p>` : `<p class="save no">${L("ما فيه توفير واضح هنا — الأفضل تشتري جديد.", "No clear saving here — buying new is better.")}</p>`}
      </div>` : ""}
      ${U.priceRef(n.mat)}
      <div class="row">
        <a class="btn btn-sm btn-ghost" href="${routeLink(l.wil, w)}">${icon("pin")} ${L("شوف الطريق على الخريطة", "See the route on the map")}</a>
        ${rq ? `<a class="btn btn-sm btn-ghost" href="${rq}">${icon("send")} ${L("انشر طلب في السوق العكسي", "Post on the reverse market")}</a>` : ""}
        ${l.round ? `<a class="btn btn-sm btn-cu" href="#/rounds/${l.round}">${icon("rounds")} ${L("ادخل جولة التوزيع", "Join the round")}</a>` : `<a class="btn btn-sm btn-cu" href="#/">${icon("market")} ${L("اطلب من السوق", "Order from the market")}</a>`}
      </div>
    </div>`;
  }

  S.advisor = {
    html() {
      const ex = [L("عندي مزرعة دجاج بيّاض في القابل وأحتاج 2 طن كالسيوم بالشهر", "I run a layer farm in Al Qabil and need 2 t of calcium a month"), L("مطحنة أعلاف صغيرة في إبراء", "A small feed mill in Ibra"), L("مصنع إنترلوك في المضيبي يحتاج 50 طن ناعم كسارات", "An interlock plant in Al Mudhaibi needing 50 t of crusher fines")];
      return `<div class="page pg-adv">
        <section class="wrap adv">
          <div class="adv-intro" data-tilt-zone>
            ${U.h3d(L("المستشار *الذكي", "The smart *advisor").split(" "))}
            <div class="adv-ex"><small>${L("جرّب تكتب:", "Try typing:")}</small>${ex.map((e) => `<button type="button" class="chip chip-ex" data-ex="${esc(e)}">${esc(e)}</button>`).join("")}</div>
            <p class="honest">${icon("shield")} ${L("المستشار في هذا النموذج مبني على قواعد وأرقام تقديرية.", "In this prototype the advisor is built on rules and estimated numbers.")}</p>
          </div>
          <div class="chat card-xl" aria-label="${L("المحادثة", "Conversation")}">
            <div class="chat-h"><span class="bot-av" aria-hidden="true">${icon("spark")}</span><div><b>${L("المستشار", "Advisor")}</b><small>${L("قواعد بسيطة · أرقام تقديرية", "Simple rules · estimated numbers")}</small></div><button type="button" class="btn btn-sm btn-ghost" id="advReset">${icon("reset")} ${L("من جديد", "Restart")}</button></div>
            <div class="chat-log" id="advLog" role="log" aria-live="polite"></div>
            <form class="chat-in" id="advForm" novalidate><label class="sr" for="advTxt">${L("اكتب رسالتك", "Type your message")}</label><input class="inp" id="advTxt" type="text" autocomplete="off" maxlength="200" placeholder="${L("اكتب شغلك، أو اختر من الأزرار…", "Type what you do, or pick a button…")}"><button type="submit" class="btn btn-cu send" aria-label="${L("أرسل", "Send")}">${icon("send")}</button></form>
          </div>
        </section>
      </div>`;
    },
    mount(root) {
      const log = $("#advLog", root);
      let st = { stage: "case", c: null, q: null, w: null };
      let token = 0, busy = Promise.resolve();
      const wait = (ms) => new Promise((r) => setTimeout(r, U.reduced() ? 0 : ms));
      const scroll = () => { log.scrollTo({ top: log.scrollHeight, behavior: U.reduced() ? "auto" : "smooth" }); };

      const userSay = (txt) => { log.insertAdjacentHTML("beforeend", `<div class="msg me"><div class="bub">${esc(txt)}</div></div>`); scroll(); };
      /* queue a bot message with a typing indicator */
      const botSay = (html, ms) => {
        const my = token;
        busy = busy.then(async () => {
          if (my !== token) return;
          const t = document.createElement("div"); t.className = "msg bot"; t.innerHTML = `<div class="bub typing" aria-label="${L("يكتب…", "Typing…")}"><i></i><i></i><i></i></div>`;
          log.appendChild(t); scroll();
          await wait(ms || 650);
          if (my !== token) { t.remove(); return; }
          t.innerHTML = `<div class="bub">${html}</div>`; t.classList.add("in");
          U.fillBars(t); scroll();
        });
        return busy;
      };
      const chips = (items) => `<div class="chips chips-s">${items.map(([v, label]) => `<button type="button" class="chip" data-pick="${esc(v)}">${esc(label)}</button>`).join("")}</div>`;
      const caseChips = () => chips(CASES.map((c) => ["c:" + c.k, L(c.ar, c.en)]).concat([["c:other", L(OTHER.ar, OTHER.en)]]));
      const qtyChips = (c) => chips([[0.5, L("نص طن", "½ t")], [1, L("1 طن", "1 t")], [5, L("5 طن", "5 t")], [20, L("20 طن", "20 t")], [100, L("100 طن", "100 t")]].concat(c && [0.5, 1, 5, 20, 100].indexOf(c.qty) < 0 ? [[c.qty, qtyTxt(c.qty)]] : []).map(([v, t]) => ["q:" + v, t]));
      const wilChips = () => chips(M.WIL.map((w) => ["w:" + w.k, L(w.ar, w.en)]));

      const askCase = () => botSay(`${L("هلا! أنا المستشار. وش شغلك؟", "Hi! I'm the advisor. What do you do?")}${caseChips()}`, 500);
      const askQty = () => botSay(`${L(`${L(st.c.ar, st.c.en)} — حلو. كم تحتاج تقريباً في الشهر؟`, `${st.c.en} — great. Roughly how much do you need a month?`)}${qtyChips(st.c)}`);
      const askWil = () => botSay(`${L("ووين أنت؟", "And where are you?")}${wilChips()}`);

      async function answer() {
        st.stage = "done";
        store.set("td_adv", { c: st.c.k, q: st.q, w: st.w });
        const res = advise(st.c, st.q, st.w);
        botSay(L(`تمام: ${st.c.ar} في ${M.wil(st.w).ar}، تحتاج تقريباً ${qtyTxt(st.q)} في الشهر. قارنت لك أفضل العروض:`, `OK: ${st.c.en} in ${M.wil(st.w).en}, about ${qtyTxt(st.q)} a month. I compared the best offers for you:`), 700);
        res.slice(0, 2).forEach((a, i) => botSay(answerCard(a, st.q, st.c, st.w), i ? 900 : 1100));
        botSay(`<p class="caveat-b">${icon("warn")} ${esc(L(st.c.caveatAr, st.c.caveatEn))}</p>`, 700);
        await botSay(`${L("تبي تجرّب شي ثاني؟", "Want to try something else?")}${chips([["again", L("نشاط ثاني", "Another activity")], ["q:ask", L("غيّر الكمية", "Change the amount")], ["w:ask", L("غيّر الولاية", "Change the wilayat")]])}<p class="xs dim mb0">${L("الأرقام تقديرية: أسعار النقل والمعالجة والسوق تتحدّث بعد سؤال الموردين.", "Numbers are estimates: transport, processing and market prices get updated after asking suppliers.")}</p>`, 500);
      }
      const next = () => {
        if (!st.c) { st.stage = "case"; return askCase(); }
        if (!(st.q > 0)) { st.stage = "qty"; return askQty(); }
        if (!st.w) { st.stage = "wil"; return askWil(); }
        return answer();
      };

      const onPick = (v, label) => {
        userSay(label);
        if (v === "again") { st = { stage: "case", c: null, q: null, w: st.w }; return askCase(); }
        if (v === "q:ask") { st.q = null; return next(); }
        if (v === "w:ask") { st.w = null; return next(); }
        const [k, val] = v.split(":");
        if (k === "c") {
          if (val === "other") { st.stage = "other"; return botSay(`${L("قل لي وش تسوي بكلمتين (مثلاً: «مطحنة»، «ورشة»، «مزرعة أغنام»)، أو اختر الأقرب:", "Tell me what you do in a few words (e.g. “mill”, “workshop”, “sheep farm”), or pick the closest:")}${caseChips()}<p class="xs dim mb0">${L("وإذا عندك مادة زايدة تبي تبيعها، اعرضها في", "And if you have leftover material to sell, list it on")} <a href="#/">${L("السوق", "the market")}</a>.</p>`); }
          st.c = CASES.find((c) => c.k === val); return next();
        }
        if (k === "q") { st.q = +val; return next(); }
        if (k === "w") { st.w = val; return next(); }
      };
      const onText = (txt) => {
        txt = txt.trim(); if (!txt) return;
        userSay(txt);
        const p = parse(txt);
        if (st.stage === "qty" && p.q == null) { const n = parseFloat(norm(txt)); if (n > 0) p.q = n; }
        if (p.c && (st.stage === "case" || st.stage === "other" || st.stage === "done" || p.c !== st.c)) { if (st.stage === "done") { st.q = null; } st.c = p.c; }
        if (p.q) st.q = p.q;
        if (p.w) st.w = p.w;
        if (st.stage === "done" && !p.c && !p.q && !p.w) {
          return botSay(`${L("ما فهمت. تقدر تكتب نشاط ثاني، أو كمية (مثلاً 5 طن)، أو ولاية.", "I didn't get that. Type another activity, an amount (e.g. 5 t), or a wilayat.")}${caseChips()}`);
        }
        if (!st.c) {
          st.stage = "other";
          return botSay(`${L("ما فهمت نوع شغلك تماماً. أي واحد أقرب لك؟", "I didn't quite get what you do. Which is closest?")}${caseChips()}`);
        }
        if ((st.stage === "qty" && !p.q && !p.c) || (st.stage === "wil" && !p.w && !p.c)) {
          return st.stage === "qty" ? botSay(`${L("اكتب رقم بالطن، مثلاً 5 أو «2 طن».", "Type a number in tonnes, e.g. 5 or “2 t”.")}${qtyChips(st.c)}`) : botSay(`${L("ما عرفت الولاية. اختر من هنا:", "I didn't catch the wilayat. Pick one:")}${wilChips()}`);
        }
        next();
      };

      const onClick = (e) => {
        const p = e.target.closest("[data-pick]");
        if (p && log.contains(p)) { const grp = p.parentElement; grp.querySelectorAll("button").forEach((b) => (b.disabled = true)); p.classList.add("on"); onPick(p.getAttribute("data-pick"), p.textContent); return; }
        const ex = e.target.closest("[data-ex]"); if (ex) { $("#advTxt", root).value = ""; onText(ex.getAttribute("data-ex")); return; }
        if (e.target.closest("#advReset")) { token++; busy = Promise.resolve(); log.innerHTML = ""; st = { stage: "case", c: null, q: null, w: null }; askCase(); }
      };
      const onSubmit = (e) => { e.preventDefault(); const i = $("#advTxt", root); const v = i.value; i.value = ""; onText(v); };
      root.addEventListener("click", onClick);
      $("#advForm", root).addEventListener("submit", onSubmit);
      askCase();
      return () => { token++; root.removeEventListener("click", onClick); };
    }
  };

  window.TDAdv = { parse, advise, CASES, norm };
})();
