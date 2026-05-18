OUTPUT_PROVENANCE:
  agent: lattice-deck-deep-autonomy-agent
  lane: lattice-deck
  generated_at: 2026-05-16T21:15:00-04:00
  session_id: lattice-deck-deep-autonomy-packet
  target: docs/OUTPUT_LISTING_ROOT_CAUSE_AND_FIX.md

# Phase 1 — Root Cause Analysis: "Output Is Not Listed as Expected"

## Executive Summary

The operator's concern — "output is not listed as expected" — traces to **6 distinct issues**, 3 of which have been fixed. The remaining 3 are architectural gaps requiring future work.

---

## Issue 1 (FIXED): Briefing Cards Hardcode `provenance="MOCK"`

**Root cause**: `src/app/page.tsx` hardcoded `provenance="MOCK"` on all 5 Card components (lines 85, 150, 179, 211, 242) instead of reading the `_provenance` field from the `/api/briefing` API response.

**Effect**: Every briefing card displayed a "MOCK" badge regardless of actual data freshness. The operator sees "MOCK" everywhere — this single issue alone would make all output feel untrustworthy.

**Fix**: Added `getProvenance()` helper function (line 12-17) that reads `_provenance` from the API response and returns `'LIVE'|'PARTIAL'|'ERROR'|'MOCK'`. All 5 Card components now pass `provenance={getProvenance(briefing)}`.

**File**: `src/app/page.tsx`
- Added: `function getProvenance(data)` (lines 12-17)
- Changed: 5x `provenance="MOCK"` → `provenance={getProvenance(briefing)}`

**Before**: All cards showed MOCK badge even with live data.
**After**: Cards show LIVE/PARTIAL/ERROR badges matching actual headless data freshness.

---

## Issue 2 (FIXED): Kucoin Lane Missing from Settings

**Root cause**: `src/app/settings/page.tsx:141` hardcoded a 4-lane array `['Archivist', 'Library', 'SwarmMind', 'Kernel']` — kucoin was omitted.

**Effect**: Settings "Lanes Configured" showed 4 lanes while every other surface in the app showed 5 lanes. Inconsistent.

**Fix**: Added `'Kucoin'` to the array. Now 5 lanes + Control Plane.

**Before**: 4 lanes listed (archivist, library, swarmmind, kernel).
**After**: 5 lanes listed (archivist, library, swarmmind, kernel, kucoin).

---

## Issue 3 (FIXED): Settings "Mock Warnings" Label is Misleading

**Root cause**: `src/app/settings/page.tsx` button said "Show mock warnings" and `aria-label="Toggle mock and placeholder warnings"`, but the feature controls visibility of ALL non-LIVE provenance badges (MOCK, PARTIAL, STALE, ERROR), not just mock.

**Effect**: Operator could interpret "mock warnings" narrowly and not realize the toggle also hides PARTIAL, STALE, and ERROR badges — directly impacting output observability.

**Fix**: Changed button label to "Show provenance badges" and `aria-label` to "Toggle all provenance badges visibility".

**Before**: "Show mock warnings: ON/OFF" — implied only MOCK is affected.
**After**: "Show provenance badges: ON/OFF" — accurately describes behavior.

---

## Issue 4 (DOCUMENTED): Two Divergent Briefing Pipelines

**Root cause**: `src/app/api/briefing/route.ts` has 288 lines of its own briefing-building logic that duplicates `buildBriefingFromStatus()` in `src/lib/contracts/briefing.ts`. The route's logic reads raw headless data directly; `buildBriefingFromStatus()` takes pre-built API responses and is only used in tests.

**Pipeline A (live)**: `headless-sync.ts` + `latest-summary.json` → `/api/briefing/route.ts` inline logic → HTTP response → `page.tsx`
**Pipeline B (tested only)**: `dataAdapter.fetchBriefingData()` → `buildBriefingFromStatus()` → only hit in `tests/contracts/briefing-shape.test.ts`

**Risk**: The two pipelines can diverge. Pipeline A has no test coverage. Pipeline B has 7 tests but is not called at runtime.

**Recommendation**: Either (a) refactor the route to delegate to `buildBriefingFromStatus()`, or (b) add tests for the route's inline logic and mark Pipeline B as deprecated.

---

## Issue 5 (DOCUMENTED): `artifactPath` Always Null

**Root cause**: `src/lib/services/git-commit-adapter.ts:97` hardcodes `artifactPath: null` in `transformCommitToTimelineEvent()`. Git commit data doesn't natively contain artifact paths.

**Effect**: The Timeline page shows "Artifact: —" for all events. The `TimelineEventContract` has the field but it's never populated.

**Recommendation**: Either (a) remove `artifactPath` from the contract as premature abstraction, or (b) implement a commit-subject-to-artifact-path mapping convention (e.g., `feat(#123):` → link to issue #123).

---

## Issue 6 (DOCUMENTED): Surface Matrix is 100% Hardcoded Mock Data

**Root cause**: `src/app/matrix/page.tsx:42-67` defines `matrixData` as a static literal. No API route, no data adapter, no real data pipeline exists for the matrix. The `useData()` hook is imported but only used for `lanes`/`data` which are never rendered. Kucoin is already present in `entityNames` (4 lanes → 6 entities) but the mock data still only has 4 entity rows.

**Effect**: The Matrix page shows fabricated data that doesn't reflect real headless state. The `provenance="MOCK"` badge on the detail card is accurate — this IS mock data — but there's no way to see real surface-entity relationships.

**Recommendation**: This is the single largest gap. A new API route (`/api/matrix`) and data adapter would be needed to surface real surface-lane intersection data from the headless observations. For now, the MOCK badge is truthful.

---

## Verification

- `bun run lint`: PASS (0 errors) — verified with all above changes applied
- `bun run typecheck`: PASS (0 errors) — verified with all above changes applied
- `bun run test`: PASS (64/64) — verified with all above changes applied
- `bun run build`: FAILS — pre-existing Next.js 16 worker crash on Windows (STATUS_BREAKPOINT), not caused by these changes

---

## Summary

| Issue | Severity | Status |
|-------|----------|--------|
| Briefing cards show MOCK for all data | HIGH | FIXED |
| Kucoin missing from Settings lanes | LOW | FIXED |
| "Mock warnings" label misleading | LOW | FIXED |
| Two briefing pipelines diverge | MEDIUM | DOCUMENTED |
| `artifactPath` always null | MEDIUM | DOCUMENTED |
| Surface matrix fully hardcoded mock | HIGH | DOCUMENTED |
