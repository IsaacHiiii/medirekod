# MediRekod house UX rules

Adapted from the draft in the skills addon on 7 Dec 2026 to match the app as
it is now (stage 2). The ux skill grades screens and flows against this file
first, then its own rules. Colours, sizes and wording are the ones in
design/README.md and the current screens.

## Older users

- when body text is shown, we use 17 px or more, with notes at our 14 px small size in muted ink, not anything smaller or lighter than the design allows
- when something can be tapped, we make it at least 48 px tall with a text label, not an icon-only button
- when a screen has actions, we show one primary button (60 px, action blue, white text) and secondaries as 52 px sheet buttons with a blue border, not several equal-looking buttons
- when information can be revealed, we show it on the page or behind a labelled tap, not on hover, long-press or swipe
- when a control needs a label, we use plain words the way you'd say them ("Add a report", "Show this to a doctor", "Fill in my ID"), not jargon like "Upload", "Sync" or "Export"
- when something is saved or changed, we say so in words that stay on screen (the "✓ Saved" screen), not a toast that disappears in a few seconds

## Results (show-not-judge)

- when a result is outside the range printed on its own report, we mark it with our single out-of-range colour and keep the printed flag (H, L, *), not red, green, ticks, or words like "bad" or "abnormal"
- when a result is inside the printed range, we show it in ink with "Inside the lab's range", not green or words like "normal" or "healthy"
- when a report printed no range, we say "The lab didn't print a range", not a range taken from anywhere else
- when describing a test over time, we say on how many of its reports it was inside or outside the lab's own range, not what it means or what to do about it
- when a value is shown, we keep it one tap from its original report page ("See the original page ↗"), not separated from its source
- when the AI reads a value it is not sure of, we ask the person to check it before it counts, with a clear yes and a clear way to change it, not save it silently

## My ID and Show doctor

- when a My ID section has no entries, we show "Not recorded", and "None" only after the person marked that they have none, not a blank
- when allergies are shown, we put them near the top in the 3 px ink-bordered box with the reaction ("what happens"), not in a plain list further down
- when Show doctor opens, we show name, age and emergency contact, then allergies, medicines, conditions, past stays and implants, then the latest results, then the pinned graphs, not graphs first

## Add a report

- when a report is being read, we show the page count, what has been found so far, and something calm to read ("While you wait"), not a spinner alone
- when the reading stops partway, we say which page it stopped after, that everything up to there is saved, and which pages to add again, not a generic error
- when pages hold no results or report lines, we name those pages and say to add them again as clearer photos, not skip them silently
- when the pages could belong to two people, or look like a report already saved, we pause the upload and ask in plain words before saving anything, not decide for the person
- when a report prints "Page x of y" and pages are missing (P1), we say which pages are missing, not ignore it

## Graphs

- when a graph shows a test, we space the points by real date, keep one unit on the line (exact conversions only), and keep the list of every result under the graph, not evenly spaced points, mixed units, or a graph alone

## Data and safety

- when an action deletes a report, we confirm with "Remove this report and its values?", say the original paper is untouched and it can't be undone in the app, not delete on one tap
- when the person is logged out (from stage 3), we show nothing from their records, not cached data
