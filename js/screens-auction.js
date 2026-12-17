/* Tadweer — HOME: the weekly auction (one session every Sunday 12:00 Muscat; sealed bids; pay-as-bid per lot) */
(function () {
  "use strict";
  const T = TDL, { L, nf, esc } = TDL;
  const { $, $$, icon, modal, closeModal, toast } = TDA;
  const M = TDM, U = TDU;
  const S = window.SCREENS;

  const who = (code) => (code === "YOU" ? `<span class="code me">${L("أنت", "You")}</span>` : `<span class="code">${esc(code)}</span>`);
  const tUnit = () => L("طن", "t");

  function lotCard(lot, bidsN, mine) {
    const site = lot.site;
    const origin = lot.user ? L("لوتك", "Your lot") + (lot.pickup ? " · " + esc(lot.pickup) : "") : `${esc(window.TDtype ? TDtype(site.type) : "")}`;
    return `<article class="lot${mine ? " has-bid" : ""}${lot.user ? " mine" : ""}">
      <div class="lot-ph">${T.texture(lot.mat, lot.id, 480, 140)}<span class="lot-id" dir="ltr">${lot.id}</span>${U.gradeBadge(lot.grade)}</div>
      <div class="lot-bd">
        <h3>${esc(U.matShort(lot.mat))}</h3>
        <div class="lot-meta">${who(lot.seller)} <span>${origin}</span> · ${icon("pin")}<span>${esc(M.placeName(lot.place))}</span></div>
        <div class="lot-facts">
          <div><small>${L("الكمية", "Quantity")}</small><b>${U.num(nf(lot.tonnes))}</b> <small>${tUnit()}</small></div>
          <div><small>${L("الحد الأدنى", "Reserve")}</small><b>${U.num(U.pf(lot.reserve))}</b> <small>${U.omrT()}</small></div>
          <div><small>${L("المرجعي", "Reference")}</small><b>${U.num(U.pf(lot.ref))}</b> <small>${U.omrT()}</small></div>
        </div>
        ${mine ? `<div class="mybid">${icon("lock")}<span>${L("عطاؤك المختوم", "Your sealed bid")}: <b>${U.num(U.pf(mine.price))}</b> ${U.omrT()}</span><button class="linkbtn" data-unbid="${lot.id}">${L("سحب", "Withdraw")}</button></div>` : ""}
        <div class="lot-ft"><span class="sealed">${icon("lock")} ${bidsN} ${L(bidsN === 1 ? "عطاء مختوم" : bidsN === 2 ? "عطاءان مختومان" : "عطاءات مختومة", bidsN === 1 ? "sealed bid" : "sealed bids")}</span>
          <button class="btn ${mine ? "btn-ghost" : "btn-dark"} btn-sm" data-bid="${lot.id}">${mine ? L("عدّل سعرك", "Change bid") : L("قدّم سعرك", "Place a bid")}</button></div>
      </div></article>`;
  }

  function outcome(r, lot) {
    const my = r.ranked.find((b) => b.me);
    if (r.status === "sold") {
      const me = r.winner.me;
      return `<div class="out sold${me ? " me" : ""}"><span class="badge ${me ? "dk" : "gr"}">${icon("check")} ${me ? L("فزت أنت", "You won") : L("رسا على", "Won by") + " " + esc(r.winner.bidder)}</span><b class="out-p">${U.num(U.pf(r.price))}</b> <small>${U.omrT()}</small><div class="xs muted">${L("القيمة", "Value")} ${U.num(nf(r.value))} ${L("ر.ع", "OMR")}${my && !me ? ` · ${L("عطاؤك", "Your bid")} ${U.num(U.pf(my.price))} — ${L("لم يفز", "not the highest")}` : ""}</div></div>`;
    }
    if (r.status === "below_reserve") return `<div class="out unsold"><span class="badge rd">${L("لم يُبع", "Unsold")}</span><div class="xs">${L("أعلى عطاء", "Top bid")} ${U.num(U.pf(r.top))} ${L("أقل من الحد الأدنى", "is below the reserve")} ${U.num(U.pf(lot.reserve))}${my ? ` · ${L("عطاؤك", "your bid")} ${U.num(U.pf(my.price))}` : ""}</div></div>`;
    return `<div class="out unsold"><span class="badge">${L("لا عطاءات", "No bids")}</span><div class="xs muted">${L("يُعاد عرض اللوت الأسبوع القادم", "Relisted next week")}</div></div>`;
  }

  function resultList(c, opts) {
    opts = opts || {};
    return `<div class="res-list">${c.results.map((r, i) => {
      const lot = c.lots[i];
      const opened = r.ranked.length ? r.ranked.map((b) => `${U.num(U.pf(b.price))} ${b.me ? `<b>(${L("أنت", "you")})</b>` : `<span class="muted">(${esc(b.bidder)})</span>`}`).join(" · ") : "—";
      return `<div class="res-row${r.status === "sold" && r.winner.me ? " won" : ""}"><div class="res-l">${U.gradeBadge(lot.grade)}<div><b>${esc(U.matShort(lot.mat))}</b> <span class="xs muted" dir="ltr">${lot.id}</span><div class="xs muted">${U.num(nf(lot.tonnes))} ${tUnit()} · ${esc(M.placeName(lot.place))} · ${L("الحد الأدنى", "reserve")} ${U.num(U.pf(lot.reserve))}</div>${opts.bids ? `<div class="xs opened">${L("العطاءات بعد الفتح", "Bids after opening")}: ${opened}</div>` : ""}</div></div>${outcome(r, lot)}</div>`;
    }).join("")}</div>`;
  }

  function kpis(c, simTag) {
    const k = (cls, l, v, u, d) => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}<small>${u || ""}</small></div>${d ? `<div class="d">${d}</div>` : ""}</div>`;
    return `<div class="kpis">${k("dark", L("لوتات مُرساة", "Lots cleared"), `${c.sold}/${c.results.length}`, "", simTag ? L("محاكاة", "simulated") : "")}${k("", L("أطنان مُرساة", "Tonnes cleared"), nf(c.tonnes), L(" طن", " t"))}${k("pos", L("قيمة الصفقات", "Cleared value"), nf(c.value), L(" ر.ع", " OMR"), L("تسليم أرض الموقع", "ex-site"))}${k("cu", L("رسوم السوق", "Market fees"), nf(c.fees), L(" ر.ع", " OMR"), L("0.20 ر.ع/طن من كل طرف (المعادن والبلدائن 1 ر.ع)", "0.20 OMR/t per side (metals & plastics 1 OMR)"))}</div>`;
  }

  S[""] = {
    html() {
      const ses = M.session(), lots = M.lots(ses.key), mine = M.myBids(ses.key), run = M.hasRun(ses.key);
      const bidsBy = {}; M.allBids(ses.key).forEach((b) => (bidsBy[b.lot] = (bidsBy[b.lot] || 0) + 1));
      const totalT = lots.reduce((a, l) => a + l.tonnes, 0), totalBids = Object.values(bidsBy).reduce((a, b) => a + b, 0);
      const last = (function () { const key = ses.prevKey; const ls = M.lots(key).filter((l) => !l.user); const c = TDAuction.clearSession(ls, ls.flatMap(M.simBids), { feePerT: (l) => M.feePerT(l.mat) }); c.lots = ls; return c; })();
      const cur = run ? M.clear(ses.key) : null;
      const phase = ses.phase === "bidding" ? `<span class="phase on"><i></i>${L("العطاءات مفتوحة", "Bidding open")}</span>` : `<span class="phase"><i></i>${L("عرض اللوتات — العطاءات تفتح الخميس 08:00", "Listing — bids open Thu 08:00")}</span>`;
      return `
      <section class="auc-hero">
        <div class="auc-hero-in">
          <div>
            <span class="eyebrow">${L("سوق منظّم بصيغة البورصة · شمال الشرقية", "A regulated market, exchange-style · N. Al Sharqiyah")}</span>
            <h1>${L("المزاد الأسبوعي <em>للمواد الثانوية</em>", "The weekly auction <em>for by-products</em>")}</h1>
            <p class="lead">${L("جلسة واحدة كل أحد الساعة 12:00 ظهراً بتوقيت مسقط: البائع يعرض لوتاً بشهادة جودة وحدٍّ أدنى للسعر، والمشتري يقدّم سعراً مختوماً، وأعلى سعر يغطي الحد الأدنى يفوز.", "One session every Sunday at 12:00 Muscat time: sellers list a lot with a quality passport and a reserve price, buyers place a sealed price, and the highest price that covers the reserve wins.")}</p>
            <div class="hero-cta">
              <button class="btn btn-primary" data-goto="lots">${icon("gavel")} ${L("قدّم سعرك", "Place a bid")}</button>
              <button class="btn btn-light" data-add-lot>${icon("plus")} ${L("اعرض مادتك", "List your material")}</button>
              <button class="btn btn-light" data-run>${icon("play")} ${L("شغّل المزاد الآن (تجريبي)", "Run the auction now (demo)")}</button>
            </div>
            <p class="hero-note">${U.sim()} ${L("اللوتات والعطاءات ونتائج الجلسات محاكاة · يمكنك تقديم عطاء في أي وقت في هذا العرض", "Lots, bids and results are simulated · in this demo you can bid at any time")}</p>
          </div>
          <div class="session-card" aria-live="off">
            <div class="row between">${phase}<span class="xs sc-muted">${L("مسقط", "Muscat")} <span id="mctNow" class="num" dir="ltr">${U.fmtTime(Date.now())}</span></span></div>
            <div class="sc-label">${L("الجلسة القادمة تُغلق", "Next session closes")}</div>
            <div class="sc-date">${U.fmtDay(ses.closeAt)} · <span class="num" dir="ltr">12:00</span></div>
            <div class="cd" id="cd" dir="ltr"></div>
            <div class="sc-stats"><div><b>${nf(lots.length)}</b><small>${L("لوتات", "lots")}</small></div><div><b>${nf(totalT)}</b><small>${L("طن معروض", "tonnes listed")}</small></div><div><b>${nf(totalBids)}</b><small>${L("عطاءات مختومة", "sealed bids")}</small></div></div>
            <ol class="sc-sched"><li class="${ses.phase === "listing" ? "on" : "done"}"><b>${L("عرض اللوتات", "Listing")}</b><span>${L("الأحد–الأربعاء", "Sun–Wed")}</span></li><li class="${ses.phase === "bidding" ? "on" : ""}"><b>${L("العطاءات", "Bidding")}</b><span>${L("الخميس 08:00 ←", "Thu 08:00 →")}</span></li><li><b>${L("الإغلاق والنتائج", "Close & results")}</b><span>${L("الأحد 12:00", "Sun 12:00")}</span></li></ol>
          </div>
        </div>
      </section>

      <section class="how-strip" aria-label="${L("كيف يشتغل", "How it works")}">
        <div class="wrap"><h2 class="how-t">${L("كيف يشتغل", "How it works")}</h2><ol class="how">
          ${[["passport", "اعرض مادتك بشهادة جودة", "List your material with a quality passport", "درجة A/B/C من المختبر، ولوت من 25 طناً فأكثر، وحدّ أدنى لسعرك.", "A lab grade A/B/C, a lot of 25 t or more, and your reserve price."],
             ["gavel", "قدّم سعرك في المزاد الأسبوعي", "Bid in the weekly auction", "سعر مختوم بالريال للطن تسليم أرض الموقع؛ الأعلى الذي يغطي الحد الأدنى يفوز.", "A sealed price in OMR/t ex-site; the highest price covering the reserve wins."],
             ["truck", "استلم/سلّم مع مانيفست بيئة", "Collect/deliver with a be'ah manifest", "الدفع عبر البنك، ولا تتحرك شاحنة قبل إصدار بيان النقل.", "Payment through the bank; no truck moves before the transport manifest is issued."]]
            .map((s, i) => `<li><span class="how-n">${i + 1}</span><span class="how-ic">${icon(s[0])}</span><div><b>${L(s[1], s[2])}</b><p>${L(s[3], s[4])}</p></div></li>`).join("")}
        </ol></div>
      </section>

      <div class="page auc-page"><div class="wrap">
        ${cur ? `<section id="results" class="results-box">
          <div class="section-head-row"><div><span class="eyebrow">${L("نتيجة الجلسة التجريبية", "Demo session result")}</span><h2>${L("من فاز بكل لوت؟", "Who won each lot?")}</h2><p class="muted small mb0">${L("القاعدة: تُفتح العطاءات وتُرتَّب حسب السعر؛ أعلى عطاء يغطي الحد الأدنى للبائع يفوز ويدفع سعره هو. عند التساوي يفوز الأسبق.", "Rule: bids are opened and ranked by price; the highest bid that covers the seller's reserve wins and pays its own price. Ties go to the earlier bid.")}</p></div>
            <div class="row">${U.sim()}<button class="btn btn-ghost btn-sm" data-new-round>${icon("reset")} ${L("جولة جديدة", "New round")}</button></div></div>
          ${kpis(cur)}
          ${resultList(cur, { bids: true })}
        </section>` : ""}

        <section id="lots">
          <div class="section-head-row"><div><span class="eyebrow">${L("جلسة", "Session")} ${U.keyDay(ses.key)}</span><h2>${L("لوتات هذا الأسبوع", "This week's lots")}</h2><p class="muted small mb0">${L("كل الأسعار بالريال العُماني للطن تسليم أرض الموقع (بدون التحميل والنقل).", "All prices in OMR per tonne, ex-site (loading and freight extra).")}</p></div>
            <div class="row"><button class="btn btn-ghost btn-sm" data-add-lot>${icon("plus")} ${L("اعرض مادتك", "List your material")}</button><button class="btn btn-dark btn-sm" data-run>${icon("play")} ${L("شغّل المزاد الآن", "Run the auction now")}</button></div></div>
          <div class="lots">${lots.map((l) => lotCard(l, bidsBy[l.id] || 0, mine.find((b) => b.lot === l.id))).join("")}</div>
        </section>

        <section class="mt3">
          <div class="section-head-row"><div><span class="eyebrow">${L("الأسبوع الماضي", "Last week")} · ${U.keyDay(ses.prevKey)}</span><h2>${L("نتائج الجلسة السابقة", "Previous session results")}</h2></div><div class="row">${U.sim()}</div></div>
          ${kpis(last, true)}
          ${resultList(last)}
        </section>

        <section class="mt3 next-links">
          ${[["pin", "areas", "الأسعار حسب المنطقة", "Prices by area", "كم يصل سعر الطن إلى كل ولاية، ومتى لا تستحق المسافة.", "What a tonne costs delivered to each wilayat, and when distance kills the deal."], ["data", "index", "مؤشر الأسعار الشهري", "Monthly price index", "نطاق سعري لكل مادة بمصادره، ونشرة شهرية قابلة للنسخ.", "A price band per material with sources, and a copyable monthly bulletin."], ["contract", "contracts", "عقود التوريد", "Supply contracts", "كمية شهرية لمدة 6 أو 12 شهراً بسعر ثابت أو مربوط بالمؤشر.", "A monthly volume for 6 or 12 months at a fixed or index-linked price."]]
            .map((m) => `<a class="nl" href="#/${m[1]}"><span class="ic">${icon(m[0])}</span><div><b>${L(m[2], m[3])}</b><span>${L(m[4], m[5])}</span></div></a>`).join("")}
        </section>
      </div></div>`;
    },
    mount(root) {
      const ses = M.session();
      const cd = $("#cd", root), now = $("#mctNow", root);
      const tick = () => {
        const ms = Math.max(0, ses.closeAt - Date.now());
        const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 3600e3), m = Math.floor((ms % 3600e3) / 60e3), s = Math.floor((ms % 60e3) / 1e3);
        const cell = (v, l) => `<div><b>${String(v).padStart(2, "0")}</b><small>${l}</small></div>`;
        if (cd) cd.innerHTML = cell(d, L("يوم", "days")) + cell(h, L("ساعة", "hrs")) + cell(m, L("دقيقة", "min")) + cell(s, L("ثانية", "sec"));
        if (now) now.textContent = U.fmtTime(Date.now());
        if (ms <= 0) TDA.render();
      };
      tick();
      const iv = setInterval(tick, 1000);

      const onClick = (e) => {
        const g = e.target.closest("[data-goto]");
        if (g) { const el = $("#" + g.dataset.goto, root); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
        const b = e.target.closest("[data-bid]"); if (b) return bidModal(b.dataset.bid);
        const u = e.target.closest("[data-unbid]"); if (u) { M.cancelBid(u.dataset.unbid); toast(L("سُحب عطاؤك", "Bid withdrawn")); return TDA.render(); }
        if (e.target.closest("[data-add-lot]")) return lotModal();
        if (e.target.closest("[data-run]")) {
          const c = M.runNow();
          TDA.render();
          const el = $("#results"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
          const won = c.results.filter((r) => r.status === "sold" && r.winner.me).length;
          toast(L(`أُغلقت الجلسة التجريبية: ${c.sold} من ${c.results.length} لوتات مُرساة${won ? ` — فزت بـ ${won}` : ""}`, `Demo session closed: ${c.sold} of ${c.results.length} lots cleared${won ? ` — you won ${won}` : ""}`));
          return;
        }
        if (e.target.closest("[data-new-round]")) { M.newRound(); toast(L("بدأت جولة جديدة: عطاءاتك أُزيلت", "New round: your bids were cleared")); TDA.render(); window.scrollTo({ top: 0 }); }
      };
      root.addEventListener("click", onClick);
      return () => { clearInterval(iv); root.removeEventListener("click", onClick); };
    }
  };

  const placeOpts = (sel) => `<optgroup label="${L("شمال الشرقية", "North Al Sharqiyah")}">${M.IN_REGION.map((p) => `<option value="${p}" ${p === sel ? "selected" : ""}>${esc(M.placeName(p))}${p === "SIN" ? L(" (نيابة بالمضيبي)", " (Al Mudhaibi)") : ""}</option>`).join("")}</optgroup><optgroup label="${L("خارج المنطقة", "Outside the region")}">${M.OUT_REGION.map((p) => `<option value="${p}" ${p === sel ? "selected" : ""}>${esc(M.placeName(p))}</option>`).join("")}</optgroup>`;
  window.TDplaceOpts = placeOpts;

  function bidModal(id) {
    const lot = M.lots().find((l) => l.id === id); if (!lot) return;
    const mine = M.myBids().find((b) => b.lot === id);
    const n = M.allBids().filter((b) => b.lot === id && !b.me).length;
    const tick = M.tickOf(lot.ref);
    modal(`<div class="row between"><h3 class="mb0">${L("قدّم سعرك", "Place your bid")}</h3><button class="icon-btn" data-close aria-label="${L("إغلاق", "Close")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
      <p class="muted small mt1">${esc(U.matShort(lot.mat))} · ${L("درجة", "Grade")} ${lot.grade} · ${nf(lot.tonnes)} ${tUnit()} · ${L("الاستلام من", "pickup at")} ${esc(M.placeName(lot.place))} · <span dir="ltr">${lot.id}</span></p>
      <div class="kv3 mt1"><div><small>${L("الحد الأدنى", "Reserve")}</small><b>${U.pf(lot.reserve)}</b></div><div><small>${L("السعر المرجعي", "Reference")}</small><b>${U.pf(lot.ref)}</b></div><div><small>${L("عطاءات أخرى", "Other bids")}</small><b>${n}</b></div></div>
      <form id="bidF" class="mt2" novalidate>
        <div class="field"><label for="bP">${L("سعرك (ر.ع/طن، تسليم أرض الموقع)", "Your price (OMR/t, ex-site)")}</label><div class="inp-wrap"><input class="inp" id="bP" name="price" type="number" inputmode="decimal" min="${tick}" step="${tick}" value="${mine ? mine.price : U.pf(lot.ref)}" required><span class="unit">${U.omrT()}</span></div></div>
        <div class="frow"><div class="field"><label for="bW">${L("موقع التسليم عندك", "Your delivery site")}</label><select class="inp" id="bW" name="place">${placeOpts(mine ? mine.place : lot.place)}</select></div>
        <div class="field"><label for="bN">${L("اسم المنشأة (اختياري)", "Company (optional)")}</label><input class="inp" id="bN" name="name" maxlength="60" value="${esc(mine ? mine.name : "")}"></div></div>
        <div class="costrows" id="bidCalc"></div>
        <p class="err" id="bidErr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">${icon("lock")} ${mine ? L("حدّث العطاء المختوم", "Update sealed bid") : L("أرسل العطاء المختوم", "Submit sealed bid")}</button>
        <p class="xs muted mt1 mb0">${L("عطاؤك مختوم: لا يراه أحد قبل الإغلاق، ويمكنك تعديله أو سحبه حتى الأحد 12:00. إن فزت تدفع سعرك هذا عبر البنك.", "Your bid is sealed: nobody sees it before the close, and you can change or withdraw it until Sunday 12:00. If you win you pay this price through the bank.")}</p>
      </form>`, (card) => {
      const f = $("#bidF", card);
      const calc = () => {
        const p = parseFloat(f.price.value), d = M.delivered(lot.mat, lot.place, f.place.value, p > 0 ? p : 0);
        const below = p > 0 && p < lot.reserve;
        $("#bidCalc", card).innerHTML = p > 0 ? `<div><span>${L("قيمة اللوت", "Lot value")}</span><b>${nf(p * lot.tonnes, 2)} ${L("ر.ع", "OMR")}</b></div><div><span>${L("النقل والتحميل إلى موقعك", "Freight & loading to your site")} <span class="xs muted">(~${nf(d.km)} ${L("كم", "km")})</span></span><b>${nf(d.freight, 2)} ${U.omrT()}</b></div><div class="tot"><span>${L("الكلفة الواصلة للطن", "Delivered cost per tonne")}</span><b>${nf(d.delivered, 2)} ${U.omrT()}</b></div>${below ? `<div class="warn">${L("سعرك أقل من الحد الأدنى للبائع: سيُسجَّل لكنه لن يفوز.", "Below the seller's reserve: it is recorded but cannot win.")}</div>` : ""}` : "";
      };
      f.addEventListener("input", calc); f.addEventListener("change", calc); calc();
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        let res;
        try { res = M.placeBid({ lot: id, price: f.price.value, place: f.place.value, name: f.name.value }); } catch (err) { res = { error: L("تعذّر حفظ العطاء.", "Could not save the bid.") }; }
        if (res.error) { $("#bidErr", card).textContent = res.error; return; }
        closeModal(); toast(L(`سُجّل عطاؤك المختوم: ${U.pf(res.bid.price)} ر.ع/طن على ${id}`, `Sealed bid recorded: ${U.pf(res.bid.price)} OMR/t on ${id}`)); TDA.render();
        const el = document.querySelector(`[data-bid="${id}"]`); if (el) el.closest(".lot").scrollIntoView({ block: "center" });
      });
    });
  }

  function lotModal() {
    const matOpts = M.MATS.map((m) => `<option value="${m.id}">${esc(U.matShort(m.id))}</option>`).join("");
    modal(`<div class="row between"><h3 class="mb0">${L("اعرض مادتك في مزاد الأحد", "List your material for Sunday's auction")}</h3><button class="icon-btn" data-close aria-label="${L("إغلاق", "Close")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
      <p class="muted small mt1">${L("لوت واحد = كمية واحدة من مادة واحدة بدرجة واحدة في موقع استلام واحد.", "One lot = one quantity of one material, one grade, one pickup point.")}</p>
      <form id="lotF" novalidate>
        <div class="frow"><div class="field"><label for="lM">${L("المادة", "Material")}</label><select class="inp" id="lM" name="mat">${matOpts}</select></div>
          <div class="field"><label for="lG">${L("الدرجة (من شهادة الجودة)", "Grade (from the passport)")}</label><select class="inp" id="lG" name="grade"><option>A</option><option selected>B</option><option>C</option></select></div></div>
        <div class="frow"><div class="field"><label for="lT">${L("الكمية", "Quantity")} <span class="v" id="lMin"></span></label><div class="inp-wrap"><input class="inp" id="lT" name="tonnes" type="number" inputmode="numeric" min="25" step="5" value="100"><span class="unit">${tUnit()}</span></div></div>
          <div class="field"><label for="lR">${L("الحد الأدنى لسعرك", "Your reserve price")}</label><div class="inp-wrap"><input class="inp" id="lR" name="reserve" type="number" inputmode="decimal" step="0.05" min="0.05"><span class="unit">${U.omrT()}</span></div></div></div>
        <div class="frow"><div class="field"><label for="lP">${L("ولاية الاستلام", "Pickup wilayat")}</label><select class="inp" id="lP" name="place">${M.IN_REGION.map((p) => `<option value="${p}">${esc(M.placeName(p))}</option>`).join("")}</select></div>
          <div class="field"><label for="lK">${L("نقطة الاستلام", "Pickup point")}</label><input class="inp" id="lK" name="pickup" maxlength="80" placeholder="${L("مثال: ساحة المحجر، البوابة 2", "e.g. quarry yard, gate 2")}"></div></div>
        <p class="xs muted" id="lHint"></p>
        <p class="err" id="lotErr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">${icon("plus")} ${L("أضف اللوت إلى الجلسة", "Add the lot to the session")}</button>
        <p class="xs muted mt1 mb0">${L("في السوق الحقيقي يُشترط إرفاق شهادة جودة سارية — ", "In the real market a valid quality passport is required — ")}<a href="#/passport">${L("أنشئ شهادة", "create one")}</a>.</p>
      </form>`, (card) => {
      const f = $("#lotF", card);
      const sync = (resetReserve) => {
        const m = M.mat(f.mat.value), ref = M.refPrice(f.mat.value, f.grade.value);
        f.tonnes.min = m.minLot; f.tonnes.step = m.minLot >= 25 ? 25 : 5;
        if (resetReserve) { f.reserve.value = U.pf(M.snap(ref * 0.85)); f.reserve.step = M.tickOf(ref); if (+f.tonnes.value < m.minLot) f.tonnes.value = m.minLot; }
        $("#lMin", card).textContent = L(`الحد الأدنى ${m.minLot} طناً`, `min ${m.minLot} t`);
        $("#lHint", card).innerHTML = `${L("السعر المرجعي لهذه المادة والدرجة هذا الشهر", "This month's reference price for this material and grade")}: <b>${U.pf(ref)}</b> ${U.omrT()} ${U.sim()}`;
      };
      f.mat.addEventListener("change", () => sync(true)); f.grade.addEventListener("change", () => sync(true)); sync(true);
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        let res;
        try { res = M.addLot({ mat: f.mat.value, grade: f.grade.value, tonnes: f.tonnes.value, reserve: f.reserve.value, place: f.place.value, pickup: f.pickup.value }); } catch (err) { res = { error: L("تعذّر حفظ اللوت.", "Could not save the lot.") }; }
        if (res.error) { $("#lotErr", card).textContent = res.error; return; }
        closeModal(); toast(L(`أُضيف لوتك ${res.lot.id} إلى جلسة الأحد`, `Your lot ${res.lot.id} was added to Sunday's session`)); TDA.render();
        const el = $("#lots"); if (el) el.scrollIntoView({ block: "start" });
      });
    });
  }
})();
