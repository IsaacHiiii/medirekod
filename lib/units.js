// Unit normalisation for graphs: exact conversions only (PRD: never mix
// units, convert only when exact). Each reading keeps its printed value for
// display; `plot_number` is the comparable number for the graph line.
// Labs spell one unit many ways ("mg/dl", "MG/DL", "X10^9/L", "10^9 /L"):
// compared without case, spaces or a leading "x". These pairs are the same
// unit under another name (1 mU/mL = 1 U/L; 1 µIU/mL = 1 mIU/L; µg/L = ng/mL).
const SAME_UNIT = {
  cms: "cm",
  kgs: "kg",
  "mm.hg": "mmhg",
  bpm: "/min",
  min: "/min",
  permin: "/min",
  perminute: "/min",
  "kg/m2": "kg/m²",
  f1: "fl", // "fl" misread as "f1"
  "p/ul": "cells/ul",
  "cell/ul": "cells/ul",
  "mu/ml": "u/l",
  "iu/l": "u/l",
  "miu/ml": "u/l",
  "mlu/ml": "u/l", // "mIU/ml" misread
  "uiu/ml": "miu/l",
  "ulu/ml": "miu/l", // "uIU/ml" misread
  mmol: "mmol/l",
  "cell/mm3": "/mm3",
  "cells/mm3": "/mm3",
  "ug/l": "ng/ml",
};
const PRETTY_UNIT = {
  "/min": "per min",
  "u/l": "U/L",
  "miu/l": "mIU/L",
  "u/ml": "U/mL",
  "iu/ml": "IU/mL",
  fl: "fL",
  mmhg: "mmHg",
  "umol/l": "µmol/L",
  "/mm3": "/mm³",
  "10^9/l": "×10⁹/L",
  "10^12/l": "×10¹²/L",
};

// Exact conversions between units (fixed factors). Without "test" the units
// alone decide (cm ↔ m); with it, the factor holds only for that substance.
const EXACT_CONVERSIONS = [
  { from: "cm", to: "m", factor: 0.01 },
  { from: "g/dL", to: "g/L", factor: 10 },
  { from: "/mm³", to: "×10⁹/L", factor: 0.001 },
  { test: ["Fasting glucose", "Glucose"], from: "mg/dL", to: "mmol/L", factor: 0.0555 },
  { test: ["Total cholesterol", "LDL", "HDL", "Non-HDL cholesterol"], from: "mg/dL", to: "mmol/L", factor: 0.02586 },
  { test: ["Triglycerides"], from: "mg/dL", to: "mmol/L", factor: 0.01129 },
  { test: ["Creatinine"], from: "mg/dL", to: "µmol/L", factor: 88.4 },
  { test: ["Urea"], from: "mg/dL", to: "mmol/L", factor: 0.357 },
  { test: ["Calcium"], from: "mg/dL", to: "mmol/L", factor: 0.2495 },
  { test: ["Phosphate"], from: "mg/dL", to: "mmol/L", factor: 0.3229 },
  { test: ["Bilirubin"], from: "mg/dL", to: "µmol/L", factor: 17.1 },
  { test: ["Free T4"], from: "ng/dL", to: "pmol/L", factor: 12.87 },
  { test: ["MCHC"], from: "%", to: "g/dL", factor: 1 },
  // eGFR is always per 1.73 m² of body surface, printed with or without it
  { test: ["eGFR"], from: "ml/min", to: "ml/min/1.73m2", factor: 1 },
];

export function normaliseUnit(reading) {
  let k = String(reading.unit_as_printed ?? "").trim();
  // A range printed in the unit column: "(14.1-18.1 g/dl)" → "g/dl"
  const inRange = k.match(/^\(\s*-?[\d.]+\s*-\s*-?[\d.]+\s+(.+)\)$/);
  if (inRange) k = inRange[1];
  k = k.toLowerCase().replace(/\s+/g, "").replace(/^x(?=10)/, "").replace(/[µμ]/g, "u");
  if (!k) return null;
  k = SAME_UNIT[k] ?? k;
  return PRETTY_UNIT[k] ?? k.replace(/dl$/, "dL").replace(/ml$/, "mL").replace(/\/l$/, "/L");
}

