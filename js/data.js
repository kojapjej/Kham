/* Tadweer Sinaei — demo data (fictional, for hackathon demo only) */
window.TD = {
  "_note": "بيانات تجريبية افتراضية بالكامل لأغراض العرض في الهاكاثون. أسماء الشركات وهمية ولا تمثل أي جهة حقيقية. النسب والأسعار تقديرات افتراضية معقولة وليست بيانات منشورة.",
  "assumptions": {
    "currency": "OMR",
    "transport_omr_per_tonne_km": 0.08,
    "loading_omr_per_tonne": 0.4,
    "landfill_or_dump_cost_omr_per_tonne": { "low": 2.0, "base": 3.0, "high": 5.0 },
    "co2_kg_saved_per_tonne_marble_fines_replacing_virgin_filler": 35,
    "co2_kg_per_tonne_km_truck": 0.09,
    "platform_commission_pct": 6,
    "subscription_omr_per_month": { "basic": 0, "pro": 25, "enterprise": 120 },
    "lab_test_fee_omr": 45,
    "industrial_city_dashboard_omr_per_year": 18000
  },
  "real_context": {
    "oman_marble_waste_tonnes_per_year_estimate": "5-6 million (Oman Observer, Mar 2025)",
    "mudhaibi_industrial_city": "Madayn; 9 million m2 total; investment applications opened Oct 2024; 14 projects worth 15m OMR and ~7% infrastructure completion reported Jul 2026; sectors include electrical materials, furniture, poultry slaughterhouses",
    "regulation": "Madayn x be'ah programme: factories registered in be'ah e-systems; manifest required before transporting industrial waste; joint inspections",
    "competition": "be'ah announced a recyclable-waste trading/auction platform (no launch date published); UAE Tahweel national waste exchange (Beeah + MOCCAE, 2025)"
  },
  "sites": [
    { "id": "S1", "name_ar": "محاجر الصخرة البيضاء", "name_en": "White Rock Quarries", "role": "source", "type": "marble_quarry", "wilayat": "المضيبي", "lat": 22.612, "lng": 58.071, "employees": 85, "monthly_output_tonnes": 6000, "waste_pct": 38,
      "wastes": [ { "material": "marble_block_offcuts", "tonnes_month": 1700, "caco3_pct": 96 }, { "material": "quarry_fines", "tonnes_month": 580, "caco3_pct": 92 } ] },
    { "id": "S2", "name_ar": "مصنع وادي عندام لقص الرخام", "name_en": "Wadi Andam Marble Cutting", "role": "source", "type": "marble_processing", "wilayat": "المضيبي", "lat": 22.571, "lng": 58.118, "employees": 60, "monthly_output_tonnes": 1500, "waste_pct": 30,
      "wastes": [ { "material": "marble_slurry", "tonnes_month": 420, "caco3_pct": 95, "moisture_pct": 32 }, { "material": "slab_offcuts", "tonnes_month": 95 } ] },
    { "id": "S3", "name_ar": "كسارة سناو للركام", "name_en": "Sinaw Aggregates", "role": "source", "type": "crusher", "wilayat": "سناو", "lat": 22.505, "lng": 58.031, "employees": 40, "monthly_output_tonnes": 25000, "waste_pct": 18,
      "wastes": [ { "material": "crusher_dust_fines", "tonnes_month": 4500 } ] },
    { "id": "S4", "name_ar": "محجر إبراء للحجر الجيري", "name_en": "Ibra Limestone Quarry", "role": "source", "type": "limestone_quarry", "wilayat": "إبراء", "lat": 22.701, "lng": 58.512, "employees": 55, "monthly_output_tonnes": 12000, "waste_pct": 22,
      "wastes": [ { "material": "limestone_fines", "tonnes_month": 1900, "caco3_pct": 88 }, { "material": "overburden", "tonnes_month": 740 } ] },
    { "id": "S5", "name_ar": "مصنع المضيبي للهياكل المعدنية", "name_en": "Mudhaibi Steel Structures", "role": "source", "type": "metal_fabrication", "wilayat": "المضيبي", "lat": 22.583, "lng": 58.142, "employees": 70, "monthly_output_tonnes": 600, "waste_pct": 8,
      "wastes": [ { "material": "steel_offcuts", "tonnes_month": 48 } ] },
    { "id": "S6", "name_ar": "مصنع الشرقية للأنابيب البلاستيكية", "name_en": "Sharqiyah Plastic Pipes", "role": "source", "type": "plastics", "wilayat": "المضيبي", "lat": 22.578, "lng": 58.151, "employees": 45, "monthly_output_tonnes": 350, "waste_pct": 4,
      "wastes": [ { "material": "pvc_hdpe_scrap", "tonnes_month": 14 } ] },
    { "id": "S7", "name_ar": "مصنع بدية للأثاث الخشبي", "name_en": "Bidiyah Wood Furniture", "role": "source", "type": "furniture", "wilayat": "بدية", "lat": 22.452, "lng": 58.801, "employees": 30, "monthly_output_tonnes": 90, "waste_pct": 15,
      "wastes": [ { "material": "sawdust_wood_chips", "tonnes_month": 13 } ] },
    { "id": "B1", "name_ar": "مصنع القابل للطابوق والبلوك", "name_en": "Al Qabil Blocks Factory", "role": "buyer", "type": "block_factory", "wilayat": "القابل", "lat": 22.605, "lng": 58.689, "needs": [ { "material": "marble_slurry", "tonnes_month": 300, "max_price_omr_t": 1.5 }, { "material": "crusher_dust_fines", "tonnes_month": 2000, "max_price_omr_t": 2.0 } ] },
    { "id": "B2", "name_ar": "شركة الشمال للخرسانة الجاهزة", "name_en": "Shamal Ready-Mix", "role": "buyer", "type": "ready_mix", "wilayat": "المضيبي", "lat": 22.560, "lng": 58.101, "needs": [ { "material": "crusher_dust_fines", "tonnes_month": 1800, "max_price_omr_t": 2.5 }, { "material": "limestone_fines", "tonnes_month": 600, "max_price_omr_t": 2.0 } ] },
    { "id": "B3", "name_ar": "مصنع الواحة للدهانات والمعاجين", "name_en": "Oasis Paints & Putty", "role": "buyer", "type": "paints_fillers", "wilayat": "المضيبي (المدينة الصناعية)", "lat": 22.588, "lng": 58.160, "needs": [ { "material": "quarry_fines", "tonnes_month": 120, "max_price_omr_t": 9.0, "spec": "CaCO3 >= 95%, milled < 45 micron" } ] },
    { "id": "B4", "name_ar": "جمعية مزارعي سمد الشأن", "name_en": "Samad Al Shan Farmers Co-op", "role": "buyer", "type": "agriculture", "wilayat": "المضيبي", "lat": 22.790, "lng": 58.140, "needs": [ { "material": "limestone_fines", "tonnes_month": 150, "max_price_omr_t": 3.0 } ] },
    { "id": "B5", "name_ar": "ورشة حرفيي المضيبي للفسيفساء", "name_en": "Mudhaibi Mosaic Artisans", "role": "buyer", "type": "artisans", "wilayat": "المضيبي", "lat": 22.566, "lng": 58.125, "needs": [ { "material": "slab_offcuts", "tonnes_month": 6, "max_price_omr_t": 25.0 } ] },
    { "id": "B6", "name_ar": "شركة الوسطى للأسمنت (افتراضية)", "name_en": "Wusta Cement (fictional)", "role": "buyer", "type": "cement", "wilayat": "أدم", "lat": 22.380, "lng": 57.520, "needs": [ { "material": "limestone_fines", "tonnes_month": 3000, "max_price_omr_t": 1.8 }, { "material": "sawdust_wood_chips", "tonnes_month": 40, "max_price_omr_t": 4.0, "use": "alternative fuel" } ] },
    { "id": "B7", "name_ar": "مصنع صحار لإعادة صهر الحديد (افتراضي)", "name_en": "Steel Remelt (fictional)", "role": "buyer", "type": "steel_recycler", "wilayat": "صحار", "lat": 24.360, "lng": 56.740, "needs": [ { "material": "steel_offcuts", "tonnes_month": 500, "max_price_omr_t": 95.0 } ] },
    { "id": "B8", "name_ar": "مصنع إعادة تدوير البلاستيك بالمضيبي (افتراضي)", "name_en": "Mudhaibi Plastic Regrind (fictional)", "role": "buyer", "type": "plastic_recycler", "wilayat": "المضيبي (المدينة الصناعية)", "lat": 22.591, "lng": 58.158, "needs": [ { "material": "pvc_hdpe_scrap", "tonnes_month": 40, "max_price_omr_t": 120.0 } ] }
  ],
  "materials": {
    "marble_block_offcuts": { "ar": "كتل وبقايا رخام", "indicative_price_omr_t": [1, 4] },
    "quarry_fines": { "ar": "ناعم المحاجر (بودرة رخام)", "indicative_price_omr_t": [1, 9] },
    "marble_slurry": { "ar": "طين قص الرخام", "indicative_price_omr_t": [0, 1.5] },
    "slab_offcuts": { "ar": "قصاصات ألواح الرخام", "indicative_price_omr_t": [5, 25] },
    "crusher_dust_fines": { "ar": "غبار الكسارات (ناعم أقل من 4.75 مم)", "indicative_price_omr_t": [1, 2.5] },
    "limestone_fines": { "ar": "ناعم الحجر الجيري", "indicative_price_omr_t": [1, 3] },
    "overburden": { "ar": "ردم وتربة غطائية", "indicative_price_omr_t": [0, 0.5] },
    "steel_offcuts": { "ar": "قصاصات حديد", "indicative_price_omr_t": [70, 95] },
    "pvc_hdpe_scrap": { "ar": "خردة PVC وHDPE", "indicative_price_omr_t": [60, 120] },
    "sawdust_wood_chips": { "ar": "نشارة ورقائق خشب", "indicative_price_omr_t": [0, 4] }
  }
}
;
var TD = window.TD;

