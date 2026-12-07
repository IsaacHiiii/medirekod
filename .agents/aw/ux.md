# MediRekod house UX rules

Updated 7 Dec 2026 to match the app as it is now (stage 2, laptop only) and PRD.md.
The ux skill grades screens and flows against this file first, then its own rules.
Colours, sizes and class names are the ones in app/globals.css (same values as
design/README.md). Where design/README.md and the current screens differ, these
rules follow the current screens.

# Older users
- when body text is shown, we use 17 px or more and keep notes at our 14 px `.small` size in muted ink (#5F5A50), not anything smaller or lighter
- when something can be tapped, we make it at least 48 px tall with a text label, not an icon-only button or a small text link
- when a screen has actions, we show one `.primary-button` (60 px, action blue #223F7A, white text) and make the rest `.secondary-button` (52 px, sheet with a 2 px blue border), not several equal-looking buttons
- when information can be revealed, we show it on the page or behind a labelled tap, not on hover, long-press or swipe
- when a control needs a label, we use plain words the way you'd say them ("Add a report", "Show this to a doctor", "Fill in my ID", "Open the document", "Add to Show doctor"), not jargon like "Upload", "Sync" or "Export"
- when something is saved or changed, we say so in words that stay on screen ("✓ Saved", "you checked the paper", "corrected by you"), not a toast that disappears in a few seconds

# Look and colour
- when colour is used, we keep orange (#B4411A) only for a result outside its printed range and blue only for buttons and links, not orange or blue for warnings, unsure values, errors or delete buttons
- when content is grouped, we use 1 px rule lines in a sheet box (#FFFDF7, 6 px corners) on paper (#F4F1E8), not cards with shadows, gradients, pill chips or avatars
- when a number, date, range or phone number is shown, we set it in Atkinson Hyperlegible Mono (`.mono`, tabular figures), not the text font
- when a full date is shown, we write it day first in long form ("6 December 2026", Malaysia time), not "2023-06-30" or month first
- when a screen shows records, we end it with the footer note "This app keeps your reports in one place. It doesn't give medical advice.", not a screen with no disclaimer

# Results (show-not-judge)
- when a result is outside the range printed on its own report, we show it in orange with the printed flag (H, L, *) and "Outside the lab's range", not red, green, ticks, or words like "bad" or "abnormal"
- when a result is inside the printed range, we show it in ink with "Inside the lab's range", not green or words like "normal" or "healthy"
- when a report printed no range, we say "The lab didn't print a range" (or "Range not printed" in a row), not a range taken from anywhere else
- when describing a test over time, we count the reports it was inside or outside the lab's range on ("Outside the lab's range on 2 reports, inside it on 5."), not what it means or what to do about it
- when a value is shown, we keep it one tap from its original page ("See the original page ↗", "See page 3 ↗"), not separated from its source
- when the AI read a value it is not sure of, we mark the row, list it under "Check these" on My reports, and let the person settle it against the paper ("The paper shows no value", "The paper says something else"), not save it silently as if it were checked
- when the person corrects a value, we keep and show the AI's original reading ("corrected by you (AI read: …)"), not overwrite it

# My ID and Show doctor
- when a My ID section has no entries, we show "Not recorded"; sections the person ticked as none are hidden and named once on a "None:" line (Show doctor also lists "Not recorded:" on one line), not a blank or a page of empty headings
- when allergies are shown, we put them near the top in the 3 px ink-bordered `.strong-box` with what happens ("What happens:" on My ID, "Reaction:" on Show doctor), not in a plain list further down
- when Show doctor ("Patient record") opens, we show name, age and emergency contact, then allergies, medicines, conditions, past stays and operations, implants, family history and blood type, then the latest results, then the pinned graphs under "Over time", not graphs first

# Add a report
- when a report is being read, we show "Page x of y" with a progress bar and "What the pages say so far", with nothing to tap, not a spinner alone or filler trivia
- when the reading stops partway, we say which page it stopped after, that everything saved stays saved, and which pages to add again, not a generic error
- when pages hold no results or report lines, we name those pages under "Some pages were not saved" and say to add them again as clearer photos, not skip them silently
- when the pages print two patient names or look like a report already saved, we pause and ask in plain words before saving that report, not decide for the person
- when a report prints "Page x of y" and pages are missing (P1), we say which pages are missing, not ignore it

# Graphs
- when a graph shows a test, we space points by real date, plot one unit (exact conversions only) and keep "Every result" listed under it, not evenly spaced points, mixed units, or a graph alone
- when a graph has a printed range or a medicine start, we shade the band only when every report printed the same plain range and mark the start with a dashed blue line, not a band from mixed or graded ranges

# Data and safety
- when an action deletes a report or the account, we confirm with the report's name, say what will be removed ("Remove this report and its values?"), that the paper is untouched and it can't be undone, not delete on one tap
- when the person is logged out (from stage 3), we show nothing from their records, not cached data
