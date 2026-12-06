# AGENTS.md — MediRekod

Instructions for ILMUcode (or any coding agent) working in this project.

## What we're building

MediRekod (medical + rekod, "record"): a mobile-first website where a person (often an older parent) keeps their own medical ID, adds any medical report as photos or a PDF, and the ILMU AI reads it automatically. Every test gets a graph across the years, and a "Show doctor" screen sums everything up on one phone. Built for the ILMUcode: Jom Bina hackathon; deadline 8 Dec 2026, 12:00 pm Malaysia time.

## Read first, every session

1. `PRD.md`: the plan. Follow Features, the show-not-judge rule, Reading rules, Data, Design direction and Build stages.
2. `READING.md`: exactly how the AI must read a report and the JSON it must return.
3. `design/README.md` and the images in `design/`: the screens to match.

## Skills

- Use the **ponytail** skill (level: full) for all coding: the smallest complete change, no unrequested features, abstractions or dependencies.
- The **grill-me** / **grilling** skills are for planning. Only run them when the user asks ("/grill-me" or "grill me").

## How to work

- The user is a beginner (biomedical science student). Explain each step in plain words, tell them exactly what to type or click, and how to open the site in a browser.
- Build one stage from `PRD.md` → Build stages at a time. At the end of a stage, tell the user how to check its "Done when" test, then stop. Never start the next stage until the user says the check passed.
- If a product decision is missing or unclear, ask the user. Don't guess, and don't invent features.
- Match `design/README.md` exactly: colours, fonts (Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono), sizes, wording.
- There is no fake or sample data. From stage 1 the app works on the user's real reports.
- All dates are Malaysia time (Asia/Kuala_Lumpur, UTC+8). Dates on reports are day before month.
- Commit to Git after each working step, with a short message.

## The show-not-judge rule (never break it)

- Copy values, units, ranges and flags exactly as printed. Never guess an unclear value: flag it for the person to confirm.
- Mark a value as outside the range only by the report's own printed range or H/L/* flag. Never use your own idea of normal.
- Never interpret, diagnose, predict or advise, in the interface or in any AI prompt. Say what changed and when, nothing more.
- Every screen shows: "This app keeps your reports in one place. It doesn't give medical advice."

## Stack

Next.js (App Router, create-next-app defaults), a chart library such as Recharts, ILMU API for report reading (OpenAI-compatible, base URL `https://api.ilmu.ai/v1`; check the ILMU docs for the current vision model, e.g. `ilmu-vision-v1.3`). From stage 3: Supabase (database, private storage, email one-time-code login, Row Level Security), Vercel (hosting), Resend or Brevo (login emails through Supabase custom SMTP).

## Private health data

- Stages 1 and 2 run on the user's laptop only. Store reports, page images and results in the `private/` folder, which is in `.gitignore`. Never move them anywhere else.
- Before stage 3, check `.gitignore` still contains `.env*` and `private/`, and that `git status` shows no report files.
- Real data goes online only after login and Row Level Security work, and only into a private storage bucket opened through short-lived signed links.
- Never print report contents, names or IC numbers into logs, commit messages or chat beyond what the user needs to see.

## Never

- Put API keys or passwords in code, commits or chat. Use `.env.local` locally and Vercel environment variables online.
- Call the ILMU API from the browser. Only from server code.
- Commit anything in `private/`, or any real report, to Git.
- Delete or overwrite the user's files outside this project.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Design and UX skills

- design/README.md and the current screens are the design; design skills refine it and never redesign it. design/README.md is out of date in places, and there the current screens (app/ and app/globals.css) are the source of truth: the add flow saves each report as it is read and unsure values are checked afterwards ("Check these" on My reports, then the report page), not on a check screen before saving; dates are long form ("6 December 2026"); blood pressure is two tests (BP systolic, BP diastolic); the tab bar has text labels only; Show doctor is titled "Patient record" with a "Done" button.
- The show-not-judge rule beats any design advice.
- Use the charting skill with the recharts skill when building or changing a graph.
- After building or changing a flow, review it with the ux skill (graded against .agents/aw/ux.md), then web-design-guidelines on the changed files; fix Critical and High findings with the ponytail skill.
- Use impeccable only when the user asks, in operate mode, never bolder, overdrive, colorize, delight or animate unless the user asks.
- The skills are in .claude/skills/ (for Claude Code) and .agents/skills/ (for other agents). The impeccable copy in .agents/skills/ is a different version from the one in .claude/skills/.