/* ---- Extra metadata built on top of the shared demo data (all values are demo estimates) ---- */
TD.matMeta = {
  marble_block_offcuts: { en: "Marble block offcuts", cat: "mineral", tex: "marble", c1: "#EEEAE2", c2: "#8E8A84", color: "#9C8F7E", virgin: 4,   co2: 35 },
  quarry_fines:         { en: "Quarry fines (marble powder)", cat: "mineral", tex: "powder", c1: "#F7F5F0", c2: "#D8D3C8", color: "#C9BFAE", virgin: 6, co2: 35 },
  marble_slurry:        { en: "Marble cutting slurry", cat: "mineral", tex: "slurry", c1: "#D4D2CD", c2: "#9EA0A0", color: "#8F9AA3", virgin: 3,   co2: 35 },
  slab_offcuts:         { en: "Slab offcuts", cat: "mineral", tex: "slab", c1: "#F2EEE7", c2: "#6E6A66", color: "#6F7F8E", virgin: 30,  co2: 35 },
  crusher_dust_fines:   { en: "Crusher dust (<4.75 mm)", cat: "mineral", tex: "dust", c1: "#BCA98E", c2: "#7D6A52", color: "#B8742A", virgin: 3.5, co2: 20 },
  limestone_fines:      { en: "Limestone fines", cat: "mineral", tex: "powder", c1: "#E6DAC2", c2: "#B9A680", color: "#D2B074", virgin: 3.5, co2: 30 },
  overburden:           { en: "Overburden & topsoil", cat: "mineral", tex: "soil", c1: "#A97E5A", c2: "#6B4A33", color: "#8A5A3C", virgin: 1, co2: 5 },
  steel_offcuts:        { en: "Steel offcuts", cat: "metal", tex: "metal", c1: "#9AA3AB", c2: "#4D555C", color: "#4D5B68", virgin: 110, co2: 1500 },
  pvc_hdpe_scrap:       { en: "PVC & HDPE scrap", cat: "plastic", tex: "pellets", c1: "#E9EEF0", c2: "#2F6F8F", color: "#2F6F8F", virgin: 180, co2: 1400 },
  sawdust_wood_chips:   { en: "Sawdust & wood chips", cat: "wood", tex: "wood", c1: "#D7B07A", c2: "#8B5E34", color: "#A0703F", virgin: 6, co2: 900 }
};

