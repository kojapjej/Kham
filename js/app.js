/* Tadweer Sinaei — app shell: router, navigation, modal, toast, shared UI bits */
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
    send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/>'
  };
  const icon = (n, cls) => `<svg viewBox="0 0 24 24" class="${cls || ""}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

  const ROUTES = [
    { k: "", ar: "الرئيسية", en: "Home", ic: "home" },
    { k: "market", ar: "السوق", en: "Marketplace", ic: "market" },
    { k: "passport", ar: "جواز المخلّف", en: "Waste Passport", ic: "passport" },
    { k: "match", ar: "المطابقة الذكية", en: "Smart Matching", ic: "match" },
    { k: "calc", ar: "الحاسبة", en: "Calculator", ic: "calc" },
    { k: "advisor", ar: "المستشار الذكي", en: "Advisor", ic: "advisor" },
    { k: "city", ar: "لوحة المدينة", en: "City Dashboard", ic: "city" },
    { k: "invest", ar: "المستثمرون", en: "Investors", ic: "invest" },
    { k: "companies", ar: "الشركات", en: "Companies", ic: "companies" },
    { k: "about", ar: "عن المشروع", en: "About", ic: "about" }
  ];
  const TABS = ["", "market", "match", "calc"];

  const SCREENS = (window.SCREENS = {});

  function route() {
    const h = (location.hash || "#/").replace(/^#\/?/, "");
    const parts = h.split("/").filter(Boolean);
    return { name: parts[0] || "", params: parts.slice(1) };
  }

  function renderNav() {
    const cur = route().name === "company" ? "companies" : route().name;
    $("#mainnav").innerHTML = ROUTES.map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${L(r.ar, r.en)}</a>`).join("");
    $("#drawernav").innerHTML = ROUTES.map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(r.ar, r.en)}</span></a>`).join("");
    $("#tabbar").innerHTML = TABS.map((k) => { const r = ROUTES.find((x) => x.k === k); return `<a href="#/${k}" class="${k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(r.ar, r.en).split(" ")[0]}</span></a>`; }).join("") +
      `<button type="button" data-open-drawer class="${TABS.includes(cur) ? "" : "on"}">${icon("more")}<span>${L("المزيد", "More")}</span></button>`;
    $("#drawerFoot").innerHTML = `<p class="mb0">${L("كل الشركات والأرقام في هذا العرض بيانات تجريبية افتراضية.", "All companies and figures in this demo are fictional.")}</p><button class="btn btn-ghost btn-sm mt1" data-reset>${icon("reset")} ${L("إعادة ضبط العرض", "Reset demo")}</button>`;
    $("#langBtn").textContent = TDL.isEn() ? "عربي" : "EN";
    $$("[data-i]").forEach((el) => { const k = el.getAttribute("data-i"); const d = { brand: ["تدوير صناعي", "Tadweer Sinaei"], brandSub: ["تكافل صناعي · شمال الشرقية", "Industrial symbiosis · N. Sharqiyah"], menu: ["القائمة", "Menu"] }[k]; if (d) el.textContent = L(d[0], d[1]); });
  }

  function renderFoot() {
    $("#foot").innerHTML = `<div class="wrap"><div class="disc"><b>${L("تدوير صناعي", "Tadweer Sinaei")}</b><p class="mt1">${L("نموذج أولي لهاكاثون — منصّة B2B للتكافل الصناعي لمخلّفات التعدين والصناعة حول المضيبي، شمال الشرقية. مصمَّمة لتخدم المدن الصناعية مثل مدائن، وتتكامل مع بيان نقل المخلّفات الصناعية لدى بيئة ولا تتجاوزه. ليست موقعاً رسمياً لأي جهة.", "Hackathon prototype — a B2B industrial-symbiosis platform for mining & industrial waste around Al Mudhaibi, North Al Sharqiyah. Designed to serve industrial cities such as Madayn and to integrate with (not bypass) be'ah's industrial-waste manifest. Not an official site of any entity.")}</p><span class="demo-tag">${L("بيانات تجريبية افتراضية", "Fictional demo data")}</span></div>
      <div><p class="mb0">${L("روابط", "Links")}</p><p class="mt1 mb0"><a href="#/about">${L("المصادر والمنهجية", "Sources & method")}</a> · <a href="#/invest">${L("للمستثمرين", "Investors")}</a> · <a href="#/calc">${L("الحاسبة", "Calculator")}</a></p><p class="mt1"><button class="btn btn-light btn-sm" data-reset>${icon("reset")} ${L("إعادة ضبط بيانات العرض", "Reset demo data")}</button></p><p class="xs">© 2026 · ${L("نموذج هاكاثون", "Hackathon prototype")}</p></div></div>`;
  }

  let cleanup = null;
  function render() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    const r = route();
    const scr = SCREENS[r.name] || SCREENS[""];
    const app = $("#app");
    app.innerHTML = scr.html(r.params);
    renderNav();
    closeDrawer();
    if (scr.mount) cleanup = scr.mount(app, r.params) || null;
    initReveal(app);
    const title = ROUTES.find((x) => x.k === r.name);
    document.title = (title && r.name ? L(title.ar, title.en) + " — " : "") + L("تدوير صناعي", "Tadweer Sinaei");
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
    modal(`<h3>${L("إعادة ضبط العرض", "Reset demo")}</h3><p class="muted">${L("سيتم حذف الإعلانات والجوازات وطلبات التسعير التي أضفتها في هذا المتصفح.", "This removes listings, passports and quote requests you added in this browser.")}</p><div class="row"><button class="btn btn-dark" id="doReset">${icon("reset")} ${L("نعم، أعد الضبط", "Yes, reset")}</button><button class="btn btn-ghost" data-close>${L("إلغاء", "Cancel")}</button></div>`, (card) => {
      card.querySelector("#doReset").addEventListener("click", () => { store.reset(); TDL.resetAlloc(); closeModal(); toast(L("تمت إعادة ضبط بيانات العرض", "Demo data reset")); render(); });
    });
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-close],[data-open-drawer],[data-reset]");
    if (!t) return;
    if (t.hasAttribute("data-close")) { closeDrawer(); closeModal(); }
    if (t.hasAttribute("data-open-drawer")) openDrawer();
    if (t.hasAttribute("data-reset")) resetDemo();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeDrawer(); closeModal(); } });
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
