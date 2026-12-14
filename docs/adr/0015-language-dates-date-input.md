# 0015. Language, dates and the date input

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3) — revised 2026-12-14: server date computed in C# (ADR-0016)      Date: 2026-12-13      Related: FR-050, FR-051, FR-018, FR-034 AC5–AC6, BR-07, BR-17, BR-18

## Context
Arabic default (RTL) and English (LTR), choice remembered on the device (BR-18); names / notes shown as entered
(BR-17); every date Gregorian, DD/MM/YYYY, Asia/Riyadh (BR-07); registration date = creation day in Riyadh time
even just after midnight (FR-018 AC1). Phase 02 found the browser's native date input shows the device format
(e.g. mm/dd/yyyy) — it cannot guarantee DD/MM/YYYY (screens.md §0, prototype limits).

## Considered options
**Translations**
| Option | Pros | Cons | Cost |
|---|---|---|---|
| **A. Own typed dictionaries (`ar.ts`, `en.ts`) + `t()` helper, `dir`/`lang` on `<html>`** | ~2 small files, as in the prototype; type check catches a missing key | No plural engine (not needed: messages avoid plurals) | Free |
| B. i18next / react-intl | Plurals, extraction tools | Dependency for two languages and ~300 strings | MIT |

**Date input (registration-date filter)**
| Option | Pros | Cons | Cost |
|---|---|---|---|
| A. Native `<input type="date">` | Free, accessible | Display format follows the device → breaks BR-07 / FR-051 AC1 | Free |
| **B. Text field with DD/MM/YYYY mask + validation, plus a small calendar popover we build (keyboard accessible)** | Always DD/MM/YYYY in both languages; no dependency | We build and test it (NFR-013) | Free |
| C. `react-day-picker` + text field | Mature calendar, RTL support | Dependency; still need our own DD/MM/YYYY text field | MIT |

## Decision + why
Translations **A**; date input **B** (C is the fallback if the keyboard tests show our calendar is weak).
Dates: stored as `YYYY-MM-DD` (date only) computed in C# as `DateOnly` from the injected `TimeProvider` (.NET) converted with `TimeZoneInfo` "Asia/Riyadh" (UTC+3, no daylight saving; Windows id "Arab Standard Time" as fallback)
on the **server** at creation; displayed by one `formatDate()` → `DD/MM/YYYY`, Western digits in both languages
(design decision DD-06).

## Consequences
- FR-018 AC1 test: create at 23:59 and 00:01 Riyadh time with a mocked clock → the Riyadh date.
- Category names come from the record in the user's language (DEC-05); asset names / notes are never translated.
