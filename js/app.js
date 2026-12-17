/* Tadweer — app shell: router (with redirects from the old exchange routes), navigation, modal, toast */
(function () {
  "use strict";
  const { L, esc, nf, store } = TDL;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const I = {
    home: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    market: '<path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8zM8 9V7a4 4 0 0 1 8 0v2"/>',
    passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>',
    match: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 7h3a3 3 0 0 1 3 3v4a3 3 0 0 0 1 2.2"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
    advisor: '<path d="M12 3a6 6 0 0 1 3.5 10.9V17h-7v-3.1A6 6 0 0 1 12 3zM9.5 20h5"/>',
    city: '<path d="M3 21h18M5 21V10l5-3v14M10 21V4l9 5v12M13 10h3M13 14h3"/>',
    invest: '<path d="M4 19 10 13l4 4 6-8M20 9v4M20 9h-4"/>',
    companies: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M5 12.5 10 17l9-10"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.1M17 19a1.5 1.5 0 1 0 0-.1"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7"/>',
    quarry: '<path d="M3 20h18L15 8l-3 4-2-2z"/>',
    factory: '<path d="M3 21V11l5 3v-3l5 3v-3l5 3V4h3v17z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-.9-1.5-1.3-2.5-1.3-1.4 0-2.5.8-2.5 1.9 0 2.6 5 1.3 5 3.9 0 1.1-1.1 1.9-2.5 1.9-1 0-2-.4-2.5-1.3M12 6.5v1.7M12 15.8v1.7"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>',
    send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/>',
    board: '<path d="M3 4h18v12H3zM8 20h8M12 16v4"/><path d="m6 12 3-3 3 2 5-4"/>',
    order: '<path d="M7 4h10l3 3v13H4V4zM8 10h8M8 14h5"/><path d="M15 17l2 2 3-4"/>',
    contract: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
    gavel: '<path d="m14 6 4 4M10.5 9.5l4-4 4 4-4 4zM12.5 11.5 5 19M4 21h9"/>',
    bank: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    data: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7"/>',
    refs: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    members: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4a3 3 0 0 1 0 6M21 20c0-3-1.8-5.4-4.5-6"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    play: '<path d="M7 5v14l12-7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  const icon = (n, cls) => `<svg viewBox="0 0 24 24" class="${cls || ""}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

  const ROUTES = [
    { k: "demo", ar: "سيناريو العرض", en: "Demo scenario", nav: ["سيناريو العرض", "Demo"], tab: ["السيناريو", "Demo"], ic: "play", top: 1 },
    { k: "", ar: "السوق — المزاد الأسبوعي", en: "Market — weekly auction", nav: ["السوق", "Market"], ic: "gavel", top: 1 },
    { k: "match", ar: "المطابقة", en: "Matching", nav: ["المطابقة", "Matching"], ic: "match", top: 1 },
    { k: "advisor", ar: "المستشار الفني", en: "Technical advisor", nav: ["المستشار", "Advisor"], ic: "advisor", top: 1 },
    { k: "calc", ar: "حاسبة صافي القيمة", en: "Net-value calculator", nav: ["الحاسبة", "Calculator"], ic: "calc", top: 1 },
    { k: "city", ar: "لوحة الفرص", en: "Opportunities board", nav: ["لوحة الفرص", "Opportunities"], tab: ["الفرص", "Board"], ic: "city", top: 1 },
    { k: "areas", ar: "الأسعار حسب المنطقة", en: "Prices by area", ic: "pin" },
    { k: "index", ar: "مؤشر الأسعار الشهري", en: "Monthly price index", ic: "data" },
    { k: "contracts", ar: "عقود التوريد", en: "Supply contracts", ic: "contract" },
    { k: "passport", ar: "شهادة الجودة", en: "Quality passport", ic: "passport" },
    { k: "members", ar: "دليل الأعضاء", en: "Member directory", ic: "companies" },
    { k: "refs", ar: "البيانات والمراجع", en: "Data & sources", ic: "refs" },
    { k: "invest", ar: "للمستثمرين", en: "Investors", ic: "invest" },
    { k: "rules", ar: "القواعد", en: "Rules", ic: "book" },
    { k: "about", ar: "عن السوق", en: "About", ic: "about" }
  ];
  /* old exchange routes → nearest new screen */
  const REDIRECT = { board: "", sym: "", trade: "", market: "", auctions: "", clearing: "rules", membership: "rules", forwards: "contracts", data: "index", map: "areas", companies: "members", opportunities: "city" };
  const HILITE = { company: "members" };
  const TABS = ["demo", "match", "calc", "city"];
  const SCREENS = (window.SCREENS = {});
  const BRAND = () => L("تدوير صناعي", "Tadweer");
  const FULL_TITLE = () => L("تدوير صناعي — سوق منظّم للمواد الثانوية بصيغة البورصة", "Tadweer — a regulated by-products market, exchange-style");

  function route() {
    const h = (location.hash || "#/").replace(/^#\/?/, "");
    const parts = h.split("/").filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    return { name: parts[0] || "", params: parts.slice(1) };
  }

  function renderNav() {
    const rn = route().name, cur = HILITE[rn] != null ? HILITE[rn] : rn;
    const more = ROUTES.filter((r) => !r.top), inMore = more.some((r) => r.k === cur);
    const nl = (r) => (r.nav ? L(r.nav[0], r.nav[1]) : L(r.ar, r.en));
    $("#mainnav").innerHTML = ROUTES.filter((r) => r.top).map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${nl(r)}</a>`).join("") +
      `<div class="more-wrap"><button type="button" class="more-link${inMore ? " on" : ""}" id="moreBtn" aria-haspopup="true" aria-expanded="false">${inMore ? L(ROUTES.find((r) => r.k === cur).ar, ROUTES.find((r) => r.k === cur).en) : L("المزيد", "More")} <span class="caret" aria-hidden="true">▾</span></button>
      <div class="more-menu" id="moreMenu" role="menu">${more.map((r) => `<a role="menuitem" href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(r.ar, r.en)}</span></a>`).join("")}</div></div>`;
    $("#drawernav").innerHTML = ROUTES.filter((r) => r.top).map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(r.ar, r.en)}</span></a>`).join("") +
      `<div class="dn-g">${L("المزيد", "More")}</div>` + more.map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(r.ar, r.en)}</span></a>`).join("");
    $("#tabbar").innerHTML = TABS.map((k) => { const r = ROUTES.find((x) => x.k === k); const t = r.tab || r.nav; return `<a href="#/${k}" class="${k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(t[0], t[1])}</span></a>`; }).join("") +
      `<button type="button" data-open-drawer class="${TABS.includes(cur) ? "" : "on"}">${icon("more")}<span>${L("المزيد", "More")}</span></button>`;
    $("#drawerFoot").innerHTML = `<p class="mb0">${L("المزادات والعطاءات والمؤشر محاكاة؛ الأرقام الحقيقية تُعرض مع مصادرها. أسماء الشركات في الدليل افتراضية.", "Auctions, bids and the index are simulated; real figures are shown with sources. Directory company names are fictional.")}</p><button class="btn btn-ghost btn-sm mt1" data-reset>${icon("reset")} ${L("إعادة ضبط السيناريو", "Reset scenario")}</button>`;
    $("#langBtn").textContent = TDL.isEn() ? "عربي" : "EN";
    $$("[data-i]").forEach((el) => { const k = el.getAttribute("data-i"); const d = { brand: ["تدوير صناعي", "Tadweer"], brandSub: ["سوق منظّم للمواد الثانوية · شمال الشرقية", "By-products market · N. Al Sharqiyah"], menu: ["كل الصفحات", "All pages"] }[k]; if (d) el.textContent = L(d[0], d[1]); });
    const b = $(".brand"); if (b) b.setAttribute("aria-label", BRAND());
  }
  function closeMore() { const m = $("#moreMenu"), b = $("#moreBtn"); if (m) m.classList.remove("open"); if (b) b.setAttribute("aria-expanded", "false"); }

  function renderFoot() {
    $("#foot").innerHTML = `<div class="wrap"><div class="disc"><b>${FULL_TITLE()}</b><p class="mt1">${L("نموذج أولي لسوق منظّم للمواد الثانوية من المحاجر والكسارات والمصانع في شمال الشرقية: مزاد أسبوعي، وأسعار حسب المنطقة، ومؤشر شهري، وعقود توريد. سوق سلعي لمواد مادية وليس بورصة أوراق مالية، ولا يرتبط حالياً بأي نظام حكومي أو جهة خارجية. ليس موقعاً رسمياً لأي جهة.", "A prototype regulated market for quarry, crusher and factory by-products in North Al Sharqiyah: a weekly auction, prices by area, a monthly index and supply contracts. A commodities market for physical materials, not a securities exchange; it has no live link to any government system or third party. Not an official site of any entity.")}</p><span class="sim-tag">${L("المزادات والمؤشر محاكاة", "Auctions & index simulated")}</span> <span class="real-tag">${L("الأرقام الحقيقية بمصادرها", "Real figures sourced")}</span></div>
      <div><p class="mb0">${L("روابط", "Links")}</p><p class="mt1 mb0"><a href="#/rules">${L("القواعد", "Rules")}</a> · <a href="#/refs">${L("البيانات والمراجع", "Data & sources")}</a> · <a href="#/members">${L("دليل الأعضاء", "Members")}</a> · <a href="#/invest">${L("للمستثمرين", "Investors")}</a></p><p class="mt1"><button class="btn btn-light btn-sm" data-reset>${icon("reset")} ${L("إعادة ضبط السيناريو", "Reset scenario")}</button></p><p class="xs">© 2026 · ${L("نموذج أولي", "Prototype")}</p></div></div>`;
  }

  let cleanup = null;
  function render() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    let r = route();
    if (REDIRECT[r.name] != null) {
      const to = "#/" + REDIRECT[r.name];
      try { history.replaceState(null, "", to); } catch (e) { /* sandboxed iframe: keep the old hash, still render the target */ }
      r = { name: REDIRECT[r.name], params: [] };
    }
    const scr = SCREENS[r.name] || SCREENS[""];
    const app = $("#app");
    app.innerHTML = (window.TDscnBar ? window.TDscnBar(r.name) : "") + scr.html(r.params);
    renderNav();
    closeDrawer(); closeMore();
    if (scr.mount) cleanup = scr.mount(app, r.params) || null;
    initReveal(app);
    const title = ROUTES.find((x) => x.k === (HILITE[r.name] != null ? HILITE[r.name] : r.name));
    document.title = r.name && title ? L(title.ar, title.en) + " — " + BRAND() : FULL_TITLE();
  }

  function setLang(l) {
    TDS.lang = l;
    store.set("td_lang", l);
    try { localStorage.setItem("td_lang", l); } catch (e) {}
    document.documentElement.lang = l;
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
    renderFoot();
    render();
  }

  /* reveal-on-scroll */
  let io = null;
  function initReveal(root) {
    const els = $$(".reveal", root);
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
  }

  /* animated counters */
  function countUp(el, to, dec, dur) {
    dur = dur || 1400; dec = dec || 0;
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 3); el.textContent = nf(to * e, dec); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* drawer / modal / toast */
  function openDrawer() { $("#drawer").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false"); $("#menuBtn").setAttribute("aria-expanded", "true"); }
  function closeDrawer() { $("#drawer").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true"); $("#menuBtn").setAttribute("aria-expanded", "false"); }
  function modal(html, onMount) {
    $("#modalCard").innerHTML = html;
    $("#modal").classList.add("open"); $("#modal").setAttribute("aria-hidden", "false");
    if (onMount) onMount($("#modalCard"));
    const f = $("#modalCard input, #modalCard select, #modalCard button"); if (f) setTimeout(() => f.focus(), 50);
  }
  function closeModal() { $("#modal").classList.remove("open"); $("#modal").setAttribute("aria-hidden", "true"); }
  let tt = null;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2800); }

  function resetDemo() {
    modal(`<h3>${L("إعادة ضبط السيناريو", "Reset scenario")}</h3><p class="muted">${L("يرجع الموقع لحالته الأولى: تُحذف صفقة السيناريو وعطاءاتك ولوتاتك وعروض العقود وشهادات الجودة التي أضفتها في هذا المتصفح، ثم يفتح السيناريو من الخطوة 1.", "Returns the site to its initial state: removes the scenario deal, your bids, lots, contract offers and certificates in this browser, then opens the scenario at step 1.")}</p><div class="row"><button class="btn btn-dark" id="doReset">${icon("reset")} ${L("نعم، أعد الضبط", "Yes, reset")}</button><button class="btn btn-ghost" data-close>${L("إلغاء", "Cancel")}</button></div>`, (card) => {
      card.querySelector("#doReset").addEventListener("click", () => { store.reset(); TDL.resetAlloc(); TDM.reset(); closeModal(); toast(L("أُعيد ضبط السيناريو", "Scenario reset")); if (route().name === "demo") render(); else location.hash = "#/demo"; });
    });
  }

  /* All forms are handled in JS. Native form submission is blocked in a sandboxed iframe without
     allow-forms, so submit buttons and Enter fire a synthetic "submit" event instead. */
  const fakeSubmit = (form) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  document.addEventListener("click", (e) => {
    const sb = e.target.closest && e.target.closest('button[type="submit"], input[type="submit"]');
    if (sb && sb.form && !sb.disabled) { e.preventDefault(); fakeSubmit(sb.form); }
  }, true);
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (e.key !== "Enter" || e.isComposing || !t || !t.form || /^(TEXTAREA|BUTTON|SELECT)$/.test(t.tagName)) return;
    e.preventDefault(); fakeSubmit(t.form);
  });

  document.addEventListener("click", (e) => {
    const mb = e.target.closest("#moreBtn");
    if (mb) { const m = $("#moreMenu"), open = !m.classList.contains("open"); m.classList.toggle("open", open); mb.setAttribute("aria-expanded", open ? "true" : "false"); return; }
    if (!e.target.closest("#moreMenu")) closeMore();
    const t = e.target.closest("[data-close],[data-open-drawer],[data-reset]");
    if (!t) return;
    if (t.hasAttribute("data-close")) { closeDrawer(); closeModal(); }
    if (t.hasAttribute("data-open-drawer")) openDrawer();
    if (t.hasAttribute("data-reset")) resetDemo();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeDrawer(); closeModal(); closeMore(); } });
  window.addEventListener("hashchange", () => { render(); window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" }); });

  window.TDA = { $, $$, icon, modal, closeModal, toast, countUp, render, route, ROUTES };

  document.addEventListener("DOMContentLoaded", () => {
    $("#menuBtn").addEventListener("click", openDrawer);
    $("#langBtn").addEventListener("click", () => setLang(TDL.isEn() ? "ar" : "en"));
    document.documentElement.lang = TDS.lang;
    document.documentElement.dir = TDS.lang === "en" ? "ltr" : "rtl";
    renderFoot();
    render();
  });
})();
