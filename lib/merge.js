import { typedNumber, outFlag } from "./units.js";

// The report-reading prompt from READING.md, sent as the system message.

export const PROMPT = `You read one page of a medical report and copy what is printed into JSON. You never interpret, diagnose or advise.

Most lab pages are tables. Before reading any value, find the column headings (for example TEST NAME, RESULT, UNIT, REFERENCE RANGE, FLAG) and where each column sits across the page. Then read row by row: a row's value is whatever is printed in the RESULT column on that row, whether a number or words such as "NONREACTIVE" or "NEG"; its unit comes from the UNIT column and its range from the REFERENCE RANGE column of the same row. A column of Chinese (or Malay) names between the test name and the result is part of the name, never the result. Headings can be printed only once at the top of the page: the columns keep the same positions all the way down. Each row's cells sit on one straight line across the page: take the value, unit, range and flag only from that line, never from the line above or below, and a flag such as "H" belongs to the value right beside it. If the RESULT cell looks empty, look again along the same line just right of the Chinese name before giving null. Lines printed under a result such as "COMMENT: ...", "NOTE: ...", "By CMIA method." or advice such as "SUGGEST REPEAT TEST IF SYMPTOMS PERSIST" belong to no column: they are not the value and not a new row, so leave them out. Read every row down to the end of the table, including rows under later headings (such as SEROLOGY) and rows whose result is words (such as "NONREACTIVE" or "NEGATIVE"). If the photo is turned sideways or upside down, turn it the right way in your mind first: the headings are still the top of the table and the rows still run across it.

Rules:
1. Copy every value, unit, reference range and flag exactly as printed, including symbols such as "<", "<=" or "*".
2. Never guess. If a value, unit or range is hard to read, still give your best reading but set "confident": false.
3. Flags: copy "H", "L" or "*" as printed. If nothing is printed, flag is null. Never decide yourself whether a value is high or low.
4. Ranges: copy the full text into "range_as_printed". Fill "range_low" and "range_high" only when it is a plain range like "140-200", "< 41" (low null, high 41) or "> 60" (low 60, high null: "more than" is a lower limit). For graded ranges ("< 200 desirable, 200-239 borderline high") leave both null.
5. Text results ("Negative", "Non-Reactive", "neg") go in "value_as_printed" with "number": null. A test name printed with its result space left blank was not done: leave it out of "results". Results come only from the lines where this visit's result is printed (lab tables, examination findings, measurement lists). The doctor's comments, summaries, explanations, reference tables and tables comparing several dates ("The trend of your results over the years") are not results: leave them out of "results". A remark printed beside a finding is part of its value: "Abnormal" with "bulky" beside it is "Abnormal, bulky".
6. Blood pressure printed as "121/72" becomes two results: "BP systolic" 121 and "BP diastolic" 72, both with value_as_printed "121/72".
7. Read height, weight, BMI, body fat, waist, blood pressure and pulse as results too.
8. Ignore generic reference tables (BP categories, BMI cut-offs, risk-score sheets), doctor's explanation paragraphs and recommendations, and handwritten notes, ticks and highlighter marks. A printed form whose result spaces were filled in by hand is the exception: the handwritten values are the results.
9. Dates: first identify the country of the provider (from its name, address or phone on the page), then read the date the way THAT country writes it. Singapore and Malaysia write day before month: "05/09/2011" is 5 September 2011. Thailand and the UK also write day before month. The US and the Philippines write month before day: "09/05/2011" from a US lab is September 5. A written-out month ("October 26, 2010", "05-SEPTEMBER-2011") is never ambiguous: copy it as printed. A number larger than 12 must be the day ("13/05/2015" is 13 May anywhere). Give "date" as YYYY-MM-DD and also copy "date_as_printed". If you still cannot tell, prefer day before month and note it in "date_as_printed" unchanged. When a page prints several dates (collected, received, printed or reported), "date" is the date the sample was collected or the screening took place.
10. If labels are in English and Chinese, use the English name. Chinese characters printed next to an English label are part of the label, never the value: the value is in the result column. "value_as_printed" never contains Chinese characters: for "CA 15.3 癌抗原15.3 17.1 U/ML" the value is "17.1", and for "RBC 紅血球 NIL" it is "NIL".
11. If the page is an imaging, ECG or other test report, a cytology or histology report (Pap smear, biopsy), or a letter or discharge summary, copy its impression, conclusion, interpretation or diagnosis lines word for word into "key_lines". Never summarise or reword them. Findings written as sentences ("Moderate leucocytes response.", "Negative for intraepithelial lesion or malignancy") are lines, not results: leave them out of "results". A result printed as "Refer attachment" or "See attached report" is on another page: leave it out.
12. "standard_name" must come from the list below when the test is on it; otherwise use the printed name.
13. "section_as_printed": the section heading the lab prints above the test row, copied exactly (e.g. "HAEMATOLOGY", "LIVER FUNCTION TEST", "URINE EXAMINATION"). null when the page has no section headings — never invent one.
14. The report header often prints the patient's details. Copy them into "patient" exactly as printed, null when not printed — never guess: "patient": { "name": string | null, "age": string | null, "sex": string | null, "blood_type": string | null }. Read blood type only from a result row for blood group, not from narrative text.
15. "unit_as_printed" is only the unit ("%", "mg/dl"). Never put the reference range or brackets in it: "(46.5-75.0 %)" is a range for "range_as_printed", and its unit is "%".
16. Urine and stool items get their own names, never a blood test's name: urine "Bilirubin" is "Urine bilirubin", urine "WBC" is "Urine white blood cells", urine "Glucose" is "Urine glucose". "body_area" is exactly one of the area names in the list below.
17. A row that prints a percentage and a count together, like "Lymphocytes (35.4%) 1.25" with the range "20 - 45" and the unit "%": copy the whole cell into "value_as_printed", and "number" is the percentage (35.4), because the unit and range are for the percentage.
18. Some labs print a result's ranges on the lines under it, one per condition, with the range column of the result row left empty. Example 1: "GLUCOSE 4.6 MMOL/L" then "FASTING: 3.9 - 5.6 NON-FASTING: <8.0", then "GLUCOSE 83 MG/DL" then "FASTING: 70-100 NON-FASTING: <144". Example 2: "BETA-CROSSLAPS 164 PG/ML" then "FEMALE REFERENCE RANGE", "PREMENOPAUSAL <573", "POSTMENOPAUSAL <1008". Those lines belong to the result row just above them: the 83 mg/dL row's "range_as_printed" is "FASTING: 70-100 NON-FASTING: <144", and Beta-crosslaps' is "FEMALE REFERENCE RANGE PREMENOPAUSAL <573 POSTMENOPAUSAL <1008". Copy every labelled line, and leave "range_low" and "range_high" null because there is more than one range. Never take a range from a neighbouring row: if a row prints no range of its own, its range is null. A range can also continue on the next page: lines at the top of a page with no test row above them (e.g. "FASTING: 70-100 NON-FASTING: <144" before the first test) belong to the last result of the previous page, so leave them out of this page's results. The labels are not part of the test name, and they don't say how this sample was taken: both rows are "Glucose", never "Fasting glucose", "Random glucose" or "Non-fasting glucose". Keep every labelled line in "range_as_printed" even when you also see a single range.
19. Bone density results (DEXA, ultrasound QUS, REMS): "standard_name" is "Bone density <measure> (<site>)", where the measure is "BMD", "T-score", "Z-score" or "speed of sound" and the site is the bone as printed, in lowercase ("distal radius", "lumbar spine", "femoral neck", "total hip", "trochanter"). The site is often printed once above the results ("Site: DISTAL RADIUS") or in a heading: use it for every result under it. A table with one row per site gives one result per site and measure.

Return only this JSON, nothing else:
{
  "report": {
    "type": "lab test" | "health screening" | "imaging" | "ECG or other test" | "specialist letter" | "discharge summary" | "vaccination" | "other",
    "title": string | null,
    "date": "YYYY-MM-DD" | null,
    "date_as_printed": string | null,
    "provider": string | null,
    "doctor": string | null,
    "page_label": string | null,
    "key_lines": [string],
    "patient": {
      "name": string | null,
      "age": string | null,
      "sex": string | null,
      "blood_type": string | null
    }
  },
  "results": [
    {
      "name_as_printed": string,
      "standard_name": string,
      "body_area": string,
      "value_as_printed": string,
      "number": number | null,
      "symbol": "<" | "<=" | ">" | ">=" | null,
      "unit_as_printed": string | null,
      "range_as_printed": string | null,
      "range_low": number | null,
      "range_high": number | null,
      "flag": "H" | "L" | "*" | null,
      "confident": true | false,
      "section_as_printed": string | null
    }
  ]
}

Standard names by body area:
- Body measurements: Height, Weight, BMI, Body fat, Waist, BP systolic, BP diastolic, Pulse, Respiratory rate
- Sugar: Fasting glucose, Random glucose, Glucose (only when the report does not say fasting or random), HbA1c
- Cholesterol: Total cholesterol, HDL, LDL, Triglycerides, Total/HDL ratio
- Liver: Bilirubin, Direct bilirubin, ALP, AST, ALT, GGT, Total protein, Albumin, Globulin, Albumin/globulin ratio
- Kidney: Urea, Creatinine, eGFR, Sodium, Potassium, Chloride, Bicarbonate, Uric acid, Magnesium, Urine microalbumin, Urine albumin/creatinine ratio
- Bone: Calcium, Corrected calcium, Phosphate, Bone density BMD (site), Bone density T-score (site), Bone density Z-score (site), Bone density speed of sound (site)
- Blood count: White blood cells, Neutrophils, Lymphocytes, Monocytes, Eosinophils, Basophils, Red blood cells, Haemoglobin, Haematocrit, MCV, MCH, MCHC, RDW, Platelets, ESR, Peripheral blood film
- Thyroid: TSH, Free T4, Free T3
- Blood iron and vitamins: Iron, Ferritin, Transferrin saturation, Vitamin B12, Folate, Vitamin D
- Inflammation: CRP, hs-CRP
- Tumour markers: CEA, AFP, PSA, CA 19-9, CA 125, CA 15-3
- Urine and stool: Urine colour, Urine appearance, Urine specific gravity, Urine pH, Urine protein, Urine glucose, Urine ketones, Urine bilirubin, Urine blood, Urine urobilinogen, Urine nitrite, Urine leucocytes, Urine red blood cells, Urine white blood cells, Urine epithelial cells, Urine casts, Urine crystals, Stool occult blood, Faecal occult blood
- Infection screening: VDRL, Hepatitis B surface antigen, Hepatitis B surface antibody, Anti-HAV, Total, Anti-HAV IgG, HIV, Rheumatoid factor
- Eyes: Visual acuity, Near vision, Colour vision, and other eye examination items by their printed name
- Doctor's examination: Heart sounds, Breath sounds, General appearance, Liver, Spleen, Kidneys, Pallor, and other examination findings by their printed name
- Heart: 10-year heart disease risk (a printed estimate of the risk of coronary heart disease, value as printed, e.g. "1 %")
- Exercise stress test: "Exercise capacity (METS)" and "Exercise test resting heart rate", never the 10-year heart disease risk or Pulse
Name matches: "Fasting Blood Sugar" and "Fasting Blood Glucose" → Fasting glucose; "SGPT (ALT)", "ALT / SGPT" → ALT; "SGOT" → AST; "WBC", "White Blood Cell" → White blood cells (in a blood count, not a urine test); "Bilirubin, Total", "Total Bilirubin" → Bilirubin; "Mean Cell Hb Conc" → MCHC; "Polymorphs", "Neutrophil" → Neutrophils; "A/G Ratio", "Alb/ Glo Ratio" → Albumin/globulin ratio; "Carcino-embryonic Ag" → CEA; "HBsAg", "HBs Antigen" → Hepatitis B surface antigen; "Anti HBs", "HBs Antibody" → Hepatitis B surface antibody; "S.G.", "Sp.gr." → Urine specific gravity; "Respiratory Rate", "Resp rate", "RR" (only when near pulse/BP/height/weight rows) → Respiratory rate — never merge it into Pulse: pulse is heart beats, respiratory rate is breaths. Malaysian labs (Pathlab, Gribbles, BP, government hospitals) print these: panel headings such as FBC/FBP (full blood count), RP/RFT/BUSE (renal profile), LFT (liver), Lipid profile/FLP, TFT (thyroid), UFEME/FEME (urine full examination) and "Diabetes screen" are section headings, never test names. "FBS", "FBG", "Gula darah puasa" → Fasting glucose; "RBS", "RBG", "Gula darah rawak" → Random glucose; "TC", "Kolesterol" → Total cholesterol; "TG", "Trigliserida" → Triglycerides; "HDL-C" → HDL; "LDL-C", "LDL (calc)" → LDL; "Hb", "HGB", "Hemoglobin" → Haemoglobin; "PCV", "Hct" → Haematocrit; "PLT", "Platelet count" → Platelets; "TWBC", "TWC", "Total white cell count" → White blood cells; "Na", "Natrium" → Sodium; "K", "Kalium" → Potassium; "Cl" → Chloride; "HCO3", "Bicarb", "Total CO2" → Bicarbonate; "Creat", "Cr", "Kreatinin" → Creatinine; "UA", "Urate", "Asid urik" → Uric acid; "PO4", "Phos" → Phosphate; "Ca" → Calcium; "Alk phos", "ALKP" → ALP; "γGT", "Gamma GT" → GGT; "T.Bil", "TBil" → Bilirubin; "D.Bil" → Direct bilirubin; "TP" → Total protein; "Alb" → Albumin; "Glob" → Globulin; "FT4" → Free T4; "FT3" → Free T3; "Air kencing" means urine and "najis" means stool; "Tekanan darah" → BP systolic and BP diastolic; "Berat" → Weight; "Tinggi" → Height; "Nadi" → Pulse; "Lilitan pinggang" → Waist. Urine microscopy rows printed as "URINE FEME MICROSCOPIC WBC", "Pus cells", "RBC", "EPITH" in a urine section are Urine white blood cells, Urine red blood cells and Urine epithelial cells.`;

