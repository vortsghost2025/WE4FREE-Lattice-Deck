# Developer Maintainability Pass — Phase 8

## Changes Made

### 1. Duplicate `getProvenance()` → Shared Utility

**Before**: Three identical copies of `getProvenance()` existed:
- `src/app/page.tsx` (local function)
- `src/app/catchup/page.tsx` (local function)
- `src/app/continuity/page.tsx` (missing entirely — no provenance on cards)

**After**: Created `src/lib/utils/provenance.ts` — shared helper imported by all three pages.
- Benefits: single source of truth, new routes import one line, type-safe via `ProvenanceLabel`

### 2. Dead Code Identified

**`fetchBriefingData()` in `dataAdapter.ts`** — This function exists and is tested (`tests/dataAdapter/briefing.test.ts`) but is not called by any route handler. The `/api/briefing` route has its own separate pipeline that calls `syncHeadlessData()` directly.

**Decision**: Left in place. The function serves as a test harness for the briefing pipeline and has valid test coverage. Removing it would also require removing or rewriting 7 tests. Not low-risk, and the dead code has no negative impact.

### 3. `ContinuityResponse._provenance` Optional

Made `_provenance` optional in `ContinuityResponse` type since `fetchContinuity()` (the factory function) doesn't set it — it's enriched at the route level. This matches the pattern where the source-of-truth function doesn't need to know about wire-format fields.

### 4. Route h1 Consistency

All major route pages now follow the same heading pattern:
```
<h1 className="text-2xl font-bold text-neutral-100">Title</h1>
<p className="text-sm text-neutral-400 mt-1">Orientation copy</p>
```

Previously, some pages had sr-only h1s, some had h2s, and `/catchup` and `/settings` had none at all.

## Cross-Reference Notes

- `docs/PROVENANCE_SURFACE_HARDENING.md` describes all provenance surface changes in detail
- `docs/DISPLAY_AND_PROVENANCE_CONTRACT.md` documents the display/provenance state contracts
- `tests/utils/provenance.test.ts` and `tests/components/provenance-badge.test.tsx` validate the shared helpers

## Not Done (Future)

- Extracting `timeAgo()` from `messaging/page.tsx` — small function, only used once, not worth extraction overhead
- Consolidating `eventTypes` records (timeline page, overview page both define type-to-color maps) — risky without testing visual parity
