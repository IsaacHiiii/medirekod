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



// Display helper: the printed number, with a glued unit removed ("67.2Kg" →
// "67.2"). The unit is shown separately, once. The stored value stays
// exactly as printed (show-not-judge); this is display only.
export function displayValue(reading) {
  const v = String(reading.value_as_printed ?? "").trim();
  const glued = /(\d)\s*(kg|g|cm|mm|m|mg|dl|ml|L|%|mmHg|IU|U\/L)\b/i.exec(v);
  if (glued && reading.number != null) {
    // Only strip when the number matches what was parsed
    const bare = v.slice(0, glued.index + 1).trim();
    if (Number(bare) === reading.number) return bare;
  }
  return v;
}

// The unit to display once, cleanly ("Kg", "cms", or the normalised one)
export function displayUnit(reading, unit) {
  return reading.unit_as_printed?.trim() || unit || "";
}
