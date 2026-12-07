// Unit normalisation for graphs: exact conversions only (PRD: never mix
// units, convert only when exact). Each reading keeps its printed value for
// display; `plot_number` is the comparable number for the graph line.
const UNIT_ALIASES = {
  "": null,
  M: "m",
  m: "m",
  cms: "cm",
  CM: "cm",
  Cm: "cm",
  cm: "cm",
  Kgs: "kg",
  kgs: "kg",
  KG: "kg",
  Kg: "kg",
  kg: "kg",
  KGs: "kg",
  "mg/dl": "mg/dL",
  "mg/DL": "mg/dL",
  "MG/DL": "mg/dL",
  "g/dl": "g/dL",
  "G/DL": "g/dL",
  "mmol/l": "mmol/L",
  "mmol/L": "mmol/L",
  "MMOL/L": "mmol/L",
  "MMOL/l": "mmol/L",
  "mmol": "mmol/L",
  "uIU/ml": "U/L",
  "uIU/mL": "U/L",
  "mIU/ml": "U/L",
  "mIU/mL": "U/L",
  "IU/L": "U/L",
  "U/L": "U/L",
  "U/l": "U/L",
};

// Exact conversions between equivalent unit forms
const EXACT_CONVERSIONS = [
  { test: ["Height"], from: "cm", to: "m", factor: 0.01 },
  { test: ["Height"], from: "m", to: "cm", factor: 100 },
  { test: ["Fasting glucose"], from: "mg/dL", to: "mmol/L", factor: 0.0555 },
  { test: ["Fasting glucose"], from: "mmol/L", to: "mg/dL", factor: 18.016 },
  // Cholesterol family: mg/dL ↔ mmol/L, each with its own exact factor
  { test: ["Total cholesterol", "LDL", "HDL"], from: "mg/dL", to: "mmol/L", factor: 0.02586 },
  { test: ["Total cholesterol", "LDL", "HDL"], from: "mmol/L", to: "mg/dL", factor: 38.67 },
  { test: ["Triglycerides"], from: "mg/dL", to: "mmol/L", factor: 0.01129 },
  { test: ["Triglycerides"], from: "mmol/L", to: "mg/dL", factor: 88.57 },
  // Creatinine: mg/dL ↔ µmol/L
  { test: ["Creatinine"], from: "mg/dL", to: "µmol/L", factor: 88.4 },
  { test: ["Creatinine"], from: "µmol/L", to: "mg/dL", factor: 0.01131 },
  // Urea/BUN: mg/dL ↔ mmol/L
  { test: ["Urea"], from: "mg/dL", to: "mmol/L", factor: 0.357 },
  { test: ["Urea"], from: "mmol/L", to: "mg/dL", factor: 2.801 },
];

export function normaliseUnit(reading) {
  const unit = UNIT_ALIASES[reading.unit_as_printed || ""] ?? reading.unit_as_printed;
  return unit;
}

// The number to plot for one reading, in the test's majority unit. Readings
// in a different unit get an exact conversion when one exists; otherwise
// they're excluded from the graph line (never mixed).
export function plotNumber(reading, majorityUnit) {
  if (reading.number == null) return null;
  const unit = normaliseUnit(reading);
  if (unit === majorityUnit || unit == null) return reading.number;
  const conv = EXACT_CONVERSIONS.find(
    (c) =>
      c.test.includes(reading.standard_name) &&
      ((c.from === unit && c.to === majorityUnit) ||
        (c.to === unit && c.from === majorityUnit))
  );
  if (!conv) return null;
  const factor =
    conv.from === unit ? conv.factor : 1 / conv.factor;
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
  const s = String(text ?? "").trim();
  if (/[a-z]/.test(s) || !/\s/.test(s)) return s.charAt(0).toUpperCase() + s.slice(1);
  return s.toLowerCase().replace(/(^|[\s(&/-])(\w)/g, (m, a, b) => a + b.toUpperCase());
}

// Display only: a printed test name, with a stray dash left by the lab's
// layout removed ("CRYSTALS - & CASTS" → "Crystals & Casts"). Capitals are
// softened only in words of 5+ letters, so HIV, VDRL and AG/AB stay as printed.
export function tidyName(text) {
  const s = String(text ?? "").replace(/\s+-\s+(?=[&/,])/g, " ").trim();
  if (/[a-z]/.test(s)) return s;
  return s.replace(/\b([A-Z])([A-Z]{4,})\b/g, (m, a, b) => a + b.toLowerCase());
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
