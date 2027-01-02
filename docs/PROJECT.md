# Keyword Tracker — project passport

Keyword Tracker is a clickable front-end prototype of a keyword rank tracker, live at [https://keywords.sergushkin.dev](https://keywords.sergushkin.dev).

**One-line promise:** the table is the chart. Days that share a rank join into one cell, so a flat run reads as a wide block and a jumpy run reads as a row of narrow cells.

Prototype only. The ranks, events, and product are mocked in TypeScript. There is no backend. The period is the only choice kept, and it lives in the address.

## Who it is for

Someone looking at a product's search ranks who needs to see, in one glance, which keywords held a position and which ones moved. The page is a design prototype of that glance, not a tool that pulls live ranks.

## What the screen does

One product, ten keywords, and two events, over 4–24 September 2026. The newest day is on the left. 24 September is marked today. Weekend headers are quieter. The keyword name stays fixed while the days scroll. At a wide window the label and the average stay fixed too.

Rank is a dot. A larger dot is a better position. The table sits on white, and the accent is kept for a sharp drop and the selected cell. A missing rank is an empty cell with a dash. `toRuns` in `src/lib/runs.ts` joins consecutive equal values into one cell, after `displayOrder` puts the newest day first, so a run is consecutive days on screen.

The product card shows a cream pump bottle in place of a blank square. The bottle tilts toward the pointer and a highlight moves across it. Reduced motion keeps the bottle still.

The table is a grid. Tab moves into it, and the arrow keys move from cell to cell, including across a merged run. Home and End move along the row; with Ctrl they move to the first or last cell. The caption names the window and states the biggest gain and the biggest drop in that window, so the movement reads without the color ramp. A gain is a move to a lower rank number, from the first day in the window that has a rank to the last.

Search keywords filters the keyword rows by name. The match ignores case and can be any part of the name. The matched letters are marked. The keyword count rolls when the number of rows changes, and a polite live region announces that count. Reduced motion updates the number in place. When nothing matches, the keyword block keeps its height and shows an icon, No keyword matches "…", and Clear filter, which clears the field and focuses it. Clearing the field shows them all again. Global events stay on screen, because the field searches keywords only.

Add → New keyword opens a drawer with a name and labels. A name that is already in the table, whatever its case or spaces, is refused. The keyword goes to the top of the table with no ranks: every day is empty, the average is a dash, and the caption's gain and drop do not change. Ranks are never made up for it. New keywords and new events are kept in this browser and come back after a reload. Add → Remove added, shown only when there is something to remove, clears them and leaves the seeded table. When the browser blocks storage they last for this visit.

Hovering or focusing a keyword name opens a popover of that keyword's ranks for the days on screen. Older days are on the left and today is on the right. A lower rank sits higher, because a lower number is better. A soft gradient fills under the line, the best rank is marked, and today is a dot. Empty days break the line. The line draws in from the left when the popover opens. Reduced motion shows the line already drawn. The popover states the best rank and today's rank, for example "best 3, today 7". That sentence is the name cell's description, so a screen reader hears it when the name is focused.

On a narrow table the label column is dropped. On a phone the average is dropped too, and the icon rail is hidden, so about three day columns fit and a merged run stays readable. The keyword name stays fixed while the days scroll. A run wider than the visible days keeps its number at the start of the run. A wide window keeps the desktop columns.

The date field switches the window:

| Choice | Days on screen |
| --- | --- |
| Last 7d | 18–24 September |
| Last 2w | 11–24 September |
| Last 3w | 4–24 September, the default |

The day columns, merged runs, averages, event bars, the legend timeframe, and the caption's gain and drop follow that window. Changing the window briefly highlights the keyword rows the caption names as the biggest gain and the biggest drop. The day columns ease open and closed. A number that changes rolls like a counter: up when it rises, down when it falls. A number that was already on screen and did not change stays put. Reduced motion snaps the roll and switches the columns instantly. The selection count rolls the same way, and clearing the selection slides the bar down and fades it out. An event that falls outside the window becomes an empty cell. The period is kept in the address (`?period=7d`, `14d`, or `21d`) and read on load. A missing or invalid value opens the three-week window. The theme lasts for this visit. Reloading restores the light theme, and keeps the added events and the period from the address.

The README still and GIF are that screen. `docs/hero.png` is the default window. `docs/period.gif` is the date field switching it. Both sit at the top of the README and link to the live demo. `scripts/capture.mjs` records them from the running app with Playwright and ffmpeg. It is not an npm script and it is not in CI.

## Data

- `src/data/keywords.ts` — ten keywords. Ranks are chronological, oldest first, one value per day of the full 21-day series. Empty days are `null`. Average rank is the mean of the days in the current window that have a rank, to one decimal.
- `src/data/events.ts` — two seeded events.
- `src/lib/dates.ts` — the September axis, the three windows, and clipping an event bar to the visible days.
- `src/lib/rankColor.ts` — six rank steps. `RAMP` is `'sequential'`.
- `src/lib/rankDot.ts` — dot diameter for each of those steps.

## Stack, scripts, and checks

React 19 · TypeScript · Vite · Tailwind CSS 4.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run lint
npm run build
```

`npm test` runs the unit tests in `src/lib/*.test.ts` (merged runs, the six rank bands, the rank dot sizes, the time windows, the rank roll, arrow-key movement, the rank-change summary, and the keyword rank trend). `npm run lint` runs oxlint. CI installs with `npm ci` on Node 22, then runs typecheck, lint, test, and the production build. A separate cost-guard workflow fails the pull request if middleware, a proxy, on-demand rendering, an Edge Open Graph route, or unguarded image optimization appears.

Hosting is Cloudflare Pages at [https://keywords.sergushkin.dev](https://keywords.sergushkin.dev). Static export only: build command `npm run build`, output directory `dist`. No server code, no `functions/` directory, and no `_worker.js`. The page sets no frame-blocking header, so it can sit in an iframe. The old [https://denys-keyword-tracker.vercel.app](https://denys-keyword-tracker.vercel.app) deployment stays up for now.

## Status

Shipped and live at [https://keywords.sergushkin.dev](https://keywords.sergushkin.dev):

- The merged-cell rank table, event bars, and the new-event drawer.
- Add → New keyword adds a row with a name, labels, and no ranks.
- Added keywords and events stay in this browser after a reload. Add → Remove added clears them.
- Light and dark for this visit.
- The date field switches the window. The day columns ease in and out, and the choice stays in the address (`?period=7d`, `14d`, or `21d`). An invalid value falls back to three weeks.
- Rank numbers roll when that window changes.
- Arrow keys move through the rank grid. The caption names the window and states the biggest gain and drop.
- The selection count rolls, and the bar slides away when the selection is cleared.
- Search keywords filters the keyword rows by name. A match is marked, the count rolls, and no match shows an empty state with Clear filter. Clearing the field shows them all. Global events stay visible.
- Hovering or focusing a keyword name opens its rank trend for the days on screen. The line draws in, the best rank is marked, and today is a dot. Reduced motion shows the line already drawn.
- Narrow windows keep the keyword name fixed and give the width to the rank runs. A phone hides the icon rail and the average column.
- README still and GIF of that table.
- Unit tests and a CI gate for typecheck, lint, test, the production build, and the cost guard.
- One demo address, keywords.sergushkin.dev, in the README and the page `<head>`. The old denys-keyword-tracker.vercel.app deployment stays up. `vercel.json` still sends keyword-tracker-nine.vercel.app to the live site with a permanent redirect.
- Row checkboxes, the expand arrow and the footer links have a tap area of at least 24px. They look the same.
- The Position legend stays inside the table edge.
- The product card shows a cream bottle that tilts toward the pointer. Reduced motion keeps it still.

## Known gaps

Fullscreen in the table toolbar hides the icon rail, the top bar, the product card, and the footer, so the table gets the whole window. The period, the search, and the selection stay as they were. Press it again, or Escape, to come back. Escape closes an open menu or the drawer first.

These controls are visible and do not change the keywords, the ranks, or the events: the top-bar Search field, the product and location fields, position type, the D and W marks, the icon rail, and the selection-bar actions other than select and deselect. Search keywords does filter the rows, and Export downloads the rows and days on screen as CSV.

## Rules

- The license is MIT (`LICENSE`, copyright 2026 sergushkin.com). Keep it.
- Do not add real company names in code, docs, commits, or pull request text.
- The owner merges. Open the pull request and stop.
