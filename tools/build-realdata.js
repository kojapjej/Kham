#!/usr/bin/env node
/* Builds js/realdata.js from the research team's real-data.json.
   Usage: node tools/build-realdata.js [path/to/real-data.json]
   Default input: /mnt/project-files/tadweer/shared/real-data.json

   The output keeps every sourced item and price as collected, and adds `anchors`: a curated mapping from each
   exchange symbol to the published price(s) its reference band is built on. Each anchor states its method:
     real      – the band is the published price range itself
     proxy     – a published price for a closely comparable material (e.g. recycled sand for crusher dust)
     derived   – computed from a published price with a stated adjustment (shown on screen)
     indicative– no usable published price; band is a model estimate. `refs` still lists published prices that
                 bound it (e.g. the processed-product ceiling) so users can see why the band is where it is.
   Nothing in this file is fetched at runtime: the site stays self-contained. */
"use strict";
const fs = require("fs");
const path = require("path");

const src = process.argv[2] || "/mnt/project-files/tadweer/shared/real-data.json";
const out = path.join(__dirname, "..", "js", "realdata.js");
const d = JSON.parse(fs.readFileSync(src, "utf8"));

const items = (d.items || []).filter((i) => i && i.source_url);
const pi = (d.price_index || []).filter((p) => p && p.source_url);
const find = (re) => pi.find((p) => re.test(p.material || ""));
const item = (id) => items.find((i) => i.id === id);
const R = (x, t) => Math.round(x / t) * t;
const fix = (x) => +x.toFixed(2);

function ref(p, role, extra) {
  if (!p) return null;
  return Object.assign({ material: p.material, lo: p.price_low, hi: p.price_high, unit: p.unit || "OMR/t", source_url: p.source_url, note: p.note || "", role }, extra || {});
}
function refItem(i, role, label) {
  if (!i) return null;
  return { material: label || i.label_en, value: i.value, unit: i.unit, source_url: i.source_url, as_of: i.as_of, note: i.note || "", role };
}

const steel = find(/HMS 80:20/i), steelTr = find(/Turkey/i), hdpe = find(/HDPE/i), gcc = find(/calcium carbonate/i),
  slab = find(/slabs/i), aggQ = find(/Aggregates gabbro/i), sandQ = find(/Recycled gabbro sand/i), aggOm = find(/Crushed aggregate 40 mm/i);
const oreAvg = item("mineral_sales_2024"), exportBan = item("export_suspension_2026"), mwaste = item("marble_waste_national");

const anchors = {};
if (steel) {
  const lo = fix(R(steel.price_low * 0.85, 0.5)), hi = fix(R(steel.price_high, 0.5));
  anchors["STL-SCR"] = {
    method: "derived", lo, hi, as_of: d.generated, confidence: "derived",
    note_ar: `مشتق من سعر خردة الحديد HMS 80:20 في سوق الإمارات (${steel.price_low}–${steel.price_high} ر.ع/طن) مع خصم حتى 15% في الحد الأدنى لأن تصدير الخردة من عُمان معلّق منذ 1 يناير 2026، فالسعر المحلي أدنى من تعادل التصدير.`,
    note_en: `Derived from UAE domestic HMS 80:20 scrap (${steel.price_low}–${steel.price_high} OMR/t), with up to a 15% discount on the low end because scrap exports from Oman have been suspended since 1 Jan 2026, so domestic prices sit below export parity.`,
    refs: [ref(steel, "anchor"), ref(steelTr, "context"), refItem(exportBan, "context", "Export suspension of wastes & scraps (Oman)")].filter(Boolean)
  };
}
if (hdpe) {
  const lo = fix(R(hdpe.price_low * 0.45, 0.5)), hi = fix(R(hdpe.price_high * 0.75, 0.5));
  anchors["PLS-SCR"] = {
    method: "derived", lo, hi, as_of: d.generated, confidence: "derived",
    note_ar: `مشتق من سعر حبيبات HDPE المعاد تدويرها في السعودية (${hdpe.price_low} ر.ع/طن): الخردة المكبوسة/المجروشة تُسعَّر عادة بنحو 45–75% من سعر الحبيبات.`,
    note_en: `Derived from recycled HDPE pellets in Saudi Arabia (${hdpe.price_low} OMR/t): baled/regrind scrap typically trades at about 45–75% of the pellet price.`,
    refs: [ref(hdpe, "anchor"), refItem(exportBan, "context", "Export suspension of plastic waste (Oman)")].filter(Boolean)
  };
}
if (sandQ) {
  anchors["CRD-DST"] = {
    method: "proxy", lo: fix(sandQ.price_low), hi: fix(sandQ.price_high), as_of: d.generated, confidence: "published",
    note_ar: "سعر مرجعي حكومي خليجي للرمل المعاد تدويره من الجابرو (أشغال قطر) كبديل لغبار الكسارات — ليس سعراً عُمانياً.",
    note_en: "GCC government reference price for recycled gabbro sand (Qatar Ashghal) used as a proxy for crusher dust — not an Omani price.",
    refs: [ref(sandQ, "anchor"), ref(aggQ, "ceiling"), refItem(oreAvg, "context", "Oman mineral ore sales 2024 (implied ≈1.83 OMR/t average)")].filter(Boolean)
  };
}
const ind = (sym, ar, en, refs) => (anchors[sym] = { method: "indicative", note_ar: ar, note_en: en, refs: refs.filter(Boolean) });
ind("MRB-FIN", "لا يوجد سعر عُماني منشور لبودرة الرخام الخام. النطاق تقدير؛ وسقفه الأعلى سعر كربونات الكالسيوم المطحونة المعالجة (FOB) بعد الطحن والتصنيف.",
  "No published Omani price for raw marble fines. The band is an estimate; its ceiling is the FOB price of processed ground calcium carbonate after milling and classification.",
  [ref(gcc, "ceiling"), refItem(oreAvg, "context", "Oman mineral ore sales 2024 (implied ≈1.83 OMR/t average)")]);
