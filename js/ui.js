/* Tadweer — shared UI helpers: numbers, tags, the price equation, 3D headline, carousels, count-ups, progress bars, QR-like pattern */
(function () {
  "use strict";
  const { L, nf, esc, hash, rng } = TDL;
  const M = TDM;

  /* ---------- numbers ---------- */
  const pf = (p, d) => (p == null || isNaN(p) ? "—" : nf(p, d == null ? (Math.abs(p) < 10 && p % 1 ? 2 : p % 1 && Math.abs(p) < 100 ? 1 : 0) : d));
  const num = (s) => `<span class="num" dir="ltr">${s}</span>`;
  const R = () => L("ر.ع", "OMR");
  const rial = (x, d) => num(pf(x, d)) + " " + R();
  const perT = () => L("ر.ع/طن", "OMR/t");
  /* quantity in kg → "850 كغ" or "1.25 طن" */
  function qty(kg, opt) {
    kg = Math.round(kg || 0);
    if (kg < 1000) return num(nf(kg)) + " " + L("كغ", "kg");
    const t = kg / 1000;
    return num(nf(t, t >= 100 || (opt && opt.int) ? 0 : t % 1 ? (t < 10 ? 2 : 1) : 0)) + " " + L("طن", "t");
  }
  const qtyPlain = (kg) => qty(kg).replace(/<[^>]+>/g, "");
  const pct = (x) => num(nf(x * 100, x * 100 < 10 && x * 100 % 1 ? 1 : 0) + "%");

  /* ---------- tags ---------- */
  const demoTag = () => `<span class="tag tag-demo" title="${L("بيانات مثال للعرض، وليست حقيقية", "Example data for the demo, not real")}">${L("مثال", "Example")}</span>`;
  const propTag = () => `<span class="tag tag-prop">${L("مقترح", "Proposed")}</span>`;
  const estTag = (t) => `<span class="tag tag-est">${t || L("تقدير", "Estimate")}</span>`;
  const level = (k) => { const l = M.LEVELS[k] || M.LEVELS.none; return `<span class="tag tag-lvl lvl-${esc(k)}">${L(l.ar, l.en)}</span>`; };
  const commissionNote = () => `<span class="cnote">${L(`عمولة المشغّل ${nf(M.COMMISSION * 100)}% (ممكن ${nf(M.COMMISSION_ALT * 100)}%) — مقترح`, `Operator commission ${nf(M.COMMISSION * 100)}% (could be ${nf(M.COMMISSION_ALT * 100)}%) — proposed`)}</span>`;

  /* ---------- the price equation: material + transport + commission = total ---------- */
  function equation(b, opt) {
    opt = opt || {};
    const d = opt.d;
    const cell = (cls, label, v) => `<div class="eq-c ${cls}"><small>${label}</small><b>${rial(v, d)}</b></div>`;
    return `<div class="eq${opt.small ? " eq-s" : ""}" role="group" aria-label="${L("تفصيل السعر", "Price breakdown")}">
      ${cell("eq-m", L("سعر المادة", "Material"), b.material)}<span class="eq-op" aria-hidden="true">+</span>
      ${cell("eq-t", L("النقل", "Transport"), b.transport)}<span class="eq-op" aria-hidden="true">+</span>
      ${cell("eq-k", L(`عمولة المشغّل ${nf(M.COMMISSION * 100)}%`, `Operator ${nf(M.COMMISSION * 100)}%`), b.commission)}<span class="eq-op" aria-hidden="true">=</span>
      ${cell("eq-tot", L("الإجمالي", "Total"), b.total)}</div>`;
  }

  /* ---------- 3D headline: words with layered extrusion, staggered flip-in ---------- */
  /* words: array of strings; a word starting with * is the accent colour */
  function h3d(words, tag, cls) {
    tag = tag || "h1";
    return `<${tag} class="h3d ${cls || ""}" data-tilt>${words.map((w, i) => { const acc = w[0] === "*"; const t = acc ? w.slice(1) : w; return `<span class="w${acc ? " acc" : ""}" style="--i:${i}">${esc(t)}</span>`; }).join(" ")}</${tag}>`;
  }

  /* ---------- selects ---------- */
  const wilOptions = (sel) => M.WIL.map((w) => `<option value="${w.k}"${w.k === sel ? " selected" : ""}>${esc(L(w.ar, w.en))}${w.noteAr ? " (" + esc(L(w.noteAr, w.noteEn)) + ")" : ""}</option>`).join("");
  const matOptions = (sel) => M.MATS.map((m) => `<option value="${m.k}"${m.k === sel ? " selected" : ""}>${esc(L(m.ar, m.en))}</option>`).join("");

  /* ---------- motion ---------- */
  const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const finePointer = () => { try { return window.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (e) { return false; } };

  /* pointer-following tilt for [data-tilt] inside a [data-tilt-zone] (desktop only) */
  function tilt(root) {
    if (reduced() || !finePointer()) return () => {};
    const zones = Array.from(root.querySelectorAll("[data-tilt-zone]"));
    const offs = zones.map((z) => {
      const els = Array.from(z.querySelectorAll("[data-tilt]"));
      let raf = 0, tx = 0, ty = 0;
      const apply = () => { raf = 0; els.forEach((el) => { el.style.setProperty("--rx", (ty * -7).toFixed(2) + "deg"); el.style.setProperty("--ry", (tx * 10).toFixed(2) + "deg"); }); };
      const mv = (e) => { const r = z.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; if (!raf) raf = requestAnimationFrame(apply); };
      const lv = () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(apply); };
      z.addEventListener("pointermove", mv); z.addEventListener("pointerleave", lv);
      return () => { z.removeEventListener("pointermove", mv); z.removeEventListener("pointerleave", lv); if (raf) cancelAnimationFrame(raf); };
    });
    return () => offs.forEach((f) => f());
  }

  /* horizontal scroll-snap carousel: arrows + mouse drag. Works in RTL (scrollLeft is ≤ 0 there in modern browsers). */
  function rails(root) {
    const offs = [];
    root.querySelectorAll("[data-rail]").forEach((wrap) => {
      const el = wrap.querySelector(".rail");
      const prev = wrap.querySelector("[data-prev]"), next = wrap.querySelector("[data-next]");
      const rtl = () => getComputedStyle(el).direction === "rtl";
      const step = () => { const c = el.querySelector(".rail > *"); return c ? c.getBoundingClientRect().width + 16 : el.clientWidth * 0.8; };
      const go = (dir) => { el.scrollBy({ left: dir * step() * (rtl() ? -1 : 1), behavior: reduced() ? "auto" : "smooth" }); };
      const upd = () => {
        const max = el.scrollWidth - el.clientWidth - 2, pos = Math.abs(el.scrollLeft);
        if (prev) prev.disabled = pos <= 2;
        if (next) next.disabled = pos >= max;
        wrap.classList.toggle("at-start", pos <= 2); wrap.classList.toggle("at-end", pos >= max);
      };
      const onPrev = () => go(-1), onNext = () => go(1);
      if (prev) prev.addEventListener("click", onPrev);
      if (next) next.addEventListener("click", onNext);
      el.addEventListener("scroll", upd, { passive: true });
      /* drag with a mouse (touch scrolls natively) */
      let down = false, sx = 0, sl = 0, moved = 0;
      const pd = (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; down = true; moved = 0; sx = e.clientX; sl = el.scrollLeft; };
      const pm = (e) => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); if (moved > 4) { el.classList.add("dragging"); el.scrollLeft = sl - dx; } };
      const pu = () => { if (!down) return; down = false; if (el.classList.contains("dragging")) { const s = el.scrollLeft; el.classList.remove("dragging"); el.scrollLeft = s; } };
      const ck = (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } };
      el.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu); el.addEventListener("click", ck, true);
      el.addEventListener("keydown", (e) => { if (e.target !== el) return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); const fwd = (e.key === "ArrowLeft") === rtl(); go(fwd ? 1 : -1); } });
      requestAnimationFrame(upd);
      offs.push(() => { window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu); });
    });
    return () => offs.forEach((f) => f());
  }

  /* animated count-ups for [data-count] when visible */
  function countUps(root) {
    const els = Array.from(root.querySelectorAll("[data-count]"));
    const run = (el) => {
      const to = +el.getAttribute("data-count"), dec = +(el.getAttribute("data-dec") || 0);
      if (reduced()) { el.textContent = nf(to, dec); return; }
      const t0 = performance.now(), dur = 1300;
      const stepF = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = nf(to * e, dec); if (p < 1) requestAnimationFrame(stepF); };
      requestAnimationFrame(stepF);
    };
    if (!("IntersectionObserver" in window)) { els.forEach(run); return () => {}; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } }), { threshold: 0.2 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }

  /* progress bars: [data-fill="0.42"] scale from 0 to the value smoothly */
  function fillBars(root) {
    const els = Array.from(root.querySelectorAll("[data-fill]"));
    requestAnimationFrame(() => requestAnimationFrame(() => els.forEach((el) => el.style.setProperty("--f", Math.max(0, Math.min(1, +el.getAttribute("data-fill") || 0))))));
  }

  /* reveal on scroll */
  function reveal(root) {
    const els = Array.from(root.querySelectorAll(".reveal"));
    if (!("IntersectionObserver" in window) || reduced()) { els.forEach((e) => e.classList.add("in")); return () => {}; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }

  /* decorative QR-like pattern (NOT a real QR code), deterministic from a seed */
  function qr(seed, size) {
    size = size || 108;
    const n = 21, R0 = rng(hash(String(seed))), cell = 1;
    let rects = "";
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="currentColor"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="currentColor"/>`;
    const inF = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inF(x, y) && R0() > 0.52) rects += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}"/>`;
    return `<svg class="qr" viewBox="-1 -1 ${n + 2} ${n + 2}" width="${size}" height="${size}" role="img" aria-label="${L("رمز تحقق تجريبي (زخرفة، ليس رمزاً حقيقياً)", "Demo verification pattern (decorative, not a real code)")}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><g fill="currentColor">${rects}</g>${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }

  /* reference numbers like TD-26-4F7K2 */
  function ref(prefix, seed) {
    const h = hash(String(seed)).toString(36).toUpperCase().padStart(6, "0").slice(-5);
    return `${prefix}-${String(new Date().getFullYear()).slice(-2)}-${h}`;
  }

  function printPage() { try { window.print(); } catch (e) { TDA.toast(L("الطباعة غير متاحة هنا — افتح الصفحة في نافذة مستقلة", "Printing is not available here — open the page in its own window")); } }

  const fmtDate = (ms) => { try { return new Date(ms).toLocaleDateString(L("ar-OM", "en-GB"), { year: "numeric", month: "long", day: "numeric", numberingSystem: "latn" }); } catch (e) { return new Date(ms).toISOString().slice(0, 10); } };


  /* reference prices for a material: global / Gulf / Omani rows with sources, then the site's own estimate */
  function priceRef(k) {
    const M = TDM, rows = M.priceRefs(k), m = M.mat(k);
    const scope = { w: L("عالمي", "Global"), g: L("خليجي", "Gulf"), l: L("عُمان", "Oman") };
    const f = (x) => pf(x, x >= 20 ? 0 : 1);
    const val = (v) => v.length > 1 ? num(`${f(v[0])}–${f(v[1])}`) : `≈${num(f(v[0]))}`;
    return `<details class="pref"><summary>${L("مرجع الأسعار: عالمي ومحلي", "Reference prices: global and local")}</summary>
      <ul>${rows.map((r) => `<li><span class="pref-s pref-${r.s}">${scope[r.s]}</span><span class="pref-n">${esc(L(r.ar, r.en))}<small>${esc(L(r.noteAr, r.noteEn))} · <a href="${r.url}" target="_blank" rel="noopener">${esc(r.srcName)}</a>${L("، ", ", ")}${esc(r.date)}</small></span><b>${val(r.v)} ${perT()}</b></li>`).join("")}
      ${M.hasLocalRef(k) ? "" : `<li><span class="pref-s pref-l">${scope.l}</span><span class="pref-n">${L("سعر المادة الجديدة في عُمان", "New material price in Oman")}<small><span class="tag tag-demo">${L("تقديري", "Estimate")}</span> ${L("لا يوجد سعر منشور، فنستخدم تقديرنا", "No published price, so we use our estimate")}${m.newAr ? ` (${esc(L(m.newAr, m.newEn))})` : ""}</small></span><b>${m.newPrice ? `~${num(f(m.newPrice))} ${perT()}` : "—"}</b></li>`}</ul>
      <p class="xs muted mb0">${L("أسعار مرجعية للمقارنة وتتغيّر. حُوّلت بسعر 1 دولار = 0.385 ر.ع و1 ريال قطري = 0.106 ر.ع.", "Reference prices for comparison; they change. Converted at 1 USD = 0.385 OMR and 1 QAR = 0.106 OMR.")}</p>
    </details>`;
  }
  window.TDU = { priceRef, pf, num, rial, perT, qty, qtyPlain, pct, demoTag, propTag, estTag, level, commissionNote, equation, h3d, wilOptions, matOptions,
    reduced, finePointer, tilt, rails, countUps, fillBars, reveal, qr, ref, printPage, fmtDate };
})();
