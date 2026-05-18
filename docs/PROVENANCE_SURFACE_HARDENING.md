# Provenance Surface Hardening — Phase 1

## Routes/Surfaces Checked

| Route | Surface | Current Behavior | Issue Found | Changes Made |
|-------|---------|-----------------|-------------|--------------|
| `/` | Overview cards (6) | Cards show provenance via `getProvenance(briefing)` | Local `getProvenance` duplicate across files | Extracted to shared `@/lib/utils/provenance.ts` |
| `/catchup` | Catch Me Up cards (5) | Cards show provenance via local `getProvenance()` | Duplicated function | Switched to shared import |
| `/continuity` | Green/Yellow/Red/Avg Pass Rate, Gate Pipeline, Blockers & Alerts | No provenance on any card | `_provenance` existed in response but was not displayed | Added `provenance={getProvenance(data)}` to all 6 cards |
| `/continuity` | API response | `ContinuityResponse` type lacked `_provenance` | Type contract gap | Added `_provenance` field to `ContinuityResponse`, route now attaches it |
| `/matrix` | Detail card | `provenance="MOCK"` hardcoded | Semantically correct (hardcoded data) but no legend to help user interpret the code annotation | Added state color legend above detail card |
| `/settings` | Data Provenance card | Shows badge legend, toggle works | No code issue — verified adequate | — |
| `/api/briefing` | Response | Already returns `_provenance` | Verified adequate | — |
| `/api/continuity` | Response | Now attaches `_provenance` from `syncHeadlessData()` | Was missing entirely | Added in route handler |

## Code Changes

- **`src/lib/utils/provenance.ts`** — Created shared `getProvenance()` helper
- **`src/lib/contracts/types.ts`** — Added `_provenance?: 'LIVE' | 'PARTIAL' | 'ERROR' | 'MOCK'` to `ContinuityResponse`
- **`src/app/api/continuity/route.ts`** — Attaches `_provenance` from `syncHeadlessData()` to response
- **`src/app/page.tsx`** — Imports `getProvenance` from shared helper
- **`src/app/catchup/page.tsx`** — Removed local `getProvenance()`, uses shared import
- **`src/app/continuity/page.tsx`** — Added `getProvenance` import, passes provenance to all cards
- **`src/app/matrix/page.tsx`** — Added state color legend above detail card

## Remaining Unresolved

- Matrix detail card still hardcodes `provenance="MOCK"` — the matrix data is entirely hardcoded, so this is accurate. When a live data feed replaces the hardcoded matrix, provenance should be derived from the feed.
- MOCK, PARTIAL, STALE are all valid provenance labels in the badge system but `getProvenance()` currently maps unknown labels to MOCK. STALE is never returned by any route — this is correct since no route generates STALE data.