// A reading's unit for display, spelled one way everywhere (mg/dl, MG/DL
// and mg/dL all show as mg/dL). Only the spelling changes, never the value.
export function unitText(reading) {
  return reading.unit_as_printed ? normaliseUnit(reading) || "" : "";
}

// The number to plot for one reading, in the test's majority unit. Readings
// in a different unit get an exact conversion when one exists; otherwise
// they're excluded from the graph line (never mixed).
export function plotNumber(reading, majorityUnit) {
  if (reading.number == null || reading.off_scale) return null;
  const unit = normaliseUnit(reading);
  if (unit === majorityUnit || unit == null) return reading.number;
  const name = reading.test_name || reading.standard_name;
  const conv = EXACT_CONVERSIONS.find(
    (c) =>
      (!c.test || c.test.includes(name)) &&
      ((c.from === unit && c.to === majorityUnit) || (c.to === unit && c.from === majorityUnit))
  );
  if (!conv) return null;
  const factor = conv.from === unit ? conv.factor : 1 / conv.factor;
  return Math.round(reading.number * factor * 1000) / 1000;
}

// The unit most readings of this test use; the graph's axis unit
export function majorityUnit(readings) {
  const counts = new Map();
  for (const r of readings) {
    const u = normaliseUnit(r);
    if (u == null) continue;
    counts.set(u, (counts.get(u) || 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return sorted[0]?.[0] ?? null;
}



// Display helper: this reading's own number, in the digits the report
// printed, without the unit or extra words around it: "120" from
// "120/70 mmHg" (BP systolic), "23.4" from "23.4 Kg/m² (Normal)", "< 10.0"
// keeps its sign and zero. The unit is shown separately, once. The stored
// value stays exactly as printed (show-not-judge); this is display only.
// A value with its unit, the unit written once even when the value already
// carries it ("65.8kg" + "kg" -> "65.8kg", "65.8" + "kg" -> "65.8 kg")
export function withUnit(value, unit) {
  const v = String(value ?? "").trim();
  const u = String(unit ?? "").trim();
  const squash = (s) => s.toLowerCase().replace(/\s+/g, "");
  return !u || squash(v).endsWith(squash(u)) ? v : `${v} ${u}`;
}

export function displayValue(reading) {
  const v = String(reading.value_as_printed ?? "").trim();
  if (reading.number == null) return sameWord(v);
  const hit = (v.match(/(?:<=|>=|[<>≤≥])?\s*-?\d+(?:\.\d+)?/g) || []).find(
    (m) => Number(m.replace(/^[<>=≤≥\s]+/, "")) === reading.number
  );
  return hit ? hit.trim() : v;
}

// Word results print the same word many ways across labs ("neg", "Neg",
// "NEGATIVE"; "Non-Reactive", "NONREACTIVE"). Display them one way, in
// sentence case. Only plain-word values change; anything with numbers or
// symbols ("R 6/6 L 6/6", "O Rh(D) POS") stays exactly as printed.
const SHORT_WORDS = { neg: "Negative", pos: "Positive", nonreactive: "Non-reactive" };
function sameWord(v) {
  if (!/^[A-Za-z][A-Za-z \-]*$/.test(v)) return v;
  const short = SHORT_WORDS[v.toLowerCase().replace(/[^a-z]/g, "")];
  if (short) return short;
  return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
}

// The unit to display once, cleanly ("Kg", "cms", or the normalised one)
export function displayUnit(reading, unit) {
  return reading.unit_as_printed?.trim() || unit || "";
}

// Any date — printed text or YYYY-MM-DD — shown as "6 December 2026".
// The app's single date format (design wording: plain, said out loud).
export function formatDate(date) {
  if (!date) return null;
  let d = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())) {
    d = new Date(String(date).trim() + "T00:00:00");
  } else {
    // printed text like 27/09/21 (day-first), 05/09/2011, October 26, 2010
    const s = String(date).trim();
    const dm = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(s);
    if (dm) {
      const day = Number(dm[1]);
      const month = Number(dm[2]);
      let year = Number(dm[3]);
      if (year < 100) year += 2000;
      d = new Date(year, month - 1, day); // day-first (the stored date is already resolved)
    } else {
      d = new Date(s);
    }
  }
  if (!d || isNaN(d.getTime())) return String(date);
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// Display only: names printed all in capitals ("HEALTHSCREENING REPORT",
// "DR CHIN MIN KWONG") read as shouting, so show them in normal case
// ("Healthscreening Report", "Dr Chin Min Kwong"). Single words like
// "PATHLAB" and anything already in mixed case stay exactly as printed.
export function tidyCase(text) {
  const s = String(text ?? "")
    .trim()
    // run-together words ("RafflesHealthScreeners"), not "McKenzie"
    .replace(/([a-z]{3,})(?=[A-Z][a-z]{2,})/g, "$1 ")
    // "Dr.tawatchai" → "Dr. Tawatchai"
    .replace(/\b(Dr|DR)\.(?=[A-Za-z])([a-z]?)/g, (m, d, c) => `${d}. ${c.toUpperCase()}`);
  if (/[a-z]/.test(s) || !/\s/.test(s)) return s.charAt(0).toUpperCase() + s.slice(1);
  return s.toLowerCase().replace(/(^|[\s(&/-])(\w)/g, (m, a, b) => a + b.toUpperCase());
}

// Display only: a printed test name, with a stray dash left by the lab's
// layout removed ("CRYSTALS - & CASTS" → "Crystals & Casts"). Capitals are
// softened only in words of 5+ letters, so HIV, VDRL and AG/AB stay as printed.
export function tidyName(text) {
  return String(text ?? "")
    .replace(/\s+-\s+(?=[&/,])/g, " ")
    .replace(/([a-z]{3,})(?=[A-Z][a-z]{2,})/g, "$1 ") // "RespiratoryRate"
    .trim()
    .replace(/\b([A-Z])([A-Z]{4,})\b/g, (m, a, b) => a + b.toLowerCase());
}

// A lab's section heading ("SKIN/Integumentary System", "EYES Examination"):
// capitals softened in words of 3+ letters, known abbreviations kept
const KEEP_CAPS = new Set(["HIV", "ECG", "FBC", "ESR", "LFT", "RFT", "TFT", "PSA", "CEA", "AFP", "BMI", "HDL", "LDL", "VDRL"]);
export function tidyHeading(text) {
  return tidyName(text).replace(/\b([A-Z])([A-Z]{2,})\b/g, (m, a, b) => (KEEP_CAPS.has(m) ? m : a + b.toLowerCase()));
}

// What the person typed, as a number for the graph: "5.2" → 5.2, "< 0.8" →
// 0.8, "0" → 0. Words ("Reactive 14", "1+", "nil") are not a number.
export function typedNumber(text) {
  const m = String(text ?? "").trim().match(/^[<>≤≥]?=?\s*(-?\d+(?:\.\d+)?)$/);
  return m ? Number(m[1]) : null;
}

// A typed range as the reading would fill range_low/range_high: only plain
// ranges ("0 - 6", "< 14.0", "> 60"); anything else stays text only.
export function typedRange(text) {
  const t = String(text ?? "").trim();
  let m = t.match(/^(-?\d+(?:\.\d+)?)\s*[-–]\s*(-?\d+(?:\.\d+)?)$/);
  if (m) return { range_low: Number(m[1]), range_high: Number(m[2]) };
  m = t.match(/^<=?\s*(\d+(?:\.\d+)?)$/);
  if (m) return { range_low: null, range_high: Number(m[1]) };
  m = t.match(/^>=?\s*(\d+(?:\.\d+)?)$/);
  if (m) return { range_low: Number(m[1]), range_high: null };
  return { range_low: null, range_high: null };
}

// A report's name from its kind, not its first page's heading (screenings
// open with "Doctor's Comments & Recommendations" or "Eye Examination")
const REPORT_NAMES = {
  "health screening": "Health screening",
  "lab test": "Lab test",
  imaging: "X-ray or scan",
  "ECG or other test": "ECG or other test",
  "specialist letter": "Specialist letter",
  "discharge summary": "Discharge summary",
  vaccination: "Vaccination record",
};
export function reportName(info) {
  return REPORT_NAMES[info?.type] || tidyCase(info?.title || info?.type || "Report");
}

// A printed range, line by line. Graded ranges print one band per line
// ("< 200 desirable", "200-239 borderline high", ">240 high"); the label
// says just "Range" then, and RangeBands shows the bands under it.
export function rangeLines(text) {
  // A bracket left open or closed by a split ("(Negative < 10") goes
  const unwrap = (s) => {
    s = s.trim();
    const open = (s.match(/\(/g) || []).length, close = (s.match(/\)/g) || []).length;
    if (open > close) s = close ? s.replace(/^\(\s*/, "") : s.replace(/\(\s*/g, "");
    if (close > open) s = open ? s.replace(/\s*\)$/, "") : s.replace(/\s*\)/g, "");
    return s.trim();
  };
  return String(text ?? "")
    // bands printed as "(Adult 0.35 - 4.50)(New Born 0.40 - 17.6)" or
    // separated by ";" ("Negative < 10 ; Equivocal 10 - 20")
    .split(/\n+|;|\)\s*\(/)
    .map(unwrap)
    .flatMap((line) =>
      /^[a-z]/i.test(line)
        ? // label first: a new band starts at a word after a number,
          // when a number follows it ("Negative < 10 Equivocal 10 - 20")
          line.split(/(?<=\d),?\s+(?=[a-z][a-z .:]*\s*(?:[<>≤≥]=?|>\/=)?\s*\d)/i)
        : // number first: a new band starts at "< 200", ">/= 60" or
          // "200-239" after a word ("< 200 desirable 200-239 borderline")
          line.split(/(?<=[a-z)])\s+(?=(?:[<>≤≥]=?|>\/=)\s*\d|\d+(?:\.\d+)?\s*-\s*\d)/i)
    )
    .map(unwrap)
    .filter(Boolean);
}

// One band split into its label and its numbers, for a two-column list:
// "Negative < 10" -> ["Negative", "< 10"]; "< 200 desirable" -> ["desirable", "< 200"]
export function bandParts(line) {
  let m = line.match(/^([a-z][a-z .\/-]*?)\s*:?\s*((?:[<>≤≥]=?|>\/=)?\s*-?\d.*)$/i);
  if (m) return [m[1], m[2]];
  m = line.match(/^((?:[<>≤≥]=?|>\/=)?\s*-?\d[\d.\s-]*?)\s+([a-z(].*)$/i);
  if (m) return [m[2], m[1]];
  return [null, line];
}
export function rangeLabel(text) {
  const lines = rangeLines(text);
  if (lines.length === 0) return null;
  return lines.length > 1 ? "Range" : `Range ${lines[0]}`;
}

// A printed flag that marks a value as outside the lab's own range. Labs
// print words too ("High", "Low", "Abnormal"); a printed "Normal" is not a
// mark (show-not-judge: only the report's own flag or range counts).
export function outFlag(flag) {
  return /^(H|L|\*|HH|LL|high|low|abnormal)$/i.test(String(flag ?? "").trim());
}

// Out of range only by the report's own printed flag or range — never our
// idea of normal (show-not-judge). One rule for every screen.
export function isOutOfRange(r) {
  if (outFlag(r.flag)) return true;
  if (r.number == null) return false;
  if (r.range_low != null && r.number < r.range_low) return true;
  if (r.range_high != null && r.number > r.range_high) return true;
  return false;
}

// Ten times bigger or smaller than this test's usual result (the median of
// 2+ others in the same unit): usually a decimal point or unit read wrong
export const SIZE_REASON =
  "Very different in size from this test's other results. Check the decimal point and unit against the paper.";
export function farFromPast(number, prev) {
  if (number == null || number === 0 || prev.length < 2) return false;
  const sorted = [...prev].sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)];
  const ratio = Math.abs(number / mid);
  return mid !== 0 && (ratio >= 8 || ratio <= 1 / 8);
}
