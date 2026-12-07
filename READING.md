# READING.md — how the AI reads a report

This is the spec for the report-reading step (stage 1). It turns `PRD.md` → "Reading rules for the AI" and "Data" into one prompt and one JSON shape.

## How to call ILMU

- Server code only, key in `.env.local` as `ILMU_API_KEY`.
- OpenAI-compatible chat completions at `https://api.ilmu.ai/v1`, vision model (check the ILMU docs; e.g. `ilmu-vision-v1.3`).
- Send **page images**, never the PDF's text layer. For a PDF, turn each page into an image first (in the browser with pdf.js is fine).
- One call per page is simplest: send the page image with the prompt below and ask for JSON only. Then merge the pages in code (see "Merging pages").
- Start with one vision call. Add a second step with the language model (e.g. `ilmu-mini-v3.3`) only if the vision model's JSON is unreliable.

## Prompt (send as the system message)

```
You read one page of a medical report and copy what is printed into JSON. You never interpret, diagnose or advise.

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
Name matches: "Fasting Blood Sugar" and "Fasting Blood Glucose" → Fasting glucose; "SGPT (ALT)", "ALT / SGPT" → ALT; "SGOT" → AST; "WBC", "White Blood Cell" → White blood cells (in a blood count, not a urine test); "Bilirubin, Total", "Total Bilirubin" → Bilirubin; "Mean Cell Hb Conc" → MCHC; "Polymorphs", "Neutrophil" → Neutrophils; "A/G Ratio", "Alb/ Glo Ratio" → Albumin/globulin ratio; "Carcino-embryonic Ag" → CEA; "HBsAg", "HBs Antigen" → Hepatitis B surface antigen; "Anti HBs", "HBs Antibody" → Hepatitis B surface antibody; "S.G.", "Sp.gr." → Urine specific gravity; "Respiratory Rate", "Resp rate", "RR" (only when near pulse/BP/height/weight rows) → Respiratory rate — never merge it into Pulse: pulse is heart beats, respiratory rate is breaths. Malaysian labs (Pathlab, Gribbles, BP, government hospitals) print these: panel headings such as FBC/FBP (full blood count), RP/RFT/BUSE (renal profile), LFT (liver), Lipid profile/FLP, TFT (thyroid), UFEME/FEME (urine full examination) and "Diabetes screen" are section headings, never test names. "FBS", "FBG", "Gula darah puasa" → Fasting glucose; "RBS", "RBG", "Gula darah rawak" → Random glucose; "TC", "Kolesterol" → Total cholesterol; "TG", "Trigliserida" → Triglycerides; "HDL-C" → HDL; "LDL-C", "LDL (calc)" → LDL; "Hb", "HGB", "Hemoglobin" → Haemoglobin; "PCV", "Hct" → Haematocrit; "PLT", "Platelet count" → Platelets; "TWBC", "TWC", "Total white cell count" → White blood cells; "Na", "Natrium" → Sodium; "K", "Kalium" → Potassium; "Cl" → Chloride; "HCO3", "Bicarb", "Total CO2" → Bicarbonate; "Creat", "Cr", "Kreatinin" → Creatinine; "UA", "Urate", "Asid urik" → Uric acid; "PO4", "Phos" → Phosphate; "Ca" → Calcium; "Alk phos", "ALKP" → ALP; "γGT", "Gamma GT" → GGT; "T.Bil", "TBil" → Bilirubin; "D.Bil" → Direct bilirubin; "TP" → Total protein; "Alb" → Albumin; "Glob" → Globulin; "FT4" → Free T4; "FT3" → Free T3; "Air kencing" means urine and "najis" means stool; "Tekanan darah" → BP systolic and BP diastolic; "Berat" → Weight; "Tinggi" → Height; "Nadi" → Pulse; "Lilitan pinggang" → Waist. Urine microscopy rows printed as "URINE FEME MICROSCOPIC WBC", "Pus cells", "RBC", "EPITH" in a urine section are Urine white blood cells, Urine red blood cells and Urine epithelial cells.
```

## Merging pages (in code, not in the prompt)

- The report's type, title, date, provider and doctor come from the first page that prints them.
- Add each result's page number in code.
- The same test twice in one report (the same measurement on two pages, or glucose in mg/dl and mmol/L): keep one, never count it twice. Keep the one in the unit already used by that test's graph.
- If a page label says "Page 2 of 4" and fewer pages were added, keep a missing-page warning (P1).

## Units

- Never mix units on one graph. Convert only when the conversion is exact; otherwise keep a separate line.
- Units written differently but equal count as the same: "mu/ml", "mU/mL", "U/L", "IU/L".

## What the person sees

- Results with `"confident": false` go on the "Please check one number" card, with the part of the page it came from. Buttons: "Yes, it's right" and "No, change it".
- Everything else is saved without asking. Every value stays one tap from its original page.

## Checking a reading

No value is trusted on one reading. Two checks run before a report is saved, and each only marks a row for the person to check against the paper ("Check these" on My reports), with the reason. Neither changes a value or says anything about health.

1. Second reading (`verifyPage` in `lib/ilmu.js`): the same page goes back to the model with the rows the first reading found. A row is kept as read only when the second reading confirms that this page prints exactly that value as a result of this visit. Anything else, or a page that couldn't be checked, is marked.
2. Code checks (`lib/checks.js`), against the person's own saved reports: the saved number must be in the printed text; a printed H or L must agree with the printed range; a value 8 times bigger or smaller than every earlier result for that test (in the same unit) is marked as a likely decimal point or unit slip; a page whose numbers are the same as an earlier report's is marked as a likely summary of past results.

