# Design skills for MediRekod

Three extra skills that help ILMUcode improve the interface and the graphs, without replacing the design you already agreed on.

| Skill | What it does | Use it |
| --- | --- | --- |
| `web-design-guidelines` (Vercel) | Checks your screen code against a list of accessibility and UX rules: labels, focus, forms, headings, motion. Lists problems as file and line. | After each stage, and after any screen change |
| `charting` | Advice and guardrails for charts in React/Next.js: right chart type, Recharts, accessibility, common chart mistakes | When building or fixing the test graphs |
| `impeccable` | A full design skill: critique, audit and polish a screen | Before the demo, if there's time |

## 1. Add them to your project (don't replace anything)

1. Unzip this file.
2. `.agents` is a hidden folder. To see it: on a Mac, press Cmd + Shift + . in Finder; on Windows, File Explorer → View → Show → Hidden items.
3. Copy the three folders inside `.agents/skills/` (`web-design-guidelines`, `charting`, `impeccable`) into your project's existing `.agents/skills/` folder, next to `ponytail`, `grill-me` and `grilling`. Add them; don't replace the folder.
4. Restart ILMUcode, open your project, and ask: "Which skills can you use in this project?" You should see all six.

## 2. Paste this at the end of your project's AGENTS.md

```
## Design skills

- design/README.md and the images in design/ are the design. Every design skill must keep them: the paper look, Atkinson Hyperlegible fonts, colours, sizes, orange only for out-of-range results, and the plain wording. Refine; never redesign.
- The show-not-judge rule beats any design advice: no colours, words or icons that suggest a diagnosis or "good/bad".
- Use the charting skill when building or changing a test graph (Recharts).
- After finishing a stage or changing a screen, use the web-design-guidelines skill to review the changed files, then fix what it finds with the ponytail skill.
- Only use the impeccable skill when I ask. Treat design/README.md as the project's DESIGN.md, use "operate" mode (an app people use), and never run bolder, overdrive, colorize, delight or animate unless I ask.
```

## 3. Prompts

**Graphs (stage 2, or to fix the test page graphs):**

```
Use the charting skill and the ponytail skill. Read design/README.md and look at design/2b-test-page-ggt.png and design/2c-test-page-bp.png.

Build (or fix) the graph on the test page with Recharts. It shows one test across the years for an older person on a phone: ink line with dots, an orange dot only for a result outside the range printed on that report, the printed-range band only when every report printed the same plain range, a dashed blue line where a medicine started, two lines for blood pressure (top and bottom numbers), and real dates spaced by time, not evenly. No tooltips that need hovering; everything must be readable without touching. Apply the skill's accessibility checks, and keep the list of every result under the graph as the text version.
```

**Review after a stage:**

```
Use the web-design-guidelines skill to review all the screen files I changed in this stage. List the problems, then fix them with the ponytail skill, keeping design/README.md exactly. Don't change the look or the wording unless a rule needs it, and tell me what you changed.
```

**Polish before the demo (only if there's time):**

```
Use the impeccable skill: run critique, then audit, on My tests, a test page, Add a report and Show doctor. Treat design/README.md as DESIGN.md; this is an operate-mode app for older people. Show me the findings first. Then run polish only on what I approve, keeping the design and wording.
```

## Good to know

- **Impeccable runs a helper program.** On first use it downloads a small program from its own GitHub releases page and checks it against the checksums shipped in the skill. If ILMUcode can't run it, the skill still works by reading the files directly. If you'd rather not run downloaded programs, skip impeccable: the other two need nothing extra.
- **The charting skill mentions other skills** (`ux`, `visual-design`, `tdd`) that you don't have. That's fine: it works without them.
- **web-design-guidelines** has its rules saved inside the skill, so it doesn't need the internet.
- **Licences:** web-design-guidelines (Vercel, MIT), charting (Mads Thines, MIT), impeccable (Paul Bakaus, Apache-2.0). Licence files are inside each skill folder.
