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
        { mat: "sawdust", proc: [3, "تجفيف وغربلة", "drying and screening"], whyAr: "فرشة أرضية للحظيرة تمتص الرطوبة.", whyEn: "Floor bedding for the barn that soaks up moisture." }
      ],
      caveatAr: "فقط بودرة جافة مطحونة من قصاصات رخام أبيض نظيفة. طين قص الرخام (السلج) مو للعلف أبداً، لأن فيه بقايا أدوات القص والراتنج. واطلب فحص مختبر لكل دفعة.",
      caveatEn: "Only dry-crushed powder from clean white marble offcuts. Marble cutting slurry is never for feed: it carries blade residue and resin. Ask for a lab test of every batch." },
    { k: "feed", ar: "مصنع أعلاف", en: "Feed mill", kw: ["اعلاف", "علف", "مطحنه", "طاحونه", "طحين", "مواشي", "feed", "mill", "fodder"], qty: 10,
      need: [
        { mat: "date_pits", proc: [9, "تنظيف وتجفيف وطحن", "cleaning, drying and grinding"], whyAr: "نوى التمر المطحون مصدر طاقة وألياف يدخل في خلطات علف المواشي بدل جزء من الشعير.", whyEn: "Ground date pits add energy and fibre to livestock feed, replacing part of the barley." },
        { mat: "marble_white", proc: [2, "غربلة", "screening"], whyAr: "كالسيوم لخلطات الدواجن والمواشي.", whyEn: "Calcium for poultry and livestock mixes." }
      ],
      caveatAr: "نوى التمر جزء من الخلطة فقط (عادة حتى 10–15%) وبإشراف مختص تغذية. وبودرة الرخام لازم تكون نظيفة وجافة، مو من طين القص.",
      caveatEn: "Date pits are only part of the mix (usually up to 10–15%), with a nutritionist. Marble powder must be clean and dry, never from cutting slurry." },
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
    { k: "palm", ar: "مزرعة نخيل", en: "Date palm farm", kw: ["نخيل", "نخل", "نخله", "تربه", "سماد", "palm", "soil", "mulch", "compost", "~مزرعه", "~farm"], qty: 3,
      need: [{ mat: "palm_fronds", proc: [6, "فرم", "shredding"], whyAr: "السعف المفروم غطاء للتربة يحفظ الرطوبة ويقلّل الري، ومع الوقت يصير سماد.", whyEn: "Shredded fronds are a soil cover that keeps moisture and cuts watering, and becomes compost over time." }],
      caveatAr: "خذ السعف من مزارع سليمة (بدون سوسة النخيل الحمراء)، ولا تنقل سعف مصاب بين الولايات.", caveatEn: "Take fronds only from healthy farms (no red palm weevil), and never move infested fronds between wilayat." },
    { k: "furniture", ar: "ورشة أثاث", en: "Furniture workshop", kw: ["اثاث", "نجاره", "نجار", "خشب", "جريد", "سلال", "حرف", "furniture", "carpentry", "wood", "craft"], qty: 1,
      need: [{ mat: "palm_fronds", proc: [12, "فرز الجريد وتنظيفه وتجفيفه", "sorting, cleaning and drying the ribs"], whyAr: "الجريد المستقيم يصلح لأثاث وسلال وحرف تقليدية بدل خشب أو خيزران مستورد.", whyEn: "Straight palm ribs work for furniture, baskets and crafts instead of imported wood or cane.", newPrice: 250, newAr: "خيزران/خشب مستورد", newEn: "imported cane/wood" }],
      caveatAr: "وإذا عندك نشارة خشب نظيفة، اعرضها في السوق — مزارع الدواجن تحتاجها فرشة.", caveatEn: "And if you have clean sawdust, list it on the market — poultry farms need it as bedding." }
  ];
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
      const cands = M.listings().filter((l) => l.mat === n.mat);
      if (!cands.length) return null;
      const scored = cands.map((l) => ({ l, p: M.price(l, q, w) })).sort((a, b) => a.p.perT - b.p.perT);
      const { l, p } = scored[0];
      const proc = n.proc[0];
      const ours = p.perT + proc;
      const newP = n.newPrice || mt.newPrice;
      const save = newP ? 1 - ours / newP : null;
      return { n, mt, l, p, proc, ours, newP, newLabel: n.newPrice ? L(n.newAr, n.newEn) : L(mt.newAr, mt.newEn), save };
    }).filter(Boolean);
  }

  const qtyTxt = (q) => U.qtyPlain(q * 1000);

  function answerCard(a, q) {
    const { n, mt, l, p } = a;
    const max = Math.max(a.newP || 0, a.ours);
    return `<div class="ans">
      <div class="ans-h"><span class="ans-tx">${texture(mt.tex, l.id + "a", 120, 120)}</span><div><b>${esc(L(mt.ar, mt.en))}</b><small>${icon("pin")} ${esc(L(l.sAr || "", l.sEn || l.sAr || ""))} · ${esc(M.wilName(l.wil))} · ${p.km} ${L("كم", "km")}</small></div>${l.demo ? U.demoTag() : ""}</div>
      <p>${esc(L(n.whyAr, n.whyEn))}</p>
      <div class="ans-rows">
        <div><span>${L("سعر المادة + النقل + عمولة المشغّل", "Material + transport + operator fee")}</span><b>${U.num(U.pf(p.perT, 1))} ${U.perT()}</b></div>
        <div><span>${icon("gear")} ${L("معالجة بسيطة", "Simple processing")}: ${esc(L(n.proc[1], n.proc[2]))}</span><b>${a.proc ? "+" + U.num(U.pf(a.proc, 1)) + " " + U.perT() : U.num("0")}</b></div>
      </div>
      ${a.newP ? `<div class="cmp">
        <div class="cmp-r"><span>${L("لو اشتريتها من السوق جديدة", "If you bought it new")} <small>(${esc(a.newLabel)})</small></span><span class="cbar new"><i data-fill="${a.newP / max}"></i></span><b>~${U.num(U.pf(a.newP, 1))} ${U.perT()}</b></div>
        <div class="cmp-r"><span>${L("من هنا مع النقل والعمولة والمعالجة", "From here with transport, fee and processing")}</span><span class="cbar ours"><i data-fill="${a.ours / max}"></i></span><b>~${U.num(U.pf(a.ours, 1))} ${U.perT()}</b></div>
        ${a.save > 0 ? `<p class="save">${L("توفّر", "You save")} <b>~${U.num(nf(a.save * 100))}%</b> · ${L("تقريباً", "about")} ${U.rial((a.newP - a.ours) * q)} ${L("في الشهر", "a month")}</p>` : `<p class="save no">${L("ما فيه توفير واضح هنا — الأفضل تشتري جديد.", "No clear saving here — buying new is better.")}</p>`}
      </div>` : ""}
      <div class="row">${l.round ? `<a class="btn btn-sm btn-cu" href="#/rounds/${l.round}">${icon("rounds")} ${L("ادخل جولة التوزيع", "Join the round")}</a>` : ""}<a class="btn btn-sm btn-ghost" href="#/">${icon("market")} ${L("شوف السوق", "See the market")}</a></div>
    </div>`;
  }

  S.advisor = {
    html() {
      const ex = [L("عندي مزرعة دجاج بيّاض في القابل وأحتاج 2 طن كالسيوم بالشهر", "I run a layer farm in Al Qabil and need 2 t of calcium a month"), L("مطحنة أعلاف صغيرة في إبراء", "A small feed mill in Ibra"), L("أسوي أثاث من الجريد", "I make furniture from palm ribs")];
      return `<div class="page pg-adv">
        <section class="wrap adv">
          <div class="adv-intro" data-tilt-zone>
            <p class="eyebrow">${L("يشتغل بدون إنترنت", "Works offline")}</p>
            ${U.h3d(L("المستشار *الذكي", "The smart *advisor").split(" "))}
            <p class="lead">${L("قل له وش شغلك، وكم تحتاج بالشهر، ووين أنت. يقول لك وش يناسبك من المعروض، وكم توفّر.", "Tell it what you do, how much you need a month, and where you are. It tells you what fits from the listings, and how much you save.")}</p>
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
        botSay(L(`تمام: ${st.c.ar} في ${M.wil(st.w).ar}، تحتاج تقريباً ${qtyTxt(st.q)} في الشهر. هذا أفضل شي لك من المعروض:`, `OK: ${st.c.en} in ${M.wil(st.w).en}, about ${qtyTxt(st.q)} a month. Here is the best fit from the listings:`), 700);
        res.slice(0, 2).forEach((a, i) => botSay(answerCard(a, st.q), i ? 900 : 1100));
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
