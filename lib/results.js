import { listReports, loadReport } from "./store";
import { majorityUnit, normaliseUnit, plotNumber } from "./units.js";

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
    readings: oncePerReport(t.readings, most(names)),
    standard_name: most(names),
    body_area: most(areas),
  }));
}

// One result per test per report. A lab may print one test in two units
// (cholesterol 5.3 mmol/L and 204 mg/dL), or a comment may sit on the
// test's line ("Decreased 7 kg over 1 year"): keep the number in the graph's
// unit, else one that converts, else any number, else the words.
function oncePerReport(readings, name) {
  const unit = majorityUnit(readings);
  const plotted = readings.map((r) => ({ ...r, test_name: name }));
  // No unit printed and 5× off this test's usual size (1.68 among 168 cm):
  // listed, but kept off the graph rather than guessed
  const sized = plotted.filter((r) => r.number != null && normaliseUnit(r) === unit).map((r) => Math.abs(r.number)).sort((a, b) => a - b);
  const mid = sized[Math.floor(sized.length / 2)];
  for (const r of plotted) {
    if (r.number != null && normaliseUnit(r) == null && mid && (Math.abs(r.number) > mid * 5 || Math.abs(r.number) < mid / 5)) r.off_scale = true;
  }
  const rank = (r) =>
    r.number == null ? 3 : normaliseUnit(r) === unit ? 0 : plotNumber(r, unit) != null ? 1 : 2;
  const best = new Map();
  for (const r of plotted) {
    const b = best.get(r.reportId);
    if (!b || rank(r) < rank(b)) best.set(r.reportId, r);
  }
  return plotted.filter((r) => best.get(r.reportId) === r);
}

// The same test is spelled differently across labs and years ("HBs
// Antigen", "HBsAg", "Hepatitis B surface antigen"). Only names checked to
// be the same test against the printed reports are merged; look-alikes that
// differ (Anti-HAV IgG vs Total, Color Blindness vs Colour vision) stay apart.
const SAME_TEST = {
  // the same test printed differently by different labs or years
  // One glucose graph: each result keeps how the sample was taken, shown by
  // sampleLabel. shortcut: one glucose per report (oncePerReport); a report
  // with both fasting and random glucose shows one, split them if that occurs
  "fasting glucose": "Glucose",
  "random glucose": "Glucose",
  "non fasting glucose": "Glucose",
  "alkaline phosphatase": "ALP",
  "alpha fetoprotein": "AFP",
  "alpha foetoprotein": "AFP",
  "atypical lymphocyte": "Atypical lymphocytes",
  "calcium corrected": "Corrected calcium",
  "corrected calcium": "Corrected calcium",
  "color blindness": "Colour vision",
  "estimated gfr ckd epi creatinine equation 2021": "eGFR",
  "free t4 thyroxine": "Free T4",
  "gamma gt": "GGT",
  "h pylori igg": "H. pylori IgG",
  "h pylori igg qualitative": "H. pylori IgG",
  "helicobacter pylori igg": "H. pylori IgG",
  "h pylori igg quantitative": "H. pylori IgG titre",
  "h pylori titre": "H. pylori IgG titre",
  "high sensitive c reactive protein": "hs-CRP",
  "hs c reactive protein": "hs-CRP",
  hiv: "HIV screen",
  "hiv 1 2 ab ag p24 screen": "HIV screen",
  "hiv antigen antibody": "HIV screen",
  "hiv i ii ag ab": "HIV screen",
  "magnesium serum": "Magnesium",
  "non hdl": "Non-HDL cholesterol",
  "phosphate inorganic": "Phosphate",
  phosphorus: "Phosphate",
  "syphilis vdrl rpr": "VDRL",
  "hepatitis a virus total ab": "Anti-HAV, Total",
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
  "far vision": "Visual acuity",
  // treadmill test score, printed "Max. METS" or "Work level"
  "max mets": "Exercise capacity (METS)",
  "work level": "Exercise capacity (METS)",
  "exercise capacity mets": "Exercise capacity (METS)",
  // the same "Immunological Fecal Occult Blood" line, named two ways
  "faecal occult blood": "Stool occult blood",
  // printed under "Estimation of 10-year risk for developing coronary heart disease"
  "10 year risk": "10-year heart disease risk",
  "your 10 year risk is": "10-year heart disease risk",
  "10 year heart disease risk": "10-year heart disease risk",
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
  epith: "epithelial cells",
  "erythrocytes rbc": "red blood cells",
  "pus cells": "white blood cells",
  "pus cells wbc": "white blood cells",
  "appearance color": "appearance",
  crystal: "crystals",
  "alb crea ratio": "albumin creatinine ratio",
  "microalb creat ratio": "albumin creatinine ratio",
  color: "colour",
  "crystals casts": "crystals and casts",
};
const isUrine = (r) =>
  /urin/i.test(`${r.body_area} ${r.section_as_printed} ${r.standard_name} ${r.name_as_printed}`) &&
  !/stool|faecal|fecal|occult|ova/i.test(`${r.standard_name} ${r.name_as_printed}`);

