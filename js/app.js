/* Kham — app shell: hash router (home + pages + redirects from old routes), page transitions, navigation (top bar + mobile tab bar), bottom sheet, toast */
(function () {
  "use strict";
  const { L, store } = TDL;
  const U = TDU;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const I = {
    market: '<path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8zM8 9V7a4 4 0 0 1 8 0v2"/>',
    rounds: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 4.2"/>',
    advisor: '<path d="M5 18.5V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H9z"/><path d="M9 9.5h6M9 12.5h4"/>',
    cert: '<path d="M6 3h9l4 4v8"/><path d="M6 3v18h7"/><circle cx="17" cy="17" r="3"/><path d="m15.5 19.5-1 2.5 2.5-1 2.5 1-1-2.5"/>',
    arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="M5 12.5 10 17l9-10"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.1M17 19a1.5 1.5 0 1 0 0-.1"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-.9-1.5-1.3-2.5-1.3-1.4 0-2.5.8-2.5 1.9 0 2.6 5 1.3 5 3.9 0 1.1-1.1 1.9-2.5 1.9-1 0-2-.4-2.5-1.3M12 6.5v1.7M12 15.8v1.7"/>',
    split: '<path d="M12 3v7M12 10 5 17M12 10l7 7M12 10v11"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/><circle cx="12" cy="21" r="1"/>',
    factory: '<path d="M3 21V11l5 3v-3l5 3v-3l5 3V4h3v17z"/>',
    send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    bag: '<path d="M6 8h12l-1 13H7zM9 8V6a3 3 0 0 1 6 0v2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    warn: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'
  };
  const icon = (n, cls) => `<svg viewBox="0 0 24 24" class="ic ${cls || ""}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

  /* pages in nav order: the three new ones (reverse market, map, dashboard) first, then the original four */
  const ROUTES = [
    { k: "home", ar: "الرئيسية", en: "Home", ic: "home", t: ["الرئيسية", "Home"] },
    { k: "requests", ar: "السوق العكسي", en: "Reverse market", sar: "الطلبات", sen: "Requests", ic: "send", t: ["السوق العكسي — طلبات الشراء", "Reverse market — purchase requests"] },
    { k: "map", ar: "خريطة الترابط", en: "Link map", sar: "الخريطة", sen: "Map", ic: "pin", t: ["خريطة الترابط الصناعي", "Industrial link map"] },
    { k: "dashboard", ar: "المؤشرات", en: "Dashboard", sar: "المؤشرات", sen: "Stats", ic: "chart", t: ["لوحة مؤشرات المحافظة", "Governorate dashboard"] },
    { k: "", ar: "السوق", en: "Market", ic: "market", t: ["سوق بالتجزئة", "Retail market"] },
    { k: "rounds", ar: "جولة التوزيع", en: "Distribution round", sar: "الجولة", sen: "Round", ic: "rounds", t: ["جولة التوزيع", "The distribution round"] },
    { k: "advisor", ar: "المستشار الذكي", en: "Smart advisor", sar: "المستشار", sen: "Advisor", ic: "advisor", t: ["المستشار الذكي", "Smart advisor"] },
    { k: "certificates", ar: "الشهادات", en: "Certificates", sen: "Certs", ic: "cert", t: ["الشهادات", "Certificates"] }
  ];
  const KNOWN = ROUTES.map((r) => r.k);
  /* older pages → the nearest of the four; anything unknown → the market */
  const NEAR = { request: "requests", reverse: "requests", kpi: "dashboard", stats: "dashboard", links: "map", auction: "rounds", auctions: "rounds", round: "rounds", certificate: "certificates", cert: "certificates", passport: "certificates", match: "advisor" };
  const SCREENS = (window.SCREENS = {});
  const BRAND = () => L("خام", "Kham");
  const FULL_TITLE = () => L("خام — سوق بالتجزئة للمواد الخام المتبقية في شمال الشرقية", "Kham — a retail market for leftover raw materials in North Al Sharqiyah");

  function route() {
    const h = (location.hash || "#/").replace(/^#\/?/, "");
    const parts = h.split("/").filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    return { name: parts[0] || "", params: parts.slice(1) };
  }

  function renderNav(cur) {
    $("#mainnav").innerHTML = ROUTES.map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}"${r.k === cur ? ' aria-current="page"' : ""}>${icon(r.ic)}<span>${L(r.ar, r.en)}</span></a>`).join("");
    $("#tabbar").innerHTML = ROUTES.filter((r) => r.k !== "home").map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}"${r.k === cur ? ' aria-current="page"' : ""}>${icon(r.ic)}<span>${L(r.sar || r.ar, r.sen || r.en)}</span></a>`).join("");
    $("#langBtn").textContent = TDL.isEn() ? "عربي" : "EN";
    $("#langBtn").setAttribute("aria-label", TDL.isEn() ? "التبديل إلى العربية" : "Switch to English");
    $$("[data-i]").forEach((el) => { const d = { brand: ["خام", "Kham"], brandSub: ["سوق · شمال الشرقية", "Market · N. Al Sharqiyah"] }[el.getAttribute("data-i")]; if (d) el.textContent = L(d[0], d[1]); });
    const b = $(".brand"); if (b) b.setAttribute("aria-label", BRAND());
    $("#mainnav").setAttribute("aria-label", L("التنقل الرئيسي", "Main navigation"));
    $("#tabbar").setAttribute("aria-label", L("تنقل سريع", "Quick navigation"));
  }

  function renderFoot() {
    $("#foot").innerHTML = `<div class="wrap foot-in">
      <p><b>${BRAND()}</b> · ${L("نموذج أولي لفريق طلابي في شمال الشرقية، وليس موقعاً رسمياً لأي جهة.", "A student team prototype in North Al Sharqiyah, not an official site of any entity.")} ${L("صور المواد توضيحية مولّدة بالذكاء الاصطناعي.", "Material photos are AI-generated illustrations.")} ${U.demoTag()} = ${L("بيانات للعرض", "demo data")}</p>
      <p>${icon("leaf")} ${L("المشغّل اليوم فريقنا، والهدف إن الحكومة تتبنّى المنصة مستقبلاً.", "Today the operator is our team; the goal is for the government to adopt the platform later.")} · ${U.commissionNote()} · <button type="button" class="linkbtn" data-reset>${L("مسح بيانات العرض", "Clear demo data")}</button></p></div>`;
  }

  let cleanup = [];
  let lastIdx = -1;
  function paint(r) {
    cleanup.forEach((f) => { try { f(); } catch (e) {} }); cleanup = [];
    const scr = SCREENS[r.name] || SCREENS[""];
    const app = $("#app");
    app.innerHTML = scr.html(r.params);
    renderNav(r.name);
    const add = (f) => { if (typeof f === "function") cleanup.push(f); };
    if (scr.mount) add(scr.mount(app, r.params));
    add(U.tilt(app)); add(U.rails(app)); add(U.countUps(app)); add(U.reveal(app)); U.fillBars(app);
    const rt = ROUTES.find((x) => x.k === r.name);
    document.title = r.name && rt ? L(rt.t[0], rt.t[1]) + " — " + BRAND() : FULL_TITLE();
  }

  function render(opts) {
    let r = route();
    if (!location.hash && opts && opts.first) { try { history.replaceState(null, "", "#/home"); } catch (e) {} r = { name: "home", params: [] }; }
    if (!KNOWN.includes(r.name)) {
      const to = NEAR[r.name] || "";
      try { history.replaceState(null, "", "#/" + to); } catch (e) { /* sandboxed iframe: keep the old hash, still render the target */ }
      r = { name: to, params: [] };
    }
    const idx = KNOWN.indexOf(r.name);
    const dir = lastIdx < 0 || idx === lastIdx ? 0 : idx > lastIdx ? 1 : -1;
    lastIdx = idx;
    closeSheet(true);
    const root = document.documentElement;
    root.setAttribute("data-nav", dir > 0 ? "fwd" : dir < 0 ? "back" : "none");
    if (opts && opts.instant) { paint(r); return; }
    if (document.startViewTransition && !U.reduced() && dir !== 0) {
      try {
        const vt = document.startViewTransition(() => paint(r));
        [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p && p.catch(() => {}));
        return;
      } catch (e) { /* fall through */ }
    }
    paint(r);
    if (!U.reduced() && dir !== 0) { const a = $("#app"); a.classList.remove("enter"); void a.offsetWidth; a.classList.add("enter"); }
  }

  function setLang(l) {
    TDS.lang = l;
    store.set("td_lang", l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
    renderFoot();
    render({ instant: true });
  }

  /* ---------- bottom sheet ---------- */
  let lastFocus = null;
  function sheet(html, onMount, opts) {
    lastFocus = document.activeElement;
    const s = $("#sheet");
    $("#sheetCard").className = "sheet-card" + (opts && opts.wide ? " wide" : "");
    /* a fresh body each time, so listeners from an earlier sheet never fire again */
    const oldBody = $("#sheetBody"), freshBody = oldBody.cloneNode(false); oldBody.replaceWith(freshBody);
    freshBody.innerHTML = html;
    s.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("open")));
    s.setAttribute("aria-hidden", "false");
    document.body.classList.add("sheet-open");
    if (onMount) onMount($("#sheetBody"));
    U.fillBars($("#sheetBody"));
    setTimeout(() => { const f = $("#sheetBody [autofocus]") || $("#sheetClose"); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet(silent) {
    const s = $("#sheet");
    if (!s || s.hidden) return;
    s.classList.remove("open"); s.setAttribute("aria-hidden", "true");
    document.body.classList.remove("sheet-open");
    const done = () => { if (!s.classList.contains("open")) { s.hidden = true; $("#sheetBody").innerHTML = ""; } };
    if (silent || U.reduced()) done(); else setTimeout(done, 380);
    if (!silent && lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  let tt = null;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 3000); }

  function resetDemo() {
    sheet(`<h2 class="sh-t">${L("مسح بيانات العرض", "Clear demo data")}</h2><p class="muted">${L("سيتم حذف مبالغك في الجولات ومشترياتك والعروض والشهادات، وطلبات الشراء والعروض والصفقات التي اخترتها، في هذا المتصفح.", "This removes your round amounts, purchases, listings, certificates, purchase requests, offers and chosen deals added in this browser.")}</p><div class="row"><button class="btn btn-dark" id="doReset" type="button">${icon("reset")} ${L("نعم، امسح", "Yes, clear")}</button><button class="btn btn-ghost" type="button" data-close>${L("إلغاء", "Cancel")}</button></div>`, (b) => {
      b.querySelector("#doReset").addEventListener("click", () => { store.reset(); closeSheet(); toast(L("تم مسح بيانات العرض", "Demo data cleared")); render({ instant: true }); });
    });
  }

  /* forms are handled in JS (native submit is blocked in a sandboxed iframe without allow-forms) */
  const fakeSubmit = (form) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  document.addEventListener("click", (e) => {
    const sb = e.target.closest && e.target.closest('button[type="submit"]');
    if (sb && sb.form && !sb.disabled) { e.preventDefault(); fakeSubmit(sb.form); }
  }, true);
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (e.key !== "Enter" || e.isComposing || !t || !t.form || /^(TEXTAREA|BUTTON|SELECT)$/.test(t.tagName)) return;
    e.preventDefault(); fakeSubmit(t.form);
  });
  document.addEventListener("submit", (e) => e.preventDefault());

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-close],[data-reset]");
    if (!t) return;
    if (t.hasAttribute("data-close")) closeSheet();
    if (t.hasAttribute("data-reset")) resetDemo();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSheet();
    if (e.key === "Tab" && !$("#sheet").hidden) {
      const f = $$('#sheetCard button, #sheetCard a[href], #sheetCard input, #sheetCard select, #sheetCard textarea').filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
  /* a small shadow on the top bar once the page scrolls */
  window.addEventListener("scroll", () => { const tb = $("#topbar"); if (tb) tb.classList.toggle("scrolled", window.scrollY > 6); }, { passive: true });

  window.TDA = { $, $$, icon, sheet, closeSheet, toast, render, route, ROUTES };

  document.addEventListener("DOMContentLoaded", () => {
    $("#langBtn").addEventListener("click", () => setLang(TDL.isEn() ? "ar" : "en"));
    document.documentElement.lang = TDS.lang;
    document.documentElement.dir = TDS.lang === "en" ? "ltr" : "rtl";
    renderFoot();
    render({ instant: true, first: true });
  });
})();
