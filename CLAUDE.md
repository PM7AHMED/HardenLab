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

## Source hierarchy (never invent a value)
1. Primary: the course book `sources/book-rajan-heat-treatment.pdf`. This is Rajan, Sharma and Sharma, *Heat Treatment: Principles and Techniques*, Chapter 6, printed pages 108-122. **PDF page = printed page + 16.**
2. Secondary: `sources/lecture-04-hardenability.pdf`. Use it only where the book gives no value. Lecture pages are cited by the page number printed in the slide footer ("Page N" is PDF page N + 1).
3. Never invent a value. If neither source gives it, the value is absent or explicitly `illustrative`.
4. Never quote the book verbatim. Paraphrase in Arabic and cite the printed page.
5. Read the sources visually: render the pages as images. Text extraction scrambles tables and figures. Use the text layer only to cross-check a visual reading. Do not rely on memory of other books.

## Provenance (every displayed value carries one badge)
| badge | meaning |
|---|---|
| `book-table` | a value printed in the book (a table cell or a number stated in the text) |
| `book-figure` | digitized from a book figure; always shown with that figure's reading uncertainty |
| `lecture` | from lecture 04 (secondary) |
| `computed` | computed in `src/lib`; show the formula used |
| `illustrative` | a teaching example with no source value; it must never be presented as data |

The type is `Provenance` in `src/data/types.ts`. Each data item also carries a `SourceRef` (document, table/figure/text id, printed page, PDF page).

## Code layout
- `src/data/book/`: one file per book item (table, figure or fact list). Each file carries its figure/table number, printed page, a short Arabic description and its provenance.
- `src/data/lecture/`: lecture 04 data (secondary).
- `src/data/audit.ts`: printed values that break their table's pattern, and inconsistencies in the book's worked examples or figures. **Never change a printed value silently.** Keep the printed value, then record the expected value, the reason and the page in the audit.
- `src/lib/`: all science. Pure TypeScript, no React, each module with Vitest tests. Components never compute science. They call `src/lib` and display the result with its provenance.
- `src/state/`: Zustand stores (UI state only).
- `tools/digitize/`: the Python scripts that generated the `fig6_*.ts` files from the PDF's vector paths (see its README).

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
- Check the DOM first (accessibility tree or page text). Take screenshots only when a visual check is really needed.
- Take at most the number of screenshots each phase allows. When a phase states none, take none.
- If the browser page is hidden or throttled, stop and ask the user instead of retrying.