const simplify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// "fasting" / "random" when the report said how the sample was taken
export function sampleLabel(r) {
  const m = String(r.standard_name || "").match(/^(fasting|random|non-fasting) glucose$/i);
  return m ? m[1].toLowerCase() : null;
}

export function testIdentity(r) {
  if (isUrine(r)) {
    // Section words some labs print before the test ("URINE FEME MICROSCOPIC
    // WBC") aren't part of its name
    let base = simplify(r.name_as_printed).replace(/^((urinalysis|urine|feme|full examination|microscopic|microscopy|macroscopic|chemical|physical)\s+)+/, "");
    base = URINE_WORDS[base] || base;
    return { key: `urine ${base}`, name: `Urine ${base === "ph" ? "pH" : base}` };
  }
  let s = simplify(r.standard_name);
  let name = r.standard_name;
  if (!s || TOO_GENERAL.has(s)) {
    s = simplify(r.name_as_printed);
    name = r.name_as_printed;
  }
  // A heart risk name on a line that prints no risk (treadmill "Max. METS")
  // is a misreading: use the printed name
  if (/heart disease risk/.test(s) && !/risk/i.test(r.name_as_printed || "")) {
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
  if (/heart disease risk/i.test(name)) return "Heart";
  if (/^urine /i.test(name)) return "Urine and stool";
  const area = r.body_area;
  if (!area) return "Other";
  if (/^urin/i.test(area)) return "Urine and stool";
  return area.charAt(0).toUpperCase() + area.slice(1);
}

// Headings on My tests and Show doctor, in this order (PRD body areas)
export const AREA_ORDER = [
  "Body measurements",
  "Sugar",
  "Cholesterol",
  "Heart",
  "Liver",
  "Kidney",
  "Bone",
  "Blood count",
  "Thyroid",
  "Tumour markers",
  "Urine and stool",
  "Infection screening",
  "Eyes",
  "Doctor's examination",
];

// Malaysia's national screening checks come first in My tests (PRD)
export const PRIORITY_TESTS = [
  "BP systolic",
  "BP diastolic",
  "Glucose",
  "HbA1c",
  "Total cholesterol",
  "Weight",
  "BMI",
];

// The common tests most reports print: always in the main list of My tests.
// Anything else shows there once it has results from 2 or more reports;
// until then it sits under "Other tests and findings".
export const COMMON_TESTS = [
  "Height", "Weight", "BMI", "Waist", "BP systolic", "BP diastolic", "Pulse",
  "Glucose", "HbA1c",
  "Total cholesterol", "HDL", "LDL", "Triglycerides", "Total/HDL ratio",
  "Bilirubin", "ALP", "AST", "ALT", "GGT", "Total protein", "Albumin", "Globulin",
  "Urea", "Creatinine", "eGFR", "Sodium", "Potassium", "Chloride", "Uric acid",
  "White blood cells", "Red blood cells", "Haemoglobin", "Haematocrit", "MCV", "MCH", "MCHC",
  "Platelets", "Neutrophils", "Lymphocytes", "ESR", "TSH", "Free T4",
];
export const isMainTest = (t) => COMMON_TESTS.includes(t.standard_name) || t.readings.length >= 2;


export { normaliseUnit, plotNumber, majorityUnit, isOutOfRange } from "./units.js";
