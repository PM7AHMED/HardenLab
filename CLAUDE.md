# HardenLab: project rules

Every session follows these rules. When a rule and a request conflict, say so before acting.

## Purpose
HardenLab is a hardenability lab for materials engineering students in the heat treatment course.
- The UI is Arabic and right-to-left (`<html lang="ar" dir="rtl">`).
- English appears only for symbols (DI, Dc, H, J, HRC, Rc), units (in, mm, wt%, °C/s) and steel grades (AISI 4145, 4145H).

## Stack
Vite + React + TypeScript + Tailwind CSS v4 + Zustand + Vitest. The app is a PWA built with vite-plugin-pwa, `registerType: 'prompt'`: a new version installs only after the user accepts it (see `src/state/pwaStore.ts`).
- `npm run typecheck`, `npm test`, `npm run build` must all pass before work is reported as done.
- The git branch is `main`.

## Visual identity: 'Quench gradient'
- Light lab-paper look: background `#F3F5F7` with a faint engineering grid (8 px minor, 40 px major), surfaces `#FFFFFF`, ink `#142033`, muted text `#5B6576`, hairlines `#E3E7EC`. The light theme is the default. A theme toggle in the rail offers light / dark / system (system follows `prefers-color-scheme`); the choice is kept in `src/state/themeStore.ts` through the safe storage wrapper and applied as `<html data-theme>`. Print always uses the light theme.
- Tokens live as CSS variables in `src/index.css` and are exposed to Tailwind through `@theme inline` (`bg-paper`, `bg-surface`, `text-ink`, `text-muted`, `border-hairline`, `bg-action`, ...). Components never hard-code these colours.
- Hardness ramp, used everywhere a hardness is drawn: indigo `#2E2A7A` at 65 HRC -> teal `#1E9A8A` at 45 HRC -> sand `#D8B36A` at 20 HRC, interpolated in OKLCH (`hardnessColor` in `src/theme/ramp.ts`).
- The 50% martensite level is always a dashed indigo line.
- Action colour: water-jet blue `#0B8FC7`.
- Fonts: IBM Plex Sans Arabic for text, JetBrains Mono for numbers (`.num`). Both are self-hosted from `@fontsource` packages; no font is loaded from the network.
- Provenance badges are small pills next to every value. Each pill opens a popover with the source, the printed page (and PDF page), the formula for `computed` values (an Arabic wording from `src/i18n/formula.ts`, then the symbolic form), and the reading uncertainty for digitized values (`src/components/ProvenanceBadge.tsx`).
- Motion: state changes animate over 0.3-0.8 s, never in one frame. `prefers-reduced-motion` turns animation off (global rule in `src/index.css`).

## Target devices
- The desktop (1366-1920 px wide) is the primary target. Design, QA and screenshots are done at desktop widths.
- Phones are secondary: every page must open without horizontal scroll (from 360 px), but later phases do no phone-specific design work, take no phone screenshots and do no phone QA.
- Keep the phone navigation as it is (bottom bar with the 4 main pages and the 'more' sheet).

## UI rules
- Pages: الرئيسية، تجربة جوميني، من جوميني إلى القطعة، طريقة غروسمان، من التركيب، العوامل، اختيار الفولاذ، المصادر والطريقة، التقرير (`src/app/pages.ts`). Phone (below 1024 px): a bottom bar with the 4 main pages and a 'more' sheet. Desktop: a side rail on the start side, with the theme toggle at its foot. The layout opens without horizontal scroll from 360 px wide.
- Every UI string lives in `src/i18n/ar.ts`.
- Logical CSS properties only (`ms-`, `pe-`, `start-`, `text-start`, `border-s` ...), never left/right.
- Every displayed number goes through `src/i18n/format.ts` (Western digits, LTR isolates, inch and mm together).
- Student experiments (`src/state/experimentsStore.ts`, persisted through the safe wrapper in `src/state/safeStorage.ts`) and the read-only book curves (`src/state/bookCurves.ts`, Fig 6.9) are kept apart; book curves are never stored, exported or imported as student data.

## Source hierarchy (never invent a value)
1. Primary: the course book `sources/book-rajan-heat-treatment.pdf`. This is Rajan, Sharma and Sharma, *Heat Treatment: Principles and Techniques*, Chapter 6, printed pages 108-122. **PDF page = printed page + 16.**
2. Secondary: `sources/lecture-04-hardenability.pdf`. Use it only where the book gives no value. Lecture pages are cited by the page number printed in the slide footer ("Page N" is PDF page N + 1).
3. Never invent a value. If neither source gives it, the value is absent or explicitly `illustrative`.
4. Never quote the book verbatim. Paraphrase in Arabic and cite the printed page.
5. Read the sources visually: render the pages as images. Text extraction scrambles tables and figures. Use the text layer only to cross-check a visual reading. Do not rely on memory of other books.

