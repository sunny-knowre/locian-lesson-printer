# Locian Lesson Printer — Claude Notes

## What this project does
Internal tool to browse course curricula and print lesson problem sets. Fetches data from a MySQL DB and renders sinod content in the browser.

## Sinod rendering — strict width rule
Sinod content **must render at exactly 596px**. Even a 1px difference causes line-wrap changes.

The sinod container itself is `width: 100%` so all surrounding chrome must be accounted for:

```
column width = 596px (sinod) + padding * 2 + border * 2
```

Current card chrome:
- `.problem-body` padding: `10px` → 20px total horizontal
- `.problem-card` border: `1px` → 2px total horizontal
- **Column width: 618px** (596 + 20 + 2)

If card padding or border ever changes, update the grid column width by the same delta.

## Sinod font stack
From locian-client `/public/sinod.css`:
```css
font-family: "Symbola Brackets", "Nanum Barun Gothic Symbols", 'KaTeX_Main',
             "Nanum Barun Gothic", "Times New Roman", Symbola;
font-size: 20px;          /* default / elementary */
font-size: 18px;          /* high school: class sinod-presentation-mode-highschool */
line-height: 25px;        /* .sinod.solution / .sinod.answer */
```

## Sinod container class
Always render sinod into a div with class `container-for-sinod`. This resets all CSS defaults (margin, line-height, text-size-adjust) to isolate sinod from page styles — mirrors locian-client `src/theme/global.css:78-85`.

## Layout
Two-column grid (`618px 618px`, gap 16px) in both the preview panel and the print page. Total content width: 1252px. Use landscape orientation for printing.

## API endpoints
| Endpoint | Purpose |
|---|---|
| `GET /api/curriculum?t_no=<id>` | Chapter/lesson tree for a course |
| `GET /api/lesson-problems/:lessonId` | All problems for a lesson |

`lesson-problems` returns: `[ { name, patterns: [ { name, problems: [ { unitId, question, solution, ... } ] } ] } ]`

## DB grouping note
Groups and patterns are keyed by numeric ID in the Map (safe against null names), not by name. The card breadcrumb header (`Group › Pattern · Unit ID`) provides the visual grouping — no server-side name-merging needed.

## Running
```bash
npm start       # port 3334
npm run dev     # auto-reload
```
Requires `.env` with `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `PORT`.
