/* Tadweer — page 2: جولة التوزيع كل 6 أشهر. Pick a round, put in an amount, see your share instantly, then try closing the round. */
(function () {
  "use strict";
  const { L, nf, esc, store, texture } = TDL;
  const { $, $$, icon, toast } = TDA;
  const M = TDM, U = TDU, R = TDR;
  const S = window.SCREENS;

  const DAY = 86400000;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const closeAt = (r) => today() + r.closeDays * DAY;
  const left = (r) => { const c = R.countdown(closeAt(r), Date.now()); return c; };
  const leftTxt = (r) => { const c = left(r); return (c.months ? `${U.num(c.months)} ${L(c.months === 1 ? "شهر" : c.months === 2 ? "شهرين" : "أشهر", c.months === 1 ? "month" : "months")}` : "") + (c.months && c.days ? L(" و", " ") : "") + (c.days || !c.months ? `${U.num(c.days)} ${L("يوم", c.days === 1 ? "day" : "days")}` : ""); };

  /* everyone in the round: the 8 demo buyers + you (if you put an amount) */
  function pledgesOf(r, extra) {
    const mine = M.myPledges()[r.id];
    const amt = extra != null ? extra : mine ? mine.amount : 0;
    const ps = r.pledges.map((p) => ({ id: p.id, amount: p.amount }));
    if (amt > 0) ps.push({ id: "me", amount: amt });
    return ps;
  }
  const demand = (r, extra) => { const pr = M.roundPrice(r).total; return pledgesOf(r, extra).reduce((s, p) => s + (p.amount >= R.MIN_AMOUNT ? R.quote(p.amount, pr) : 0), 0); };

  function roundCard(r, sel) {
    const m = M.mat(r.mat), fill = demand(r) / (r.capacityT * 1000);
    return `<button type="button" class="rc${sel ? " on" : ""}" data-round="${r.id}" aria-pressed="${sel}">
      <span class="rc-art">${texture(m.tex, r.id, 320, 140)}</span>
      <span class="rc-bd"><span class="rc-n">${esc(L(m.ar, m.en))}</span>
      <span class="rc-q">${U.num(nf(r.capacityT))} ${L("طن لـ 6 أشهر", "t for 6 months")} ${U.demoTag()}</span>
      <span class="bar" aria-hidden="true"><i data-fill="${Math.min(1, fill)}"></i></span>
      <span class="rc-f"><span>${U.pct(fill)} ${L("محجوز", "requested")}</span><span>${icon("rounds")} ${leftTxt(r)}</span></span></span>
    </button>`;
  }

  S.rounds = {
    html(params) {
      const sel = M.DEMO_ROUNDS.find((r) => r.id === params[0]) || M.DEMO_ROUNDS[0];
      const steps = [
        ["factory", L("المصنع يحط كمية 6 أشهر", "The factory puts in 6 months of output"), L("مرة وحدة، بسعر واحد للطن واصل.", "Once, at one delivered price per tonne.")],
        ["coin", L("أنت تحط مبلغ — من 10 ر.ع", "You put in an amount — from 10 OMR"), L("مو لازم تاخذ 20 طن. خذ على قد فلوسك.", "No need to take 20 t. Take what your money buys.")],
        ["split", L("كل واحد ياخذ حسب مبلغه", "Everyone gets a share by amount"), L("لو الطلب أكثر من الكمية، ننقص الكل بنفس النسبة ونرجّع الباقي.", "If demand is above the quantity, everyone is scaled by the same ratio and the rest is refunded.")]
      ];
      return `<div class="page pg-rounds">
        <section class="wrap phead3d" data-tilt-zone>
          <p class="eyebrow">${L("مو مزاد · توزيع عادل", "Not an auction · a fair split")}</p>
          ${U.h3d(L("جولة التوزيع *كل *6 *أشهر", "The *6-month distribution *round").split(" "))}
          <div class="steps3">${steps.map(([ic, t, d], i) => `<div class="st reveal" style="--d:${i}"><span class="st-n">${U.num(i + 1)}</span>${icon(ic)}<div><b>${t}</b><p>${d}</p></div></div>`).join("")}</div>
        </section>

        <section class="wrap" aria-label="${L("الجولات", "Rounds")}">
          <div class="rail-wrap" data-rail>
            <div class="rail rail-rounds" tabindex="0" aria-label="${L("اختر جولة", "Pick a round")}">${M.DEMO_ROUNDS.map((r) => roundCard(r, r.id === sel.id)).join("")}</div>
            <div class="rail-nav"><button type="button" class="rbtn" data-prev aria-label="${L("السابق", "Previous")}">${icon("chev", "flip")}</button><button type="button" class="rbtn" data-next aria-label="${L("التالي", "Next")}">${icon("chev")}</button></div>
          </div>
        </section>

        <section class="wrap" id="roundPanel" aria-live="polite">${panel(sel)}</section>
        <section class="wrap" id="roundResult"></section>
      </div>`;
    },
    mount(root, params) {
      let cur = M.DEMO_ROUNDS.find((r) => r.id === params[0]) || M.DEMO_ROUNDS[0];
      let amount = (M.myPledges()[cur.id] || {}).amount || 50;

      const quoteDraw = () => {
        const inp = $("#rAmt", root); if (!inp) return;
        amount = Math.max(0, +inp.value || 0);
        const pr = M.roundPrice(cur).total;
        const kg = R.quote(amount, pr);
        const out = $("#rQuote", root);
        if (amount < R.MIN_AMOUNT) { out.innerHTML = `<span class="q-warn">${icon("warn")} ${L(`أقل مبلغ ${R.MIN_AMOUNT} ر.ع`, `Minimum is ${R.MIN_AMOUNT} OMR`)}</span>`; }
        else {
          const sim = R.allocate({ capacityT: cur.capacityT, pricePerT: pr, pledges: pledgesOf(cur, amount) });
          const mine = sim.results.find((x) => x.id === "me");
          out.innerHTML = `<small>${L("ستحصل على تقريباً", "You'd get about")}</small><b class="q-big">${U.qty(kg)}</b>
            ${sim.oversubscribed ? `<p class="q-note">${L("الطلب الحين أكثر من الكمية، فلو تقفلت اليوم:", "Demand is above the quantity now, so if it closed today:")} <b>${U.qty(mine.kg)}</b> ${L("ويرجع لك", "and you get back")} <b>${U.rial(mine.refund, 3)}</b></p>` : `<p class="q-note ok">${icon("check")} ${L("فيه كمية تكفي الحين — تاخذ كامل حصتك.", "There is enough right now — you'd get your full share.")}</p>`}`;
        }
        const fill = demand(cur, amount >= R.MIN_AMOUNT ? amount : 0) / (cur.capacityT * 1000);
        const bar = $("#rBar", root); if (bar) { bar.style.setProperty("--f", Math.min(1, fill)); bar.parentElement.classList.toggle("over", fill > 1); }
        const fl = $("#rFill", root); if (fl) fl.innerHTML = fillTxt(fill);
      };

      const select = (id) => {
        cur = M.round(id);
        amount = (M.myPledges()[cur.id] || {}).amount || 50;
        $$("[data-round]", root).forEach((b) => { const on = b.getAttribute("data-round") === id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        $("#roundPanel", root).innerHTML = panel(cur);
        $("#roundResult", root).innerHTML = "";
        U.fillBars($("#roundPanel", root));
        quoteDraw();
        try { history.replaceState(null, "", "#/rounds/" + id); } catch (e) {}
      };

      const onClick = (e) => {
        const rb = e.target.closest("[data-round]"); if (rb) { select(rb.getAttribute("data-round")); return; }
        const a = e.target.closest("[data-amt]"); if (a) { $("#rAmt", root).value = a.getAttribute("data-amt"); quoteDraw(); return; }
        if (e.target.closest("#rPut")) {
          if (amount < R.MIN_AMOUNT) { toast(L(`أقل مبلغ ${R.MIN_AMOUNT} ر.ع`, `Minimum is ${R.MIN_AMOUNT} OMR`)); return; }
          M.setPledge(cur.id, amount, $("#rWil", root).value);
          toast(L("تم وضع مبلغك في الجولة (مثال)", "Your amount is in the round (demo)"));
          refreshCard(); $("#roundPanel", root).innerHTML = panel(cur); U.fillBars($("#roundPanel", root)); quoteDraw();
          return;
        }
        if (e.target.closest("#rOut")) { M.setPledge(cur.id, 0); toast(L("سحبت مبلغك", "Amount withdrawn")); refreshCard(); $("#roundPanel", root).innerHTML = panel(cur); U.fillBars($("#roundPanel", root)); quoteDraw(); return; }
        if (e.target.closest("#rClose")) { closeRound(); }
      };
      const refreshCard = () => { const b = $(`[data-round="${cur.id}"]`, root); if (b) { b.outerHTML = roundCard(cur, true); U.fillBars(root); } };
      const onInput = (e) => { if (e.target.id === "rAmt") quoteDraw(); };

      function closeRound() {
        const pr = M.roundPrice(cur).total;
        const mineP = M.myPledges()[cur.id];
        const res = R.allocate({ capacityT: cur.capacityT, pricePerT: pr, pledges: pledgesOf(cur) });
        const nameOf = (id) => { if (id === "me") return L("أنت", "You"); const p = cur.pledges.find((x) => x.id === id); return L(p.ar, p.en); };
        const wilOf = (id) => (id === "me" ? (mineP ? mineP.wil : store.get("td_me", "IBR")) : cur.pledges.find((x) => x.id === id).wil);
        const mine = res.results.find((x) => x.id === "me");
        store.set("td_lastround", { id: cur.id, ts: Date.now(), buyers: res.results.filter((x) => x.kg > 0).length, filledKg: res.filledKg, leftoverKg: res.leftoverKg, me: mine ? { kg: mine.kg, paid: mine.paid, refund: mine.refund, wil: wilOf("me") } : null });
        const rows = res.results.map((x, i) => `<tr class="${x.id === "me" ? "me" : ""}" style="--d:${i}"><td><b>${esc(nameOf(x.id))}</b><small>${esc(M.wilName(wilOf(x.id)))}</small></td><td class="n">${U.rial(x.amount)}</td><td class="n">${U.qty(x.askKg)}</td>
          <td class="n got"><span class="mini" aria-hidden="true"><i data-fill="${x.askKg ? x.kg / x.askKg : 0}"></i></span>${U.qty(x.kg)}</td><td class="n">${U.rial(x.paid, 2)}</td><td class="n ${x.refund > 0 ? "refund" : ""}">${U.rial(x.refund, 2)}</td></tr>`).join("");
        $("#roundResult", root).innerHTML = `<div class="result card-xl">
          <div class="res-h"><div><p class="eyebrow">${L("نتيجة تجريبية", "Demo result")} ${U.demoTag()}</p><h2 class="h2">${res.oversubscribed ? L("الطلب كان أكثر من الكمية — توزّعت بالنسبة", "Demand was above the quantity — split pro-rata") : L("الكمية كفت الكل", "There was enough for everyone")}</h2>
            <p class="muted">${res.oversubscribed ? L(`كل واحد أخذ ${nf(res.ratio * 100, 0)}% مما طلب، والباقي من فلوسه رجع له.`, `Everyone got ${nf(res.ratio * 100, 1)}% of their ask; the rest of their money was refunded.`) : L(`كل واحد أخذ كامل حصته. بقي ${U.qtyPlain(res.leftoverKg)}: ترجع للمصنع أو تنعرض في السوق.`, `Everyone got their full share. ${U.qtyPlain(res.leftoverKg)} remains: it stays with the factory or goes to the market.`)}</p></div>
            <div class="res-k"><div><small>${L("المشترين", "Buyers")}</small><b>${U.num(res.results.filter((x) => x.kg > 0).length)}</b></div><div><small>${L("تم توزيع", "Distributed")}</small><b>${U.qty(res.filledKg)}</b></div><div><small>${L("المحصّل", "Collected")}</small><b>${U.rial(res.collected)}</b></div><div><small>${L("المرجوع", "Refunded")}</small><b>${U.rial(res.refunded)}</b></div></div></div>
          <div class="tbl-wrap"><table class="tbl"><caption class="sr">${L("نتيجة التوزيع لكل مشتري", "Allocation per buyer")}</caption><thead><tr><th>${L("المشتري", "Buyer")}</th><th class="n">${L("المبلغ", "Amount")}</th><th class="n">${L("طلب", "Asked")}</th><th class="n">${L("أخذ", "Got")}</th><th class="n">${L("دفع", "Paid")}</th><th class="n">${L("رجع له", "Refund")}</th></tr></thead><tbody>${rows}</tbody></table></div>
          <p class="xs muted">${L("المشغّل يوصّل لكل المشترين الصغار، ويطلع تصريح النقل من بيئة.", "The operator delivers to all the small buyers and gets the transport permit from the Environment Authority.")} ${L("الحساب بالكيلو والبيسة.", "Computed to the kg and baisa.")}</p>
          <div class="row"><a class="btn btn-dark" href="#/certificates/seller/${cur.id}">${icon("cert")} ${L("شهادة تخلّص للمصنع", "Disposal certificate for the factory")}</a>${mine && mine.kg ? `<a class="btn btn-cu" href="#/certificates/buyer/round-${cur.id}">${icon("cert")} ${L("شهادة استلام لي", "My receipt certificate")}</a>` : `<span class="xs muted">${L("حط مبلغ في الجولة عشان تطلع لك شهادة استلام.", "Put an amount in the round to get a receipt certificate.")}</span>`}</div>
        </div>`;
        U.fillBars($("#roundResult", root));
        $("#roundResult", root).scrollIntoView({ behavior: U.reduced() ? "auto" : "smooth", block: "start" });
      }

      root.addEventListener("click", onClick); root.addEventListener("input", onInput);
      quoteDraw();
      if (params[0]) { const b = $(`[data-round="${cur.id}"]`, root); if (b) b.scrollIntoView({ block: "nearest", inline: "center" }); }
      return () => { root.removeEventListener("click", onClick); root.removeEventListener("input", onInput); };
    }
  };

  const fillTxt = (fill) => (fill > 1 ? `<b>${U.pct(fill)}</b> ${L("— الطلب أكثر من الكمية، بيتوزّع بالنسبة", "— demand above quantity, will be split pro-rata")}` : `<b>${U.pct(fill)}</b> ${L("من الكمية محجوزة", "of the quantity requested")}`);

  function panel(r) {
    const m = M.mat(r.mat), l = M.listing(r.listing), pr = M.roundPrice(r), mine = M.myPledges()[r.id];
    const fill = demand(r) / (r.capacityT * 1000), c = left(r);
    const amt = mine ? mine.amount : 50;
    return `<div class="rp">
      <div class="rp-info card-xl">
        <div class="rp-top"><div class="rp-tx">${texture(m.tex, r.id + "p", 200, 200)}</div><div><h2 class="h2">${esc(L(m.ar, m.en))} ${U.demoTag()}</h2><p class="muted mb0">${icon("factory")} ${esc(L(r.sAr, r.sEn))} · ${esc(M.wilName(r.wil))} · <b>${U.num(nf(r.capacityT))} ${L("طن", "t")}</b> ${L("على 6 أشهر", "over 6 months")}</p></div></div>
        <h3 class="h4">${L("سعر الطن واصل لأي ولاية في شمال الشرقية", "Price per tonne, delivered anywhere in North Al Sharqiyah")}</h3>
        ${U.equation(pr, { small: 1, d: 2 })}
        <div class="fillbox"><div class="bar big${fill > 1 ? " over" : ""}"><i id="rBar" data-fill="${Math.min(1, fill)}"></i></div><p id="rFill" class="small">${fillTxt(fill)}</p></div>
        <div class="cd" aria-label="${L("الوقت المتبقي", "Time left")}">${icon("rounds")}<div><small>${L("تُغلق الجولة بعد", "Round closes in")}</small><b>${c.months ? `<span class="cd-n">${U.num(c.months)}</span> ${L(c.months === 1 ? "شهر" : c.months === 2 ? "شهرين" : "أشهر", "mo")} ` : ""}<span class="cd-n">${U.num(c.days)}</span> ${L("يوم", "days")}</b></div><span class="xs muted">${U.fmtDate(closeAt(r))}</span></div>
        ${l && l.noteAr ? `<p class="caveat">${icon("shield")} ${esc(L(l.noteAr, l.noteEn))}</p>` : ""}
      </div>
      <div class="rp-put card-xl dark">
        <h3 class="h3">${L("حط مبلغك", "Put in your amount")}</h3>
        <div class="field"><label for="rAmt">${L("المبلغ (ر.ع)", "Amount (OMR)")}</label><div class="amt"><input class="inp inp-big" id="rAmt" type="number" min="${R.MIN_AMOUNT}" step="1" value="${amt}" inputmode="decimal"><span class="unit">${L("ر.ع", "OMR")}</span></div>
          <div class="chips chips-s">${[10, 25, 50, 100, 500].map((v) => `<button type="button" class="chip" data-amt="${v}">${U.num(v)}</button>`).join("")}</div></div>
        <div class="field"><label for="rWil">${L("ولايتك (للتوصيل)", "Your wilayat (delivery)")}</label><select class="inp" id="rWil">${U.wilOptions(mine ? mine.wil : store.get("td_me", "IBR"))}</select></div>
        <div class="quote" id="rQuote" aria-live="polite"></div>
        <div class="row">
          <button type="button" class="btn btn-cu" id="rPut">${icon("coin")} ${mine ? L("عدّل مبلغي", "Update my amount") : L("ضع مبلغي في الجولة", "Put my amount in")}</button>
          ${mine ? `<button type="button" class="btn btn-glass" id="rOut">${L("اسحب مبلغي", "Withdraw")}</button>` : ""}
        </div>
        ${mine ? `<p class="xs okline">${icon("check")} ${L("مبلغك في الجولة:", "Your amount in the round:")} ${U.rial(mine.amount)}</p>` : ""}
        <div class="sep-l"></div>
        <button type="button" class="btn btn-glass btn-block" id="rClose">${icon("split")} ${L("جرّب: أغلق الجولة الحين (مثال)", "Try it: close the round now (demo)")}</button>
        <p class="xs dim mb0">${L("الإغلاق تجربة فقط: نحسب النتيجة لـ 8 مشترين أمثلة + أنت.", "Closing is only a demo: we compute the result for 8 example buyers + you.")}</p>
      </div>
    </div>`;
  }
})();