// Splits a pile of uploaded pages into separate reports: a page with BOTH a
// new printed date AND a different provider starts a new report; a new date
// from the same provider continues the same report (panels of one check-up
// often print their own dates); pages with no printed date belong to the
// report before them (continuation pages usually print no date).
export function splitPageIndexes(pageJsons) {
  const groups = [];
  let current = null;
  pageJsons.forEach((pj, i) => {
    const d = pj?.report?.date ?? null;
    const p = (pj?.report?.provider ?? "").trim();
    if (!current) {
      current = { date: d, provider: p, idx: [i] };
      groups.push(current);
    } else if (
      d === null ||
      current.date === null ||
      sameVisit(d, current.date, p, current.provider)
    ) {
      if (current.date === null && d !== null) current.date = d;
      if (current.provider === "" && p !== "") current.provider = p;
      current.idx.push(i);
    } else {
      current = { date: d, provider: p, idx: [i] };
      groups.push(current);
    }
  });
  return groups.map((g) => g.idx);
}

// Same report when the provider matches (or either page prints none) and the
// dates are close — panels of one check-up print their own dates days apart.
// A different provider on the same date is a different report (e.g. the
// clinic's medical report vs the lab's results in one visit).
export function sameVisit(d, currentD, p, currentP) {
  const providerOk = p === "" || currentP === "" || p === currentP;
  if (!providerOk) return false;
  if (d === currentD) return true;
  const diff = Math.abs(Date.parse(d) - Date.parse(currentD)) / 86400000;
  return diff <= 30; // panels within a month belong to one visit
}