ind("MRB-SLR", "طين قص الرخام يُعطى غالباً مجاناً أو بسعر رمزي؛ قيمته بعد التجفيف والطحن تقترب من كربونات الكالسيوم المعالجة.",
  "Marble cutting slurry is usually given away or priced symbolically; once dried and milled its value approaches processed calcium carbonate.",
  [ref(gcc, "ceiling"), refItem(mwaste, "context", "Marble waste generated in Oman per year")]);
ind("SLB-OFC", "قصاصات الألواح تُباع بجزء صغير من سعر الألواح المصقولة العُمانية؛ النطاق تقدير.",
  "Slab offcuts sell at a small fraction of polished Omani slab prices; the band is an estimate.",
  [ref(slab, "ceiling")]);
ind("MRB-BLK", "بقايا الكتل تُسعَّر قريباً من متوسط سعر بيع الخامات في عُمان؛ النطاق تقدير.",
  "Block offcuts price close to Oman's average ore sale value; the band is an estimate.",
  [refItem(oreAvg, "context", "Oman mineral ore sales 2024 (implied ≈1.83 OMR/t average)"), refItem(mwaste, "context", "Marble waste generated in Oman per year")]);
ind("LMS-FIN", "لا يوجد سعر منشور لناعم الحجر الجيري؛ الركام الجيري المعالج في الخليج أعلى بكثير ويُعدّ سقفاً.",
  "No published price for limestone fines; processed limestone aggregate in the GCC is far higher and serves as a ceiling.",
  [ref(aggQ, "ceiling"), refItem(oreAvg, "context", "Oman mineral ore sales 2024 (implied ≈1.83 OMR/t average)")]);
ind("OVB", "الردم والتربة الغطائية مادة منخفضة القيمة؛ سعر الركام المكسّر العُماني التاريخي يُعدّ سقفاً.",
  "Overburden and fill are low-value; the historic Omani crushed-aggregate price serves as a ceiling.",
  [ref(aggOm, "ceiling")]);
ind("WOD-SAW", "لا يوجد سعر منشور موثّق لنشارة الخشب في عُمان؛ النطاق تقدير.", "No verified published price for sawdust in Oman; the band is an estimate.", []);

const FEATURED = ["mudhaibi_projects", "madayn_beah_manifest", "marble_waste_national", "beah_industrial_2025", "export_suspension_2026", "mudhaibi_incentives", "marble_production_annual", "ns_marble_sites_offered", "diesel_price"];
const featured = FEATURED.filter((id) => item(id));

const payload = { generated: d.generated, fx_note: d.fx_note || "", source_file: "real-data.json", items, price_index: d.price_index || [], anchors, featured };
const banner = `/* Real, sourced sector data — GENERATED by tools/build-realdata.js from real-data.json (${d.generated}). Do not edit by hand.
   Every item carries its source URL, as-of date and confidence. \`anchors\` maps exchange symbols to the published prices
   their reference bands are built on (method: real | proxy | derived | indicative). */\n`;
fs.writeFileSync(out, banner + "window.TD_REAL = " + JSON.stringify(payload, null, 1) + ";\n");
console.log(`wrote ${out}: ${items.length} items, ${payload.price_index.length} prices, ${Object.keys(anchors).length} anchors (${Object.values(anchors).filter((a) => a.method !== "indicative").length} price-anchored)`);
