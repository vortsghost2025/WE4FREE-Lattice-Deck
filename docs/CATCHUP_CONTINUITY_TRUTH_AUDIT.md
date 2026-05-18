# Catch-Up / Continuity Surface Truth Audit — Phase 4

## Pages Audited

- `/catchup` — Catch Me Up
- `/continuity` — Continuity / Restore Gate Pipeline

## Findings

### 1. Catch Up — Empty/Stale States

**Current behavior**: When no data is available, the page shows:
- Loading spinner + "Loading summary..."
- Error card with retry button if fetch fails
- "No data" fallback for individual lane cards in Lane Summary

**Assessment**: States are represented honestly. No false positives.

### 2. Catch Up — Partial Data

If `/api/briefing` returns without certain sections (e.g. no `sinceLastChecked`), the page shows fallback text like "No recent activity". These are explicit and don't overclaim. No change needed.

### 3. Continuity — Data Freshness

**Current behavior**: Each continuity state shows `lastUpdated` as an ISO timestamp. The card section shows "Last updated: ..." per lane. No explicit "stale" warning if data is old.

**Issue**: If the `/api/continuity` endpoint returns data that hasn't refreshed recently, there's no visual indication of staleness beyond reading the timestamp.

**Mitigation**: Not implemented in this pass. Adding staleness detection would require a threshold constant and a visual indicator (e.g. yellow/orange warning on cards older than N minutes). This is a future enhancement.

### 4. Continuity — Provenance Visibility

**Before**: Cards showed no provenance at all. The metric cards, Gate Pipeline, and Blockers & Alerts appeared to be authoritative without any indicator.

**After**: All continuity cards now display provenance badges from the response's `_provenance` field, matching the pattern used by the overview and catch-up pages.

### 5. Verified Fact vs. Inferred State

All data on catch-up and continuity pages is derived from the same `syncHeadlessData()` source. The distinction between "verified fact" and "inferred state" is the same as the data source: live headless observations vs. computed derivations. The provenance badge system (`LIVE`/`PARTIAL`/`ERROR`/`MOCK`) communicates this at the card level.

## Summary

| Page | Honest states? | Provenance visible? | Staleness indicated? | Changes made |
|------|---------------|---------------------|---------------------|--------------|
| `/catchup` | Yes | Yes (already had badges) | Timestamp only | No changes needed |
| `/continuity` | Yes | **Was no, now yes** | Timestamp only | Added provenance badges to all cards |