## Provenance (every displayed value carries one badge)
| badge | meaning |
|---|---|
| `book-table` | a value printed in a table of the book (a table cell) |
| `book-text` | a fact, number or worked example from the book's text (or a figure caption), paraphrased; Arabic label 'نص الكتاب' |
| `book-figure` | digitized from a book figure; always shown with that figure's reading uncertainty |
| `lecture` | from lecture 04 (secondary) |
| `computed` | computed in `src/lib`; show the formula used |
| `input` | a value the user sets (for example the pointer position); Arabic label 'إدخال' |
| `illustrative` | a teaching example with no source value; it must never be presented as data |

The type is `Provenance` in `src/data/types.ts`. Each data item also carries a `SourceRef` (document, table/figure/text id, printed page, PDF page).

## Code layout
- `src/data/book/`: one file per book item (table, figure or fact list). Each file carries its figure/table number, printed page, a short Arabic description and its provenance.
- `src/data/lecture/`: lecture 04 data (secondary).
- `src/data/audit.ts`: printed values that break their table's pattern, and inconsistencies in the book's worked examples or figures. **Never change a printed value silently.** Keep the printed value, then record the expected value, the reason and the page in the audit.
- `src/lib/`: all science. Pure TypeScript, no React, each module with Vitest tests. Components never compute science. They call `src/lib` and display the result with its provenance.
- `src/lib/formulas.ts`: the catalogue of every formula string the engine attaches to a value. Engine and UI code never write a formula literal; each catalogue entry has an Arabic wording in `src/i18n/formula.ts`, and `src/i18n/formula.test.ts` fails if one is missing.
- `src/state/`: Zustand stores (UI state and student data only).
- `src/i18n/`: Arabic strings (`ar.ts`) and the number format helper (`format.ts`).
- `src/theme/`: the hardness ramp. `src/app/`: the shell and page list. `src/components/`, `src/pages/`: React UI.
- `tools/digitize/`: the Python scripts that generated the `fig6_*.ts` files from the PDF's vector paths (see its README).
- `tools/overflow/`: the overflow sweep run in the browser pane at 1366, 1440 and 1920 px (see its README); it must report nothing before a layout change is done.

## Units
- The book uses inches. Jominy positions are in sixteenths of an inch.
- Store inches internally in `src/lib` and in app state.
- Data files keep the axis unit the book printed (for example 1/16 in, or mm for Fig 6.9). The unit is declared in each file's axis metadata, and values are converted only through `src/lib/units.ts`.
- Show inch and mm together. 1/16 in = 1.5875 mm; 1 in = 25.4 mm.

## Arabic text rules (enforced by `checkArabicText` in `src/lib/arabicText.ts` and its tests)
- No `و` directly before a Latin token or a number. Rephrase, use `،`, or put an Arabic word in between.
- No full stop directly after a Latin token or a number. End the sentence with an Arabic word.
- Western digits only (0-9), never Arabic-Indic digits.
- Numbers and Latin tokens are wrapped in LTR isolates (U+2066 ... U+2069). Write data strings through `ar('...')`, which inserts the isolates.

## Digitized figures
- Every curve has at least 12 points.
- Calibrate each axis from its labelled ticks. Store the tick table (value, page position, labelled or not, used or not) and the calibration model (`linear-lsq` or `piecewise-linear`) in the figure file.
- Record a reading uncertainty per figure, in data units per axis.
- The Fig 6.10 Jominy axis is not linear. It is calibrated piecewise from every labelled grid line.
- Data in the curves is a reading of the drawing. Where the drawing disagrees with the book's text or tables, the disagreement goes into `audit.ts`. It is never "corrected" in the curve.

## Sources and secrets
- `sources/` and `*.pdf` are in `.gitignore`. They are never committed, never imported, never copied to `public/`, and never precached by the service worker.

## Usage rules for sessions
- Every phase ends with a git commit of its work on `main`, made once `npm run typecheck`, `npm test` and `npm run build` pass.
- Check the DOM first (accessibility tree or page text). Take screenshots only when a visual check is really needed.
- Take at most the number of screenshots each phase allows. When a phase states none, take none.
- If the browser page is hidden or throttled, stop and ask the user instead of retrying.
