import { listReports, loadReport } from "./store";
import { majorityUnit, normaliseUnit } from "./units.js";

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
    const { key, name } = testIdentity(r);
    if (!tests.has(key)) {
      tests.set(key, { names: new Map(), areas: new Map(), name_as_printed: r.name_as_printed, readings: [] });
    }
    const t = tests.get(key);
    t.names.set(name, (t.names.get(name) || 0) + 1);
    const area = tidyArea(r, name);
    t.areas.set(area, (t.areas.get(area) || 0) + 1);
    t.readings.push(r);
  }
  // Each merged test shows its most used spelling and body area
  const most = (m) => [...m].sort((a, b) => b[1] - a[1])[0][0];
  return [...tests.values()].map(({ names, areas, ...t }) => ({
    ...t,
    readings: onceInOneUnit(t.readings),
    standard_name: most(names),
    body_area: most(areas),
  }));
}

// A lab may print one test in two units (cholesterol 5.3 mmol/L and
// 204 mg/dL). It is one result, so keep the one in the unit this test's graph
// uses (READING.md: the same test twice in one report counts once).
function onceInOneUnit(readings) {
  const unit = majorityUnit(readings);
  return readings.filter(
    (r) =>
      r.number == null ||
      normaliseUnit(r) === unit ||
      !readings.some(
        (s) => s !== r && s.reportId === r.reportId && s.number != null && normaliseUnit(s) === unit
      )
  );
}

// The same test is spelled differently across labs and years ("HBs
// Antigen", "HBsAg", "Hepatitis B surface antigen"). Only names checked to
// be the same test against the printed reports are merged; look-alikes that
// differ (Anti-HAV IgG vs Total, Color Blindness vs Colour vision) stay apart.
const SAME_TEST = {
  "colour vision": "Colour vision",
  "color vision": "Colour vision",
  "hbs antigen": "Hepatitis B surface antigen",
  hbsag: "Hepatitis B surface antigen",
  "hepatitis b s antigen": "Hepatitis B surface antigen",
  "hepatitis b surface antigen": "Hepatitis B surface antigen",
  "hbs antibody": "Hepatitis B surface antibody",
  "anti hbs": "Hepatitis B surface antibody",
  "hepatitis b s antibody": "Hepatitis B surface antibody",
  "hepatitis b surface antibody": "Hepatitis B surface antibody",
  "anti hav total": "Anti-HAV, Total",
  "bilirubin total": "Bilirubin",
  "a g ratio": "Albumin/globulin ratio",
  "mean cell hb conc": "MCHC",
  "mean cell haemoglobin concentration": "MCHC",
  "carcino embryonic ag": "CEA",
  // same white cell percentages, printed singular on the 2010 report
  neutrophil: "Neutrophils",
  lymphocyte: "Lymphocytes",
  monocyte: "Monocytes",
  basophil: "Basophils",
  eosinophil: "Eosinophils",
  "near vision without glasses": "Near vision",
  "near vision": "Near vision",
  "10 year risk": "10-year risk",
  "your 10 year risk is": "10-year risk",
};
// Saved names too general to group on: use the printed name instead
const TOO_GENERAL = new Set(["hepatitis a", "hepatitis b"]);

// Urine items print with the same names as blood tests (Bilirubin, WBC,
// Glucose), so they are grouped by their printed name under "Urine …" and
// never land on a blood test's graph. Lab abbreviations spelled out.
const URINE_WORDS = {
  "s g": "specific gravity",
  "sp gr": "specific gravity",
  "sp gravity": "specific gravity",
  leuk: "leucocytes",
  leukocyte: "leucocytes",
  leukocytes: "leucocytes",
  ketone: "ketones",
  bilirub: "bilirubin",
  urobil: "urobilinogen",
  erythrocytes: "red blood cells",
  rbc: "red blood cells",
  wbc: "white blood cells",
  epithelials: "epithelial cells",
  color: "colour",
  "crystals casts": "crystals and casts",
};
const isUrine = (r) =>
  /urin/i.test(`${r.body_area} ${r.section_as_printed} ${r.standard_name} ${r.name_as_printed}`) &&
  !/stool|faecal|fecal|occult|ova/i.test(`${r.standard_name} ${r.name_as_printed}`);

const simplify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function testIdentity(r) {
  if (isUrine(r)) {
    let base = simplify(r.name_as_printed).replace(/^(urinalysis|urine)\s+/, "");
    base = URINE_WORDS[base] || base;
    return { key: `urine ${base}`, name: `Urine ${base === "ph" ? "pH" : base}` };
  }
  let s = simplify(r.standard_name);
  let name = r.standard_name;
  if (!s || TOO_GENERAL.has(s)) {
    s = simplify(r.name_as_printed);
    name = r.name_as_printed;
  }
  if (SAME_TEST[s]) return { key: simplify(SAME_TEST[s]), name: SAME_TEST[s] };
  return { key: s, name };
}

// One fixed heading per kind of test on My tests: eye checks and the
// doctor's findings get their own headings instead of sitting under Body
// measurements or an area the reading made up ("Eyes", "General examination").
const EYE_TEST = /vision|visual|blind|tonometry|conjunctiva|cornea|iris|lens|fundus/i;
const DOCTOR_FINDING = /sounds|general appearance|^liver$|^spleen$|^kidneys$|nervous|pallor/i;
function tidyArea(r, name) {
  if (EYE_TEST.test(name) || /eye/i.test(r.section_as_printed || "")) return "Eyes";
  if (DOCTOR_FINDING.test(name)) return "Doctor's examination";
  if (/^urine /i.test(name)) return "Urine and stool";
  const area = r.body_area;
  if (!area) return "Other";
  if (/^urin/i.test(area)) return "Urine and stool";
  return area.charAt(0).toUpperCase() + area.slice(1);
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
