# Keyword Tracker

A clickable front-end prototype of a keyword rank tracker. The table is the chart: days that share a rank join into one cell.

[Try it →](https://keywords.sergushkin.dev)

**Status:** all data is mocked in TypeScript. There is no backend.

[![The rank table for 4–24 September. Days with the same rank are one cell, so a flat run is a wide block and a jumpy run is a row of narrow cells.](./docs/hero.png)](https://keywords.sergushkin.dev)

[![The date field switches from the last 3 weeks to the last 7 days, then the last 2 weeks. The merged cells and the averages follow the window.](./docs/period.gif)](https://keywords.sergushkin.dev)

The still is the default three weeks. The GIF changes that window.

A product summary and a table of events and keywords for 4–24 September 2026.
Consecutive days with the same rank join into one cell, so a long flat run reads
as stability and a row of narrow cells reads as volatility. Rank is drawn as a
dot on white. A larger dot is a better position. The accent marks a
sharp drop and the selected cell.

## What it is

The page shows one product, **Hydrating Cream Cleanser, Fragrance Free, 12 fl oz**,
with the chips `B0CKIN0001`, Coupon, and Best seller, a current price of $75.00,
and a 10% discount. The filters read Miami, USA and Last 3w · Sep 4 – Sep 24.
The date field can switch that window to the last 7 days or the last 2 weeks.

Under that, the table's accessible name is "Keyword ranks and events,
4 September 2026 to 24 September 2026". The columns are select, Events, Label,
Av.Rank, and one column per day. The newest day is on the left. 24 September
is marked today in the column header. Weekend headers use
`text-fg-quaternary`. At a wide window the first four columns stay fixed while
the days scroll. On a narrower window the label column is dropped, and on a
phone the average is dropped too, so the rank runs stay on screen. The keyword
name stays fixed. Below 640px the icon rail is hidden.

The seed is ten keywords in `src/data/keywords.ts` and two events in
`src/data/events.ts`: Prime Day prep (5–11 September) and Price test $69
(9–16 September). A keyword shows its first two labels, then a `+N` chip when
there are more. Average rank is the mean of the days in the current window
that have a rank, to one decimal, or an em dash when every day is empty.

The Position legend runs from 1 to 100+. Hovering it, tapping it, or
pressing Enter on it opens a popup titled "Definition: Amazon position", with
ticks at 1, 5, 15, 40, 70, and 100+. It says that a lower number is better,
what 100+ means, and what an empty cell means. Escape, or a tap elsewhere,
closes it. The timeframe line follows the date field: "Timeframe: 1 week",
"2 weeks", or "3 weeks".

Design case study: [Dribbble — Keyword Tracker](https://dribbble.com/shots/27680234-Design-Case-Study-4-Keyword-Tracker).

## How the cells work

`toRuns` in `src/lib/runs.ts` joins consecutive equal values into one cell.
`displayOrder` reverses the series first, so a run is consecutive days on
screen, newest at the left. The same rank with a different value between the
two days stays two cells. Consecutive days with no rank merge with each other
and stay separate from a numbered rank. A missing rank is an empty cell with a dash.

`src/lib/rankColor.ts` maps a rank onto six steps. `src/lib/rankDot.ts` turns
that step into a dot diameter. A lower rank number gets a larger dot.

| Rank | Step |
| ---- | ---- |
| 1–5 | 1 |
| 6–15 | 2 |
| 16–40 | 3 |
| 41–70 | 4 |
| 71–100 | 5 |
| 100+ | 6 |

The Position legend shows those six dot sizes. An empty cell is a missing
rank. The shampoo drop on 20–21 September is the marked cell.

A merged rank cell's accessible name is the rank, the dates, and the length
when the run is longer than a day, for example "Rank 3, 12–15 September, 4
days". A missing rank reads "No rank" plus the dates. An event bar reads the event
name and the span. Hovering the bar shows the name and the date range, and the
label is drawn on the bar when the span is wide enough to fit it.

Hovering or focusing a keyword name opens a small chart of that keyword's
ranks for the days on screen. Older days are on the left. A lower rank sits
higher. A soft gradient fills under the line, the best rank is marked, and
today is a dot. Empty days leave a gap. The line draws in when the popover
opens, and reduced motion shows it already drawn. The text under the chart
reads the best rank and today's rank, for example "best 3, today 71" for
shampoo. That sentence is also the name cell's description.

## Using it

Theme starts light. The top-bar button switches between light and dark for
this visit.

| Control | What it does |
| ------- | ------------ |
| Date field | Switches the window: Last 7d, Last 2w, or Last 3w. The day columns ease in and out. Merged runs, averages, event bars, and the legend timeframe follow that window. The rows for the biggest gain and the biggest drop highlight for a moment. |
| Search keywords | Filters the keyword rows by name. Case does not matter. The matched letters are marked, and the count rolls. No match keeps the table height and offers Clear filter. Clearing the field shows every keyword. Global events stay. |
| Keyword name | Hover or focus opens that keyword's rank trend for the days on screen. |
| Keyword checkbox | Selects that row. A bar then shows the count, Select all, and Deselect all. |
| Global events / Keywords | Collapses that group. Both start open. |
| `skin care` | The only keyword with sub-rows. Expanding it shows PPC Sales, Brand Analytics, SQP Market share (with a % suffix), and an Amazon's Choice bar from 10–17 September. |
| Add → New event, or `E` | Opens the New event drawer. `E` does nothing while focus is in a field. |
| Add → New keyword | Opens the New keyword drawer: a name and optional labels. A name that is already in the table is refused. The keyword is added at the top with no ranks, so its days are empty and its average is a dash. |
| Add → Remove added | Shows when you have added something. Removes your keywords and events and leaves the seeded table. |
| Day headers, while the event drawer is open | Drag to set the date range. The drawer shows the range, or "Select on the timeline" before that. |
| Create | Needs a name and a range. An empty label uses the name. Colors are purple, azure, amber, teal, and rose. The new event is added at the top of the list. |
| Fullscreen | Hides the icon rail, the top bar, the product card, and the footer, so the table gets the whole window. Press it again, or Escape, to come back. |
| Escape | Closes the drawer and clears the highlighted days. With nothing open, leaves fullscreen. |

New events and new keywords are kept in this browser, so they are still there after a
reload. Add → Remove added clears them. The theme lasts for this visit. The period lives in
the address (`?period=7d`, `14d`, or `21d`). Reloading brings back the light theme, and opens
the period from the address, or the three-week window when that value is missing or invalid.
Nothing else is stored, and there is no server.

## Export

Export downloads a CSV of the keyword rows and days on screen: the name filter and
the period both apply, newest day first. The events and the rows inside a keyword
are not in the file.

## On screen only

These are visible and do not change the keywords, the ranks, or the events:

- The top-bar Search field, including the ⌘K chip painted on it
- The product and location fields
- Position type, which only updates its own label (Organic, Sponsored, or Side-by-side)
- The D / W marks. D is shown highlighted. Neither letter is a button.
- The icon rail, the bell, US · USD, and the avatar
- Create list, Add to favourites, and Delete on the selection bar

## Running it

```bash
npm install
npm run dev
```

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

`npm test` runs the unit tests in `src/lib/*.test.ts` (merged runs, the six
rank bands, the rank dot sizes, the time windows, the rank roll, arrow-key
movement, the rank-change summary, and the keyword rank trend). `npm run lint` runs oxlint.
CI installs with `npm ci` on Node 22, then runs typecheck, lint, test, and the
production build. A separate cost-guard check fails the pull request if
middleware, a proxy, on-demand rendering, an Edge Open Graph route, or
unguarded image optimization shows up.

## Built with

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-06B6D4?style=flat&logo=tailwindcss&logoColor=white)

## License

MIT licensed. Copyright (c) 2026 sergushkin.com. See [LICENSE](./LICENSE).

The footer of the app reads "MIT licensed · Clickable prototype" and credits
[Denys Sergushkin](https://sergushkin.dev).

## Live demo

Try it at [keywords.sergushkin.dev](https://keywords.sergushkin.dev).
