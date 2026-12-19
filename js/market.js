/* Kham — the data model for "خام": a retail market for leftover raw materials in North Al Sharqiyah.
   Plain data + small helpers, no DOM. Everything marked demo:true is an example (shown with the tag "مثال").

   Price the buyer pays = material price + transport + operator commission (COMMISSION, proposed). */
(function () {
  "use strict";
  const { L, store } = TDL;

  /* ---------- the operator's commission (proposed: 6%, could be 10%) — one constant used everywhere ---------- */
  const COMMISSION = 0.06;
  const COMMISSION_ALT = 0.1;

  /* ---------- the six wilayat of North Al Sharqiyah ---------- */
  const WIL = [
    { k: "MUD", ar: "المضيبي", en: "Al Mudhaibi", noteAr: "ومعها سناو", noteEn: "incl. Sinaw" },
    { k: "IBR", ar: "إبراء", en: "Ibra" },
    { k: "DIM", ar: "دماء والطائيين", en: "Dima Wa Al Taiyyin" },
    { k: "QAB", ar: "القابل", en: "Al Qabil" },
    { k: "BID", ar: "بدية", en: "Bidiyah" },
    { k: "WBK", ar: "وادي بني خالد", en: "Wadi Bani Khalid" }
  ];
  const wil = (k) => WIL.find((w) => w.k === k) || WIL[0];
  const wilName = (k) => L(wil(k).ar, wil(k).en);

  /* approximate road km between wilayat centres (to be checked with local drivers) */
  const ROADS = [["MUD", "IBR", 55], ["IBR", "DIM", 55], ["IBR", "QAB", 25], ["QAB", "BID", 25], ["QAB", "WBK", 65], ["BID", "WBK", 55]];
  const LOCAL_KM = 15; // a haul inside the same wilayat
  const _km = {};
  function km(a, b) {
    if (a === b) return LOCAL_KM;
    const key = [a, b].sort().join("");
    if (_km[key] != null) return _km[key];
    const d = {}; WIL.forEach((w) => (d[w.k] = Infinity)); d[a] = 0;
    const done = new Set();
    while (done.size < WIL.length) {
      let u = null; WIL.forEach((w) => { if (!done.has(w.k) && (u == null || d[w.k] < d[u])) u = w.k; });
      if (u == null || d[u] === Infinity) break; done.add(u);
      ROADS.forEach(([x, y, w]) => { const v = x === u ? y : y === u ? x : null; if (v && d[u] + w < d[v]) d[v] = d[u] + w; });
    }
    return (_km[key] = d[b]);
  }

  /* ---------- transport: priced per trip for a ~20 t tipper (estimate, to be updated from a survey of local truck owners) ---------- */
  const TRUCK_T = 20;
  const BANDS = [
    { k: "near", max: 20, trip: 25, ar: "أقل من 20 كم", en: "Under 20 km" },
    { k: "mid", max: 50, trip: 40, ar: "20–50 كم", en: "20–50 km" },
    { k: "far", max: Infinity, trip: 60, ar: "أكثر من 50 كم", en: "Over 50 km", plus: true }
  ];
  const round5 = (x) => Math.round(x / 5) * 5;
  function trip(d) {
    const b = BANDS.find((x) => d <= x.max);
    const price = b.k === "far" ? Math.max(60, round5(d * 1.1)) : b.trip;
    return { km: d, band: b, price, perT: price / TRUCK_T };
  }

  /* small quantities ride the operator's shared delivery: many buyers on one truck route.
     Your share = the per-tonne truck price × SHARE (trucks are not always full, plus loading bags), with a small minimum per drop. */
  const SHARE = 1.3;
  const MIN_DROP = 1.5; // OMR
  function delivery(d, t) {
    const tr = trip(d);
    if (t >= TRUCK_T) { const trips = Math.ceil(t / TRUCK_T); return { mode: "truck", trips, cost: trips * tr.price, perT: (trips * tr.price) / t, trip: tr }; }
    const perT = tr.perT * SHARE;
    return { mode: "shared", trips: 0, cost: Math.max(MIN_DROP, perT * t), perT, trip: tr };
  }

  /* price of t tonnes from a listing delivered to a wilayat: material + transport + commission */
  function price(listing, t, toWil) {
    const d = km(listing.wil, toWil || listing.wil);
    const material = listing.price * t;
    const dl = delivery(d, t);
    const commission = (material + dl.cost) * COMMISSION;
    const total = material + dl.cost + commission;
    return { t, km: d, material, transport: dl.cost, commission, total, perT: t ? total / t : 0, perKg: t ? total / t / 1000 : 0, mode: dl.mode, trips: dl.trips };
  }

  /* ---------- materials ----------
     price: typical price at the seller's site (OMR/t), newPrice: what a buyer pays today for a comparable NEW material, delivered (OMR/t).
     All rough estimates, to be replaced by real quotes. */
  const GROUPS = [
    { k: "stone", ar: "رخام وحجر", en: "Marble & stone" },
    { k: "build", ar: "بناء", en: "Building" },
    { k: "metal", ar: "معادن", en: "Metals" },
  ];
  const MATS = [
    { k: "marble_white", g: "stone", tex: "powder", ar: "بودرة كالسيوم من الرخام الأبيض", en: "White marble calcium powder", newPrice: 45, newAr: "حجر جيري/كالسيوم علف معبّأ", newEn: "bagged feed limestone" },
    { k: "marble_chips", g: "stone", tex: "slab", ar: "كسر وقصاصات الرخام", en: "Marble chips & offcuts", newPrice: 35, newAr: "حصى رخام مصنّف معبّأ", newEn: "graded bagged marble aggregate" },
    { k: "crusher_dust", g: "build", tex: "dust", ar: "ناعم الكسارات", en: "Crusher fines", newPrice: 5, newAr: "رمل مغسول", newEn: "washed sand" },
    { k: "cd_waste", g: "build", tex: "soil", ar: "ركام بناء وهدم", en: "Construction & demolition rubble", newPrice: 4.5, newAr: "ركام طبقة أساس جديد", newEn: "new sub-base aggregate" },
    { k: "steel_scrap", g: "metal", tex: "metal", ar: "حديد وخردة", en: "Steel & scrap", newPrice: null }
  ];
  /* ---------- published reference prices (found 19 Dec 2026), converted at 1 USD = 0.385 OMR, 1 QAR = 0.106 OMR ----------
     Where no Omani price is published, the site keeps its own estimate (newPrice above) and says so. */
  const SRC = {
    imarc: ["IMARC Group", "https://www.imarcgroup.com/calcium-carbonate-pricing-report", "ديسمبر 2026", "Dec 2026"],
    usgsStone: ["USGS Mineral Commodity Summaries 2026", "https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-stone-crushed.pdf", "2025", "2025"],
    usgsSand: ["USGS Mineral Commodity Summaries 2026", "https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-sand-gravel.pdf", "2025", "2025"],
    ashghal: ["Ashghal (Qatar), QPMC framework", "https://www.ashghal.gov.qa/en/Services/Pages/AggregatesPrices.aspx?category=2", "أبريل 2022 – الآن", "Apr 2022 – now"],
    scrapmonster: ["ScrapMonster", "https://www.scrapmonster.com/news/metal-recycling/global-ferrous-scrap-market-november-2026-2026-12-7/100643", "نوفمبر 2026", "Nov 2026"],
    gccpricing: ["GCC Pricing", "https://www.gccpricing.com/materials?country=Oman", "20 نوفمبر 2026", "20 Nov 2026"]
  };
  const PRICE_REFS = {
    marble_white: [
      { s: "w", ar: "كربونات الكالسيوم عالمياً", en: "Calcium carbonate, global", v: [31, 173], noteAr: "ماليزيا 81$، الهند 226$، ألمانيا 311$، أمريكا 451$ للطن، حسب الدرجة", noteEn: "Malaysia $81, India $226, Germany $311, USA $451 a tonne, by grade", src: "imarc" }
    ],
    marble_chips: [
      { s: "w", ar: "الحجر المكسّر (متوسط أمريكا)", en: "Crushed stone (US average)", v: [7.1], noteAr: "18.5$ للطن", noteEn: "$18.5 a tonne", src: "usgsStone" },
      { s: "g", ar: "جابرو مستورد (قطر، سعر رسمي)", en: "Imported gabbro (Qatar, official)", v: [7.1, 9], noteAr: "67–85 ريال قطري للطن", noteEn: "QAR 67–85 a tonne", src: "ashghal" }
    ],
    crusher_dust: [
      { s: "w", ar: "الرمل والحصى للبناء (متوسط أمريكا)", en: "Construction sand & gravel (US average)", v: [5.6], noteAr: "14.5$ للطن", noteEn: "$14.5 a tonne", src: "usgsSand" },
      { s: "g", ar: "رمل الخرسانة (قطر، سعر رسمي)", en: "Concrete sand (Qatar, official)", v: [1.9, 2.1], noteAr: "18–20 ريال قطري للطن", noteEn: "QAR 18–20 a tonne", src: "ashghal" }
    ],
    cd_waste: [
      { s: "w", ar: "الحجر المكسّر (متوسط أمريكا)", en: "Crushed stone (US average)", v: [7.1], noteAr: "18.5$ للطن", noteEn: "$18.5 a tonne", src: "usgsStone" }
    ],
    steel_scrap: [
      { s: "w", ar: "خردة HMS 1&2 تسليم تركيا", en: "HMS 1&2 scrap, CFR Turkey", v: [153], noteAr: "متوسط 399$ للطن", noteEn: "average $399 a tonne", src: "scrapmonster" },
      { s: "l", ar: "حديد تسليح جديد في عُمان (للمقارنة)", en: "New rebar in Oman (for comparison)", v: [301], noteAr: "300.95 ر.ع للطن", noteEn: "OMR 300.95 a tonne", src: "gccpricing" }
    ]
  };
  const priceRefs = (k) => (PRICE_REFS[k] || []).map((r) => Object.assign({}, r, { srcName: SRC[r.src][0], url: SRC[r.src][1], date: L(SRC[r.src][2], SRC[r.src][3]) }));
  /* does any reference row give an Omani (local) price for this material? */
  const hasLocalRef = (k) => (PRICE_REFS[k] || []).some((r) => r.s === "l");

  const mat = (k) => MATS.find((m) => m.k === k) || MATS[0];
  const matName = (k) => L(mat(k).ar, mat(k).en);

  const LEVELS = {
    field: { ar: "موثّق ميدانياً", en: "Field-verified" },
    lab: { ar: "مفحوص في مختبر", en: "Lab-tested" },
    none: { ar: "بانتظار الزيارة", en: "Awaiting visit" }
  };

  /* ---------- listings: what factories and merchants are offering (all demo examples) ----------
     unit: how it is sold in small amounts. bagKg for bags. minKg: the smallest you can buy. */
  /* days until the seller can deliver (demo estimates) */
  const LEAD = { l1: 3, l2: 5, l5: 2, l7: 7, l8: 4, l9: 6, l10: 2, l11: 9, l12: 3, l13: 1, l14: 4, l15: 3, l16: 8, l17: 4, l18: 10 };
  const DEMO_LISTINGS = [
    { id: "l1", mat: "marble_white", wil: "MUD", qty: 200, price: 6, unit: "bag", bagKg: 50, minKg: 50, level: "lab", round: "r1", sAr: "مصنع قص رخام أبيض", sEn: "White marble cutting plant", noteAr: "مطحونة جافة من قصاصات بيضاء نظيفة فقط — مو من طين القص.", noteEn: "Dry-crushed from clean white offcuts only — not from cutting slurry." },
    { id: "l2", mat: "marble_chips", wil: "MUD", qty: 1500, price: 1.5, unit: "t", minKg: 1000, level: "field", round: "r2", sAr: "محجر رخام أبيض", sEn: "White marble quarry" },
    { id: "l5", mat: "crusher_dust", wil: "MUD", qty: 2500, price: 0.8, unit: "t", minKg: 2000, level: "field", sAr: "كسارة في سناو", sEn: "Crusher in Sinaw" },
    { id: "l7", mat: "marble_chips", wil: "DIM", qty: 800, price: 1, unit: "t", minKg: 1000, level: "field", sAr: "محجر رخام داكن", sEn: "Dark marble quarry" },
    { id: "l8", mat: "cd_waste", wil: "IBR", qty: 600, price: 0.5, unit: "t", minKg: 5000, level: "field", sAr: "مقاول هدم", sEn: "Demolition contractor" },
    { id: "l9", mat: "steel_scrap", wil: "IBR", qty: 18, price: 85, unit: "t", minKg: 500, level: "field", sAr: "ورش حدادة (تجميع)", sEn: "Metal workshops (pooled)" },
    /* added 19 Dec so the advisor can compare three offers for each material */
    { id: "l10", mat: "marble_white", wil: "IBR", qty: 120, price: 7, unit: "bag", bagKg: 50, minKg: 50, level: "lab", sAr: "مصنع رخام وجرانيت", sEn: "Marble & granite plant", noteAr: "مطحونة جافة من قصاصات بيضاء.", noteEn: "Dry-crushed from white offcuts." },
    { id: "l11", mat: "marble_white", wil: "DIM", qty: 60, price: 5.5, unit: "bag", bagKg: 50, minKg: 500, level: "none", sAr: "ورشة قص رخام", sEn: "Marble cutting workshop" },
    { id: "l12", mat: "marble_chips", wil: "IBR", qty: 300, price: 2, unit: "t", minKg: 500, level: "field", sAr: "مصنع أحجار", sEn: "Stone factory" },
    { id: "l13", mat: "crusher_dust", wil: "IBR", qty: 1800, price: 0.9, unit: "t", minKg: 2000, level: "field", sAr: "كسارة", sEn: "Crusher" },
    { id: "l14", mat: "crusher_dust", wil: "QAB", qty: 900, price: 1.1, unit: "t", minKg: 2000, level: "none", sAr: "كسارة", sEn: "Crusher" },
    { id: "l15", mat: "cd_waste", wil: "MUD", qty: 450, price: 0.6, unit: "t", minKg: 5000, level: "field", sAr: "مقاول هدم", sEn: "Demolition contractor" },
    { id: "l16", mat: "cd_waste", wil: "BID", qty: 300, price: 0.4, unit: "t", minKg: 5000, level: "none", sAr: "مقاول بناء", sEn: "Building contractor" },
    { id: "l17", mat: "steel_scrap", wil: "MUD", qty: 10, price: 90, unit: "t", minKg: 500, level: "field", sAr: "ورش حدادة (تجميع)", sEn: "Metal workshops (pooled)" },
    { id: "l18", mat: "steel_scrap", wil: "BID", qty: 6, price: 80, unit: "t", minKg: 500, level: "none", sAr: "ورشة صيانة معدات", sEn: "Equipment repair workshop" }
  ].map((o) => Object.assign({ demo: true, lead: LEAD[o.id] }, o));

  const userListings = () => store.get("td_listings", []).filter((l) => MATS.some((m) => m.k === l.mat)); // drops saved listings of removed materials
  function addListing(o) {
    const list = userListings();
    const it = Object.assign({ id: "u" + Date.now().toString(36), level: "none", mine: true, unit: "t", minKg: 500, ts: Date.now() }, o);
    list.unshift(it); store.set("td_listings", list.slice(0, 20));
    return it;
  }
  const listings = () => userListings().concat(DEMO_LISTINGS);
  const listing = (id) => listings().find((l) => l.id === id);

  /* ---------- the 6-month distribution rounds (all demo examples) ---------- */
  const AVG_KM = 40; // a round's price includes the average shared delivery inside North Al Sharqiyah
  const DEMO_ROUNDS = [
    { id: "r1", listing: "l1", mat: "marble_white", wil: "MUD", capacityT: 200, closeDays: 74, sAr: "مصنع قص رخام أبيض", sEn: "White marble cutting plant",
      pledges: [["مزرعة دجاج بيّاض", "Layer-hen farm", "QAB", 420], ["مصنع أعلاف صغير", "Small feed mill", "IBR", 600], ["مطحنة أعلاف", "Feed grinder", "BID", 250], ["مزرعة دواجن", "Poultry farm", "MUD", 180], ["مزرعة دجاج عائلية", "Family hen farm", "WBK", 40], ["تاجر أعلاف", "Feed trader", "IBR", 300], ["مزرعة بيض", "Egg farm", "DIM", 150], ["مزرعة أبقار", "Dairy farm", "QAB", 90]] },
    { id: "r2", listing: "l2", mat: "marble_chips", wil: "MUD", capacityT: 1500, closeDays: 41, sAr: "محجر رخام أبيض", sEn: "White marble quarry",
      pledges: [["ورشة تيرازو", "Terrazzo workshop", "MUD", 500], ["مصنع بلاط", "Tile plant", "IBR", 1200], ["مقاول تنسيق حدائق", "Landscaping contractor", "QAB", 300], ["مصنع طابوق", "Block plant", "MUD", 900], ["ورشة موزاييك", "Mosaic workshop", "BID", 120], ["مقاول بناء", "Building contractor", "DIM", 400], ["مشتل", "Plant nursery", "IBR", 60], ["ورشة ديكور", "Decor workshop", "WBK", 80]] },
  ].map((r) => Object.assign({ demo: true }, r, { pledges: r.pledges.map(([ar, en, w, amount], i) => ({ id: r.id + "b" + (i + 1), ar, en, wil: w, amount })) }));
  const round = (id) => DEMO_ROUNDS.find((r) => r.id === id) || DEMO_ROUNDS[0];

  /* all-in price per tonne for a round: material + average shared delivery + commission */
  function roundPrice(r) {
    const l = listing(r.listing);
    const material = l.price;
    const transport = trip(AVG_KM).perT * SHARE;
    const commission = (material + transport) * COMMISSION;
    const total = Math.round((material + transport + commission) * 1000) / 1000; // whole baisa per kg
    return { material, transport, commission, total };
  }

  /* the user's own pledges, purchases and closed rounds (this browser only) */
  const myPledges = () => store.get("td_pledges", {});
  function setPledge(roundId, amount, w) { const p = myPledges(); if (amount > 0) p[roundId] = { amount, wil: w }; else delete p[roundId]; store.set("td_pledges", p); }
  const purchases = () => store.get("td_purchases", []);
  function addPurchase(p) { const list = purchases(); const it = Object.assign({ id: "b" + Date.now().toString(36), ts: Date.now() }, p); list.unshift(it); store.set("td_purchases", list.slice(0, 20)); return it; }

  const SOURCES = [
    { t: "بيئة — تصريح نقل المخلفات قبل النقل", url: "https://www.beah.om/" },
    { t: "مدائن — مدينة المضيبي الصناعية", url: "https://www.madayn.om/" }
  ];

  window.TDM = { COMMISSION, COMMISSION_ALT, WIL, wil, wilName, ROADS, km, LOCAL_KM, TRUCK_T, BANDS, trip, SHARE, MIN_DROP, delivery, price,
    GROUPS, MATS, mat, matName, PRICE_REFS, priceRefs, hasLocalRef, LEVELS, DEMO_LISTINGS, listings, listing, userListings, addListing,
    AVG_KM, DEMO_ROUNDS, round, roundPrice, myPledges, setPledge, purchases, addPurchase, SOURCES };
})();
