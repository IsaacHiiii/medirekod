**MediRekod** (medical + *rekod*, "record") turns a pile of paper medical reports into one health record on your phone. It's made for older parents to use on their own, and it's built and tested on my own parents' real reports.

## The problem
My parents have more than 10 years of health screening reports in a pile of paper. Each one is from a different lab, in a different layout, with tests named differently. When a doctor asks "what was your cholesterol last year?", nobody can answer without digging through the pile, and nobody can see how a number changed over a decade.

This is common in Malaysia. People with long-term conditions move between government clinics, private clinics, hospitals and pharmacies, and those records aren't connected. The patient is often the only link between them, and it's usually the older patient carrying the papers. Yet most health apps aren't designed for them.

## How it works
1. **Add a report.** Take photos with the phone camera or pick a PDF. Several reports can go in one pile.
2. **ILMU reads it.** The ILMU vision model reads each page like a careful clerk: it finds the column headings, then reads row by row, copying each test's name, value, unit, printed range and H/L flag exactly as printed. It works out the report's date (day before month, as Malaysia writes it), the lab and the patient name. Doctor's comments, notes and advice lines are left out, not mistaken for results.
3. **A second reading checks the first.** ILMU looks at the page again and confirms every row it was given. Anything it can't confirm goes to **"Check these"**: the app asks you to compare it with the original page, one tap away. The app never guesses a value.
4. **Saved, one report at a time.** Each report is saved as soon as it's read, so a dropped connection never loses the whole pile.

## Safety nets
- **Same report twice?** It asks before saving a duplicate, which would otherwise put every number in twice.
- **Different names on the pages?** It asks before mixing two people's results.
- **A value far from your past results?** It's marked to check against the paper.
- **A page scanned sideways?** Turn it in the page viewer and read the report again.
- **Fix anything yourself:** every value can be confirmed or corrected, and your corrections are kept when a report is read again.

## What you see
- **My tests:** every test ever found, grouped by body area, with blood pressure, sugar and cholesterol first (the tests Malaysia's national screening checks). Each test has a graph across the years, so you can follow your own numbers between doctor visits, plus every reading with its date, lab and printed range.
- **Checkup summary:** the common tests from your last five checkups side by side, like a lab's history printout, with a small graph per test that opens large.
- **My reports:** every report by date, with its original pages.
- **My ID:** allergies and what happens, medicines and what each is for, conditions, operations and hospital stays, and emergency contact.
- **Show doctor:** one screen in the order doctors look, with allergies and medicines first, then the latest results with their printed ranges.

## Show, never judge
Orange only marks a value outside the range **printed on that report**, or flagged H/L by the lab. The app never interprets, diagnoses or advises, in the interface or in any AI prompt. It says what changed and when, nothing more. Every screen says: *"This app keeps your reports in one place. It doesn't give medical advice."*

## Made for older users
Atkinson Hyperlegible type (designed for readers with low vision), large text, plain words, one main action per screen, and buttons at least 48 px tall. It looks like a paper health record: warm paper, ruled lines and lab-printout numbers, not a busy dashboard.

## Private by design
Email one-time-code login, so there are no passwords to forget. Supabase Row Level Security means each person only ever sees their own rows. Page pictures sit in a private storage bucket, opened only through short-lived signed links. The ILMU API is only called from the server.

## Built with
ILMU API (`ilmu-vision`), Next.js, Supabase (Postgres, Storage, Auth), Vercel and Recharts. Built with ILMUcode.

## Try it
- **Live app:** https://medirekod.vercel.app
- **Login:** enter any email address you can open, and a 6-digit code arrives. Each account starts empty and private.
- **To see it working:** add a photo or PDF of any lab report. The demo video shows it with my parents' real reports, personal details blurred.
- **Code:** https://github.com/IsaacHiiii/medirekod
