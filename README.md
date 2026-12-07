![MediRekod: every checkup, on one phone](docs/banner.jpg)

# MediRekod

MediRekod (medical + *rekod*, "record") turns a pile of paper medical reports into one health record on your phone. Photograph a report or pick a PDF, and the ILMU vision model reads every value exactly as printed. Each test then gets a graph across the years, for you and your doctor.

It's made for older parents to use on their own, and it was built and tested on my own parents' real reports.

Built for the **ILMUcode: Jom Bina** hackathon.

**Live app:** https://medirekod.vercel.app. Log in with any email address you can open; a 6-digit code arrives by email.

## The problem

My parents have more than 10 years of health screening reports in a pile of paper. Each one is from a different lab, in a different layout, with tests named differently. When a doctor asks "what was your cholesterol last year?", nobody can answer without digging through the pile, and nobody can see how a number changed over a decade.

This is common in Malaysia. People with long-term conditions move between government clinics, private clinics, hospitals and pharmacies, and those records aren't connected. The patient is often the only link between them, and it's usually the older patient carrying the papers. Most health apps aren't designed for them.

## How it works

1. **Add a report.** Take photos with the phone camera or pick a PDF. Several reports can go in one pile. PDFs are turned into page images in the browser, so the AI reads what's printed, not a hidden text layer.
2. **ILMU reads each page.** The ILMU vision model finds the column headings, then reads row by row, copying each test's name, value, unit, printed range and H/L flag exactly as printed. It works out the report's date (day before month, as Malaysia writes it), the lab and the patient name. Doctor's comments, notes and advice lines are left out, not mistaken for results.
3. **A second reading checks the first.** ILMU looks at the page again with the list of rows it found and confirms each one. Anything it can't confirm goes to **"Check these"**, and the app asks the person to compare it with the original page, one tap away. The app never guesses a value.
4. **Saved one report at a time.** Pages are grouped into reports by their printed date. Each report is saved as soon as it's read, so a dropped connection never loses the whole pile, and an unfinished upload can be resumed.

## Safety nets

| Situation | What the app does |
| --- | --- |
| The same report uploaded twice | Asks before saving it again, because it would put every number in twice |
| Different patient names on the pages | Asks before mixing two people's results |
| A value far from that test's past results | Marks it to check against the paper |
| A value the second reading couldn't confirm | Lists it under "Check these" with its original page |
| A page scanned sideways | The page viewer turns it, then the report is read again |
| A wrong value | The person confirms or corrects it; corrections and confirmations are kept when a report is read again |

## Screens

- **My tests:** every test ever found, grouped by body area, with blood pressure, sugar and cholesterol first (the tests Malaysia's national screening checks). Each test has its own page with a graph across the years and every reading with its date, lab and printed range, so you can follow your own numbers between doctor visits.
- **Checkup summary:** the common tests from the last five checkups side by side, like a lab's history printout, with a small graph per test that opens large.
- **My reports:** every report by date, with its original pages and the results read from it.
- **My ID:** allergies and what happens, medicines and what each is for, conditions, operations and hospital stays, and emergency contact.
- **Show doctor:** one screen in the order doctors look, with allergies and medicines first, then the latest results with their printed ranges.

## Show, never judge

Orange only marks a value outside the range **printed on that report**, or flagged H/L by the lab. The app never uses its own idea of normal, and it never interprets, diagnoses or advises, in the interface or in any AI prompt. It says what changed and when, nothing more. Every screen says: *"This app keeps your reports in one place. It doesn't give medical advice."*

## Made for older users

Atkinson Hyperlegible type (designed for readers with low vision), large text, plain words, one main action per screen, and buttons at least 48 px tall. It looks like a paper health record, with warm paper, ruled lines and lab-printout numbers, instead of a busy dashboard.

## Privacy

- Login is by a one-time email code, so there are no passwords to forget.
- Supabase Row Level Security means each person can only ever read and write their own rows.
- Page pictures sit in a private storage bucket, in a folder per person, opened only through short-lived signed links.
- The ILMU API key stays on the server; the browser never calls the ILMU API. Report pages are sent only to ILMU, from the server, to be read.
- Data is stored with Supabase and served by Vercel, encrypted in transit and at rest by those services.
- No health data is stored in this repository.
- Not done yet: before a public launch, a consent step and a privacy notice under Malaysia's Personal Data Protection Act (health data is sensitive personal data). For now it's used by my own family, with their consent.

## Project structure

| Path | What's in it |
| --- | --- |
| `app/` | The screens (Next.js App Router): `add`, `tests`, `history` (Checkup summary), `reports`, `report/[id]`, `id`, `show-doctor`, `login` |
| `app/api/` | Server routes: `read-one` (read and check one page with ILMU), `save-one`, `read-again`, `confirm-value`, `edit-value`, `turn-page` and others |
| `lib/ilmu.js` | The two ILMU vision calls: reading a page and checking that reading |
| `lib/merge.js` | The reading prompt, and how pages are merged into reports |
| `lib/checks.js` | Checks against past results before saving |
| `lib/units.js` | Units, printed ranges and dates (exact conversions only) |
| `lib/pages.js` | Photos and PDFs turned into page images in the browser |
| `supabase/schema.sql` | Tables, private storage bucket and Row Level Security rules |
| `READING.md` | The full reading rules and the JSON the model returns |

## Run it yourself

1. Install Node.js 20 or newer, then run `npm install`.
2. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in its SQL editor. This makes the tables, the private `pages` storage bucket and the Row Level Security rules. Turn on email one-time-code login in Supabase Auth.
3. Make a file called `.env.local` in the project folder:
   ```
   ILMU_API_KEY=your ILMU API key
   ILMU_VISION_MODEL=ilmu-vision-v1.3
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your publishable key
   ```
4. Run `npm run dev` and open http://localhost:3000.

To put it online, import the repository into Vercel and add the same four settings as environment variables.

## Built with

[ILMU API](https://ilmu.ai) (vision model), Next.js, React, Supabase (Postgres, Storage, Auth), Vercel, Recharts and PDF.js. Built with ILMUcode.
