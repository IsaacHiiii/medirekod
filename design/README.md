# Design: MediRekod

The screens look like a paper health record: warm paper background, ruled lines instead of floating cards, a typeface made for readers with low vision, and lab-printout style numbers. Built for older people using it on their own phone.

The numbers and names in these images are made-up examples for the design only. The real app shows the user's own reports.

## Screens

| Image | Screen |
| --- | --- |
| `1-my-id.png` | My ID tab |
| `2-my-tests.png` | My tests tab (list of every test) |
| `2b-test-page-ggt.png` | Test page: a test with a result outside the lab's range |
| `2c-test-page-bp.png` | Test page: blood pressure (two lines, no printed range, medicine start marked) |
| `3-my-reports.png` | My reports tab |
| `4a-add-start.png` | Add a report: start |
| `4b-reading.png` | Add a report: reading |
| `4c-check.png` | Add a report: summary with one number to check |
| `4d-saved.png` | Add a report: saved |
| `5-show-doctor.png` | Show doctor (the phone is handed to the doctor) |

Live canvas with the same screens (clickable): https://claude.ai/artifact/VacHDbne7CfpzMHLSeCRXk

## Colours

| Name | Hex | Used for |
| --- | --- | --- |
| Paper | `#F4F1E8` | Page background |
| Sheet | `#FFFDF7` | Boxes, tab bar, Show doctor background, secondary buttons |
| Ink | `#1C1B18` | All main text, graph lines, heavy rules under section headings |
| Muted ink | `#5F5A50` | Secondary text, labels |
| Border | `#D6CFBF` | Box borders, tab bar top line |
| Rule | `#E1DACB` | Thin lines between rows |
| Action blue | `#223F7A` | Buttons and links only |
| Out of range | `#B4411A` | Only for a result outside the range printed on its report |
| Band | `#EDE7D9` | Printed-range band on graphs, dashed `#8A8477` edges |

Colour has one meaning: orange means outside the printed range. Nothing else is orange.

## Type

- Text: **Atkinson Hyperlegible Next** (Google Fonts), weights 400, 700, 800.
- Numbers, dates, ranges, phone numbers: **Atkinson Hyperlegible Mono** (Google Fonts), weights 400 and 700, with tabular figures.
- Sizes: page titles 32 px / 800; section headings 18 px / 800 with a 2 px ink line under them; body 17–19 px; smallest text 14 px; list values 22 px; the main number on a test page 44 px.

## Shapes and layout

- Width 390 px design, mobile first; centre at about 480 px on laptops.
- Corner radius 6 px. No shadows, no gradients, no pill chips, no avatars.
- Rows are separated by 1 px rule lines, not cards.
- Buttons: primary 60 px tall, action blue with white text; secondary 52 px, sheet background with a 2 px blue border. Never smaller than 48 px.
- Allergy box: 3 px ink border, so it can't be missed.
- Bottom tab bar, 78 px: My ID, My tests, My reports, each with an icon and a label; the active tab has a 3 px blue line on top.
- Graphs: ink line with dots; orange dot for an out-of-range result; dashed blue vertical line where a medicine started; shade the printed range only when every report printed the same plain range.

## Wording

Plain and short, the way you'd say it out loud. Examples used on the screens:

- "Show this to a doctor", "Add a report", "Take photos of the pages", "Choose a PDF or photos"
- "Reading page 12 of 20", "Please check one number", "Yes, it's right", "No, change it", "Save report", "Saved"
- "Last result, 2023", "Inside the lab's range", "Outside the lab's range", "The lab didn't print a range"
- "Allergic to", "What happens", "Medicines I take", "If something happens, call", "Not recorded", "None"
- Footer: "This app keeps your reports in one place. It doesn't give medical advice."
