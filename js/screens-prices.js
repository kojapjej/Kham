/* Tadweer — prices by area (North Al Sharqiyah), monthly price index, supply contracts (6/12 months) */
(function () {
  "use strict";
  const T = TDL, { L, nf, esc, store } = TDL;
  const { $, $$, icon, modal, closeModal, toast } = TDA;
  const M = TDM, U = TDU;
  const S = window.SCREENS;
  const VCOL = { ok: "#2F7D5B", marginal: "#B8742A", far: "#A4473A" };
  const matOpts = (sel) => M.MATS.map((m) => `<option value="${m.id}" ${m.id === sel ? "selected" : ""}>${esc(U.matShort(m.id))}</option>`).join("");
  const placeLabel = (p) => esc(M.placeName(p)) + (M.PLACES[p].noteAr ? ` <span class="xs muted">${L(M.PLACES[p].noteAr, M.PLACES[p].noteEn)}</span>` : "");
  const closeBtn = () => `<button class="icon-btn" data-close aria-label="${L("إغلاق", "Close")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;

  /* ================= PRICES BY AREA ================= */
  function areaMap(id, from, ex) {
    const P = M.PLACES;
    let g = `<path class="am-region" d="M175 505 L205 355 Q330 250 520 120 L705 95 Q900 170 965 300 L880 515 Q560 560 175 505Z"/>`;
    g += `<text class="am-rl" x="540" y="545" text-anchor="middle">${L("محافظة شمال الشرقية", "North Al Sharqiyah")}</text>`;
    M.EDGES.forEach(([a, b, k]) => {
      const A = P[a], B = P[b], far = !A.in || !B.in;
      g += `<line class="am-e${far ? " far" : ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      g += `<text class="am-km" x="${mx}" y="${my - 6}" text-anchor="middle">${k}</text>`;
    });
    Object.keys(P).forEach((p) => {
      const n = P[p], d = M.delivered(id, from, p, ex), sel = p === from, col = sel ? "#1E2227" : VCOL[d.verdict];
      const lab = M.placeName(p);
      if (n.in) g += `<g class="am-n${sel ? " sel" : ""}"><circle cx="${n.x}" cy="${n.y}" r="${sel ? 20 : 15}" fill="${col}"/>${sel ? `<circle cx="${n.x}" cy="${n.y}" r="27" fill="none" stroke="#B8742A" stroke-width="3"/>` : ""}</g>`;
      else g += `<rect x="${n.x - 15}" y="${n.y - 15}" width="30" height="30" rx="8" fill="#fff" stroke="${col}" stroke-width="3" stroke-dasharray="${d.verdict === "far" ? "4 3" : "0"}"/>`;
      g += `<text class="am-l${n.in ? "" : " out"}" x="${n.x}" y="${n.y + (sel ? 52 : 44)}" text-anchor="middle">${esc(lab)}</text>`;
      if (!sel) g += `<text class="am-p" x="${n.x}" y="${n.y + 70}" text-anchor="middle" fill="${col}">${nf(d.delivered, d.delivered < 50 ? 2 : 0)}</text>`;
    });
    return `<svg class="amap" viewBox="0 0 1000 610" role="img" aria-label="${L("خريطة مبسّطة: السعر الواصل لكل ولاية", "Schematic map: delivered price per wilayat")}">${g}</svg>`;
  }

  S.areas = {
    html(params) {
      const id = M.mat(params[0]) ? params[0] : "crusher_dust_fines";
      const from = M.IN_REGION.includes(params[1]) ? params[1] : "MUD";
      return `<div class="page"><div class="wrap">
        ${U.head(L("الأسعار حسب المنطقة", "Prices by area"), L("كم يصل سعر الطن إلى ولايتك؟", "What does a tonne cost delivered to your wilayat?"), L("السعر الواصل = سعر أرض الموقع + المسافة × أجرة النقل + التحميل. النقل غالباً أغلى من المادة نفسها، لذلك يحدد موقعك هل الصفقة مجدية أم لا.", "Delivered price = ex-site price + distance × freight rate + loading. Freight often costs more than the material, so where you are decides whether the deal makes sense."))}
        <div class="card area-ctl">
          <div class="field"><label for="aM">${L("المادة", "Material")}</label><select class="inp" id="aM">${matOpts(id)}</select></div>
          <div class="field"><label for="aF">${L("مكان الاستلام (البائع)", "Pickup (seller)")}</label><select class="inp" id="aF">${M.IN_REGION.map((p) => `<option value="${p}" ${p === from ? "selected" : ""}>${esc(M.placeName(p))}</option>`).join("")}</select></div>
          <div class="field"><label for="aX">${L("سعر أرض الموقع", "Ex-site price")}</label><div class="inp-wrap"><input class="inp" id="aX" type="number" inputmode="decimal" min="0" step="0.05"><span class="unit">${U.omrT()}</span></div></div>
          <div class="field"><label>&nbsp;</label><button class="btn btn-ghost btn-sm" id="aRef" type="button">${icon("reset")} ${L("السعر المرجعي", "Reference price")}</button></div>
        </div>
        <div id="areaOut"></div>
        <div class="card mt2"><div class="card-head"><div><h3>${L("نظرة سريعة: كل المواد من المكان نفسه", "At a glance: every material from the same pickup")}</h3><p class="sub" id="mxSub"></p></div><div class="legend"><span><i class="dot" style="background:${VCOL.ok}"></i>${L("مجدية", "Worth it")}</span><span><i class="dot" style="background:${VCOL.marginal}"></i>${L("حدّية", "Marginal")}</span><span><i class="dot" style="background:${VCOL.far}"></i>${L("بعيدة", "Far")}</span></div></div><div class="tbl-wrap"><table class="tbl mx" id="mx"></table></div></div>
        <p class="xs muted mt2">${L(`المسافات تقريبية بالطرق بين مراكز الولايات (داخل الولاية نفسها ~${M.LOCAL_KM} كم)، وأجرة النقل ${M.RATE} ر.ع/طن/كم والتحميل ${M.LOADING} ر.ع/طن كما في الحاسبة. «سعر البديل» هو ما يدفعه المشتري اليوم لمادة بكر أو مستوردة واصلة — تقدير. سناو نيابة تتبع ولاية المضيبي.`, `Distances are approximate road distances between wilayat centres (~${M.LOCAL_KM} km within the same wilayat); freight ${M.RATE} OMR/t/km and loading ${M.LOADING} OMR/t as in the calculator. “Alternative price” is what a buyer pays today for virgin or imported material delivered — an estimate. Sinaw is a niyabah of Al Mudhaibi.`)}</p>
      </div></div>`;
    },
    mount(root, params) {
      const fM = $("#aM", root), fF = $("#aF", root), fX = $("#aX", root);
      const setRef = () => (fX.value = U.pf(M.refPrice(fM.value)));
      setRef();
      const draw = () => {
        const id = fM.value, from = fF.value, ex = parseFloat(fX.value) >= 0 ? parseFloat(fX.value) : M.refPrice(id);
        const m = M.mat(id), d0 = M.delivered(id, from, from, ex);
        const rows = (list) => list.map((p) => ({ p, d: M.delivered(id, from, p, ex) })).sort((a, b) => a.d.km - b.d.km);
        const tr = (x) => `<tr class="${x.p === from ? "here" : ""}"><td>${placeLabel(x.p)}${x.p === from ? ` <span class="badge dk">${L("الاستلام", "pickup")}</span>` : ""}</td><td class="n">${U.num("~" + nf(x.d.km))}</td><td class="n fr">${U.num(U.pf(x.d.freight))}</td><td class="n"><b>${U.num(U.pf(x.d.delivered))}</b></td><td><span class="vfull">${U.verdict(x.d.verdict)}</span><span class="vshort">${U.verdict(x.d.verdict, true)}</span></td></tr>`;
        const k = (cls, l, v, u, d) => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}<small>${u || ""}</small></div>${d ? `<div class="d">${d}</div>` : ""}</div>`;
        $("#areaOut", root).innerHTML = `<div class="kpis mt2">
            ${k("dark", L("سعر أرض الموقع", "Ex-site price"), U.pf(ex), " " + U.omrT(), esc(M.placeName(from)) + " · " + (Math.abs(ex - M.refPrice(id)) < 0.001 ? L("مرجعي — محاكاة", "reference — simulated") : L("سعرك", "your price")))}
            ${k("", L("سعر البديل عند المشتري", "Buyer's alternative price"), U.pf(m.alt), " " + U.omrT(), L("مادة بكر/مستوردة واصلة — تقدير", "virgin/imported delivered — estimate"))}
            ${k("pos", L("مجدية حتى", "Worth it up to"), "~" + nf(d0.okKm), L(" كم", " km"), L("السعر الواصل ≤ سعر البديل", "delivered ≤ alternative"))}
            ${k("cu", L("حدّية حتى", "Marginal up to"), "~" + nf(d0.maxKm), L(" كم", " km"), m.cat === "mineral" ? L(`بعدها لا يغطيها حتى توفير المكب (${M.DISPOSAL} ر.ع/طن)`, `beyond it even the avoided dump fee (${M.DISPOSAL} OMR/t) can't cover freight`) : L("بعدها النقل أغلى من البديل", "beyond it freight exceeds the alternative"))}
          </div>
          <div class="area-grid mt2">
            <div class="card"><div class="card-head"><div><h3>${esc(U.matShort(id))} ${L("من", "from")} ${esc(M.placeName(from))}</h3><p class="sub">${L("ر.ع لكل طن", "OMR per tonne")}</p></div></div>
              <div class="tbl-wrap"><table class="tbl area-t"><thead><tr><th>${L("الوجهة", "Destination")}</th><th class="n">${L("كم", "km")}</th><th class="n fr">${L("نقل + تحميل", "Freight + loading")}</th><th class="n">${L("السعر الواصل", "Delivered")}</th><th>${L("الحكم", "Verdict")}</th></tr></thead>
              <tbody>${rows(M.IN_REGION).map(tr).join("")}<tr class="grp"><td colspan="5">${L("خارج المنطقة — مشترون بعيدون", "Outside the region — far buyers")}</td></tr>${rows(M.OUT_REGION).map(tr).join("")}</tbody></table></div>
              <p class="xs muted mt1 mb0">${L("مجدية: الواصل ≤ سعر البديل. حدّية: تنجح فقط إذا خفّض البائع سعره (يبقى أوفر له من دفع كلفة المكب). بعيدة: حتى المادة المجانية لا تغطي النقل.", "Worth it: delivered ≤ alternative. Marginal: works only if the seller cuts the price (still cheaper for them than paying the dump). Far: even free material can't cover the freight.")}</p></div>
            <div class="card map-card"><div class="card-head"><div><h3>${L("على الخريطة", "On the map")}</h3><p class="sub">${L("مخطط مبسّط — الأرقام على الطرق كم تقريبية، وتحت كل ولاية السعر الواصل", "Schematic — road labels are approx. km; under each wilayat, the delivered price")}</p></div></div>${areaMap(id, from, ex)}
              <div class="legend mt1"><span><i class="dot" style="background:${VCOL.ok}"></i>${L("مجدية", "Worth it")}</span><span><i class="dot" style="background:${VCOL.marginal}"></i>${L("حدّية", "Marginal")}</span><span><i class="dot" style="background:${VCOL.far}"></i>${L("بعيدة", "Far")}</span><span><i class="dot" style="background:#1E2227"></i>${L("الاستلام", "Pickup")}</span><span><i class="dot sq"></i>${L("خارج المنطقة", "Outside region")}</span></div></div>
          </div>`;
        const dests = M.IN_REGION.concat(["MCT"]);
        $("#mxSub", root).textContent = L(`السعر الواصل بالسعر المرجعي من ${M.placeName(from)} — اضغط على مادة لعرضها`, `Delivered at the reference price from ${M.placeName(from)} — tap a material to open it`);
        $("#mx", root).innerHTML = `<thead><tr><th>${L("المادة", "Material")}</th>${dests.map((p) => `<th class="n">${esc(M.placeName(p))}</th>`).join("")}</tr></thead><tbody>${M.MATS.map((mm) => `<tr data-mat="${mm.id}" class="${mm.id === id ? "cur" : ""}"><td><button class="linkbtn">${esc(U.matShort(mm.id))}</button></td>${dests.map((p) => { const d = M.delivered(mm.id, from, p); return `<td class="n v-${d.verdict}">${U.num(U.pf(d.delivered, d.delivered < 50 ? 2 : 0))}</td>`; }).join("")}</tr>`).join("")}</tbody>`;
        try { history.replaceState(null, "", "#/areas/" + id + "/" + from); } catch (e) {}
      };
      fM.addEventListener("change", () => { setRef(); draw(); });
      fF.addEventListener("change", draw);
      fX.addEventListener("input", draw);
      $("#aRef", root).addEventListener("click", () => { setRef(); draw(); });
      $("#mx", root).addEventListener("click", (e) => { const r = e.target.closest("[data-mat]"); if (!r) return; fM.value = r.dataset.mat; setRef(); draw(); $("#areaOut", root).scrollIntoView({ behavior: "smooth", block: "start" }); });
      draw();
    }
  };

  /* ================= MONTHLY PRICE INDEX ================= */
  function bulletin() {
    const ix = M.index(), last = ix[ix.length - 1], prev = ix[ix.length - 2];
    const ch = ((last.v - prev.v) / prev.v) * 100;
    const lines = [];
    lines.push(L(`نشرة تدوير الشهرية — ${M.monLabel(last.y, last.m)}`, `Tadweer monthly bulletin — ${M.monLabel(last.y, last.m)}`));
    lines.push(L(`مؤشر تدوير المركّب: ${nf(last.v, 1)} (${ch >= 0 ? "+" : "−"}${nf(Math.abs(ch), 1)}% عن ${M.monLabel(prev.y, prev.m)}) — محاكاة`, `Tadweer composite index: ${nf(last.v, 1)} (${ch >= 0 ? "+" : "−"}${nf(Math.abs(ch), 1)}% vs ${M.monLabel(prev.y, prev.m)}) — simulated`));
    lines.push("");
    lines.push(L("الأسعار المرجعية (ر.ع/طن، تسليم أرض الموقع، الدرجة B):", "Reference prices (OMR/t, ex-site, grade B):"));
    M.MATS.forEach((m) => {
      const b = M.band(m.id), p = M.refPrice(m.id), c = p - M.prevPrice(m.id);
      const basis = { real: L("سعر منشور", "published price"), proxy: L("مرجع بديل منشور", "published proxy"), derived: L("مشتق من سعر منشور", "derived from published price") }[b.kind] || L("تقدير", "estimate");
      lines.push(`• ${U.matShort(m.id)}: ${U.pf(p)} (${c > 0.001 ? "▲" : c < -0.001 ? "▼" : "="} ${U.pf(Math.abs(c))}) — ${L("النطاق", "band")} ${U.pf(b.lo)}–${U.pf(b.hi)}، ${basis}`);
    });
    lines.push("");
    lines.push(L("ملاحظة: النطاقات من مصادر منشورة حيث وُجدت وإلا فهي تقديرات؛ أسعار الشهر وحركة المؤشر محاكاة لأغراض العرض. المصادر في صفحة «البيانات والمراجع».", "Note: bands come from published sources where available, otherwise estimates; monthly prices and index moves are simulated for the demo. Sources on the “Data & sources” page."));
    return lines.join("\n");
  }

  S.index = {
    html() {
      const ix = M.index(), last = ix[ix.length - 1], prev = ix[ix.length - 2], ch = last.v - prev.v, chp = (ch / prev.v) * 100;
      const yago = ix[ix.length - 13], ychp = ((last.v - yago.v) / yago.v) * 100;
      const W = {}; M.weights().forEach((w) => (W[w.id] = w.w));
      const row = (m) => {
        const b = M.band(m.id), s = M.series(m.id), p = M.refPrice(m.id), c = p - M.prevPrice(m.id);
        return `<div class="ix-row"><div class="ix-m"><span class="ix-sw" style="background:${TD.matMeta[m.id].color}"></span><div><b>${esc(U.matShort(m.id))}</b><div class="xs muted">${L("وزن في المؤشر", "Index weight")} ${nf(W[m.id] * 100)}%</div></div></div>
          <div class="ix-band"><small>${L("النطاق الاسترشادي", "Indicative band")}</small><b>${U.num(U.pf(b.lo) + "–" + U.pf(b.hi))}</b> <span class="xs muted">${U.omrT()}</span><div class="ix-tags">${U.kindTag(b.kind)}</div></div>
          <div class="ix-p"><small>${L("سعر هذا الشهر", "This month")}</small><b>${U.num(U.pf(p))}</b> <span class="pct ${U.dirCls(c)}">${U.sgn(c, 2)}</span></div>
          <div class="ix-sp">${U.spark(s.slice(-12).map((x) => x.v), 120, 32)}</div>
          <div class="ix-src xs">${b.real ? U.srcLink(b.src) : (b.refs || []).length ? (b.refs || []).filter((r, i, a) => a.findIndex((x) => U.host(x.source_url) === U.host(r.source_url)) === i).slice(0, 2).map((r) => U.srcLink(r.source_url)).join(" · ") : `<span class="muted">${L("لا مصدر منشور", "no published source")}</span>`}</div></div>`;
      };
      return `<div class="page"><div class="wrap">
        ${U.head(L("مؤشر الأسعار الشهري", "Monthly price index"), L("سعر مرجعي لكل مادة، يُنشر أول كل شهر", "A reference price per material, published monthly"), L("لكل مادة نطاق سعري استرشادي مع مصدره، ومؤشر مركّب لعشر مواد يلخّص اتجاه السوق. النطاقات من مصادر منشورة حيث توجد؛ أسعار الشهر وحركة المؤشر محاكاة.", "Each material has an indicative price band with its source, and a composite index of ten materials sums up the market's direction. Bands come from published sources where they exist; monthly prices and index moves are simulated."), U.sim() + " " + U.realTag())}
        <div class="ix-top">
          <div class="index-card"><div class="row between"><div><div class="ix-name">${L("مؤشر تدوير المركّب", "Tadweer composite index")} · ${M.monLabel(last.y, last.m)}</div><div class="ix-v">${U.num(nf(last.v, 1))} <span class="pct ${U.dirCls(ch)}">${U.sgn(chp, 1, "%")}</span></div><div class="xs muted">${L("على أساس 100 =", "Base 100 =")} ${M.monLabel(ix[0].y, ix[0].m)} · ${L("خلال 12 شهراً", "12 months")} ${U.sgn(ychp, 1, "%")}</div></div>${U.sim()}</div>
            <div id="ixChart" class="mt1"></div></div>
          <div class="card ix-how"><h3>${L("كيف يُحسب", "How it's built")}</h3><ul class="small mb0"><li>${L("سعر شهري لكل مادة (الدرجة B، تسليم أرض الموقع) داخل نطاقها المرجعي.", "A monthly price per material (grade B, ex-site) inside its reference band.")}</li><li>${L("أوزان حسب قيمة المعروض في المنطقة، بحد أقصى 25% للمادة.", "Weights by supply value in the region, capped at 25% per material.")}</li><li>${L("يُستخدم لتسعير عقود التوريد المربوطة بالمؤشر.", "Used to price index-linked supply contracts.")}</li><li>${L("في السوق الحقيقي يُحسب من أسعار اللوتات المُرساة في المزاد.", "In the real market it is computed from cleared auction prices.")}</li></ul><a class="btn btn-ghost btn-sm mt1" href="#/refs">${icon("refs")} ${L("كل المصادر", "All sources")}</a></div>
        </div>
        <div class="card mt2"><div class="card-head"><div><h3>${L("النطاقات والأسعار حسب المادة", "Bands and prices by material")}</h3><p class="sub">${L("ر.ع/طن · حقيقي = من سعر منشور؛ تقدير = لا يوجد سعر منشور موثّق", "OMR/t · real = from a published price; estimate = no verified published price")}</p></div></div>
          <div class="ix-list">${M.MATS.map(row).join("")}</div></div>
        <div class="card mt2"><div class="card-head"><div><h3>${L("النشرة الشهرية", "Monthly bulletin")}</h3><p class="sub">${L("نص جاهز للنسخ والإرسال عبر واتساب أو البريد", "Ready-to-copy text for WhatsApp or email")}</p></div><button class="btn btn-dark btn-sm" id="cpy">${icon("copy")} ${L("انسخ النشرة", "Copy bulletin")}</button></div>
          <textarea class="inp report" id="bul" rows="16" readonly dir="auto">${esc(bulletin())}</textarea></div>
      </div></div>`;
    },
    mount(root) {
      const ix = M.index();
      const draw = () => {
        const narrow = innerWidth < 640;
        const ticksX = ix.map((_, i) => i).filter((i) => i % (narrow ? 6 : 3) === 0 || i === ix.length - 1);
        const vals = ix.map((p) => p.v), lo = Math.floor(Math.min(...vals) / 5) * 5 - 5, hi = Math.ceil(Math.max(...vals) / 5) * 5 + 5;
        $("#ixChart", root).innerHTML = T.lineChart({ w: narrow ? 420 : 760, h: narrow ? 240 : 250, xMin: 0, xMax: ix.length - 1, yMin: lo, yMax: hi, series: [{ name: "ix", color: "#E9C79E", pts: ix.map((p, i) => [i, p.v]), area: true, width: 2.4 }], xTicks: ticksX, xLabels: ticksX.map((i) => M.monLabel(ix[i].y, ix[i].m, true)), yFmt: (v) => nf(v), label: L("مؤشر تدوير الشهري", "Tadweer monthly index") });
      };
      draw();
      const onR = () => draw(); window.addEventListener("resize", onR);
      $("#cpy", root).addEventListener("click", () => U.copyText($("#bul", root).value, L("نُسخت النشرة", "Bulletin copied")));
      return () => window.removeEventListener("resize", onR);
    }
  };

  /* ================= SUPPLY CONTRACTS ================= */
  function offerCard(o, req) {
    const p = M.contractPrice(o), total = o.tpm * o.months;
    return `<article class="offer${o.user ? " mine" : ""}">
      <div class="offer-h"><div class="offer-tx">${T.texture(o.mat, o.id, 120, 120)}</div><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><span class="badge" dir="ltr">${o.id}</span>${U.gradeBadge(o.grade)}<span class="badge ${o.kind === "fixed" ? "dk" : "cu"}">${o.kind === "fixed" ? L("سعر ثابت", "Fixed price") : L("مربوط بالمؤشر", "Index-linked")}</span></div>
        <h3>${esc(U.matShort(o.mat))}</h3><div class="xs muted">${o.seller === "YOU" ? `<span class="code me">${L("أنت", "You")}</span>` : `<span class="code">${esc(o.seller)}</span>`} · ${esc(M.placeName(o.place))}</div></div></div>
      <div class="kv3"><div><small>${L("الكمية", "Volume")}</small><b>${nf(o.tpm)}</b> <small>${L("طن/شهر", "t/mo")}</small></div><div><small>${L("المدة", "Term")}</small><b>${o.months}</b> <small>${L("شهراً", "months")}</small></div><div><small>${L("الإجمالي", "Total")}</small><b>${nf(total)}</b> <small>${L("طن", "t")}</small></div></div>
      <div class="offer-p"><div><small>${L("السعر (تسليم أرض الموقع)", "Price (ex-site)")}</small><b>${U.num(U.pf(p))}</b> <small>${U.omrT()}</small></div><div class="xs muted">${o.kind === "fixed" ? L("ثابت طوال المدة", "fixed for the whole term") : L(`مؤشر الشهر ${o.adj ? (o.adj > 0 ? "+" : "−") + Math.abs(o.adj) + "%" : ""} — السعر الآن تقريباً`, `monthly index ${o.adj ? (o.adj > 0 ? "+" : "−") + Math.abs(o.adj) + "%" : ""} — approx. today`)}</div></div>
      ${req ? `<div class="req-st">${icon("check")}<span>${L(`طلبت ${nf(req.tpm)} طن/شهر إلى ${M.placeName(req.place)} — بانتظار رد البائع`, `You requested ${nf(req.tpm)} t/mo to ${M.placeName(req.place)} — awaiting the seller`)}</span></div>` : ""}
      ${o.user ? `<div class="xs muted">${L("عرضك منشور للمشترين", "Your offer is visible to buyers")}</div>` : `<button class="btn ${req ? "btn-ghost" : "btn-dark"} btn-sm" data-req="${o.id}">${req ? L("عدّل طلبك", "Change request") : L("اطلب هذا العقد", "Request this contract")}</button>`}
    </article>`;
  }

  S.contracts = {
    html() {
      const offers = M.offers(), reqs = M.requests();
      return `<div class="page"><div class="wrap">
        ${U.head(L("عقود التوريد", "Supply contracts"), L("كمية شهرية ثابتة لمدة 6 أو 12 شهراً", "A steady monthly volume for 6 or 12 months"), L("البائع يعرض كمية شهرية بسعر ثابت أو مربوط بمؤشر الشهر، والمشتري يطلب العقد. مناسب للمصنع الذي يحتاج توريداً منتظماً بدل المزاد كل أسبوع.", "A seller offers a monthly volume at a fixed or index-linked price; a buyer requests it. For plants that need steady supply rather than bidding every week."), U.sim())}
        <div class="grid g2 ctype"><div class="card"><b>${icon("lock")} ${L("سعر ثابت", "Fixed price")}</b><p class="small muted mb0">${L("يعرف الطرفان السعر طوال المدة — مناسب لميزانيات المصانع.", "Both sides know the price for the whole term — good for plant budgets.")}</p></div><div class="card"><b>${icon("data")} ${L("مربوط بالمؤشر", "Index-linked")}</b><p class="small muted mb0">${L("يتغيّر السعر كل شهر مع مؤشر تدوير ± فرق متفق عليه — عادل للطرفين.", "The price follows the Tadweer index each month ± an agreed spread — fair to both sides.")}</p></div></div>
        <div class="split-r mt2 c-split">
          <div><h2 class="h-sec">${L("العروض المتاحة", "Open offers")} <span class="badge">${offers.length}</span></h2><div class="offers">${offers.map((o) => offerCard(o, reqs.find((r) => r.offer === o.id))).join("")}</div></div>
          <div class="sticky"><form class="card" id="offF" novalidate><h3>${L("اعرض عقداً", "Offer a contract")}</h3>
            <div class="field"><label for="oM">${L("المادة", "Material")}</label><select class="inp" id="oM" name="mat">${matOpts("crusher_dust_fines")}</select></div>
            <div class="frow"><div class="field"><label for="oG">${L("الدرجة", "Grade")}</label><select class="inp" id="oG" name="grade"><option>A</option><option selected>B</option><option>C</option></select></div>
              <div class="field"><label for="oW">${L("الاستلام", "Pickup")}</label><select class="inp" id="oW" name="place">${M.IN_REGION.map((p) => `<option value="${p}">${esc(M.placeName(p))}</option>`).join("")}</select></div></div>
            <div class="frow"><div class="field"><label for="oT">${L("طن/شهر", "t/month")}</label><input class="inp" id="oT" name="tpm" type="number" inputmode="numeric" min="25" step="25" value="200"></div>
              <div class="field"><label>${L("المدة", "Term")}</label><div class="seg full" id="oMo"><button type="button" data-v="6" class="on">${L("6 أشهر", "6 mo")}</button><button type="button" data-v="12">${L("12 شهراً", "12 mo")}</button></div></div></div>
            <div class="field"><label>${L("نوع السعر", "Price type")}</label><div class="seg full" id="oK"><button type="button" data-v="fixed" class="on">${L("ثابت", "Fixed")}</button><button type="button" data-v="index">${L("مربوط بالمؤشر", "Index-linked")}</button></div></div>
            <div class="field" id="oPf"><label for="oP">${L("السعر الثابت", "Fixed price")}</label><div class="inp-wrap"><input class="inp" id="oP" name="price" type="number" inputmode="decimal" min="0" step="0.05"><span class="unit">${U.omrT()}</span></div></div>
            <div class="field" id="oAf" hidden><label for="oA">${L("الفرق عن المؤشر", "Spread vs index")}</label><div class="inp-wrap"><input class="inp" id="oA" name="adj" type="number" step="1" value="0"><span class="unit">%</span></div></div>
            <p class="xs muted" id="oHint"></p><p class="err" id="offErr" role="alert"></p>
            <button class="btn btn-primary btn-block" type="submit">${icon("plus")} ${L("انشر العرض", "Publish offer")}</button></form>
            ${reqs.length ? `<div class="card mt2"><h3>${L("طلباتي", "My requests")}</h3>${reqs.map((r) => { const o = offers.find((x) => x.id === r.offer); return o ? `<div class="pp-mini" style="cursor:default"><span class="badge" dir="ltr">${o.id}</span><div style="flex:1"><b class="small">${esc(U.matShort(o.mat))}</b><div class="xs muted">${nf(r.tpm)} ${L("طن/شهر", "t/mo")} × ${o.months} · ${esc(M.placeName(r.place))}</div></div><span class="badge cu">${L("بانتظار الرد", "Pending")}</span></div>` : ""; }).join("")}</div>` : ""}
          </div>
        </div>
      </div></div>`;
    },
    mount(root) {
      const f = $("#offF", root);
      let months = 6, kind = "fixed";
      const hint = () => { const ref = M.refPrice(f.mat.value, f.grade.value), m = M.mat(f.mat.value); f.tpm.min = m.minLot; f.tpm.step = m.minLot >= 25 ? 25 : 5; $("#oHint", root).innerHTML = `${L("السعر المرجعي هذا الشهر", "Reference price this month")}: <b>${U.pf(ref)}</b> ${U.omrT()} · ${L("الحد الأدنى", "minimum")} ${m.minLot} ${L("طن/شهر", "t/mo")}`; };
      const syncPrice = () => { f.price.value = U.pf(M.refPrice(f.mat.value, f.grade.value)); f.price.step = M.tickOf(+f.price.value); hint(); };
      syncPrice();
      f.mat.addEventListener("change", syncPrice); f.grade.addEventListener("change", syncPrice);
      $$("#oMo button", root).forEach((b) => b.addEventListener("click", () => { months = +b.dataset.v; $$("#oMo button", root).forEach((x) => x.classList.toggle("on", x === b)); }));
      $$("#oK button", root).forEach((b) => b.addEventListener("click", () => { kind = b.dataset.v; $$("#oK button", root).forEach((x) => x.classList.toggle("on", x === b)); $("#oPf", root).hidden = kind !== "fixed"; $("#oAf", root).hidden = kind === "fixed"; }));
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        let res; try { res = M.addOffer({ mat: f.mat.value, grade: f.grade.value, place: f.place.value, tpm: f.tpm.value, months, kind, price: f.price.value, adj: f.adj.value }); } catch (err) { res = { error: L("تعذّر الحفظ.", "Could not save.") }; }
        if (res.error) { $("#offErr", root).textContent = res.error; return; }
        toast(L(`نُشر عرضك ${res.offer.id}`, `Offer ${res.offer.id} published`)); TDA.render();
      });
      const onClick = (e) => { const b = e.target.closest("[data-req]"); if (b) reqModal(b.dataset.req); };
      root.addEventListener("click", onClick);
      return () => root.removeEventListener("click", onClick);
    }
  };

  function reqModal(id) {
    const o = M.offers().find((x) => x.id === id); if (!o) return;
    const prev = M.requests().find((r) => r.offer === id);
    modal(`<div class="row between"><h3 class="mb0">${L("اطلب العقد", "Request the contract")} <span class="xs muted" dir="ltr">${o.id}</span></h3>${closeBtn()}</div>
      <p class="muted small mt1">${esc(U.matShort(o.mat))} · ${L("درجة", "Grade")} ${o.grade} · ${L("حتى", "up to")} ${nf(o.tpm)} ${L("طن/شهر", "t/mo")} · ${o.months} ${L("شهراً", "months")} · ${L("من", "from")} ${esc(M.placeName(o.place))}</p>
      <form id="rqF" novalidate>
        <div class="frow"><div class="field"><label for="rT">${L("كم طناً تحتاج شهرياً؟", "Tonnes per month you need")}</label><input class="inp" id="rT" name="tpm" type="number" inputmode="numeric" min="1" max="${o.tpm}" value="${prev ? prev.tpm : o.tpm}"></div>
          <div class="field"><label for="rW">${L("موقع التسليم", "Delivery site")}</label><select class="inp" id="rW" name="place">${window.TDplaceOpts(prev ? prev.place : o.place)}</select></div></div>
        <div class="field"><label for="rN">${L("اسم المنشأة (اختياري)", "Company (optional)")}</label><input class="inp" id="rN" name="name" maxlength="60" value="${esc(prev ? prev.name : "")}"></div>
        <div class="costrows" id="rqCalc"></div><p class="err" id="rqErr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">${icon("send")} ${L("أرسل الطلب للبائع", "Send request to the seller")}</button>
        <p class="xs muted mt1 mb0">${L("الطلب ليس عقداً ملزماً: يوقّع الطرفان العقد بعد موافقة البائع، والدفع الشهري عبر البنك.", "A request is not a binding contract: both sides sign after the seller accepts; monthly payment goes through the bank.")}</p>
      </form>`, (card) => {
      const f = $("#rqF", card);
      const calc = () => { const t = parseFloat(f.tpm.value) || 0, p = M.contractPrice(o), d = M.delivered(o.mat, o.place, f.place.value, p); $("#rqCalc", card).innerHTML = `<div><span>${L("السعر", "Price")} (${o.kind === "fixed" ? L("ثابت", "fixed") : L("حسب مؤشر الشهر", "per monthly index")})</span><b>${U.pf(p)} ${U.omrT()}</b></div><div><span>${L("النقل والتحميل", "Freight & loading")} <span class="xs muted">(~${nf(d.km)} ${L("كم", "km")})</span></span><b>${U.pf(d.freight)} ${U.omrT()}</b></div><div class="tot"><span>${L("الكلفة الواصلة شهرياً", "Delivered cost per month")}</span><b>${nf(d.delivered * t)} ${L("ر.ع", "OMR")}</b></div>${d.verdict !== "ok" ? `<div class="warn">${L("تنبيه: بهذه المسافة", "Note: at this distance")} ${U.verdict(d.verdict)}</div>` : ""}`; };
      f.addEventListener("input", calc); f.addEventListener("change", calc); calc();
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        let res; try { res = M.requestOffer({ offer: id, tpm: f.tpm.value, place: f.place.value, name: f.name.value }); } catch (err) { res = { error: L("تعذّر الحفظ.", "Could not save.") }; }
        if (res.error) { $("#rqErr", card).textContent = res.error; return; }
        closeModal(); toast(L("أُرسل طلبك إلى البائع (محاكاة)", "Request sent to the seller (simulated)")); TDA.render();
      });
    });
  }
})();