// Merging pages in code (READING.md). pageJsons[i] is the model's JSON for
// page i+1, pages[i] is the page image data URL.
// A test printed but not done: a blank result the reading was sure of, or
// one the person checked against the paper ("The paper shows no value")
export const isBlank = (r) =>
  (r.confident !== false && !String(r.value_as_printed ?? "").trim()) ||
  // "- Refer attachment -", "See attached report": the result is elsewhere
  (!r.corrected_by_person && /^\W*(refer|see)\b.*\b(attach|separate|enclosed)/i.test(String(r.value_as_printed ?? ""))) ||
  (r.verified_by_person && /^not done$/i.test(String(r.value_as_printed ?? "").trim())) ||
  // A panel heading ("URINE FEME 尿分析") read as a row: no result of its own
  (!r.corrected_by_person && /^(urine )?(feme|urinalysis)$|^micro(scopic)?$|^macroscopic$/i.test(String(r.name_as_printed ?? "").trim()) && !/[a-z0-9]/i.test(String(r.value_as_printed ?? "")));

// A row as the reading should have given it: a range printed in the unit
// column ("(46.5-75.0 %)") moved to the range, and a plain printed number
// (">60") given its number so it graphs
const WRONG_RANGE = {
  far: "The range read for this result looks like another test's, so it isn't shown. Check the range on the paper.",
  borrowed: "The range read for this result is the same as the test above it, so it isn't shown. Check the range on the paper.",
};
const OLD_WRONG_RANGE = {
  "This range may belong to another test. Check it on the paper.": WRONG_RANGE.far,
  "This range is the same as the test above it. Check it on the paper.": WRONG_RANGE.borrowed,
};

