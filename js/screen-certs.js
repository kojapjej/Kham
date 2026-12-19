/* Tadweer — page 4: الشهادات. Two printable certificates, filled from a form or from a completed round / purchase:
   - شهادة تخلّص (for the selling factory)   - شهادة استلام واستخدام (for the buyer) */
(function () {
  "use strict";
  const { L, nf, esc, store, texture, hash } = TDL;
  const { $, $$, icon, toast } = TDA;
  const M = TDM, U = TDU;
  const S = window.SCREENS;

  const USE = {
    marble_white: ["كالسيوم لعلف الدجاج البيّاض", "Calcium for layer-hen feed"], marble_chips: ["حبيبات لبلاط التيرازو", "Grit for terrazzo tiles"],
    crusher_dust: ["بدل جزء من الرمل في خلطة الطابوق", "Part of the sand in the block mix"], cd_waste: ["ردم وطبقة أساس للطرق", "Fill and road sub-base"],
    palm_fronds: ["غطاء تربة لمزرعة نخيل", "Soil cover for a palm farm"], date_pits: ["جزء من خلطة أعلاف المواشي", "Part of a livestock feed mix"],
    sawdust: ["فرشة أرضية لحظائر الدواجن", "Bedding for poultry barns"], steel_scrap: ["إعادة صهر داخل عُمان", "Re-melting inside Oman"]
  };
  const useOf = (k) => { const u = USE[k] || USE.marble_white; return L(u[0], u[1]); };
  const today = () => new Date().toISOString().slice(0, 10);
  const permit = (seed) => "BEAH-TP-" + (hash("p" + seed) % 90000 + 10000);

  function defaults(type) {
    if (type === "seller") return { factory: L("مصنع قص رخام أبيض", "White marble cutting plant"), wil: "MUD", mat: "marble_white", qty: 200, mode: "many", to: "", n: 9, date: today(), permit: permit("s1"), seed: "s1" };
    return { buyer: L("مزرعة دجاج بيّاض", "Layer-hen farm"), wil: "QAB", mat: "marble_white", qty: 2, unit: "t", source: L("مصنع قص رخام أبيض", "White marble cutting plant"), swil: "MUD", use: useOf("marble_white"), date: today(), seed: "b1" };
  }

  /* fill from a completed round or purchase */
  function fromParams(type, id) {
    if (type === "seller" && id) {
      const r = M.DEMO_ROUNDS.find((x) => x.id === id); if (!r) return null;
      const lr = store.get("td_lastround", null);
      const done = lr && lr.id === r.id;
      return { factory: L(r.sAr, r.sEn), wil: r.wil, mat: r.mat, qty: +(done ? lr.filledKg / 1000 : r.capacityT).toFixed(3), mode: "many", to: "", n: done ? lr.buyers : r.pledges.length, date: today(), permit: permit(r.id), seed: "s-" + r.id + (done ? lr.ts : "") };
    }
    if (type === "buyer" && id) {
      if (id.indexOf("round-") === 0) {
        const r = M.DEMO_ROUNDS.find((x) => x.id === id.slice(6)); const lr = store.get("td_lastround", null);
        if (!r || !lr || lr.id !== r.id || !lr.me) return null;
        return { buyer: L("مشتري صغير (أنت)", "Small buyer (you)"), wil: lr.me.wil, mat: r.mat, qty: lr.me.kg >= 1000 ? +(lr.me.kg / 1000).toFixed(3) : lr.me.kg, unit: lr.me.kg >= 1000 ? "t" : "kg", source: L(r.sAr, r.sEn), swil: r.wil, use: useOf(r.mat), date: today(), seed: "b-" + r.id + lr.ts };
      }
      const p = M.purchases().find((x) => x.id === id); if (!p) return null;
      return { buyer: L("مشتري صغير (أنت)", "Small buyer (you)"), wil: p.to, mat: p.mat, qty: p.kg >= 1000 ? +(p.kg / 1000).toFixed(3) : p.kg, unit: p.kg >= 1000 ? "t" : "kg", source: L(p.sAr || "", p.sEn || p.sAr || ""), swil: p.from, use: useOf(p.mat), date: today(), seed: "b-" + p.id };
    }
    return null;
  }

  const kgOf = (d) => (d.unit === "kg" ? +d.qty : +d.qty * 1000);
  const dateTxt = (s) => { const t = Date.parse(s); return isNaN(t) ? "—" : U.fmtDate(t); };

  function cert(type, d) {
    const seller = type === "seller";
    const refNo = U.ref(seller ? "TD-D" : "TD-R", d.seed + type);
    const m = esc(M.matName(d.mat));
    const q = seller ? U.qty(+d.qty * 1000) : U.qty(kgOf(d));
    const name = (x) => `<b class="fillin">${esc(x || "—")}</b>`;
    const body = seller
      ? L(`نشهد بأن ${name(d.factory)} في ولاية ${name(M.wil(d.wil).ar)} تخلّص من <b class="fillin">${q}</b> من <b class="fillin">${m}</b> بطريقة سليمة، وسُلّمت ${d.mode === "one" ? "إلى " + name(d.to) : `<b class="fillin">موزّعة على ${U.num(nf(+d.n || 0))} مشترين</b>`} في شمال الشرقية لإعادة استخدامها، بدل رميها أو تخزينها.`,
          `This certifies that ${name(d.factory)} in ${name(M.wil(d.wil).en)} disposed of <b class="fillin">${q}</b> of <b class="fillin">${m}</b> properly, delivered ${d.mode === "one" ? "to " + name(d.to) : `<b class="fillin">split among ${U.num(nf(+d.n || 0))} buyers</b>`} in North Al Sharqiyah for reuse, instead of dumping or storing it.`)
      : L(`نشهد بأن ${name(d.buyer)} في ولاية ${name(M.wil(d.wil).ar)} استلم <b class="fillin">${q}</b> من <b class="fillin">${m}</b> مصدرها ${name(d.source)} (${esc(M.wil(d.swil).ar)})، لاستخدامها في: ${name(d.use)}.`,
          `This certifies that ${name(d.buyer)} in ${name(M.wil(d.wil).en)} received <b class="fillin">${q}</b> of <b class="fillin">${m}</b> from ${name(d.source)} (${esc(M.wil(d.swil).en)}), to be used for: ${name(d.use)}.`);
    const facts = seller
      ? [[L("الرقم المرجعي", "Reference"), refNo], [L("تصريح نقل من بيئة", "Transport permit (Environment Authority)"), esc(d.permit || "—")], [L("التاريخ", "Date"), dateTxt(d.date)], [L("الولاية", "Wilayat"), esc(M.wilName(d.wil))]]
      : [[L("الرقم المرجعي", "Reference"), refNo], [L("المصدر", "Source"), esc(d.source || "—")], [L("التاريخ", "Date"), dateTxt(d.date)], [L("الاستخدام", "Use"), esc(d.use || "—")]];
    return `<article class="cert" aria-label="${seller ? L("شهادة تخلّص", "Disposal certificate") : L("شهادة استلام", "Receipt certificate")}">
      <div class="cert-wm" aria-hidden="true">${texture("marble", "cert" + type, 800, 560)}</div>
      <div class="cert-in">
        <header class="cert-top"><span class="cert-brand"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#1E2227"/><path d="M11 25.5 20 11l9 14.5" fill="none" stroke="#F3F0EA" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M14.5 29h11" stroke="#B8742A" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="21.5" r="2.4" fill="#B8742A"/></svg><span><b>${L("تدوير صناعي", "Tadweer")}</b><small>${L("شمال الشرقية · سلطنة عُمان", "North Al Sharqiyah · Oman")}</small></span></span><span class="cert-no" dir="ltr">${refNo}</span></header>
        <p class="cert-kicker">${seller ? L("للمصنع البائع", "For the selling factory") : L("للمشتري · للمستثمرين وتقارير الاستدامة والمحتوى المحلي", "For the buyer · for investors, ESG and local-content reports")}</p>
        <h2 class="cert-title">${seller ? L("شهادة تخلّص من مواد خام متبقية", "Certificate of Disposal of Leftover Raw Materials") : L("شهادة استلام واستخدام مواد خام متبقية", "Certificate of Receipt and Use of Leftover Raw Materials")}</h2>
        <p class="cert-body">${body}</p>
        <dl class="cert-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
        <footer class="cert-foot">
          <div class="cert-qr">${U.qr(refNo, 92)}<small>${L("رمز تحقق تجريبي", "Demo verification code")}</small></div>
          <div class="cert-sign"><span>${L("المشغّل", "Operator")}</span><i></i><small>${L("فريق تدوير صناعي", "Tadweer team")}</small></div>
          <div class="cert-seal" aria-hidden="true"><span>${L("تدوير", "TADWEER")}</span></div>
        </footer>
        <p class="cert-note">${L("نموذج تجريبي من مشروع طلابي — ليست وثيقة رسمية.", "A demo from a student project — not an official document.")}</p>
      </div>
    </article>`;
  }

  function form(type, d) {
    const f = (id, label, input, cls) => `<div class="field ${cls || ""}"><label for="${id}">${label}</label>${input}</div>`;
    const txt = (id, v, extra) => `<input class="inp" id="${id}" name="${id}" type="text" maxlength="70" value="${esc(v == null ? "" : v)}" ${extra || ""}>`;
    if (type === "seller") return `<form class="cf" id="cf" novalidate>
      ${f("factory", L("اسم المصنع البائع", "Selling factory"), txt("factory", d.factory), "span2")}
      ${f("wil", L("الولاية", "Wilayat"), `<select class="inp" id="wil" name="wil">${U.wilOptions(d.wil)}</select>`)}
      ${f("mat", L("المادة", "Material"), `<select class="inp" id="mat" name="mat">${U.matOptions(d.mat)}</select>`)}
      ${f("qty", L("الكمية (طن)", "Quantity (t)"), `<input class="inp" id="qty" name="qty" type="number" min="0" step="0.001" value="${esc(d.qty)}" inputmode="decimal">`)}
      ${f("date", L("التاريخ", "Date"), `<input class="inp" id="date" name="date" type="date" value="${esc(d.date)}">`)}
      <fieldset class="field span2 seg-f"><legend>${L("سُلّمت إلى", "Delivered to")}</legend><div class="seg"><label><input type="radio" name="mode" value="many"${d.mode !== "one" ? " checked" : ""}> ${L("عدة مشترين", "Many buyers")}</label><label><input type="radio" name="mode" value="one"${d.mode === "one" ? " checked" : ""}> ${L("مشتري واحد", "One buyer")}</label></div></fieldset>
      ${d.mode === "one" ? f("to", L("اسم المشتري", "Buyer name"), txt("to", d.to), "span2") : f("n", L("عدد المشترين", "Number of buyers"), `<input class="inp" id="n" name="n" type="number" min="1" step="1" value="${esc(d.n)}" inputmode="numeric">`)}
      ${f("permit", L("رقم تصريح النقل من بيئة", "Environment Authority transport permit no."), txt("permit", d.permit, 'dir="ltr"'), d.mode === "one" ? "span2" : "")}
    </form>`;
    return `<form class="cf" id="cf" novalidate>
      ${f("buyer", L("اسم المشتري", "Buyer"), txt("buyer", d.buyer), "span2")}
      ${f("wil", L("ولاية المشتري", "Buyer's wilayat"), `<select class="inp" id="wil" name="wil">${U.wilOptions(d.wil)}</select>`)}
      ${f("mat", L("المادة", "Material"), `<select class="inp" id="mat" name="mat">${U.matOptions(d.mat)}</select>`)}
      ${f("qty", L("الكمية", "Quantity"), `<div class="qrow"><input class="inp" id="qty" name="qty" type="number" min="0" step="0.001" value="${esc(d.qty)}" inputmode="decimal"><select class="inp" id="unit" name="unit" aria-label="${L("الوحدة", "Unit")}"><option value="t"${d.unit !== "kg" ? " selected" : ""}>${L("طن", "t")}</option><option value="kg"${d.unit === "kg" ? " selected" : ""}>${L("كغ", "kg")}</option></select></div>`)}
      ${f("date", L("التاريخ", "Date"), `<input class="inp" id="date" name="date" type="date" value="${esc(d.date)}">`)}
      ${f("source", L("المصدر (المصنع)", "Source (factory)"), txt("source", d.source))}
      ${f("swil", L("ولاية المصدر", "Source wilayat"), `<select class="inp" id="swil" name="swil">${U.wilOptions(d.swil)}</select>`)}
      ${f("use", L("الاستخدام", "Use"), txt("use", d.use), "span2")}
    </form>`;
  }

  S.certificates = {
    html(params) {
      const type = params[0] === "buyer" ? "buyer" : "seller";
      const saved = store.get("td_cert", {});
      const fromP = fromParams(type, params[1]);
      const d = fromP || saved[type] || defaults(type);
      const lr = store.get("td_lastround", null), pu = M.purchases()[0];
      return `<div class="page pg-certs">
        <section class="wrap cert-head" data-tilt-zone>
          <p class="eyebrow">${L("قابلة للطباعة", "Printable")}</p>
          ${U.h3d(L("الشهادات", "Certificates").split(" "))}
          <p class="lead">${L("كل عملية في المنصة تطلع لها شهادة: للمصنع اللي تخلّص من المادة، وللمشتري اللي استلمها واستخدمها.", "Every deal on the platform gets a certificate: for the factory that disposed of the material, and for the buyer who received and used it.")}</p>
        </section>
        <section class="wrap cert-wrap">
          <div class="cert-side no-print">
            <div class="tabs" role="tablist" aria-label="${L("نوع الشهادة", "Certificate type")}">
              <a role="tab" href="#/certificates/seller" class="tab${type === "seller" ? " on" : ""}" aria-selected="${type === "seller"}">${icon("factory")}<span><b>${L("شهادة تخلّص", "Disposal")}</b><small>${L("للمصنع البائع", "for the selling factory")}</small></span></a>
              <a role="tab" href="#/certificates/buyer" class="tab${type === "buyer" ? " on" : ""}" aria-selected="${type === "buyer"}">${icon("bag")}<span><b>${L("شهادة استلام", "Receipt")}</b><small>${L("للمشتري", "for the buyer")}</small></span></a>
            </div>
            <div class="card-xl cf-card">
              ${fromP ? `<p class="okline small">${icon("check")} ${type === "seller" || (params[1] || "").indexOf("round-") === 0 ? L("معبّأة من الجولة اللي أغلقتها", "Filled from the round you closed") : L("معبّأة من شرائك", "Filled from your purchase")}</p>` : ""}
              <div class="row prefill">${type === "seller" ? (lr ? `<a class="chip" href="#/certificates/seller/${lr.id}">${icon("rounds")} ${L("من آخر جولة أغلقتها", "From the last round you closed")}</a>` : `<a class="chip" href="#/rounds">${icon("rounds")} ${L("أغلق جولة تجريبية أولاً", "Close a demo round first")}</a>`) : `${lr && lr.me ? `<a class="chip" href="#/certificates/buyer/round-${lr.id}">${icon("rounds")} ${L("من آخر جولة", "From the last round")}</a>` : ""}${pu ? `<a class="chip" href="#/certificates/buyer/${pu.id}">${icon("bag")} ${L("من آخر شراء", "From the last purchase")}</a>` : `<a class="chip" href="#/">${icon("bag")} ${L("اشترِ من السوق أولاً", "Buy on the market first")}</a>`}`}</div>
              <div id="cfBox">${form(type, d)}</div>
              <div class="row">
                <button type="button" class="btn btn-cu" id="cGen">${icon("spark")} ${L("أنشئ الشهادة", "Generate certificate")}</button>
                <button type="button" class="btn btn-dark" id="cPrint">${icon("print")} ${L("اطبع", "Print")}</button>
              </div>
              <p class="xs muted mb0">${L("الطباعة تطلع الشهادة وحدها. تقدر تحفظها PDF من نافذة الطباعة.", "Printing shows only the certificate. You can save it as PDF from the print dialog.")}</p>
            </div>
          </div>
          <div class="cert-stage" id="certOut" aria-live="polite">${cert(type, d)}</div>
        </section>
      </div>`;
    },
    mount(root, params) {
      const type = params[0] === "buyer" ? "buyer" : "seller";
      const saved = store.get("td_cert", {});
      let d = fromParams(type, params[1]) || saved[type] || defaults(type);
      const read = () => {
        const f = $("#cf", root); if (!f) return;
        const v = (n) => { const el = f.elements[n]; return el ? el.value : undefined; };
        const nd = Object.assign({}, d);
        ["factory", "to", "buyer", "source", "use", "permit", "wil", "swil", "mat", "unit", "date"].forEach((k) => { const x = v(k); if (x !== undefined) nd[k] = x.trim ? x.trim() : x; });
        ["qty", "n"].forEach((k) => { const x = v(k); if (x !== undefined) nd[k] = Math.max(0, +x || 0); });
        const mode = f.querySelector('input[name="mode"]:checked'); if (mode) nd.mode = mode.value;
        if (nd.mat !== d.mat && type === "buyer" && (!nd.use || nd.use === useOf(d.mat))) { nd.use = useOf(nd.mat); const u = f.elements.use; if (u) u.value = nd.use; }
        const modeChanged = nd.mode !== d.mode;
        d = nd;
        saved[type] = d; store.set("td_cert", saved);
        if (modeChanged) $("#cfBox", root).innerHTML = form(type, d);
        $("#certOut", root).innerHTML = cert(type, d);
      };
      const onInput = (e) => { if (e.target.closest("#cf")) read(); };
      const onClick = (e) => {
        if (e.target.closest("#cGen")) {
          read(); d.seed = String(Date.now()); saved[type] = d; store.set("td_cert", saved);
          const out = $("#certOut", root); out.innerHTML = cert(type, d);
          const c = out.querySelector(".cert"); c.classList.add("gen");
          if (window.innerWidth < 980) out.scrollIntoView({ behavior: U.reduced() ? "auto" : "smooth", block: "start" });
          toast(L("أُنشئت الشهادة برقم مرجعي جديد", "Certificate generated with a new reference")); return;
        }
        if (e.target.closest("#cPrint")) { read(); U.printPage(); }
      };
      root.addEventListener("input", onInput); root.addEventListener("change", onInput); root.addEventListener("click", onClick);
      if (params[1]) { saved[type] = d; store.set("td_cert", saved); }
      return () => { root.removeEventListener("input", onInput); root.removeEventListener("change", onInput); root.removeEventListener("click", onClick); };
    }
  };
})();
