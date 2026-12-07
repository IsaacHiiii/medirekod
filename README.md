# MediRekod

MediRekod (medical + *rekod*, "record") turns a pile of paper medical reports into one health record on your phone. Photograph a report or pick a PDF, and the ILMU vision model reads every value exactly as printed. Each test then gets a graph across the years, for you and your doctor.

Built for the **ILMUcode: Jom Bina** hackathon.

**Live app:** https://medirekod.vercel.app

## Features

- **Add a report:** photos or a PDF; ILMU reads each page row by row and copies every value, unit, printed range and H/L flag as printed.
- **A second reading checks the first.** Anything it can't confirm goes to "Check these", with the original page one tap away.
- **Safety nets:** asks before saving a duplicate report or mixing two patient names; values far from past results are marked to check; sideways pages can be turned and read again.
- **My tests:** every test grouped by body area, each with a graph across the years.
- **Checkup summary:** the common tests from the last five checkups side by side.
- **My ID and Show doctor:** allergies, medicines, conditions and the latest results on one screen.

The app never interprets, diagnoses or advises. Orange only marks a value outside the range printed on that report.

## How the AI reads a report

The reading rules and the JSON the model returns are in [READING.md](READING.md). The same instructions are in `lib/merge.js` (`PROMPT`), and the calls to the ILMU API are in `lib/ilmu.js`, server side only.

## Run it yourself

1. Install Node.js 20 or newer, then run `npm install`.
2. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in its SQL editor. This makes the tables, the private `pages` storage bucket and the Row Level Security rules.
3. Make a file called `.env.local`:
   ```
   ILMU_API_KEY=your ILMU API key
   ILMU_VISION_MODEL=ilmu-vision-v1.3
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your publishable key
   ```
4. Run `npm run dev` and open http://localhost:3000.

## Built with

ILMU API, Next.js, Supabase (Postgres, Storage, Auth), Vercel and Recharts.

## Privacy

Login is by a one-time email code. Every row is protected by Row Level Security, page pictures are in a private bucket opened only through short-lived signed links, and the ILMU API key never reaches the browser. No health data is stored in this repository.