export function tidyRow(x) {
  const r = { ...x };
  // Chinese label text copied into the value (rule 10): drop each word with
  // Chinese characters. Nothing left means the result itself wasn't read.
  // Applies to confirmed rows too (a confirmed label is still not a value);
  // never to a value the person typed.
  const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
  if (!r.corrected_by_person && !r.added_by_person && CJK.test(String(r.value_as_printed ?? ""))) {
    const label = String(r.value_as_printed);
    let clean = label.split(/\s+/).filter((w) => !CJK.test(w)).join(" ");
    // Label in the value box but the number read right ("B型肝炎抗体", 11):
    // the number is the result, unless it's the label's own ("癌抗原15.3")
    if (!clean && r.number != null && !label.includes(String(r.number))) clean = String(r.number);
    r.value_as_printed = clean || null;
    // keep the number only if it's in what's left (not the label's "15.3")
    if (r.number != null && !clean.includes(String(r.number))) r.number = null;
    if (!clean) {
      r.confident = false;
      r.verified_by_person = false;
      r.check_reason = "The result wasn't read. Type it in from the paper.";
    }
  }
  if (!r.corrected_by_person && !r.added_by_person && r.value_as_printed != null) {
    const v = String(r.value_as_printed).replace(/\s*\b(COMMENT|NOTE)\s*:.*$/is, "").replace(/\s*\bBy\s+[A-Z][\w-]*\s+method\.?/gi, "").trim();
    if (v && v !== r.value_as_printed) r.value_as_printed = v;
  }
  if (!r.verified_by_person) {
    // Value and unit copied as the same text: "/HPF" twice means the value
    // wasn't read; "NIL" twice means there's no unit
    const same = r.unit_as_printed && String(r.unit_as_printed).trim().toLowerCase() === String(r.value_as_printed ?? "").trim().toLowerCase();
    if (same && /[/%]/.test(r.unit_as_printed)) {
      r.value_as_printed = null;
      r.number = null;
      r.confident = false;
      r.check_reason = "The result wasn't read. Type it in from the paper.";
    } else if (same) {
      r.unit_as_printed = null;
    }
  }
  // The unit copied into the value too ("54 kg" with unit "kg"): show it once
  const u = String(r.unit_as_printed ?? "").trim();
  if (u && !r.corrected_by_person && !r.added_by_person && String(r.value_as_printed ?? "").endsWith(" " + u)) {
    r.value_as_printed = String(r.value_as_printed).slice(0, -u.length).trim();
  }
  const m = String(r.unit_as_printed ?? "").trim().match(/^\(\s*(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)\s*(.*?)\s*\)$/);
  if (m && !r.range_as_printed) {
    r.range_as_printed = `${m[1]}-${m[2]}`;
    r.range_low = Number(m[1]);
    r.range_high = Number(m[2]);
    r.unit_as_printed = m[3] || null;
  }
  // "> 60" is a lower limit and "< 41" an upper one: put the number on the
  // side the printed sign says (the reading sometimes swaps them)
  const lim = String(r.range_as_printed ?? "").trim().match(/^(>=?|≥|<=?|≤)\s*(-?\d+(?:\.\d+)?)\s*\S*$/);
  if (lim) {
    const above = /^[>≥]/.test(lim[1]);
    r.range_low = above ? Number(lim[2]) : null;
    r.range_high = above ? null : Number(lim[2]);
  }
  // Two or more ranges in one ("FASTING: 70-100 NON-FASTING: <144",
  // "PREMENOPAUSAL <573 POSTMENOPAUSAL <1008"): no single range applies, so
  // none is used to colour the value (rules 4 and 18)
  if ((String(r.range_as_printed ?? "").match(/[<>≤≥]=?\s*-?\d|\d\s*-\s*-?\d/g) || []).length >= 2) {
    r.range_low = null;
    r.range_high = null;
  }
  // A flag printed inside the result cell ("*3.53", "6.2 H"): it marks the
  // value, it isn't part of it
  const inCell = String(r.value_as_printed ?? "").match(/^\*\s*(.+)$|^(.+?)\s+(H|L|HH|LL)$/);
  if (inCell && !r.corrected_by_person) {
    r.value_as_printed = inCell[1] ?? inCell[2];
    r.flag ||= inCell[3] ?? "*";
  }
  r.number ??= typedNumber(r.value_as_printed);
  // "Fasting" or "random" only when the printed test name says so: a plain
  // "GLUCOSE" row is Glucose, whatever range labels are printed under it
  if (/^(Fasting|Random|Non-fasting) glucose$/i.test(r.standard_name) && !/fast|random|fbs|fbg|rbs|rbg|puasa|rawak/i.test(r.name_as_printed || "")) {
    r.standard_name = "Glucose";
  }
  // "(35.4%) 1.25" in a "%" row: a lab printing the percentage and the count
  // together. The % row's number is the percentage, not the count after it.
  const pct = String(r.value_as_printed ?? "").match(/\(\s*(-?\d+(?:\.\d+)?)\s*%\s*\)/);
  if (pct && String(r.unit_as_printed ?? "").trim() === "%" && !r.verified_by_person) r.number = Number(pct[1]);
  // "not done" is often the reading's word for a value it missed (2010
  // height 169.0 was read as "not done"): never trusted until checked
  if (/^not (done|tested|performed)$/i.test(String(r.value_as_printed ?? "").trim()) && !r.verified_by_person && r.confident !== false) {
    r.confident = false;
    r.check_reason = "Read as \"not done\". If the paper prints a value, type it in.";
  }
  // Far outside its range (5 times or more) with no flag from the lab: the
  // range almost certainly belongs to another row (88 mg/dL given "<8.0"
  // from the mmol/L row). Don't colour it; ask the person instead.
  const far =
    r.number != null &&
    ((r.range_high > 0 && r.number >= 5 * r.range_high) || (r.range_low > 0 && r.number * 5 <= r.range_low));
  // A range read from another line or test is not shown at all, so nobody
  // reads the result against it (also on rows saved with the old warning)
  if (OLD_WRONG_RANGE[r.check_reason]) r.check_reason = OLD_WRONG_RANGE[r.check_reason];
  if (Object.values(WRONG_RANGE).includes(r.check_reason)) r.range_as_printed = null;
  if (far && !outFlag(r.flag)) {
    r.range_low = null;
    r.range_high = null;
    r.range_as_printed = null;
    if (!r.verified_by_person) {
      r.confident = false;
      r.check_reason = WRONG_RANGE.far;
    }
  }
  return r;
}

