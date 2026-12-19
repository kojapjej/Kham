/* خام — page: لوحة مؤشرات المحافظة (governorate dashboard). Demo numbers from the brief, split by wilayat, with a filter.
   Deals chosen in the reverse market add to the numbers live. «مرصود» counts real facilities found in public sources (the map data). */
(function () {
  "use strict";
  const { L, nf, esc, store } = TDL;
  const { $, $$, icon } = TDA;
  const M = TDM, U = TDU, X = TDX;
  const S = window.SCREENS;

  const ORDER = ["MUD", "IBR", "BID", "QAB", "DIM", "WBK"];
  const wsel = () => store.get("td_kw", "");
  const virt = () => `<span class="tag tag-demo">${L("بيانات افتراضية", "Demo data")}</span>`;
  const realTag = () => `<span class="tag kx-real">${L("مرصود من مصادر عامة", "Observed in public sources")}</span>`;

  function tiles(w) {
    const k = X.kpis(w);
    const reuse = k.available.v ? k.reused.v / k.available.v : 0;
    const extra = {
      reused: `${L("نسبة إعادة الاستخدام", "Reuse rate")} ${U.num(nf(reuse * 100, 0) + "%")}`,
      value: `${L("≈", "≈")} ${U.num(U.pf(k.reused.v ? k.value.v / k.reused.v : 0, 1))} ${U.perT()} ${L("لكل طن معاد", "per reused tonne")}`,
      transport: `${L("شاحنات تحمل أكثر من مشترٍ", "Trucks carrying more than one buyer")}`,
      available: `${L("معروضة في السوق والجولات", "Listed in the market and rounds")}`,
      requests: `${L("على مستوى المحافظة · نماذج منها في السوق العكسي", "Governorate-wide · samples on the reverse market")}`
    };
    return X.KPI.map((x, i) => {
      const v = k[x.k];
      return `<div class="kx-tile reveal${x.k === "value" ? " kx-feat" : ""}" style="--d:${i}">
        <span class="kx-ic">${icon(x.ic)}</span>
        <small>${esc(L(x.ar, x.en))}</small>
        <b><span class="num" data-count="${v.v}">0</span> <i>${esc(L(x.unitAr, x.unitEn))}</i></b>
        ${v.add ? `<span class="kx-up">${icon("plus")} ${U.num(nf(v.add))} ${L("من صفقات اليوم", "from today's deals")}</span>` : extra[x.k] ? `<span class="kx-sub">${extra[x.k]}</span>` : ""}
      </div>`;
    }).join("");
  }

  /* one-measure bars by wilayat (single hue = magnitude); the selected wilayat is marked */
  function bars(key, w) {
    const vals = ORDER.map((k) => ({ k, v: X.kpis(k)[key].v }));
    const max = Math.max.apply(null, vals.map((x) => x.v)) || 1;
    const def = X.KPI.find((x) => x.k === key);
    return `<ul class="kx-bars" role="list">${vals.map((x) => `<li class="${w && w !== x.k ? "dimmed" : ""}${w === x.k ? " sel" : ""}" title="${esc(M.wilName(x.k))}: ${nf(x.v)} ${esc(L(def.unitAr, def.unitEn))}">
      <span class="kx-bl">${esc(M.wilName(x.k))}</span>
      <span class="kx-bt"><i data-fill="${x.v / max}"></i></span>
      <span class="kx-bv">${U.num(nf(x.v))}</span></li>`).join("")}</ul>`;
  }

  /* parts of the available tonnage by material: same single-hue bars, labelled directly (no colour legend needed) */
  function mix(w) {
    const tot = X.kpis(w).available.v, max = X.MIX[0][1];
    return `<ul class="kx-bars" role="list">${X.MIX.map(([k, p]) => `<li title="${esc(X.rmatName(k))}: ${nf(tot * p)} ${L("طن", "t")}"><span class="kx-bl">${esc(X.rmatName(k))}</span><span class="kx-bt"><i data-fill="${p / max}"></i></span><span class="kx-bv">${U.num(nf(tot * p))}</span></li>`).join("")}</ul><p class="xs muted mb0">${L("طن · نسب تقديرية", "tonnes · estimated shares")}</p>`;
  }

  function observedBox(w) {
    const o = X.observed(w);
    return `<div class="kx-obs">
      <div><b>${U.num(o.s)}</b><span>${L("موردون محتملون", "Potential suppliers")}</span><small>${L("كسارات، محاجر، رخام وأحجار", "Crushers, quarries, marble & stone")}</small></div>
      <div><b>${U.num(o.d)}</b><span>${L("مستفيدون محتملون", "Potential buyers")}</span><small>${L("طابوق، إنترلوك، خرسانة، ديكور، مشاتل", "Blocks, interlock, ready-mix, decor, nurseries")}</small></div>
      <div><b>${U.num(o.z)}</b><span>${L("مناطق صناعية", "Industrial areas")}</span><small>OpenStreetMap</small></div>
      <div class="joined"><b>0</b><span>${L("منشآت انضمت للمنصة", "Facilities that joined")}</span><small>${L("تُحدَّث عند انضمام أول منشأة بعد التواصل", "Updated when the first site joins after contact")}</small></div>
    </div>`;
  }

  function body(w) {
    const name = w ? M.wilName(w) : L("شمال الشرقية", "North Al Sharqiyah");
    return `<section class="wrap kx-sec">
        <div class="kx-h"><h2>${L("النشاط المسجّل في المنصة", "Activity on the platform")} · ${esc(name)}</h2>${virt()}</div>
        <div class="kx-grid">${tiles(w)}</div>
      </section>
      <section class="wrap kx-sec kx-two">
        <div class="card-xl">
          <div class="kx-h"><h3>${L("المواد المتاحة حسب الولاية", "Available material by wilayat")}</h3>${virt()}</div>
          ${bars("available", w)}
          <p class="xs muted mb0">${L("طن · سناو محسوبة مع المضيبي", "tonnes · Sinaw counted with Al Mudhaibi")}</p>
        </div>
        <div class="card-xl">
          <div class="kx-h"><h3>${L("المواد المعاد استخدامها حسب الولاية", "Material reused by wilayat")}</h3>${virt()}</div>
          ${bars("reused", w)}
          <p class="xs muted mb0">${L("طن · تزيد مع كل صفقة تُختار في السوق العكسي", "tonnes · goes up with each deal chosen in the reverse market")}</p>
        </div>
      </section>
      <section class="wrap kx-sec kx-two">
        <div class="card-xl">
          <div class="kx-h"><h3>${L("نوع المواد المتاحة", "Available material by type")}</h3>${virt()}</div>
          ${mix(w)}
        </div>
        <div class="card-xl dark">
          <div class="kx-h"><h3>${L("المنشآت المرصودة في", "Facilities observed in")} ${esc(name)}</h3>${realTag()}</div>
          ${observedBox(w)}
          <p class="xs dim mb0">${L("أسماء ومواقع حقيقية من خرائط Google وOpenStreetMap (18 ديسمبر 2026). «مرصودة» تعني أننا وجدناها في المصادر العامة، وليس أنها انضمت للمنصة.", "Real names and locations from Google Maps and OpenStreetMap (18 Dec 2026). «Observed» means found in public sources, not that they joined.")}</p>
          <a class="btn btn-cu btn-sm mt1" href="#/map">${icon("pin")} ${L("افتحها على الخريطة", "Open on the map")}</a>
        </div>
      </section>
      <section class="wrap kx-sec">
        <div class="card-xl kx-why">
          <div>${icon("shield")}</div>
          <p class="mb0"><b>${L("لمن هذه اللوحة؟", "Who is this for?")}</b> ${L("للجهات الحكومية والمستثمرين: أين تتركّز المواد المتبقية، وأين الطلب، وأي ولاية فيها فرصة لمصنع أو خط معالجة. الأرقام الحالية افتراضية للعرض، وتُستبدل ببيانات المنصة عند التشغيل.", "For government bodies and investors: where leftover material sits, where demand is, and which wilayat has room for a plant. Current numbers are demo values, replaced by platform data in operation.")}</p>
        </div>
      </section>`;
  }

  S.dashboard = {
    html() {
      const w = wsel();
      return `<div class="page pg-kx">
        <section class="wrap phead3d kx-head" data-tilt-zone>
          <p class="eyebrow">${L("لوحة مؤشرات المحافظة", "Governorate dashboard")}</p>
          ${U.h3d(L("شمال الشرقية *بالأرقام", "North Al Sharqiyah *in numbers").split(" "))}
          <p class="lead">${L("حجم النشاط الصناعي والاقتصادي المسجّل في منصة خام، مع تصفية حسب الولاية.", "The industrial and economic activity recorded on KHAM, filtered by wilayat.")}</p>
          <div class="chips chips-s kx-filter" role="group" aria-label="${L("تصفية حسب الولاية", "Filter by wilayat")}">
            ${[["", L("كل الولايات", "All wilayat")]].concat(ORDER.map((k) => [k, M.wilName(k)])).map(([k, t]) => `<button type="button" class="chip${w === k ? " on" : ""}" data-w="${k}" aria-pressed="${w === k}">${esc(t)}</button>`).join("")}
          </div>
        </section>
        <div id="kxBody" aria-live="polite">${body(w)}</div>
      </div>`;
    },
    mount(root) {
      const onClick = (e) => {
        const b = e.target.closest("[data-w]"); if (!b) return;
        const w = b.getAttribute("data-w"); store.set("td_kw", w);
        $$("[data-w]", root).forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
        const el = $("#kxBody", root); el.innerHTML = body(w);
        U.countUps(el); U.reveal(el); U.fillBars(el);
      };
      root.addEventListener("click", onClick);
      return () => root.removeEventListener("click", onClick);
    }
  };
})();