/* Compatibility: a buyer need for material X can also accept material Y at a reduced fit (after processing). */
TD.compat = {
  marble_block_offcuts: { crusher_dust_fines: 0.6, slab_offcuts: 0.5, marble_slurry: 0.45 },
  quarry_fines:         { limestone_fines: 0.75, marble_slurry: 0.6, crusher_dust_fines: 0.5 },
  marble_slurry:        { crusher_dust_fines: 0.55, limestone_fines: 0.5 },
  slab_offcuts:         { marble_block_offcuts: 0.4 },
  crusher_dust_fines:   { limestone_fines: 0.45, marble_slurry: 0.4 },
  limestone_fines:      { crusher_dust_fines: 0.6, quarry_fines: 0.6 },
  overburden:           {},
  steel_offcuts: {}, pvc_hdpe_scrap: {}, sawdust_wood_chips: {}
};

TD.wilayatEn = { "المضيبي": "Al Mudhaibi", "سناو": "Sinaw", "إبراء": "Ibra", "بدية": "Bidiyah", "القابل": "Al Qabil", "أدم": "Adam", "صحار": "Sohar", "المضيبي (المدينة الصناعية)": "Mudhaibi Industrial City", "سمد الشأن": "Samad Al Shan" };

TD.wilayatLabels = [
  { ar: "المضيبي", en: "Al Mudhaibi", lat: 22.605, lng: 58.105, big: true, dy: -70, dx: -20 },
  { ar: "سناو", en: "Sinaw", lat: 22.505, lng: 58.031, dy: 34 },
  { ar: "إبراء", en: "Ibra", lat: 22.70, lng: 58.512, dy: -28 },
  { ar: "القابل", en: "Al Qabil", lat: 22.605, lng: 58.689, dy: -28 },
  { ar: "بدية", en: "Bidiyah", lat: 22.452, lng: 58.801, dy: 34 },
  { ar: "سمد الشأن", en: "Samad Al Shan", lat: 22.79, lng: 58.14, dy: -28 }
];

