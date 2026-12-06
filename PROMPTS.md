# Prompts for ILMUcode

Copy one prompt per session, in order. Start a **new session** for each stage, and only move on when that stage's "Done when" check in `PRD.md` passes.

---

## Session 0: Grill the plan (no code yet, about 20 minutes)

Type `/grill-me` first. If ILMUcode doesn't recognise it, start the message with "Use the grilling skill to grill me." instead.

```
/grill-me

Grill me on PRD.md, READING.md, AGENTS.md and the screens in design/ before we write any code. I'm a beginner, so explain any technical words.

Look for gaps, contradictions and anything a builder would have to guess, especially for build stages 1 and 2. Read the files yourself instead of asking me what they say. Keep it short: ask your questions in at most 3 rounds, with your recommended answer for each, because I have less than 2 days.

When we agree, add a "Decisions" section to the end of PRD.md listing what we agreed, then stop. Don't write any code in this session.
```

---

## Stage 1: The AI reads a real report

Before you start: get an ILMU API key from the ILMU Console, and pick one real report. Cover the name and IC number on it (a sticky note before you take the photo, or a black box on the PDF).

```
Use the ponytail skill. Read AGENTS.md, PRD.md, READING.md and design/README.md first.

Build stage 1 only: the "Add a report" flow, running on my laptop.

- Create a Next.js app in this folder. create-next-app refuses a folder that already has files, so create it in a temporary folder and move it in without overwriting PRD.md, READING.md, AGENTS.md, PROMPTS.md, START-HERE.md, design/ or private/. Merge its .gitignore with ours so .env* and private/ stay ignored.
- Screens to match: design/4a-add-start.png, 4b-reading.png, 4c-check.png, 4d-saved.png. Use the fonts, colours and wording in design/README.md.
- I take photos of the pages or choose a PDF (turn PDF pages into images in the browser).
- Server code sends each page image to the ILMU vision model with the prompt and JSON shape in READING.md, then merges the pages as READING.md says. Read the key from .env.local (ILMU_API_KEY). Help me create that file; never show the key in chat.
- Show "Reading page X of Y" while it works, then the summary: report type, date, provider, how many results, other reports inside with their key lines, and a "Please check one number" card for every result marked not confident.
- Save the page images and the merged JSON in private/ on my laptop. No database yet.
- Add a simple page that lists every result from a saved report (name, value, unit, range, flag, page) so I can check it against the paper.

Explain each step for a beginner, tell me the exact commands to run, and how to open it in my browser. When done, tell me how to run the AI test in PRD.md (5 reports, fill in the table), then stop.
```

If a report reads badly, start a new message in the same session:

```
Use the ponytail skill. This report read badly: [what went wrong, e.g. "read 5.2 as 52", "missed page 3", "wrong unit for ALT"]. Fix the prompt or the merging in the smallest way, following READING.md, and tell me what you changed. Don't change anything else.
```

---

## Stage 2: Every screen from the real reports

```
Use the ponytail skill. Read AGENTS.md, PRD.md and design/README.md first, and look at every image in design/.

Build stage 2 only, still on my laptop with data in private/ and no login.

- Three tabs at the bottom: My ID, My tests, My reports (design/1-my-id.png, 2-my-tests.png, 3-my-reports.png).
- My tests: every test from my saved reports, grouped by body area, with Body measurements (blood pressure first), Sugar and Cholesterol at the top. Each row: name, small trend line, number of results, latest value and unit; orange only when the report printed a flag or the value is outside that report's printed range.
- Test page for every test (design/2b-test-page-ggt.png, 2c-test-page-bp.png): last result big, a graph across the years (shade the printed range only when every report printed the same plain range), a dashed line where a medicine in My ID started, a plain sentence about when it was inside or outside the lab's range, every result with its range and lab, "Open" to the original page, and "Add to Show doctor".
- My reports: by year, newest first, with date, title, provider, doctor if printed, what was saved and pages.
- My ID (design/1-my-id.png): a form I fill in once, saved in private/. Allergies with what happens; medicines and supplements with what each is for and since when; conditions; operations and hospital stays; implants and devices; emergency contact; clinics; family history and blood type at the bottom. Each section has "I don't have any", which shows "None"; an empty section shows "Not recorded".
- Show doctor (design/5-show-doctor.png): in this order: name, age, sex, emergency contact; allergy box with reaction; medicines, conditions, past stays and operations, implants, family history, blood type; latest results table with lab and date; then the tests I added to Show doctor with small graphs.
- Follow the show-not-judge rule in AGENTS.md on every screen.

Then help me add all my parents' reports, newest first. Tell me how to check stage 2's "Done when" test, then stop.
```

---

## Stage 3: Online with login

Before you start: make free accounts at GitHub, Vercel, Supabase, and Resend or Brevo. Ask ILMUcode to walk you through each one when you reach it.

```
Use the ponytail skill. Read AGENTS.md and PRD.md (Privacy, security and consent; Tech stack) first.

Build stage 3 only: put the app online safely. I'm a beginner, so walk me through every account and click.

1. Check .gitignore contains .env* and private/, and that git status shows no report files. Then create a private GitHub repository and push.
2. Supabase: tables for the Medical ID, reports and results (shaped like PRD.md → Data), a private storage bucket for page images, and Row Level Security so each account sees only its own rows and files. Page images open only through short-lived signed links.
3. Login with a 6-digit email code (Supabase Auth). Set up Resend or Brevo as Supabase's custom SMTP so codes reach any email.
4. Deploy to Vercel with the environment variables (ILMU key and Supabase keys) set in Vercel, not in code.
5. Help me move each parent's saved data from private/ into their own account.

Before any real data goes online, show me how to prove Row Level Security works: logged out, nothing shows; logged in as one parent, the other parent's data doesn't show. Then stop.
```

If login is still broken after an hour, stop and demo from your laptop. Don't put real health data online without login.

---

## Stage 4: Parents use it, then submit

```
Use the ponytail skill. Read PRD.md (Goals, Build stages, Privacy) first.

Stage 4: help me finish and submit.
- Give me a short checklist to watch my parents use the app on their own phones, and what to note down (quotes, where they got stuck).
- Fix only what blocks them, in the smallest way.
- If there's time left, do P1 extras in this order: missing-page warning, then clinic trend tables.
- Help me plan a 2-minute demo video: the paper pile, adding a report, a test's graph across the years, Show doctor. Remind me to blur names, IC numbers and addresses.
- Help me write the submission text: the problem, who it's for (my parents), what it does, how ILMU is used (report reading on Malaysian infrastructure), the AI test results, and what's next.

Stop when everything is ready to submit before 8 Dec, 12 pm.
```