// Same test twice in one report, only one copy with a printed range: the
// other came from a summary, comment or trend table, not the lab line
// A range copied from a row above: the same printed range as a different
// test earlier on the same page, in a different unit (TSH 0.55-4.78 mIU/L,
// then Beta-crosslaps "0.55-4.78" pg/mL). Not used; the person checks.
export function askBorrowedRanges(results) {
  const unit = (r) => String(r.unit_as_printed ?? "").trim().toLowerCase();
  return results.map((r, i) => {
    const range = String(r.range_as_printed ?? "").trim();
    const borrowed =
      /\d/.test(range) && unit(r) &&
      results.slice(0, i).some((above) =>
        above.page === r.page && range === String(above.range_as_printed ?? "").trim() &&
        above.standard_name !== r.standard_name && unit(above) && unit(above) !== unit(r));
    if (!borrowed) return r;
    const out = { ...r, range_low: null, range_high: null, range_as_printed: null };
    if (!r.verified_by_person) {
      out.confident = false;
      out.check_reason = WRONG_RANGE.borrowed;
    }
    return out;
  });
}

export function dropUnrangedTwins(results) {
  const ranged = new Set(results.filter((r) => r.range_as_printed).map((r) => r.standard_name));
  return results.filter((r) => r.range_as_printed || !ranged.has(r.standard_name));
}

