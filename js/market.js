/* Tadweer — the data model for "تدوير صناعي": a retail market for leftover raw materials in North Al Sharqiyah.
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
    { k: "palm", ar: "نخيل وتمر", en: "Palm & dates" },
    { k: "build", ar: "بناء", en: "Building" },
    { k: "metal", ar: "معادن", en: "Metals" },
    { k: "wood", ar: "خشب", en: "Wood" }
  ];
  const MATS = [
    { k: "marble_white", g: "stone", tex: "powder", ar: "بودرة كالسيوم من الرخام الأبيض", en: "White marble calcium powder", newPrice: 45, newAr: "حجر جيري/كالسيوم علف معبّأ", newEn: "bagged feed limestone" },
    { k: "marble_chips", g: "stone", tex: "slab", ar: "كسر وقصاصات الرخام", en: "Marble chips & offcuts", newPrice: 35, newAr: "حصى رخام مصنّف معبّأ", newEn: "graded bagged marble aggregate" },
    { k: "crusher_dust", g: "build", tex: "dust", ar: "ناعم الكسارات", en: "Crusher fines", newPrice: 5, newAr: "رمل مغسول", newEn: "washed sand" },
    { k: "cd_waste", g: "build", tex: "soil", ar: "ركام بناء وهدم", en: "Construction & demolition rubble", newPrice: 4.5, newAr: "ركام طبقة أساس جديد", newEn: "new sub-base aggregate" },
    { k: "palm_fronds", g: "palm", tex: "palm", ar: "سعف وجريد النخيل", en: "Palm fronds & ribs", newPrice: 60, newAr: "غطاء تربة/ملش معبّأ", newEn: "bagged mulch" },
    { k: "date_pits", g: "palm", tex: "pits", ar: "نوى التمر", en: "Date pits", newPrice: 130, newAr: "شعير علف", newEn: "feed barley" },
    { k: "sawdust", g: "wood", tex: "wood", ar: "نشارة خشب نظيفة", en: "Clean sawdust", newPrice: 40, newAr: "فرشة دواجن معبّأة", newEn: "bagged poultry bedding" },
    { k: "steel_scrap", g: "metal", tex: "metal", ar: "حديد وخردة", en: "Steel & scrap", newPrice: null }
  ];
  const mat = (k) => MATS.find((m) => m.k === k) || MATS[0];
  const matName = (k) => L(mat(k).ar, mat(k).en);

  const LEVELS = {
    field: { ar: "موثّق ميدانياً", en: "Field-verified" },
    lab: { ar: "مفحوص في مختبر", en: "Lab-tested" },
    none: { ar: "بانتظار الزيارة", en: "Awaiting visit" }
  };

  /* ---------- listings: what factories and merchants are offering (all demo examples) ----------
     unit: how it is sold in small amounts. bagKg for bags. minKg: the smallest you can buy. */
  const DEMO_LISTINGS = [
    { id: "l1", mat: "marble_white", wil: "MUD", qty: 200, price: 6, unit: "bag", bagKg: 50, minKg: 50, level: "lab", round: "r1", sAr: "مصنع قص رخام أبيض", sEn: "White marble cutting plant", noteAr: "مطحونة جافة من قصاصات بيضاء نظيفة فقط — مو من طين القص.", noteEn: "Dry-crushed from clean white offcuts only — not from cutting slurry." },
    { id: "l2", mat: "marble_chips", wil: "MUD", qty: 1500, price: 1.5, unit: "t", minKg: 1000, level: "field", round: "r2", sAr: "محجر رخام أبيض", sEn: "White marble quarry" },
    { id: "l3", mat: "palm_fronds", wil: "QAB", qty: 300, price: 3, unit: "t", minKg: 500, level: "field", round: "r3", sAr: "مزارع نخيل (تجميع)", sEn: "Palm farms (pooled)" },
    { id: "l4", mat: "date_pits", wil: "BID", qty: 40, price: 25, unit: "bag", bagKg: 25, minKg: 25, level: "lab", round: "r4", sAr: "مصنع تعبئة تمور", sEn: "Date packing plant" },
    { id: "l5", mat: "crusher_dust", wil: "MUD", qty: 2500, price: 0.8, unit: "t", minKg: 2000, level: "field", sAr: "كسارة في سناو", sEn: "Crusher in Sinaw" },
    { id: "l6", mat: "sawdust", wil: "IBR", qty: 15, price: 12, unit: "bag", bagKg: 20, minKg: 20, level: "field", sAr: "ورش نجارة (تجميع)", sEn: "Carpentry workshops (pooled)" },
    { id: "l7", mat: "marble_chips", wil: "DIM", qty: 800, price: 1, unit: "t", minKg: 1000, level: "field", sAr: "محجر رخام داكن", sEn: "Dark marble quarry" },
    { id: "l8", mat: "cd_waste", wil: "IBR", qty: 600, price: 0.5, unit: "t", minKg: 5000, level: "field", sAr: "مقاول هدم", sEn: "Demolition contractor" },
    { id: "l9", mat: "steel_scrap", wil: "IBR", qty: 18, price: 85, unit: "t", minKg: 500, level: "field", sAr: "ورش حدادة (تجميع)", sEn: "Metal workshops (pooled)" }
  ].map((o) => Object.assign({ demo: true }, o));

  const userListings = () => store.get("td_listings", []);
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
    { id: "r3", listing: "l3", mat: "palm_fronds", wil: "QAB", capacityT: 300, closeDays: 120, sAr: "مزارع نخيل (تجميع)", sEn: "Palm farms (pooled)",
      pledges: [["مصنع ألواح سعف", "Frond board plant", "IBR", 700], ["مربي مواشي", "Livestock keeper", "BID", 120], ["ورشة جريد وأثاث", "Frond furniture workshop", "QAB", 150], ["مشتل", "Plant nursery", "MUD", 90], ["مزرعة نخيل", "Palm farm", "WBK", 60], ["مربي إبل", "Camel keeper", "DIM", 110], ["حرفيّة سعفيات", "Frond crafts maker", "IBR", 30], ["مزرعة خضار", "Vegetable farm", "QAB", 75]] },
    { id: "r4", listing: "l4", mat: "date_pits", wil: "BID", capacityT: 40, closeDays: 18, sAr: "مصنع تعبئة تمور", sEn: "Date packing plant",
      pledges: [["مصنع أعلاف صغير", "Small feed mill", "IBR", 450], ["محمصة قهوة نوى", "Date-pit coffee roaster", "BID", 120], ["مربي أغنام", "Sheep keeper", "QAB", 160], ["مطحنة", "Grain mill", "MUD", 300], ["مربي ماعز", "Goat keeper", "WBK", 70], ["مزرعة أبقار", "Dairy farm", "DIM", 220], ["تاجر أعلاف", "Feed trader", "IBR", 180], ["مربي دواجن", "Poultry keeper", "BID", 40]] }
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
    GROUPS, MATS, mat, matName, LEVELS, DEMO_LISTINGS, listings, listing, userListings, addListing,
    AVG_KM, DEMO_ROUNDS, round, roundPrice, myPledges, setPledge, purchases, addPurchase, SOURCES };
})();