/* Products & value-added pathways (rule-based advisor). CAPEX ranges are rough indicative estimates in OMR. */
TD.products = [
  { id: "white_blocks", ar: "طابوق وبلوك أبيض / بلاط أرصفة", en: "White blocks & pavers",
    fit: { marble_slurry: 1, quarry_fines: 0.9, crusher_dust_fines: 0.85, marble_block_offcuts: 0.7, limestone_fines: 0.6 },
    tier: 2, trl: "ناضج تجارياً — نماذج طلابية محلية", trlEn: "Mature; local student prototypes", trlN: 8,
    equip: "خلاط، ماكينة بلوك هيدروليكية، مكبس ترشيح أو أحواض تجفيف للطين", capex: [40000, 150000], minT: 150,
    spec: "رطوبة أقل من 15% بعد نزح الماء، تدرج حبيبي منتظم، إسمنت 8–12%", needs: { maxMoisture: 35 },
    buyers: ["B1"], ref: "فرق طلابية عُمانية (منها فريق من جامعة التقنية والعلوم التطبيقية بنزوى) صنعت طابوقاً أبيض وإسمنتاً من مخلفات الرخام." },
  { id: "terrazzo", ar: "بلاط تيرازو", en: "Terrazzo tiles",
    fit: { slab_offcuts: 1, marble_block_offcuts: 0.9, quarry_fines: 0.45 },
    tier: 3, trl: "ناضج تجارياً", trlEn: "Commercially mature", trlN: 9,
    equip: "كسارة فكية، غرابيل تدريج، مكبس بلاط، خط جلي وتلميع", capex: [120000, 400000], minT: 200,
    spec: "حبيبات 3–12 مم متدرجة، لون متجانس، خالية من الطين والشوائب", needs: {},
    buyers: ["B5", "B1"], ref: "ممارسة صناعية شائعة لإعادة تدوير كسر الرخام في صناعة البلاط." },
  { id: "caco3_filler", ar: "مالئ كربونات الكالسيوم للدهانات والبلاستيك", en: "CaCO₃ filler (paints, plastics)",
    fit: { quarry_fines: 1, marble_slurry: 0.8, marble_block_offcuts: 0.75, limestone_fines: 0.5 },
    tier: 3, trl: "ناضج تجارياً", trlEn: "Commercially mature", trlN: 9,
    equip: "مجفف، طاحونة كروية/رايموند، مصنّف هوائي، خط تعبئة", capex: [250000, 900000], minT: 500,
    spec: "CaCO₃ ≥ 95%، بياض ≥ 90%، حجم d97 < 45 ميكرون، حديد منخفض", needs: { minCaco3: 95, maxParticle: 45 },
    buyers: ["B3"], ref: "مواصفات شائعة لمالئات الدهانات والمعاجين والبلاستيك." },
  { id: "agri_lime", ar: "جير زراعي لتحسين التربة", en: "Agricultural lime",
    fit: { limestone_fines: 1, quarry_fines: 0.9, marble_slurry: 0.6, crusher_dust_fines: 0.45 },
    tier: 1, trl: "ناضج تجارياً", trlEn: "Commercially mature", trlN: 9,
    equip: "غربال، مجفف اختياري، خط تعبئة أكياس", capex: [10000, 40000], minT: 50,
    spec: "CaCO₃ ≥ 85%، حجم أقل من 2 مم، خالٍ من المعادن الثقيلة", needs: { minCaco3: 85 },
    buyers: ["B4"], ref: "استخدام تقليدي للحجر الجيري المطحون في الزراعة." },
  { id: "pcc_fert", ar: "سماد كربونات الكالسيوم المترسبة بطيء الإطلاق", en: "PCC slow-release fertiliser",
    fit: { quarry_fines: 0.9, marble_slurry: 0.9, marble_block_offcuts: 0.6 },
    tier: 3, trl: "مرحلة بحثية (مختبرية)", trlEn: "Research stage (lab)", trlN: 4,
    equip: "فرن تكليس، مفاعل كربنة، مرشّح وتجفيف — على مستوى تجريبي", capex: [60000, 200000], minT: 20,
    spec: "CaCO₃ ≥ 95%، شوائب منخفضة", needs: { minCaco3: 95 },
    buyers: ["B4"], ref: "باحثون في جامعة التقنية والعلوم التطبيقية بمسقط طوّروا سماداً بطيء الإطلاق من كربونات الكالسيوم المترسبة من مخلفات الرخام." },
  { id: "cement_rep", ar: "استبدال جزئي للإسمنت والركام في الخرسانة", en: "Partial cement / aggregate replacement",
    fit: { limestone_fines: 1, crusher_dust_fines: 0.85, marble_slurry: 0.7, quarry_fines: 0.7, marble_block_offcuts: 0.5 },
    tier: 1, trl: "ناضج — يتطلب اختبارات مطابقة", trlEn: "Mature; needs conformity tests", trlN: 8,
    equip: "تجفيف وغربلة، صوامع تخزين، مختبر خلطات", capex: [20000, 80000], minT: 300,
    spec: "مطابقة مواصفات الخرسانة المعتمدة، نسب إحلال محدودة تُحدد مخبرياً", needs: {},
    buyers: ["B2", "B6"], ref: "إحلال المالئ الجيري جزئياً ممارسة معروفة؛ النسب تحددها الاختبارات." },
  { id: "mosaic", ar: "فسيفساء وحرف يدوية", en: "Mosaic & crafts",
    fit: { slab_offcuts: 1, marble_block_offcuts: 0.55 },
    tier: 3, trl: "ناضج — حرفي", trlEn: "Mature (artisan)", trlN: 9,
    equip: "مناشير بلاط، أدوات تشكيل، قص مائي اختياري", capex: [3000, 25000], minT: 2,
    spec: "قطع نظيفة بلا تشققات، ألوان مصنفة", needs: {},
    buyers: ["B5"], ref: "فرصة للحرفيين ورواد الأعمال الصغار." },
  { id: "steel_remelt", ar: "إعادة صهر الحديد", en: "Steel remelt",
    fit: { steel_offcuts: 1 }, tier: 3, trl: "ناضج تجارياً", trlEn: "Commercially mature", trlN: 9,
    equip: "فرز، مقص هيدروليكي أو مكبس بالات", capex: [5000, 30000], minT: 10,
    spec: "خالٍ من الطلاء الكثيف والمواد غير الحديدية", needs: {},
    buyers: ["B7"], ref: "سلسلة إعادة تدوير خردة الحديد قائمة في السلطنة." },
  { id: "plastic_regrind", ar: "حبيبات بلاستيك معاد تدويرها", en: "Plastic regrind",
    fit: { pvc_hdpe_scrap: 1 }, tier: 2, trl: "ناضج تجارياً", trlEn: "Commercially mature", trlN: 9,
    equip: "تقطيع، طحن، غسيل، فصل حسب النوع", capex: [15000, 60000], minT: 5,
    spec: "فصل PVC عن HDPE، نظافة عالية", needs: {},
    buyers: ["B8"], ref: "إعادة طحن خردة الأنابيب ممارسة شائعة." },
  { id: "kiln_fuel", ar: "وقود بديل لأفران الإسمنت", en: "Cement-kiln alternative fuel",
    fit: { sawdust_wood_chips: 1 }, tier: 1, trl: "ناضج — معالجة مشتركة", trlEn: "Mature (co-processing)", trlN: 8,
    equip: "تجميع الغبار، كابس أو مكعبات (pellets)", capex: [5000, 35000], minT: 5,
    spec: "رطوبة < 20%، خالٍ من المواد المعالجة كيميائياً", needs: { maxMoisture: 20 },
    buyers: ["B6"], ref: "الاستخدام المشترك للكتلة الحيوية في أفران الإسمنت ممارسة معروفة." },
  { id: "fill", ar: "ردم وطبقات أساس للطرق وإعادة تأهيل المواقع", en: "Fill, road sub-base & site rehab",
    fit: { overburden: 1, crusher_dust_fines: 0.5, marble_block_offcuts: 0.4 }, tier: 1, trl: "ناضج", trlEn: "Mature", trlN: 9,
    equip: "غربلة وتحميل", capex: [5000, 20000], minT: 100,
    spec: "خالٍ من المواد العضوية الضارة، مطابق لاشتراطات الطرق", needs: {},
    buyers: ["B2"], ref: "استخدام شائع للتربة الغطائية في الردم وإعادة التأهيل." }
];

