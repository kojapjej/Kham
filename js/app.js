/* Tadweer Exchange — app shell: router, navigation, modal, toast, shared UI bits */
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
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  const icon = (n, cls) => `<svg viewBox="0 0 24 24" class="${cls || ""}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

  const ROUTES = [
    { k: "", ar: "الرئيسية", en: "Home", ic: "home", g: 0, top: 1 },
    { k: "board", ar: "شاشة التداول", en: "Trading board", ic: "board", g: 1, top: 1 },
    { k: "trade", ar: "إدخال أمر", en: "Order entry", ic: "order", g: 1, top: 1 },
    { k: "forwards", ar: "عقود التوريد", en: "Term contracts", ic: "contract", g: 1, top: 1 },
    { k: "auctions", ar: "المزادات", en: "Auctions", ic: "gavel", g: 1, top: 1 },
    { k: "data", ar: "بيانات السوق", en: "Market data", ic: "data", g: 2, top: 1 },
    { k: "refs", ar: "بيانات القطاع والمراجع", en: "Sector data & sources", ic: "refs", g: 2 },
    { k: "map", ar: "خريطة العرض والطلب", en: "Supply & demand map", ic: "match", g: 2 },
    { k: "city", ar: "لوحة الجهة المشغلة", en: "Operator dashboard", ic: "city", g: 2 },
    { k: "clearing", ar: "المقاصة والتسوية", en: "Clearing", ic: "bank", g: 3, top: 1 },
    { k: "membership", ar: "العضوية والإدراج", en: "Membership", ic: "members", g: 3, top: 1 },
    { k: "rules", ar: "قواعد البورصة", en: "Rulebook", ic: "book", g: 3, top: 1 },
    { k: "passport", ar: "شهادة الجودة", en: "Quality certificate", ic: "passport", g: 4 },
    { k: "calc", ar: "حاسبة صافي العائد", en: "Net-back calculator", ic: "calc", g: 4 },
    { k: "advisor", ar: "المستشار", en: "Advisor", ic: "advisor", g: 4 },
    { k: "invest", ar: "المستثمرون", en: "Investors", ic: "invest", g: 5 },
    { k: "members", ar: "دليل الأعضاء", en: "Member directory", ic: "companies", g: 5 },
    { k: "about", ar: "عن البورصة", en: "About", ic: "about", g: 5 }
  ];
  const GROUPS = [["", ""], ["التداول", "Trading"], ["السوق والبيانات", "Market & data"], ["البنية والقواعد", "Infrastructure & rules"], ["أدوات", "Tools"], ["عن البورصة", "About"]];
  const ALIAS = { market: "board", match: "map", companies: "members", sym: "board", company: "members" };
  const TABS = ["", "board", "trade", "data"];
  const SCREENS = (window.SCREENS = {});

  function route() {
    const h = (location.hash || "#/").replace(/^#\/?/, "");
    const parts = h.split("/").filter(Boolean);
    return { name: parts[0] || "", params: parts.slice(1) };
  }

  function renderNav() {
    const rn = route().name, cur = ALIAS[rn] || rn;
    const rl = (r) => L(r.ar, r.en);
    $("#mainnav").innerHTML = ROUTES.filter((r) => r.top).map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${rl(r)}</a>`).join("") + `<button type="button" class="more-link${ROUTES.find((r) => r.k === cur && !r.top) ? " on" : ""}" data-open-drawer>${L("المزيد", "More")} ${icon("more")}</button>`;
    $("#drawernav").innerHTML = GROUPS.map((g, gi) => { const rs = ROUTES.filter((r) => r.g === gi); return (gi ? `<div class="dn-g">${L(g[0], g[1])}</div>` : "") + rs.map((r) => `<a href="#/${r.k}" class="${r.k === cur ? "on" : ""}">${icon(r.ic)}<span>${rl(r)}</span></a>`).join(""); }).join("");
    const short = { "": ["الرئيسية", "Home"], board: ["التداول", "Board"], trade: ["أمر", "Order"], data: ["البيانات", "Data"] };
    $("#tabbar").innerHTML = TABS.map((k) => { const r = ROUTES.find((x) => x.k === k); return `<a href="#/${k}" class="${k === cur ? "on" : ""}">${icon(r.ic)}<span>${L(short[k][0], short[k][1])}</span></a>`; }).join("") +
      `<button type="button" data-open-drawer class="${TABS.includes(cur) ? "" : "on"}">${icon("more")}<span>${L("المزيد", "More")}</span></button>`;
    $("#drawerFoot").innerHTML = `<p class="mb0">${L("الأسعار والأوامر والصفقات محاكاة؛ الأرقام الحقيقية تُعرض مع مصادرها. أسماء الشركات في الدليل افتراضية.", "Prices, orders and trades are simulated; real figures are shown with sources. Directory company names are fictional.")}</p><button class="btn btn-ghost btn-sm mt1" data-reset>${icon("reset")} ${L("إعادة ضبط العرض", "Reset demo")}</button>`;
    $("#langBtn").textContent = TDL.isEn() ? "عربي" : "EN";
    $$("[data-i]").forEach((el) => { const k = el.getAttribute("data-i"); const d = { brand: ["بورصة تدوير صناعي", "Tadweer Exchange"], brandSub: ["للمواد الثانوية · شمال الشرقية", "Industrial by-products · N. Sharqiyah"], menu: ["كل الصفحات", "All pages"] }[k]; if (d) el.textContent = L(d[0], d[1]); });
  }

  /* ticker tape */
  function tickerItems() {
    return TDX.INSTR.map((i) => { const q = TDX.quote(i.sym); const c = q.chg > 0.00001 ? "up" : q.chg < -0.00001 ? "dn" : "fl"; return `<a href="#/sym/${i.sym}" class="tk ${c}" data-tk="${i.sym}"><b>${i.sym}</b><span>${q.last.toFixed(2)}</span><em>${q.pct > 0 ? "▲" : q.pct < 0 ? "▼" : "■"} ${Math.abs(q.pct).toFixed(2)}%</em></a>`; }).join("");
  }
  function renderTicker() {
    const el = $("#tickerbar"); if (!el || !window.TDX) return;
    const ses = TDX.session(), ix = TDX.indexSeries(), ic = ix.now - ix.prev;
    const cls = ses.phase === "open" ? "open" : ses.demo ? "demo" : ses.phase === "pre" ? "pre" : "closed";
    const items = tickerItems();
    el.innerHTML = `<div class="tb-in"><a href="#/board" class="tb-st ${cls}"><i></i>${TDX.phaseLabel(ses)}</a><a href="#/data" class="tb-ix ${ic >= 0 ? "up" : "dn"}"><span>TIX</span><b>${ix.now.toFixed(2)}</b><em>${ic >= 0 ? "▲" : "▼"} ${Math.abs((ic / ix.prev) * 100).toFixed(2)}%</em></a><div class="tb-track" dir="ltr"><div class="tb-move">${items}${items}</div></div><span class="tb-sim">${L("محاكاة", "SIM")}</span></div>`;
  }
  function updateTicker() {
    const el = $("#tickerbar"); if (!el || !el.querySelector(".tb-move")) return renderTicker();
    TDX.INSTR.forEach((i) => { const q = TDX.quote(i.sym); const c = q.chg > 0.00001 ? "up" : q.chg < -0.00001 ? "dn" : "fl"; $$(`[data-tk="${i.sym}"]`, el).forEach((a) => { a.className = "tk " + c; a.querySelector("span").textContent = q.last.toFixed(2); a.querySelector("em").textContent = (q.pct > 0 ? "▲" : q.pct < 0 ? "▼" : "■") + " " + Math.abs(q.pct).toFixed(2) + "%"; }); });
    const ix = TDX.indexSeries(), ic = ix.now - ix.prev, b = el.querySelector(".tb-ix");
    if (b) { b.className = "tb-ix " + (ic >= 0 ? "up" : "dn"); b.querySelector("b").textContent = ix.now.toFixed(2); b.querySelector("em").textContent = (ic >= 0 ? "▲" : "▼") + " " + Math.abs((ic / ix.prev) * 100).toFixed(2) + "%"; }
  }

  function renderFoot() {
    $("#foot").innerHTML = `<div class="wrap"><div class="disc"><b>${L("بورصة تدوير صناعي", "Tadweer Industrial By-products Exchange")}</b><p class="mt1">${L("نموذج أولي لبورصة المواد الثانوية لمخلّفات المحاجر والكسارات والمصانع حول المضيبي، شمال الشرقية: رموز وعقود قياسية، دفتر أوامر بأولوية السعر والوقت، عقود توريد ومزادات، ومقاصة عبر حساب ضمان، وتكامل مع بيان نقل المخلّفات لدى بيئة دون تجاوزه. ليست موقعاً رسمياً لأي جهة.", "Prototype exchange for quarry, crusher and factory by-products around Al Mudhaibi, North Al Sharqiyah: symbols and standard contracts, a price-time order book, term contracts and auctions, escrow-based clearing, and integration with (never bypassing) be'ah's waste manifest. Not an official site of any entity.")}</p><span class="sim-tag">${L("الأسعار والصفقات محاكاة", "Prices & trades simulated")}</span> <span class="real-tag">${L("الأرقام الحقيقية بمصادرها", "Real figures sourced")}</span></div>
      <div><p class="mb0">${L("روابط", "Links")}</p><p class="mt1 mb0"><a href="#/rules">${L("قواعد البورصة", "Rulebook")}</a> · <a href="#/refs">${L("البيانات والمراجع", "Data & sources")}</a> · <a href="#/membership">${L("العضوية", "Membership")}</a> · <a href="#/invest">${L("للمستثمرين", "Investors")}</a></p><p class="mt1"><button class="btn btn-light btn-sm" data-reset>${icon("reset")} ${L("إعادة ضبط بيانات العرض", "Reset demo data")}</button></p><p class="xs">© 2026 · ${L("نموذج أولي", "Prototype")}</p></div></div>`;
  }

  const ALIAS_SCREEN = { market: "board", match: "map", companies: "members" };
  let cleanup = null;
  function render() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    const r = route();
    const scr = SCREENS[r.name] || SCREENS[ALIAS_SCREEN[r.name]] || SCREENS[""];
    const app = $("#app");
    app.innerHTML = scr.html(r.params);
    renderNav();
    closeDrawer();
    if (scr.mount) cleanup = scr.mount(app, r.params) || null;
    initReveal(app);
    const title = ROUTES.find((x) => x.k === (ALIAS[r.name] || r.name));
    document.title = (r.name === "sym" && r.params[0] ? r.params[0] + " — " : title && r.name ? L(title.ar, title.en) + " — " : "") + L("بورصة تدوير صناعي", "Tadweer Industrial By-products Exchange");
    updateTicker();
  }

  function setLang(l) {
    TDS.lang = l;
    store.set("td_lang", l);
    try { localStorage.setItem("td_lang", l); } catch (e) {}
    document.documentElement.lang = l;
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
    renderFoot();
    renderTicker();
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
    modal(`<h3>${L("إعادة ضبط العرض", "Reset demo")}</h3><p class="muted">${L("سيتم حذف أوامرك وصفقاتك وعطاءاتك وعقودك وشهادات الجودة التي أضفتها في هذا المتصفح، وإعادة توليد دفتر الأوامر.", "This removes your orders, trades, bids, contracts and certificates in this browser and regenerates the order book.")}</p><div class="row"><button class="btn btn-dark" id="doReset">${icon("reset")} ${L("نعم، أعد الضبط", "Yes, reset")}</button><button class="btn btn-ghost" data-close>${L("إلغاء", "Cancel")}</button></div>`, (card) => {
      card.querySelector("#doReset").addEventListener("click", () => { store.reset(); TDL.resetAlloc(); TDX.reset(); closeModal(); toast(L("تمت إعادة ضبط بيانات العرض", "Demo data reset")); render(); });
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

  window.TDA = { $, $$, icon, modal, closeModal, toast, countUp, render, route, ROUTES, renderTicker };

  document.addEventListener("DOMContentLoaded", () => {
    $("#menuBtn").addEventListener("click", openDrawer);
    $("#langBtn").addEventListener("click", () => setLang(TDL.isEn() ? "ar" : "en"));
    document.documentElement.lang = TDS.lang;
    document.documentElement.dir = TDS.lang === "en" ? "ltr" : "rtl";
    renderFoot();
    renderTicker();
    render();
    TDX.startSim();
    TDX.onTick(updateTicker);
    window.TDX_onMyFill = (f) => toast(L(`نُفّذ أمرك: ${f.side === "buy" ? "شراء" : "بيع"} ${f.t} طن ${f.sym} @ ${f.price.toFixed(2)}`, `Your order filled: ${f.side} ${f.t} t ${f.sym} @ ${f.price.toFixed(2)}`));
    setInterval(() => { const el = $("#tickerbar .tb-st"); if (el) { const s = TDX.session(); const want = TDX.phaseLabel(s); if (el.textContent !== want) renderTicker(); } }, 30000);
  });
})();
