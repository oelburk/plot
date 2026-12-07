# Project report export

A shareable, self-contained HTML report of one project, attached to a Slack message or email. Mockup: [`../mockups/report-mockup.html`](../mockups/report-mockup.html).

## Goal

Share where a project stands, and what changed since a chosen date, with teammates (who want task detail) and occasionally stakeholders (who want the headline). Plot is local-first with no server, so the report is a file, not a link.

## Out of scope

- Hosted or live links, and email bodies (Gmail and Outlook strip script and most CSS; the report is an attachment opened in a browser).
- Clipboard rich text, image cards, light theme, print styles.
- Multi-project reports.

## Exporting

- Entry points: an **Export report…** button in the project top bar next to **Edit project**, and an **Export project report** command in ⌘K while a project is open.
- A small modal (existing `Modal` component) with:
  - **Changes since**: `<input type="date">`, default 7 days before today. Required.
  - **Include notes and comments**: checkbox, off by default.
  - **Export** button.
- Export calls `saveTextFile('<project-slug>-report-<YYYY-MM-DD>.html', html, 'text/html')`. Save errors use the existing dialog path in `saveTextFile`.

## Report layout

Dark theme matching the app tokens in `src/index.css`. System fonts, no web fonts. Max width 880px, readable down to phone width. Top to bottom:

1. **Header**: "Plot · Project report", project name, description, "Generated <date> · Changes since <date>".
2. **Summary card**: overall percentage, "N of M tasks done · K epics", done / in progress / not started legend and stacked bar, then one column per discipline that has tasks: tag, name, percentage, thin bar in the discipline colour, "N of M done".
3. **Since card**: four counts for the period: Done, Started, Added, Closed.
4. **Controls** (sticky): discipline chips "All" plus each discipline with its task count; "Only changed since <date>" checkbox; Expand all / Collapse all.
5. **Epics**: one `<details>` per epic, collapsed by default. Summary row: index, name, task count, stacked bar, percentage. Body: one row per task with a fixed-width, centred discipline tag, title, a "changed" badge (e.g. "Done · 3 Dec") when it changed in the period, and status. With notes on: notes under the title, then comments with their date.
6. **Feed card**, "All changes since <date>": the project's history entries in the period, newest first, grouped by day, same wording as the History panel.
7. Footer: "Made with Plot · data as of <date, time>".

Percentages always use `stats()` from `src/lib/progress.ts`, so they match the app exactly (closed tasks excluded, 99% cap). Filters hide rows; they never change percentages.

## Behaviour

- The report is static HTML. Everything is readable without JavaScript; `<details>` handles expand/collapse natively.
- An inline script (~30 lines) adds:
  - **Discipline filter**: hides task rows whose `data-d` doesn't match; hides epics left with no visible tasks.
  - **Only changed**: hides task rows without `data-changed`, opens the epics that still show tasks.
  - **Expand all / Collapse all**.
  - "No tasks match these filters." when nothing is visible.
- No network requests, no external assets.

## Counting changes

From `project.history` entries with `at >= since` (local midnight of the chosen date):

- **Done / Started / Closed**: `verb === 'Marked'` with `s` of `DONE` / `DOING` / `CLOSED`.
- **Added**: `verb === 'Added'`.
- A task is **changed** if any in-period entry names it. Its badge shows its latest in-period status change ("Done · 3 Dec"), or "Added · 5 Dec", or "Updated · 4 Dec" for other verbs (notes, comments, moves).

History stores task names, not IDs. To keep renamed tasks matched, walk the in-period entries newest to oldest and, on `Renamed <old> to "<new>"`, attribute earlier entries for `<old>` to the task now named `<new>`.

Known limit: two tasks with the same title share their changes. Mark it with a `ponytail:` comment in the code; storing task IDs in history fixes it and is out of scope.

## Code

- `src/lib/report.ts`: `exportReport(project: Project, disciplines: Discipline[], opts: { since: Date; includeNotes: boolean; now?: Date }): string`. Pure, no DOM, no store. Reuses `stats`, `allTasks`, `lookup`, `groupByDiscipline`, `discColor`, `discTint`, `STATUS_LABELS`. A local `esc()` HTML-escapes every user string (names, titles, notes, comments, history text).
- `src/screens/ExportReport.tsx`: the modal.
- `src/screens/Project.tsx`: top-bar button. `src/screens/Palette.tsx`: ⌘K command.
- No new dependencies.

## Tests

`src/lib/report.test.ts` (vitest):

- A title, note and comment containing `<script>` and `"` come out escaped.
- Project, epic and discipline percentages equal `stats()` for the same tasks.
- Only history entries on or after `since` are counted; counts per verb/status are right.
- A task renamed in the period still gets its earlier status change.
- Notes and comments are absent unless `includeNotes` is true.
