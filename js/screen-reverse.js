/* خام — page: السوق العكسي (reverse market). The buyer posts a need first; suppliers (crushers, quarries) send offers; the buyer picks one.
   No smart matching: the buyer compares offers and chooses. Choosing an offer draws the deal on the map and adds to the dashboard. */
(function () {
  "use strict";
  const { L, nf, esc, texture } = TDL;
  const { $, $$, icon, sheet, closeSheet, toast } = TDA;
  const M = TDM, U = TDU, X = TDX;
  const S = window.SCREENS;

  let filt = "";
  const tagSample = () => `<span class="tag tag-demo" title="${L("طلب نموذجي للعرض، وليس طلباً حقيقياً", "Sample request for the demo, not a real one")}">${L("نموذجي", "Sample")}</span>`;
  const tagMine = () => `<span class="tag tag-mine">${L("طلبك", "Yours")}</span>`;
  const statusChip = (q) => q.status === "chosen"
    ? `<span class="rx-st done">${icon("check")} ${L("تم اختيار عرض", "Offer chosen")}</span>`
    : `<span class="rx-st open"><i></i>${L("استقبال عروض الموردين", "Receiving supplier offers")}</span>`;
  const daysTxt = (n) => n <= 0 ? L("أُغلق", "Closed") : `${L("يغلق بعد", "Closes in")} ${U.num(n)} ${L(n === 1 ? "يوم" : n === 2 ? "يومين" : "أيام", n === 1 ? "day" : "days")}`;
  const buyerName = (q) => `${esc(L(q.buyerAr, q.buyerEn || q.buyerAr))} – ${esc(M.wilName(q.wil))}`;
  const supName = (o) => `${esc(L(o.supAr, o.supEn || o.supAr))} – ${esc(M.wilName(o.wil))}`;

  function card(q, i) {
    const m = X.rmat(q.mat);
    const best = q.offers.length ? Math.min.apply(null, q.offers.map((o) => X.offerCost(q, o).perT)) : null;
    return `<button type="button" class="rx-card reveal${q.status === "chosen" ? " is-done" : ""}" style="--d:${i}" data-q="${esc(q.id)}">
      <span class="rx-art">${texture(m.tex, "rx" + q.id, 360, 150)}<span class="rx-tags">${q.mine ? tagMine() : tagSample()}</span></span>
      <span class="rx-bd">
        <span class="rx-buyer" dir="auto">${icon("factory")} ${buyerName(q)}</span>
        <span class="rx-mat">${esc(X.rmatName(q.mat))}</span>
        <span class="rx-kv">
          <span><small>${L("الكمية", "Quantity")}</small><b>${U.num(nf(q.t))} ${L("طن", "t")}</b></span>
          <span><small>${L("التوريد", "Supply")}</small><b>${esc(X.supplyName(q.supply))}</b></span>
          <span><small>${L("العروض", "Offers")}</small><b>${U.num(q.offers.length)}</b></span>
        </span>
        <span class="rx-foot">${statusChip(q)}<span class="rx-best">${best != null ? `${L("أفضل عرض واصل", "Best delivered")} ${U.num("~" + U.pf(best, 1))} ${U.perT()}` : L("بانتظار أول عرض", "Waiting for the first offer")}</span></span>
      </span>
    </button>`;
  }

  function list() {
    const qs = X.requests().filter((q) => !filt || (filt === "open" ? q.status === "open" : filt === "chosen" ? q.status === "chosen" : q.mat === filt));
    return qs.length ? qs.map(card).join("") : `<div class="empty">${L("لا توجد طلبات بهذا التصنيف.", "No requests here.")}</div>`;
  }

  function counts() {
    const qs = X.requests();
    return { all: qs.length, open: qs.filter((q) => q.status === "open").length, offers: qs.reduce((s, q) => s + q.offers.length, 0), tonnes: qs.reduce((s, q) => s + q.t, 0) };
  }

  S.requests = {
    html() {
      const c = counts();
      const steps = [
        ["send", L("المصنع ينشر احتياجه", "The factory posts its need"), L("المادة والكمية والولاية والتوريد والجودة.", "Material, quantity, wilayat, supply and quality.")],
        ["factory", L("الكسارات والمحاجر تقدّم عروضها", "Crushers and quarries send offers"), L("السعر والكمية وموعد التوريد، وتظهر التكلفة واصلة.", "Price, quantity and timing, with the delivered cost shown.")],
        ["check", L("المصنع يختار الأنسب", "The factory picks the best fit"), L("بدون مطابقة آلية: هو يقارن ويقرّر.", "No automatic matching: the buyer compares and decides.")]
      ];
      return `<div class="page pg-rx">
        <section class="wrap phead3d rx-head" data-tilt-zone>
          <p class="eyebrow">${L("السوق العكسي · المشتري يبدأ", "Reverse market · the buyer goes first")}</p>
          ${U.h3d(L("طلبات *الشراء", "Purchase *requests").split(" "))}
          <p class="lead">${L("بدل ما يعرض المورّد مادته وينتظر، المصنع ينشر حاجته أولاً. هكذا نعرف الطلب الحقيقي في السوق قبل توفير المادة.", "Instead of a supplier listing and waiting, the factory posts its need first. We learn the real demand before the material is moved.")}</p>
          <div class="steps3">${steps.map(([ic, t, d], i) => `<div class="st reveal" style="--d:${i}"><span class="st-n">${U.num(i + 1)}</span>${icon(ic)}<div><b>${t}</b><p>${d}</p></div></div>`).join("")}</div>
          <div class="rx-bar">
            <div class="hstats rx-stats">
              <div><b data-count="${c.all}">0</b><span>${L("طلب شراء", "requests")}</span></div>
              <div><b data-count="${c.open}">0</b><span>${L("يستقبل عروضاً", "open")}</span></div>
              <div><b data-count="${c.offers}">0</b><span>${L("عرض من الموردين", "supplier offers")}</span></div>
              <div><b data-count="${c.tonnes}">0</b><span>${L("طن مطلوب", "tonnes wanted")}</span></div>
            </div>
            <button type="button" class="btn btn-cu" data-post>${icon("plus")} ${L("انشر طلب شراء", "Post a request")}</button>
          </div>
        </section>

        <section class="wrap" aria-label="${L("الطلبات", "Requests")}">
          <div class="rx-filters chips chips-s" role="group" aria-label="${L("تصفية", "Filter")}">
            ${[["", L("الكل", "All")], ["open", L("تستقبل عروضاً", "Open")], ["chosen", L("تم الاختيار", "Chosen")]].concat(X.RMATS.map((m) => [m.k, L(m.ar, m.en)])).map(([k, t]) => `<button type="button" class="chip${filt === k ? " on" : ""}" data-f="${esc(k)}" aria-pressed="${filt === k}">${esc(t)}</button>`).join("")}
          </div>
          <div class="rx-grid" id="rxGrid">${list()}</div>
          <p class="xs muted rx-note">${icon("shield")} ${L("الطلبات والعروض هنا نماذج للعرض بأسماء عامة (نوع المنشأة والولاية)، ولا تمثّل طلبات حقيقية من منشآت بعينها. الاستخدامات تخضع للمواصفات والفحص.", "Requests and offers here are samples with generic names (type and wilayat), not real requests from specific companies. Uses are subject to specifications and testing.")}</p>
        </section>
      </div>`;
    },
    mount(root, params) {
      const grid = $("#rxGrid", root);
      const redraw = () => { grid.innerHTML = list(); $$(".reveal", grid).forEach((e) => e.classList.add("in")); };
      const onClick = (e) => {
        const f = e.target.closest("[data-f]");
        if (f) { filt = f.getAttribute("data-f"); $$("[data-f]", root).forEach((b) => { const on = b === f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); redraw(); return; }
        const c = e.target.closest("[data-q]"); if (c) { openReq(c.getAttribute("data-q")); return; }
        if (e.target.closest("[data-post]")) postForm();
      };
      root.addEventListener("click", onClick);
      if (params && params[0]) setTimeout(() => openReq(params[0]), 50);
      return () => root.removeEventListener("click", onClick);
    }
  };

  function rerender() { TDA.render({ instant: true }); }

  /* ---------- a request: details, offers, choose, or send an offer as a supplier ---------- */
  function openReq(id) {
    const q = X.request(id); if (!q) return;
    const m = X.rmat(q.mat);
    const offers = q.offers.map((o) => ({ o, c: X.offerCost(q, o) })).sort((a, b) => a.c.perT - b.c.perT);
    const bestId = offers.length ? offers[0].o.id : null;
    const offerRow = ({ o, c }) => {
      const chosen = q.chosen === o.id;
      return `<li class="rx-of${chosen ? " chosen" : ""}${o.id === bestId && !q.chosen ? " best" : ""}">
        <div class="rx-of-h"><b>${supName(o)}</b>${o.mine ? `<span class="tag tag-mine">${L("عرضك", "Yours")}</span>` : ""}${o.id === bestId ? `<span class="tag tag-est">${L("الأقل تكلفة واصلاً", "Lowest delivered")}</span>` : ""}</div>
        <div class="rx-of-kv">
          <span><small>${L("سعر المادة", "Material")}</small><b>${U.num(U.pf(o.price))} ${U.perT()}</b></span>
          <span><small>${L("الكمية", "Qty")}</small><b>${U.num(nf(c.t))} ${L("طن", "t")}${o.t < q.t ? ` <em>${L("جزئي", "partial")}</em>` : ""}</b></span>
          <span><small>${L("المسافة", "Distance")}</small><b>${U.num(nf(c.km))} ${L("كم", "km")}</b></span>
          <span><small>${L("التوريد خلال", "Ready in")}</small><b>${U.num(o.days)} ${L("أيام", "days")}</b></span>
        </div>
        <div class="rx-of-eq">${U.equation({ material: c.material, transport: c.transport, commission: c.commission, total: c.total }, { small: true, d: 0 })}<span class="rx-pt">${L("واصل", "Delivered")} ≈ <b>${U.num(U.pf(c.perT, 2))}</b> ${U.perT()}</span></div>
        ${q.status === "open" ? `<button type="button" class="btn btn-dark btn-sm" data-choose="${esc(o.id)}">${icon("check")} ${L("اختيار هذا العرض", "Choose this offer")}</button>` : chosen ? `<span class="rx-st done">${icon("check")} ${L("العرض المختار", "Chosen offer")}</span>` : ""}
      </li>`;
    };
    sheet(`<div class="rx-sheet">
      <div class="rx-sh-art">${texture(m.tex, "rx" + q.id, 640, 160)}<span class="rx-tags">${q.mine ? tagMine() : tagSample()}</span></div>
      <p class="eyebrow">${L("طلب شراء", "Purchase request")} · ${buyerName(q)}</p>
      <h2 class="sh-t">${esc(X.rmatName(q.mat))}</h2>
      <table class="rx-spec"><tbody>
        <tr><th>${L("المادة المطلوبة", "Material")}</th><td>${esc(X.rmatName(q.mat))}</td></tr>
        <tr><th>${L("الكمية", "Quantity")}</th><td>${U.num(nf(q.t))} ${L("طن", "t")}</td></tr>
        <tr><th>${L("الموقع", "Location")}</th><td>${esc(M.wilName(q.wil))}</td></tr>
        <tr><th>${L("التوريد", "Supply")}</th><td>${esc(X.supplyName(q.supply))}</td></tr>
        <tr><th>${L("الجودة", "Quality")}</th><td>${esc(L(q.qualAr || "", q.qualEn || q.qualAr || ""))}</td></tr>
        <tr><th>${L("حالة الطلب", "Status")}</th><td>${statusChip(q)} <span class="xs muted">${q.status === "open" ? daysTxt(q.days) : ""}</span></td></tr>
      </tbody></table>
      <h3 class="rx-h3">${L("عروض الموردين", "Supplier offers")} <span class="muted">(${U.num(q.offers.length)})</span></h3>
      ${offers.length ? `<ol class="rx-ofs">${offers.map(offerRow).join("")}</ol>` : `<p class="muted">${L("لا توجد عروض بعد. جرّب تقديم عرض كمورّد بالأسفل.", "No offers yet. Try sending one as a supplier below.")}</p>`}
      <p class="xs muted">${L("السعر الواصل = سعر المادة + النقل + عمولة المشغّل. النقل تقديري حسب المسافة بين الولايات.", "Delivered = material + transport + operator fee. Transport is estimated from the distance between wilayat.")}</p>
      ${q.status === "open" ? `<details class="rx-offer-form"><summary>${icon("factory")} ${L("أنا مورّد: قدّم عرضاً على هذا الطلب", "I'm a supplier: send an offer")}</summary>
        <form id="ofForm" class="rx-form" novalidate>
          <div class="rx-f2">
            <div class="field"><label for="ofSup">${L("نوع المنشأة", "Facility type")}</label><select id="ofSup" class="inp">${["كسارة|Crusher", "محجر|Quarry", "مصنع أحجار|Stone factory", "محجر رخام|Marble quarry"].map((s) => { const [a, e] = s.split("|"); return `<option value="${esc(s)}">${esc(L(a, e))}</option>`; }).join("")}</select></div>
            <div class="field"><label for="ofWil">${L("الولاية", "Wilayat")}</label><select id="ofWil" class="inp">${U.wilOptions(q.wil)}</select></div>
            <div class="field"><label for="ofPrice">${L("السعر (ر.ع/طن)", "Price (OMR/t)")}</label><input id="ofPrice" class="inp" type="number" inputmode="decimal" min="0" step="0.1" value="${m.est}"></div>
            <div class="field"><label for="ofT">${L("الكمية (طن)", "Quantity (t)")}</label><input id="ofT" class="inp" type="number" inputmode="numeric" min="1" step="1" value="${q.t}"></div>
          </div>
          <button type="submit" class="btn btn-cu">${icon("send")} ${L("إرسال العرض", "Send offer")}</button>
        </form></details>` : ""}
    </div>`, (b) => {
      b.addEventListener("click", (e) => {
        const ch = e.target.closest("[data-choose]"); if (!ch) return;
        X.choose(q.id, ch.getAttribute("data-choose"));
        closeSheet(); rerender();
        const o = q.offers.find((x) => x.id === ch.getAttribute("data-choose"));
        toast(L(`تم اختيار عرض ${o ? L(o.supAr, o.supEn) + " – " + M.wilName(o.wil) : ""}. ظهرت الصفقة على الخريطة وزادت أرقام اللوحة.`, "Offer chosen. The deal is now on the map and the dashboard went up."));
        showDealCta(q.id);
      });
      const f = $("#ofForm", b);
      if (f) f.addEventListener("submit", (e) => {
        e.preventDefault();
        const price = +$("#ofPrice", b).value, t = Math.round(+$("#ofT", b).value);
        if (!(price > 0) || !(t > 0)) { toast(L("اكتب سعراً وكمية أكبر من صفر", "Enter a price and quantity above zero")); return; }
        const [a, en] = $("#ofSup", b).value.split("|");
        X.addOffer(q.id, { supAr: a, supEn: en, wil: $("#ofWil", b).value, price, t: Math.min(t, q.t * 3), days: 5 });
        toast(L("وصل عرضك للمصنع", "Your offer reached the factory"));
        rerender(); openReq(q.id);
      });
    }, { wide: true });
  }

  /* after choosing: a small card that leads to the map / dashboard (the story of the demo) */
  function showDealCta(qid) {
    const app = $("#app"); const old = $(".rx-cta", app); if (old) old.remove();
    const el = document.createElement("div");
    el.className = "rx-cta wrap";
    el.innerHTML = `<div class="card-xl dark rx-cta-in"><div><b>${L("الصفقة تمت عبر المنصة", "The deal went through the platform")}</b><p class="dim mb0">${L("شوف خط الصفقة على خريطة الترابط، والأرقام الجديدة في لوحة المؤشرات.", "See the deal line on the map and the new numbers on the dashboard.")}</p></div>
      <div class="row"><a class="btn btn-cu" href="#/map/deal/${encodeURIComponent(qid)}">${icon("pin")} ${L("على الخريطة", "On the map")}</a><a class="btn btn-glass" href="#/dashboard">${icon("coin")} ${L("لوحة المؤشرات", "Dashboard")}</a></div></div>`;
    const sec = $(".rx-head", app); if (sec) sec.after(el);
    el.scrollIntoView({ behavior: U.reduced() ? "auto" : "smooth", block: "center" });
    const a = el.querySelector("a"); if (a) a.focus({ preventScroll: true });
  }

  /* ---------- post a new request (buyer) ---------- */
  function postForm() {
    sheet(`<h2 class="sh-t">${L("انشر طلب شراء", "Post a purchase request")}</h2>
      <p class="muted">${L("اكتب احتياجك، وتصلك عروض الكسارات والمحاجر. يُحفظ في هذا المتصفح فقط.", "Describe your need and crushers and quarries will send offers. Saved in this browser only.")}</p>
      <form id="rqForm" class="rx-form" novalidate>
        <div class="rx-f2">
          <div class="field"><label for="rqBuyer">${L("نوع منشأتك", "Your facility")}</label><select id="rqBuyer" class="inp">${["مصنع إنترلوك|Interlock factory", "مصنع بلوك|Block factory", "مصنع خرسانة جاهزة|Ready-mix plant", "ورشة ديكور|Decor workshop", "مشروع تنسيق حدائق|Landscaping project", "مصنع دهانات ومعاجين|Paint & putty plant"].map((s) => { const [a, e] = s.split("|"); return `<option value="${esc(s)}">${esc(L(a, e))}</option>`; }).join("")}</select></div>
          <div class="field"><label for="rqMat">${L("المادة المطلوبة", "Material")}</label><select id="rqMat" class="inp">${X.RMATS.map((m) => `<option value="${m.k}">${esc(L(m.ar, m.en))}</option>`).join("")}</select></div>
          <div class="field"><label for="rqT">${L("الكمية (طن)", "Quantity (t)")}</label><input id="rqT" class="inp" type="number" inputmode="numeric" min="1" step="1" value="20"></div>
          <div class="field"><label for="rqWil">${L("الموقع", "Location")}</label><select id="rqWil" class="inp">${U.wilOptions("IBR")}</select></div>
          <div class="field"><label for="rqSup">${L("التوريد", "Supply")}</label><select id="rqSup" class="inp">${X.SUPPLY.map((s) => `<option value="${s.k}"${s.k === "monthly" ? " selected" : ""}>${esc(L(s.ar, s.en))}</option>`).join("")}</select></div>
          <div class="field"><label for="rqDays">${L("مدة استقبال العروض (أيام)", "Offers open for (days)")}</label><input id="rqDays" class="inp" type="number" inputmode="numeric" min="1" max="60" value="7"></div>
        </div>
        <div class="field"><label for="rqQual">${L("الجودة", "Quality")}</label><input id="rqQual" class="inp" type="text" value="${esc(L("حسب المواصفات المطلوبة", "As specified"))}"></div>
        <button type="submit" class="btn btn-cu btn-block">${icon("send")} ${L("نشر الطلب", "Post request")}</button>
      </form>`, (b) => {
      $("#rqForm", b).addEventListener("submit", (e) => {
        e.preventDefault();
        const t = Math.round(+$("#rqT", b).value);
        if (!(t > 0)) { toast(L("اكتب كمية أكبر من صفر", "Enter a quantity above zero")); return; }
        const [a, en] = $("#rqBuyer", b).value.split("|");
        const id = X.addRequest({ buyerAr: a, buyerEn: en, mat: $("#rqMat", b).value, t, wil: $("#rqWil", b).value, supply: $("#rqSup", b).value, qualAr: $("#rqQual", b).value.trim() || "حسب المواصفات المطلوبة", qualEn: $("#rqQual", b).value.trim() || "As specified", days: Math.max(1, Math.round(+$("#rqDays", b).value || 7)) });
        closeSheet(); filt = ""; rerender();
        toast(L("نُشر طلبك. الحالة: استقبال عروض الموردين", "Request posted. Status: receiving offers"));
        setTimeout(() => openReq(id), 420);
      });
    }, { wide: true });
  }
})();
