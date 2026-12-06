# Start here: MediRekod kit for ILMUcode

Everything ILMUcode needs to build MediRekod is in this folder.

## What's inside

| File or folder | What it is |
| --- | --- |
| `START-HERE.md` | This guide (for you) |
| `PRD.md` | The full plan: features, rules, data, design, privacy, build stages, AI test log |
| `READING.md` | Exactly how the AI reads a report: the prompt and the JSON it returns |
| `AGENTS.md` | Standing rules ILMUcode reads automatically: one stage at a time, show-not-judge, keep health data private, never leak the API key |
| `PROMPTS.md` | Copy-paste prompts: session 0 (grill the plan), then stages 1–4 |
| `design/` | An image of every screen, plus colours, fonts and wording in `design/README.md` |
| `private/` | Where your real reports and results live on your laptop. Git ignores this folder |
| `.gitignore` | Keeps `private/` and your `.env` key files out of GitHub |
| `.agents/skills/` | Three skills: `ponytail`, `grill-me` and `grilling` (grill-me uses grilling) |

`.agents` and `.gitignore` are hidden. To see them: on a Mac, press Cmd + Shift + . in Finder; on Windows, File Explorer → View → Show → Hidden items.

## Steps

1. **Unzip** this folder somewhere easy, e.g. `Documents/medirekod`. This folder becomes your project.
2. **Open ILMUcode**, sign in with your ILMU Console account, and open the folder as your project.
3. **Check the skills loaded.** Ask: "Which skills can you use in this project?" It should list ponytail, grill-me and grilling.
   - If they're missing, copy the three folders from `.agents/skills/` into `.agents/skills/` in your home folder (`~/.agents/skills/` on Mac, `C:\Users\<you>\.agents\skills\` on Windows), then restart ILMUcode.
   - Still missing? Paste the contents of `.agents/skills/ponytail/SKILL.md` at the start of each build session, and `.agents/skills/grilling/SKILL.md` for session 0.
4. **Session 0: grill the plan** (about 20 minutes). Copy the Session 0 prompt from `PROMPTS.md` and answer ILMUcode's questions. You can reply "yes" to accept its recommendation.
5. **Stages 1–4.** One new session per stage, copying the prompt from `PROMPTS.md`. Only move on when the stage's "Done when" check in `PRD.md` passes.

## Rough timing (deadline 8 Dec, 12:00 pm)

| When | What |
| --- | --- |
| Sun evening | Session 0, then stage 1 and the 5-report AI test |
| Mon | Stage 2, add all reports, parents try it on your laptop |
| Mon night | Stage 3: online with login |
| Tue morning | Stage 4: parents on their own phones, video, submit before 12 pm |

## Accounts, only when you reach that stage

| Stage | Set up |
| --- | --- |
| 1 | ILMU API key (ILMU Console) |
| 3 | GitHub, Vercel, Supabase, Resend or Brevo |

## Keep your parents' data safe

- Put real reports only in `private/`. Never in `design/`, never in GitHub.
- Cover the name and IC number on pages you test with in stage 1.
- Ask your parents first, and blur personal details in the demo video.
- Never paste your ILMU key into chat. It goes in `.env.local` only.

## Notes

- `PRD.md` matches the PRD doc in Claude as of 6 Dec 2026. After session 0, the copy in this folder (with its Decisions section) is the one to follow.
- Two things to check early: the exact ILMU model names in the ILMU docs, and whether JomBina's free access covers reading reports through the API.
- Skill credits: Ponytail by Dietrich Gebert and Grill Me / Grilling by Matt Pocock, both MIT licensed (licence files are inside each skill folder).
