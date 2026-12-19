/* خام — page: الرئيسية (home). A full-screen hero: our film's footage loops behind a frosted-glass card with a short rhymed headline. */
(function () {
  "use strict";
  const { L } = TDL;
  const { icon } = TDA;
  const S = window.SCREENS;

  S.home = {
    html() {
      return `<section class="hm-hero" aria-labelledby="hmTitle">
        <video class="hm-video" autoplay muted loop playsinline preload="auto" poster="video/hero-poster.jpg" aria-hidden="true" tabindex="-1">
          <source src="video/hero.mp4" type="video/mp4">
        </video>
        <div class="hm-shade" aria-hidden="true"></div>
        <div class="wrap hm-in">
          <div class="hm-card">
            <span class="hm-kicker">${L("خام · شمال الشرقية", "Kham · North Al Sharqiyah")}</span>
            <h1 id="hmTitle" class="hm-title">${L("خامك ما يضيع…<br><em>يرجع للتصنيع</em>", "Your leftovers aren't waste…<br><em>they're tomorrow's raw material</em>")}</h1>
            <p class="hm-lead">${L("نربط مصانع ومحاجر شمال الشرقية بمن يحتاج موادها المتبقية. بالكيس أو بالطن، وبسعر واضح: المادة + النقل + عمولة المنصة.", "We connect the factories and quarries of North Al Sharqiyah with whoever needs their leftover materials. By the bag or by the tonne, at a clear price: material + transport + platform fee.")}</p>
            <div class="hm-cta">
              <a class="btn btn-cu" href="#/">${icon("market")}<span>${L("ادخل السوق", "Open the market")}</span></a>
              <a class="btn hm-ghost" href="#/requests">${icon("send")}<span>${L("اطلب مادة", "Request a material")}</span></a>
            </div>
          </div>
        </div>
      </section>`;
    },
    mount(app) {
      const v = app.querySelector(".hm-video");
      if (!v) return;
      const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (still) { v.removeAttribute("autoplay"); v.pause(); return; }
      const p = v.play(); if (p && p.catch) p.catch(() => {});
      return () => { try { v.pause(); } catch (e) {} };
    }
  };
})();