TD.sources = [
  { t: "Oman Observer — تقدير 5–6 ملايين طن سنوياً من مخلفات الرخام في عُمان (مارس 2025)", url: "https://www.omanobserver.om/" },
  { t: "مدائن — المدينة الصناعية بالمضيبي: 9 ملايين م²، فتح طلبات الاستثمار أكتوبر 2024، 14 مشروعاً بـ 15 مليون ر.ع ونحو 7% إنجاز للبنية الأساسية (يوليو 2026)", url: "https://www.madayn.om/" },
  { t: "بيئة × مدائن — تسجيل المصانع في الأنظمة الإلكترونية، بيان نقل المخلفات الصناعية، والتفتيش المشترك", url: "https://www.beah.om/" },
  { t: "بيئة — الإعلان عن منصة لتداول المخلفات القابلة للتدوير", url: "https://www.beah.om/" },
  { t: "تحويل (Tahweel) — المنصة الوطنية لتبادل المخلفات في الإمارات (2025)", url: "https://www.moccae.gov.ae/" },
  { t: "جامعة التقنية والعلوم التطبيقية — مشاريع طلابية (منها نزوى) للطابوق الأبيض، وبحث سماد PCC من مخلفات الرخام (مسقط)", url: "https://www.utas.edu.om/" }
];
