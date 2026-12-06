import { listReports, loadReport } from "./store";

// All results across all saved reports, one flat list with report info
// attached. Powers My tests and the test pages.
export async function allResults() {
  const out = [];
  for (const id of await listReports()) {
    let r;
    try {
      r = await loadReport(id);
    } catch {
      continue;
    }
    for (const res of r.results || []) {
      out.push({
        ...res,
        reportId: id,
        reportDate: r.report?.date || null,
        reportProvider: r.report?.provider || null,
      });
    }
  }
  out.sort((a, b) => (a.reportDate || "").localeCompare(b.reportDate || ""));
  return out;
}

// One timeline per standard test: every reading over the years, newest last.
// shortcut: one line per standard_name regardless of unit; separate units
// only split when the same test actually appears in both.
export function groupByTest(results) {
  const tests = new Map();
  for (const r of results) {
    const key = r.standard_name || r.name_as_printed;
    if (!tests.has(key)) {
      tests.set(key, {
        standard_name: key,
        body_area: r.body_area || "Other",
        name_as_printed: r.name_as_printed,
        readings: [],
      });
    }
    tests.get(key).readings.push(r);
  }
  return [...tests.values()];
}

// Malaysia's national screening checks come first in My tests (PRD)
export const PRIORITY_TESTS = [
  "BP systolic",
  "BP diastolic",
  "Fasting glucose",
  "Total cholesterol",
  "Weight",
  "BMI",
];

// Out of range only by the report's own printed flag or range — never our
// idea of normal (show-not-judge).
export function isOutOfRange(reading) {
  if (reading.flag) return true;
  if (reading.number == null) return false;
  if (reading.range_low != null && reading.number < reading.range_low) return true;
  if (reading.range_high != null && reading.number > reading.range_high) return true;
  return false;
}

export { normaliseUnit, plotNumber, majorityUnit } from "./units.js";