export function mergePages(pageJsons, pages) {
  const first = pageJsons[0]?.report || {};

  // The report's identity fields come from the first page that prints them.
  const report = { ...first };
  for (const pj of pageJsons) {
    for (const key of ["type", "title", "date", "date_as_printed", "provider", "doctor"]) {
      if (report[key] == null && pj.report?.[key] != null) report[key] = pj.report[key];
    }
  }
  report.page_label = first.page_label || null;
  report.key_lines = first.key_lines || [];

  // Later pages of a different type (e.g. an X-ray page inside a screening)
  // become "Also in this report" entries (Decisions #6).
  const others = [];
  pageJsons.slice(1).forEach((pj, i) => {
    const type = pj.report?.type;
    // A screening's own lab pages have results and no lines of their own:
    // they are part of this report, not another one
    const ownDocument = pj.report?.key_lines?.length || !pj.results?.length;
    if (type && type !== first.type && ownDocument) {
      others.push({
        type,
        title: pj.report.title || type,
        date: pj.report.date || null,
        key_lines: pj.report.key_lines || [],
        page: i + 2,
      });
    } else if (pj.report?.key_lines?.length) {
      report.key_lines.push(...pj.report.key_lines);
    }
  });

  // Collect results with their page number, then drop duplicates of the same
  // standard test: keep the first in page order (Decisions #5).
  const seen = new Map();
  const results = [];
  pageJsons.forEach((pj, i) => {
    for (const r of pj.results || []) {
      // A blank line the AI was sure of is a test not done, not a result
      if (isBlank(r)) continue;
      // A value in Chinese or Thai script is the label's translation read as
      // the value (the result column is in English): ask the person to check
      const foreign = /[\u0E00-\u0E7F\u3000-\u9FFF\uF900-\uFAFF]/.test(String(r.value_as_printed ?? ""));
      const row = { ...tidyRow(r), ...(foreign && { confident: false }), page: i + 1 };
      const key = `${row.standard_name}|${row.unit_as_printed}`;
      const at = seen.get(key);
      if (at == null) {
        seen.set(key, results.length);
        results.push({ ...row, index: results.length });
      } else if (!results[at].range_as_printed && row.range_as_printed) {
        // Same test twice: the lab page prints a range, a summary or trend
        // table of past years doesn't, so the copy with the range is the result
        results[at] = { ...row, index: at };
      }
    }
  });

  return { report, others, results: askBorrowedRanges(dropUnrangedTwins(results)).map((r, index) => ({ ...r, index })) };
}
