**MediRekod** (medical + *rekod*, "record") turns a pile of paper medical reports into one health record on your phone. It's built for older parents to use on their own.

## The problem
My dad has 13 years of health screenings in a pile of paper. When a doctor asks "what was your cholesterol last year?", nobody can answer. The numbers are there, scattered across reports from different labs, formats and years.

## What it does
- **Add a report:** take photos or pick a PDF. The **ILMU vision model** reads every page and copies each test's value, unit, printed range and H/L flag exactly as printed.
- **A second reading checks the first.** ILMU looks at the page again and confirms every row. Anything it can't confirm goes to **"Check these"**, with the original page one tap away. The app never guesses a value.
- **Catches mistakes before saving:** it asks before saving the same report twice, and when the pages print different patient names.
- **My tests:** results grouped by body area, each with a graph across the years, so you can follow your own numbers between doctor visits.
- **Checkup summary:** the common tests from the last five checkups side by side, with a small graph per test that opens large.
- **My ID:** allergies, conditions, medicines and emergency contact, clear at a glance.
- **Show doctor:** one screen that sums everything up for a clinic visit.
- **Pages scanned sideways** can be turned and read again.

## Show, never judge
Orange only marks a value outside the range **printed on that report**, or flagged H/L by the lab. The app never interprets, diagnoses or advises. Every screen says: *"This app keeps your reports in one place. It doesn't give medical advice."*

## Made for older users
Large text in Atkinson Hyperlegible (a typeface made for low vision), plain words, one main action per screen, buttons at least 48 px tall, and a paper-record look instead of a typical dashboard.

## Private by design
Email one-time-code login. Every row is protected by Supabase Row Level Security. Page pictures sit in a private bucket opened only through short-lived signed links. The ILMU API is called only from the server.

## Built with
ILMU API (`ilmu-vision`), Next.js, Supabase (Postgres, Storage, Auth), Vercel, Recharts. Built with ILMUcode.

## Try it
- **Live app:** https://medirekod.vercel.app
- **Login:** enter any email address you can open, and a 6-digit code arrives by email. No password; each account starts empty and private.
- **To see it working:** add a photo or PDF of any lab report. The demo video shows it with my parents' real reports (personal details blurred).
- **Code:** https://github.com/IsaacHiiii/medirekod
