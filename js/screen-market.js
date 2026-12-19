/* Tadweer — page 1: السوق (retail market). Hero with a 3D headline, filter chips, a swipe carousel of listings, and a bottom sheet per listing. */
(function () {
  "use strict";
  const { L, nf, esc, store, texture } = TDL;
  const { $, $$, icon, sheet, closeSheet, toast } = TDA;
  const M = TDM, U = TDU;
  const S = window.SCREENS;

  const me = () => store.get("td_me", "IBR");
  let group = "";

  const unitLabel = (l) => (l.unit === "bag" ? L(`كيس ${l.bagKg} كغ`, `${l.bagKg} kg bag`) : L("طن", "tonne"));
  const roundOf = (l) => (l.round ? M.DEMO_ROUNDS.find((r) => r.id === l.round) : null);

  function card(l, i) {
    const m = M.mat(l.mat), w = me();
    const p1 = M.price(l, 1, w);
    const small = l.unit === "bag" ? M.price(l, l.bagKg / 1000, w) : null;
    return `<button type="button" class="lc reveal" style="--d:${i}" data-open="${esc(l.id)}" aria-label="${esc(L(m.ar, m.en))} — ${esc(M.wilName(l.wil))}">
      <span class="lc-art">${texture(m.tex, l.id, 360, 220)}<span class="lc-tags">${l.demo ? U.demoTag() : `<span class="tag tag-mine">${L("عرضك", "Yours")}</span>`}${U.level(l.level)}</span>${l.round ? `<span class="lc-round">${icon("rounds")} ${L("في جولة 6 أشهر", "In a 6-month round")}</span>` : ""}</span>
      <span class="lc-bd">
        <span class="lc-name">${esc(L(m.ar, m.en))}</span>
        <span class="lc-src">${icon("pin")} ${esc(L(l.sAr || "", l.sEn || l.sAr || ""))} · ${esc(M.wilName(l.wil))}</span>
        <span class="lc-kv"><span><small>${L("متوفر", "Available")}</small><b>${U.num(nf(l.qty))} ${L("طن", "t")}</b></span><span><small>${L("سعر المادة", "Material")}</small><b>${U.num(U.pf(l.price))} <i>${U.perT()}</i></b></span></span>
        <span class="lc-price"><small>${L("واصل لك في", "Delivered to")} ${esc(M.wilName(w))}</small><b>${U.num("~" + U.pf(p1.perT, 1))} <i>${U.perT()}</i></b>${small ? `<em>${L("أو", "or")} ${U.num(U.pf(small.total, 2))} ${L("ر.ع للكيس", "OMR a bag")}</em>` : `<em>${L("أقل كمية", "From")} ${U.qty(l.minKg)}</em>`}</span>
      </span>
      <span class="lc-go" aria-hidden="true">${icon("chev")}</span>
    </button>`;
  }

  const list = () => M.listings().filter((l) => !group || M.mat(l.mat).g === group);
  function railHtml() {
    const ls = list();
    return ls.length ? ls.map(card).join("") : `<div class="empty">${L("ما فيه عروض في هذا النوع الحين.", "No listings of this kind right now.")}</div>`;
  }

  S[""] = {
    html() {
      const all = M.listings();
      const tonnes = all.reduce((s, l) => s + l.qty, 0);
      const stack = ["marble_white", "crusher_dust", "marble_chips"].map((k, i) => `<div class="tile t${i}">${texture(M.mat(k).tex, "hero" + k, 300, 380)}<span>${esc(M.matName(k))}</span></div>`).join("");
      return `<div class="page pg-market">
        <section class="hero wrap" data-tilt-zone aria-labelledby="heroH">
          <div class="hero-bg" aria-hidden="true">${texture("marble", "herobg", 1200, 500)}</div>
          <div class="hero-txt">
            <p class="eyebrow">${L("سوق بالتجزئة · شمال الشرقية", "Retail market · North Al Sharqiyah")}</p>
            <div id="heroH">${U.h3d(L("مواد خام متبقية، *بالكيس أو بالطن", "Leftover raw materials, *by the bag or tonne").split(" "))}</div>
            <p class="lead">${L("مصانع ومحاجر شمال الشرقية تعرض اللي زاد عندها. تشتري كمية صغيرة، ونوصّلها لك مع غيرك في نفس الشاحنة.", "Factories and quarries in North Al Sharqiyah list what they have left. Buy a small amount and we deliver it with others on the same truck.")}</p>
            <div class="row hero-cta"><a class="btn btn-cu" href="#offers" data-scroll>${icon("bag")} ${L("شوف العروض", "See listings")}</a><button type="button" class="btn btn-ghost" data-sell>${icon("factory")} ${L("عندك مادة؟ اعرضها", "Have material? List it")}</button></div>
            <div class="hstats">
              <div><b data-count="${all.length}">0</b><span>${L("عرض", "listings")}</span></div>
              <div><b data-count="${tonnes}">0</b><span>${L("طن معروض", "tonnes listed")}</span></div>
              <div><b data-count="6">0</b><span>${L("ولايات", "wilayat")}</span></div>
              <div><b><span data-count="${M.COMMISSION * 100}">0</span>%</b><span>${L("عمولة المشغّل (مقترح)", "operator fee (proposed)")}</span></div>
            </div>
          </div>
          <div class="hero-art" aria-hidden="true"><div class="stack" data-tilt>${stack}</div></div>
        </section>

        <section class="wrap offers" id="offers" aria-labelledby="offH">
          <div class="sec-h">
            <div><h2 id="offH" class="h2">${L("وش معروض الحين", "On offer now")}</h2><p class="muted">${L("اسحب يمين ويسار. اضغط أي عرض تشوف السعر بالتفصيل.", "Swipe sideways. Tap any listing for the full price.")}</p></div>
            <label class="me-pick">${icon("pin")}<span>${L("أنا في", "I'm in")}</span><select id="meWil" aria-label="${L("ولايتك", "Your wilayat")}">${U.wilOptions(me())}</select></label>
          </div>
          <div class="chips" role="group" aria-label="${L("نوع المادة", "Material type")}">
            <button type="button" class="chip${group ? "" : " on"}" data-g="" aria-pressed="${!group}">${L("الكل", "All")}</button>
            ${M.GROUPS.map((g) => `<button type="button" class="chip${group === g.k ? " on" : ""}" data-g="${g.k}" aria-pressed="${group === g.k}">${L(g.ar, g.en)}</button>`).join("")}
          </div>
          <div class="rail-wrap" data-rail>
            <div class="rail" id="rail" tabindex="0" aria-label="${L("العروض", "Listings")}">${railHtml()}</div>
            <div class="rail-nav"><button type="button" class="rbtn" data-prev aria-label="${L("السابق", "Previous")}">${icon("chev", "flip")}</button><button type="button" class="rbtn" data-next aria-label="${L("التالي", "Next")}">${icon("chev")}</button></div>
          </div>
        </section>

        <section class="wrap how reveal" aria-labelledby="howH">
          <div class="how-card">
            <div class="how-t"><h2 id="howH" class="h2">${L("كيف نحسب السعر؟", "How is the price made?")}</h2>
              <p>${L("نفس المعادلة في كل مكان بالموقع. ما فيه رسوم مخفية.", "The same equation everywhere on the site. No hidden fees.")}</p>
              <p class="xs">${U.commissionNote()} ${U.estTag()}</p></div>
            <div class="how-eq">${(() => { const l = M.listing("l1"); const b = M.price(l, 1, me()); return U.equation(b) + `<p class="xs muted mt1">${L("مثال: 1 طن", "Example: 1 t of")} ${esc(M.matName(l.mat))} ${L("واصل إلى", "delivered to")} ${esc(M.wilName(me()))}. ${L("الكميات الصغيرة تركب شاحنة مشتركة، فتدفع نصيبك من النقلة فقط.", "Small amounts ride a shared truck, so you pay only your share of the trip.")}</p>`; })()}</div>
          </div>
        </section>
      </div>`;
    },
    mount(root) {
      const redraw = () => {
        const rail = $("#rail", root); rail.innerHTML = railHtml(); rail.scrollLeft = 0;
        $$(".lc", rail).forEach((c) => c.classList.add("in"));
        rail.dispatchEvent(new Event("scroll"));
      };
      const onClick = (e) => {
        const g = e.target.closest("[data-g]");
        if (g) { group = g.getAttribute("data-g"); $$("[data-g]", root).forEach((b) => { const on = b === g; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); redraw(); return; }
        const o = e.target.closest("[data-open]"); if (o) { openListing(o.getAttribute("data-open")); return; }
        if (e.target.closest("[data-sell]")) { openSell(); return; }
        const sc = e.target.closest("[data-scroll]"); if (sc) { e.preventDefault(); $("#offers", root).scrollIntoView({ behavior: U.reduced() ? "auto" : "smooth", block: "start" }); }
      };
      const onChange = (e) => { if (e.target.id === "meWil") { store.set("td_me", e.target.value); redraw(); const eqb = $(".how-eq", root); if (eqb) { const l = M.listing("l1"); eqb.querySelector(".eq").outerHTML = U.equation(M.price(l, 1, me())); } } };
      root.addEventListener("click", onClick); root.addEventListener("change", onChange);
      return () => { root.removeEventListener("click", onClick); root.removeEventListener("change", onChange); };
    }
  };

  /* ---------- listing sheet: quantity → price equation → buy (retail) or join the round ---------- */
  function openListing(id) {
    const l = M.listing(id); if (!l) return;
    const m = M.mat(l.mat), r = roundOf(l), bag = l.unit === "bag";
    const step = bag ? l.bagKg : l.minKg >= 1000 ? 1000 : 250;
    let kg = Math.max(l.minKg, bag ? l.bagKg * 10 : 1000);
    const chips = bag ? [l.bagKg, l.bagKg * 10, 1000, 5000] : [l.minKg, 5000, 20000].filter((v, i, a) => a.indexOf(v) === i);
    sheet(`<div class="sh-art">${texture(m.tex, l.id + "s", 900, 260)}<div class="sh-art-t"><span class="row">${l.demo ? U.demoTag() : ""}${U.level(l.level)}</span><h2 class="sh-t">${esc(L(m.ar, m.en))}</h2><p>${icon("pin")} ${esc(L(l.sAr || "", l.sEn || l.sAr || ""))} · ${esc(M.wilName(l.wil))} · ${L("متوفر", "available")} ${U.num(nf(l.qty))} ${L("طن", "t")}</p></div></div>
      ${l.noteAr ? `<p class="caveat">${icon("shield")} ${esc(L(l.noteAr, l.noteEn))}</p>` : ""}
      <div class="sh-grid">
        <div class="field"><label for="shQty">${L("الكمية", "Quantity")} <span class="muted xs">(${L("يُباع", "sold by")} ${unitLabel(l)})</span></label>
          <div class="stepper"><button type="button" class="sbtn" data-d="-1" aria-label="${L("أقل", "Less")}">−</button><input class="inp" id="shQty" type="number" inputmode="decimal" min="${l.minKg}" max="${l.qty * 1000}" step="${step}" value="${kg}" aria-describedby="shQtyH"><span class="unit">${L("كغ", "kg")}</span><button type="button" class="sbtn" data-d="1" aria-label="${L("أكثر", "More")}">+</button></div>
          <div class="chips chips-s" id="shQtyH">${chips.map((c) => `<button type="button" class="chip" data-kg="${c}">${bag && c < 1000 ? (c === l.bagKg ? L("كيس واحد", "1 bag") : U.num(nf(c / l.bagKg)) + " " + L("كيس", "bags")) : U.qtyPlain(c)}</button>`).join("")}</div></div>
        <div class="field"><label for="shTo">${L("وين نوصّلها؟", "Deliver to")}</label><select class="inp" id="shTo">${U.wilOptions(me())}</select></div>
      </div>
      <div id="shOut" aria-live="polite"></div>
      <div class="row sh-actions">
        <button type="button" class="btn btn-cu" id="shBuy">${icon("bag")} ${L("اشترِ بالتجزئة", "Buy retail")}</button>
        ${r ? `<a class="btn btn-ghost" href="#/rounds/${r.id}">${icon("rounds")} ${L("أو ادخل جولة التوزيع", "Or join the round")}</a>` : ""}
      </div>
      <p class="xs muted mb0">${U.commissionNote()} · ${L("الطلب هنا مثال للعرض، ما فيه دفع حقيقي.", "Ordering here is a demo; no real payment.")}</p>`, (b) => {
      const inp = $("#shQty", b);
      const draw = () => {
        kg = Math.round(Math.max(l.minKg, Math.min(l.qty * 1000, +inp.value || 0)));
        const to = $("#shTo", b).value, p = M.price(l, kg / 1000, to);
        $("#shOut", b).innerHTML = U.equation(p, { d: p.total < 100 ? 2 : 0 }) +
          `<div class="sh-sub"><span>${icon("truck")} ${p.mode === "truck" ? L(`حمولة كاملة: ${p.trips} نقلة (${p.km} كم)`, `Full load: ${p.trips} trip(s) (${p.km} km)`) : L(`شاحنة مشتركة: تدفع نصيبك من النقلة (${p.km} كم)`, `Shared truck: you pay your share of the trip (${p.km} km)`)}</span>
          <span>${L("يعني", "That is")} ${U.num(U.pf(p.perT, 1))} ${U.perT()}${bag ? ` · ${U.num(U.pf(p.perKg * l.bagKg, 2))} ${L("ر.ع للكيس", "OMR a bag")}` : ""}</span></div>`;
      };
      b.addEventListener("input", (e) => { if (e.target === inp) draw(); });
      inp.addEventListener("change", () => { inp.value = kg; });
      b.addEventListener("change", (e) => { if (e.target.id === "shTo") draw(); });
      b.addEventListener("click", (e) => {
        const d = e.target.closest("[data-d]"); if (d) { inp.value = Math.max(l.minKg, kg + +d.getAttribute("data-d") * step); draw(); inp.value = kg; return; }
        const c = e.target.closest("[data-kg]"); if (c) { inp.value = c.getAttribute("data-kg"); draw(); inp.value = kg; return; }
        if (e.target.closest("#shBuy")) {
          const to = $("#shTo", b).value, p = M.price(l, kg / 1000, to);
          const pu = M.addPurchase({ listing: l.id, mat: l.mat, from: l.wil, to, kg, total: p.total, sAr: l.sAr, sEn: l.sEn });
          b.innerHTML = `<div class="done">${icon("check", "big")}<h2 class="sh-t">${L("تم الطلب", "Order placed")} ${U.demoTag()}</h2>
            <p>${U.qty(kg)} ${esc(M.matName(l.mat))} ${L("إلى", "to")} ${esc(M.wilName(to))} — ${L("الإجمالي", "total")} ${U.rial(p.total, 2)}.</p>
            <p class="muted small">${L("المشغّل يجمع طلبك مع طلبات قريبة في نفس الشاحنة، ويرسل لك موعد التوصيل.", "The operator groups your order with nearby ones on the same truck and sends you a delivery time.")}</p>
            <div class="row"><a class="btn btn-cu" href="#/certificates/buyer/${pu.id}">${icon("cert")} ${L("أنشئ شهادة الاستلام", "Make a receipt certificate")}</a><button type="button" class="btn btn-ghost" data-close>${L("تمام", "Done")}</button></div></div>`;
          toast(L("تم الطلب (مثال)", "Order placed (demo)"));
        }
      });
      draw();
    });
  }

  /* ---------- "list your material" sheet (factories and merchants) ---------- */
  function openSell() {
    sheet(`<h2 class="sh-t">${L("اعرض المادة اللي زادت عندك", "List your leftover material")}</h2>
      <p class="muted small">${L("العرض مجاني. نزورك ونتأكد من المادة، وبعدها يظهر للمشترين.", "Listing is free. We visit and check the material, then buyers see it.")}</p>
      <form id="sellF" class="sh-form" novalidate>
        <div class="field"><label for="sfMat">${L("المادة", "Material")}</label><select class="inp" id="sfMat">${U.matOptions("marble_chips")}</select></div>
        <div class="field"><label for="sfWil">${L("الولاية", "Wilayat")}</label><select class="inp" id="sfWil">${U.wilOptions("MUD")}</select></div>
        <div class="field"><label for="sfQty">${L("الكمية (طن)", "Quantity (t)")}</label><input class="inp" id="sfQty" type="number" min="1" step="1" value="50" inputmode="numeric"></div>
        <div class="field"><label for="sfPrice">${L("السعر عندك (ر.ع/طن)", "Your price (OMR/t)")}</label><input class="inp" id="sfPrice" type="number" min="0" step="0.5" value="2" inputmode="decimal"></div>
        <div class="field span2"><label for="sfName">${L("اسم المصنع أو المحل", "Factory or shop name")}</label><input class="inp" id="sfName" type="text" maxlength="60" placeholder="${L("مثلاً: ورشة رخام في سناو", "e.g. Marble workshop in Sinaw")}" autofocus></div>
        <p class="err span2" id="sfErr" role="alert"></p>
        <div class="row span2"><button type="submit" class="btn btn-cu">${icon("plus")} ${L("أضف العرض", "Add listing")}</button><button type="button" class="btn btn-ghost" data-close>${L("إلغاء", "Cancel")}</button></div>
      </form>`, (b) => {
      $("#sellF", b).addEventListener("submit", (e) => {
        e.preventDefault();
        const q = +$("#sfQty", b).value, pr = +$("#sfPrice", b).value, nm = $("#sfName", b).value.trim();
        if (!(q > 0) || !(pr >= 0) || !nm) { $("#sfErr", b).textContent = L("اكتب الكمية والسعر والاسم.", "Enter the quantity, price and name."); return; }
        M.addListing({ mat: $("#sfMat", b).value, wil: $("#sfWil", b).value, qty: Math.round(q), price: pr, sAr: nm, sEn: nm });
        closeSheet(); toast(L("أُضيف عرضك — يظهر أول القائمة", "Your listing was added — first in the list")); TDA.render({ instant: true });
      });
    });
  }
})();
