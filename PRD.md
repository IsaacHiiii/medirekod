# MediRekod — Product Requirements Document

December 2026 · Isaac Hii

## Overview

MediRekod (medical + rekod, "record") is a health record that each person owns and uses themselves, including older parents: one medical ID page, every medical report read automatically and turned into tests, and a graph across the years for every test, all readable on one phone for any doctor.

| Item | Detail |
| --- | --- |
| Product | MediRekod |
| Built for | ILMUcode: Jom Bina hackathon (YTL AI Labs) |
| Owner | Isaac Hii |
| Real users | Isaac's parents, who use it themselves; Isaac helps them set it up |
| Real data | More than 10 years of check-up reports (e.g. 2011–2015, 2019, 2022, 2023 for one parent) |
| Build tool | ILMUcode (AI coding agent), with the Ponytail and Grill Me skills |
| Submission deadline | 8 Dec 2026, 12:00 pm |
| Status | Draft PRD |

Screens are mocked up on the [design canvas](https://claude.ai/artifact/VacHDbne7CfpzMHLSeCRXk), with example numbers for the design only; the app itself uses the parents' real reports from stage 1.

## Problem

Patients with long-term conditions carry their health history on paper, spread across many providers, so neither they nor their doctors can see the full picture or how it changed.

- Patients with chronic diseases visit different government clinics, private clinics, hospitals and pharmacies, and those records are not connected.
- Malaysia's Ministry of Health is still rolling out electronic medical records, and private providers keep their own systems, so the patient is often the only link between them.
- Each provider sees only its own slice: one clinic does not know what another prescribed.
- Check-up reports pile up on paper; Isaac's parents have more than 10 years of them. Nobody can read a decade of reports side by side to see what changed and when.
- Older patients are often the ones carrying these reports, but most health apps are not designed for them to read or use.

**Evidence to collect:** the pile itself (photo, count of reports), and a short quote from each parent and, if possible, a doctor or pharmacist.

## Users and roles

Each person owns their own account and Medical ID; family members help, but don't own it.

| Role | Who | Logs in? | Can do |
| --- | --- | --- | --- |
| Owner (patient) | Any adult, including older parents | Yes | Fill in their Medical ID; add any medical reports; check what the AI read; see every test's graph; open Show doctor |
| Family helper | e.g. Isaac helping his dad | Not in this build | Helps set up the account on the parent's phone; invited access is a later feature (P2) |
| Doctor or pharmacist | Whoever the patient visits | No | Reads Show doctor on the patient's phone |

## Goals and success metrics

By 8 Dec, at least one parent is using the app on their own phone, with their decade of reports turned into graphs. Targets are first guesses.

| Goal | Metric | Target by 8 Dec |
| --- | --- | --- |
| Live product | Public link works on phone and laptop | Yes |
| Real data in | Check-up reports added for one or both parents | 10 or more |
| Accurate extraction | Values the AI read correctly, checked against the paper | 90% or more |
| Every test graphed | Tests with a graph across years | All tests with 2 or more readings |
| Easy for parents | A parent finds and opens a test graph without help | Yes |
| Real use | Parents (and ideally a doctor or pharmacist) have seen Show doctor | Yes, with quotes |

## Features

The app has three tabs: My ID, My tests and My reports. It accepts any medical report, not only check-ups, and the AI fills everything in automatically. P0 must ship by 8 Dec; P1 only if P0 is done and working; P2 is for after the hackathon. Prescriptions are out of this build.

| Priority | Feature | Notes |
| --- | --- | --- |
| P0 | Login | Email 6-digit code; stays logged in on the person's phone |
| P0 | My ID | Name, age, sex; allergies with what happens; medicines and supplements with what each is for; conditions; past operations and hospital stays; implants; emergency contact; clinics; family history and blood type lower down. All typed by the person and editable; empty fields show "Not recorded" |
| P0 | Add a report: automatic reading | Take photos or pick a PDF of any medical report. The AI works out the report type, date and provider and reads every result. Nothing is typed by hand: the person only looks over a summary and confirms the few values the AI flags as unsure |
| P0 | Any report type | Blood and lab tests, health screenings, X-ray, ultrasound, CT or MRI reports, ECG and other test reports, specialist or clinic letters, discharge summaries, vaccination records and others. Numbers go to My tests; every report is saved with its type, date, provider, title and its key lines (impression, conclusion or diagnosis) exactly as printed |
| P0 | My tests | Every test ever found, grouped by body area, with blood pressure, sugar and cholesterol first (the tests Malaysia's national screening checks); each row shows the latest value and a small trend line |
| P0 | Test page (for every test) | Tap any test: a graph across all years with the dates medicines started marked on it, every reading with its date, value, unit, printed range and flag, and a link to the original page |
| P0 | Units | Never mix units on one graph: convert when the conversion is exact (e.g. mg/dL to mmol/L), otherwise show separate lines; units written differently but equal (mU/mL and U/L) count as the same |
| P0 | My reports | Every report by date, with its type, provider and the doctor's name when printed; tap to see its pages, its key lines and the results read from it |
| P0 | Show doctor | One screen, in the order doctors look: name, age, emergency contact; allergies with reactions; medicines with what they are for; conditions; past stays and operations; implants; latest results with lab, date and printed range; then small graphs for pinned tests with medicine start dates marked. "None" and "Not recorded" are always shown, never a blank |
| P0 | Large, simple design | Built for older users first (see Design direction) |
| P0 | Delete | Delete a report (and its values) or the whole account |
| P1 | Missing-page warning | A report that says "Page 2 of 4" but has fewer pages uploaded gets a warning |
| P1 | Clinic trend tables | When a report prints past years side by side, import each column with its own date, marked with the report it came from |
| P1 | Bahasa Malaysia or Chinese labels | Depending on what the parents prefer |
| P2 | Family helper | Invite a family member to view or add reports |
| P2 | Share with doctor | Time-limited link or QR code |
| P2 | Reminders | Next check-up |

## The show-not-judge rule

The app only shows what the reports say and how it changed over time; it never interprets, diagnoses or advises. Every screen and every AI prompt follows this rule.

| The app may | The app must never |
| --- | --- |
| Copy values, units and ranges exactly as printed | Guess a value that is unclear or missing |
| Mark a value out of range using the lab's own printed range or H/L flag | Use its own idea of what is normal |
| Say what changed and when, e.g. "Outside the lab's range in 2019 and 2023" | Say what it means, e.g. "kidney function is declining" or "this suggests diabetes" |
| List diagnoses exactly as a doctor wrote them on a report | Add, rename or infer a condition |
| Show medicines exactly as the person typed them | Suggest doses, flag interactions or recommend changes |
| Match the same test under different names (e.g. "HbA1c" and "Glycated haemoglobin") | Merge results whose units or methods differ without converting them |

Every screen shows a short note: "This app keeps your reports in one place. It doesn't give medical advice. Ask your doctor what the results mean." The original report photo is always one tap away from any value.

## Reading rules for the AI

These come from two real reports: a 2011–2015 set from two Singapore labs, and a 20-page 2023 health-screening package.

| What the reports contain | What the AI does |
| --- | --- |
| Lab result rows: test, result, unit, reference range, flag | Read them into results, exactly as printed |
| The same test under different names ("Fasting Blood Sugar" / "Fasting Blood Glucose", "SGPT (ALT)" / "ALT / SGPT", "WBC" / "White Blood Cell") | Match them to one standard test name so they join one graph |
| Flags printed as H or L after the value, or an asterisk before it | Store the flag as printed |
| Ranges as "140-200", "<4.0", "< 38", or graded ("< 200 desirable, 200-239 borderline high") | Store the range text as printed; split into low and high only when it is a plain range |
| Values with symbols: "< 4", "<= 1.005", "Positive* 170 ng/mL" | Keep the symbol with the value |
| Text results: "Negative", "Non-Reactive", "neg" | Save as text results; shown on the test page as a list, not a graph |
| The same test twice in different units (glucose 81 mg/dl and 4.5 mmol/L) | Keep one, never count it twice |
| The same measurement on two pages (height, weight) | Keep one |
| Physical measurements: height, weight, BMI, body fat, waist, blood pressure, pulse | Read them into results, like lab tests |
| A table of past years printed by the clinic | P1: import each column with its own date |
| Imaging and test reports with an impression or conclusion | Save the report type, title, date and impression or conclusion as printed |
| Generic reference tables (BP categories, BMI cut-offs, risk-score sheets) | Ignore: they are not the person's results |
| Doctor's explanation paragraphs and recommendations | Ignore in this build |
| Handwriting and highlighter marks | Never read as results; the original page keeps them |
| Dates as "05/09/2011", "23 August 2013", "30 Jun 2023", "2023-06-30", "30-Jun-2023" | Read day before month (Malaysia and Singapore style) |
| Scanned PDFs with jumbled text | Send page images to the vision model, not the PDF's text layer |
| Bilingual labels (English and Chinese) | Use the English test name |

## User flows

Four flows cover the product. Each screen has one main action.

**First set-up (with a family member's help)**

1. Open the link on the parent's phone, enter their email, type the code.
2. Fill in My ID together: allergies and what happens, medicines and what they are for, conditions, past operations and hospital stays.
3. Add the first few reports together, newest first.

**Add a report**

1. My reports → "Add a report".
2. Take photos of each page, or pick a PDF. Any medical report works.
3. "Reading your report…": the AI finds the report type, date and provider, and reads every result. The person types nothing.
4. Summary: what was found (e.g. "54 results, 4 scan reports"), with any unsure values listed first.
5. Confirm the flagged values (or fix them by looking at the page), then "Save". The tests and graphs update.

**See any test's graph**

1. My tests → scroll the list; blood pressure, sugar and cholesterol are at the top.
2. Tap a test, e.g. Haemoglobin, Weight or ALT.
3. See its graph across the years, then every reading below; tap a reading to open the original page.

**Show doctor**

1. My ID → "Show this to a doctor".
2. Hand the phone over: allergies and medicines first, then conditions and past stays, then the latest results, then the pinned graphs.

## Design direction

Looks like a paper health record: warm paper background, ruled lines instead of floating cards, Atkinson Hyperlegible type (made for readers with low vision) and lab-printout style numbers. Large and simple enough for older users to use on their own. Wording is plain and short, the way you would say it out loud.

1. Body text 17–19 px and nothing smaller than 14 px; the main number on a test page 44 px, values in lists 22 px; buttons at least 48 px tall.
2. One main action per screen, in plain words ("Add a report", not "Upload").
3. Numbers first: every test shows its latest value big, with a small trend line beside it.
4. Colour has one meaning: orange marks a value outside the range printed on that report. Dark blue is only for buttons and links; everything else is black ink on paper.
5. Every value is one tap from the original report page.
6. High contrast, no hidden gestures, no tiny icons without labels.
7. No medical jargon in the interface; test names stay as reports print them, with a simple label where needed (e.g. "ALT — liver").

## Research behind My ID and Show doctor

- Allergies, medicines and problems are the three required parts of the [International Patient Summary](https://hl7.org/fhir/uv/ips/design.html), and an empty one must say whether it is "none" or "no information".
- England's [Summary Care Record](https://cpe.org.uk/digital-and-technology/electronic-health-records/summary-care-record-scr/) gives clinicians medicines, allergies and adverse reactions first.
- Doctors open the latest results first and only go to graphs when something needs a closer look; for long-term patients they want trends and when treatment changed ([Torsvik et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5990424)).
- Doctors trust patient-brought data more when it is short, in a clinical format, and shows where each value came from ([West et al.](https://eprints.soton.ac.uk/419930/1/Common_barriers_to_the_use_of_patient_generated_data.pdf)).
- Personal health record checklists add operations and hospital stays with dates, supplements, and family history ([MedlinePlus](https://medlineplus.gov/personalmedicalrecords.html), [MSD Manual](https://www.msdmanuals.com/home/multimedia/table/what-should-be-in-a-personal-medical-record)).
- Blood type is low priority because blood banks always retest before a transfusion ([Sharp](https://sharp.com/health-news/how-important-is-it-to-know-your-blood-type)).
- Malaysia's national screening checks blood sugar, blood pressure, BMI and cholesterol, so those come first in My tests ([Sarawak Tribune](https://www.sarawaktribune.com/?p=570636)).
- Almost all of this research is from the UK, US and Europe: show Show doctor to one or two Malaysian doctors before submitting.

## Data

The app stores three things: the person's Medical ID, their reports, and the results read from each report. Dates are Malaysia time (UTC+8).

**Medical ID**

Fields follow what personal health record and patient summary checklists ask for. Every field is typed by the person. An empty field shows "Not recorded"; the person can also mark "None", so a doctor never mistakes a blank for none.

| Field | Notes |
| --- | --- |
| Name, date of birth, sex | No IC number in this build |
| Allergies | Each allergy with what happens, e.g. "Penicillin: rash and swollen lips" |
| Current medicines and supplements | Name, strength, how they take it, what it is for, and since when; supplements and herbal products too |
| Diagnosed conditions | Wording and year as the person or their doctor gave them |
| Operations and hospital stays | Year, what happened, where; linked to the discharge papers if added |
| Implants and devices | e.g. pacemaker, stent, joint replacement; or "None" |
| Emergency contact | Name and phone |
| Regular clinics and doctors | Free text list |
| Family history (optional) | Free text, e.g. "Father: diabetes" |
| Blood type (optional) | Shown lower down, since hospitals always retest before a transfusion. Typed, or suggested from a report that prints it and confirmed |
| Tests for Show doctor | The tests the person added with "Add to Show doctor", in their order |

**Report**

| Field | Notes |
| --- | --- |
| Report type | Found by the AI: lab test, health screening, imaging, ECG or other test, specialist letter, discharge summary, vaccination, other |
| Report date | As printed (test or screening date, not upload date) |
| Provider | Lab, clinic or hospital name as printed |
| Doctor | Doctor's name as printed, if the report shows one |
| Title | As printed, e.g. "US Prostate", "Chest X-ray" |
| Key lines | Impression, conclusion or diagnosis, word for word; empty for plain lab sheets |
| Pages | The uploaded page images or PDF, plus "Page x of y" if printed |

**Result (one per test reading)**

| Field | Notes |
| --- | --- |
| Test name as printed | e.g. "SGPT (ALT)" |
| Standard test name | e.g. "ALT"; joins readings into one graph |
| Body area | e.g. Liver; used to group My tests |
| Value as printed | Text, including symbols, e.g. "< 4" or "Non-Reactive" |
| Number and symbol | For graphs: 4 and "<"; empty for text results |
| Unit as printed, and standard unit | e.g. "mu/ml" and "U/L" |
| Range as printed | Full text, including graded ranges |
| Range low and high | Only when the printed range is a plain range |
| Flag as printed | "H", "L", "*" or none |
| Page | Which page of the report it came from |
| AI confidence | Unsure readings are highlighted on the check screen |

**Body areas and tests seen in the parents' reports so far**

| Body area | Tests |
| --- | --- |
| Body measurements | Height, weight, BMI, body fat, waist, blood pressure, pulse |
| Sugar | Fasting blood glucose |
| Cholesterol | Total cholesterol, HDL, LDL, triglycerides, total/HDL ratio |
| Liver | Bilirubin, ALP, AST, ALT, GGT, total protein, albumin, globulin, albumin/globulin ratio |
| Kidney | Urea, creatinine, sodium, potassium, chloride, bicarbonate, uric acid |
| Bone | Calcium, phosphate |
| Blood count | White cells and types, red cells, haemoglobin, haematocrit, MCV, MCH, MCHC, RDW, platelets, ESR |
| Thyroid | TSH, free T4 |
| Tumour markers | CEA, AFP, PSA, CA 19-9 |
| Urine and stool | Urinalysis items, faecal occult blood (mostly text results) |
| Infection screening | VDRL, hepatitis A and B, HIV, rheumatoid factor (mostly text results) |

## Privacy, security and consent

Health records are the most sensitive data a person has, so version one keeps them private to one account, collects as little as possible, and never makes anything public.

**Consent**

1. Each person adds their own reports. When a family member helps, the owner agrees first; say so in the demo.
2. Treat all health data as sensitive personal data under Malaysia's Personal Data Protection Act 2010.

**Security**

1. Login with Supabase Auth (email code); no home-made passwords.
2. Row Level Security: an account sees only its own ID, reports and files. Nothing is readable without logging in.
3. Report photos go in a private storage bucket, opened only through short-lived signed links.
4. Keep the ILMU API key on the server only; call ILMU from server code, never from the browser.
5. ILMU runs its AI inference on Malaysian infrastructure, which is a good point to mention to judges.

**Collect less**

1. No IC numbers, addresses or insurance details in version one.
2. Delete a record or a whole profile at any time, including its files.

**Demo safety**

1. Blur names, IC numbers and addresses in screenshots and the demo video, or use a demo profile made from a copy of the data with personal details removed.
2. Never put real reports in GitHub or the design folder.

## Tech stack

All free tiers that ILMUcode can set up step by step for a beginner.

| Part | Tool | Job |
| --- | --- | --- |
| Building | ILMUcode | AI agent that writes, runs and fixes the code |
| Agent skills | Ponytail, Grill Me (with Grilling) | Ponytail keeps the code small and simple; Grill Me makes ILMUcode question the plan before building |
| Website | Next.js | Mobile-first web app; works on laptops too |
| Database, login, private file storage | Supabase | Medical ID, reports, results, report pages; email code login; Row Level Security |
| Email sending | Resend or Brevo (free tier) | Delivers login codes through Supabase custom SMTP |
| Report reading | ILMU API: vision model (ilmu-vision-v1.3) to read the report, language model (ilmu-mini-v3.3) to structure the results | Turns photos into tests, values, units and ranges; ILMUcode confirms the exact models in the ILMU docs |
| Charts | A ready-made chart library (e.g. Recharts) | Trend lines, with the printed-range band when all reports share one range |
| Hosting | Vercel | Public link |
| Code storage | GitHub | Versions to undo mistakes; never real reports |

## Out of scope for this build

- Any medical interpretation, risk scores, diagnosis or advice
- Prescriptions and medication tracking (medications are typed into My ID only)
- Family helper accounts and sharing links (P2)
- Connecting to hospital or government systems
- Native iOS or Android app (the mobile website is enough)
- Reading ECG tracings or imaging pictures

## Build stages

Build in 4 stages, one ILMUcode session each, and start the next only when the "Done when" check passes. There is no sample data: you build with the parents' real reports from stage 1. Until login works in stage 3, everything stays on your laptop: saved results in a folder Git ignores, the ILMU key in .env.local, and the name and IC number covered on any page you test with.

| Stage | Build | Accounts to set up | Done when |
| --- | --- | --- | --- |
| 1. The AI reads a real report | Add a report: photos or PDF → ILMU reads the page images using the reading rules → the person confirms only unclear values → saved on your laptop | ILMU API key | 5 real reports read with every value right after checking (see AI test below) |
| 2. Every screen from the real reports | Add all the parents' reports, newest first; My tests by body area, the graph page for every test, My reports, My ID, Show doctor; large simple design | None | A parent opens any test's graph on your laptop without help, and the main tests show several years |
| 3. Online with login | Private GitHub repo, Vercel, Supabase tables, private storage for pages, Row Level Security, email-code login; move the saved data in | GitHub, Vercel, Supabase, Resend or Brevo | Logged out, nothing shows; each parent logs in on their own phone and sees only their own data |
| 4. Parents use it, then submit | Parents use it themselves; Show doctor at a clinic or pharmacy if possible; P1 extras only if time is left; demo video with personal details blurred | None | Quotes, screenshots and video saved; submitted before 8 Dec, 12 pm |

If login in stage 3 breaks, demo from your laptop rather than putting real health data online without it.

### AI test with the parents' reports

Pick 5 reports that cover the range: the oldest, the newest, the 20-page 2023 screening package, one from a different lab, and one with handwriting. Record how many values were right before you corrected them.

| # | Report (year, provider) | Values on report | Right before checking | Notes |
| --- | --- | --- | --- | --- |
| 1 | 2011, PATHLAB | 25 | Checked against paper, looked right | 5-year pile uploaded at once; split by date correctly |
| 2 | 2012, Pathology And Clinical Laboratory Pte. Ltd. | 25 | Checked against paper, looked right | Duplicate guard tested: re-uploads ask first |
| 3 | 2013, Raffles Medical Group Jurong East | 20 | Checked against paper, looked right | Doctor's name read correctly; single-page report |
| 4 | 2014, RafflesDiagnostica | 21 | Checked against paper, looked right | — |
| 5 | 2015, RafflesDiagnostica | 21 | Checked against paper, looked right | Reference wording matched the lab's own |

Checked 6 Dec 2026, evening, by Isaac against the paper reports. The 2023 20-page screening report was not yet added at this point; add it in stage 2.

## Risks and open questions

The biggest risk is time: under 2 days for a product that handles real health data, so stages 1–3 come first and only the P1 extras are optional.

| Risk | Fallback |
| --- | --- |
| Not enough time | Skip the P1 extras; load fewer years of reports |
| AI misreads a value | Unsure values are flagged for the person to confirm; every value is one tap from the original page; the 5-report AI test in stage 1 measures accuracy before the rest are loaded |
| Different names, units and ranges across labs and years | Reading rules: standard names, exact unit conversion, each report's own range |
| Graded or missing ranges | Show the printed range text; shade a band only for plain ranges |
| Faded or handwritten pages | The AI flags them as unsure; the person taps "No, change it" and types the value from the page |
| Parents find it hard to use | Design direction rules; test with them on day 1, not day 3 |
| Real health data exposed | Real reports stay on the laptop until login and Row Level Security work; private bucket; laptop-only demo if login fails |
| Seen as medical advice | Show-not-judge rule on every screen, with the disclaimer note |
| ILMU API cost or limits | Check JomBina free access; type values by hand if the AI is unavailable |

**Open questions**

- [x] Have both parents agreed to use it and to their reports appearing (blurred) in the demo? Father has consented; mother's reports join at stage 3.
- [ ] How many reports are in the pile, and from how many labs or clinics?
- [ ] Can a doctor or pharmacist look at Show doctor before 8 Dec?
- [x] Is ILMU report reading covered by JomBina free access? No: Jom Bina covers the ILMUcode platform, not API credits. New ILMU Console accounts start with some pay-as-you-go credit; API key exists and has credit.

## Decisions (session 0, 6 Dec 2026)

Agreed before any code was written:

1. **API**: ILMU API key obtained; calls to `https://api.ilmu.ai/v1` with `ilmu-vision-v1.3` (one vision call per page, images sent as base64 data). The vision model has no JSON mode, so server code must parse and repair the model's JSON. Jom Bina does not cover API credits.
2. **First dataset**: the father's reports (2011–2023 decade set) for stages 1 and 2, laptop-only. The mother's reports are added at stage 3 under her own login.
3. **Consent and demo safety**: father consented. Blur names, IC numbers and addresses in any screenshot or video before it leaves the laptop; nothing private is committed to Git (`.gitignore` keeps `private/` and `.env*` out).
4. **Original pages**: photos/PDF pages are saved exactly as taken, untouched — no enhancement. The report viewer shows each page full-size with zoom, and every value is one tap from its page.
5. **Duplicate test in one report**: keep the first copy in page order, drop later duplicates.
6. **Sub-reports in a package**: the main report type comes from page 1; later pages of a different type (e.g. an X-ray page inside a screening) become "Also in this report" entries, key lines kept word for word.
7. **My ID**: the person types date of birth; the app computes and shows age.
8. **Delete**: "Remove this report" (report plus its values) is built in stage 2; whole-account deletion in stage 3.
9. **UI polish**: the `better-ui` skill runs as a fidelity check in stage 2 against the mock-up screens — fidelity to the paper-record design, not new styling.
