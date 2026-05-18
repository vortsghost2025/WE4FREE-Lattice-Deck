# Control Plane Summary Contract

Generated: 2026-05-16T22:09-04:00
Phase: 3 of docs/may161005pm.txt

## What the Deck Actually Trusts

The Control Plane summary ingestion chain is:

```
latest-summary.json (file on disk, ../WE4FREE-Control-Plane/headless-observations/)
  → syncHeadlessData() (headless-sync.ts)
    → reads file via fs.readFileSync
    → validates required field: lanes (array)
    → checks file modification age against STALE_THRESHOLD_MS (10 min)
    → SSH to headless for KuCoin SESSION_STATE.json + heartbeat.json
    → returns HeadlessSyncResult with provenance LIVE/PARTIAL/ERROR + isStale + isMalformed flags
  → consumed by:
    → /api/briefing/route.ts (adds _observedAt + _meta with stale/malformed flags)
    → /api/continuity/route.ts (adds _provenance)
    → dataAdapter.ts → fetchStatus(), fetchLanes(), fetchContinuity()
```

## What It Refuses to Overclaim

| Condition | Provenance | Behavior |
|-----------|-----------|----------|
| File exists, valid, fresh, SSH OK | LIVE | Full data, 0 errors |
| File exists, valid, fresh, SSH fail | PARTIAL | KuCoin data nulled, errors list SSH failure |
| File exists, valid, STALE (>10 min) | PARTIAL | `all_healthy=false`, `services_down=["summary-stale"]` |
| File exists, MALFORMED (missing lanes) | ERROR | Empty lanes, malformed error in errors list |
| File missing | ERROR | Empty data, "not found" error |
| SSH return unparseable | PARTIAL | KuCoin session/heartbeat nulled, parse error in errors |

## Error Handling Improvements Added (Phase 3)

1. **Stale file detection** — `isFileStale()` checks `statSync().mtimeMs` against `STALE_THRESHOLD_MS` (10 min). When stale:
   - `isStale` flag set to `true`
   - Provenance downgraded to PARTIAL (or ERROR if file also missing)
   - `all_healthy` forced to `false`
   - `services_down` includes `"summary-stale"` marker
   - Error added: "latest-summary.json is stale"

2. **Schema validation** — `hasRequiredSummaryFields()` checks for `Array.isArray(summary.lanes)`. When missing:
   - `isMalformed` flag set to `true`
   - Provenance set to ERROR
   - Error added: "latest-summary.json is malformed — missing required fields"

3. **Stale/malformed metadata surfaced** via `_meta` in the briefing API response: `isStale`, `isMalformed`

## Test Coverage (Phase 3)

| Test | File |
|------|------|
| Valid summary → LIVE provenance | `headless-sync.test.ts` (existing) |
| Malformed summary → isMalformed=true, ERROR | `headless-sync.test.ts` (new) |
| Stale summary → isStale=true, PARTIAL | `headless-sync.test.ts` (new) |
| Stale summary forces all_healthy=false | `headless-sync.test.ts` (new) |
| Summary missing required fields → error message | `headless-sync.test.ts` (new) |

## Unresolved Gaps

1. **Duplicate reads** — `/api/briefing/route.ts` reads the summary file directly AND calls `syncHeadlessData()`. The route should be refactored to use only `syncHeadlessData()` data.
2. **No per-data-source stale thresholds** — Hardcoded 10 min for the whole summary. Different data sources (monitoring lanes vs KuCoin trading) have different acceptable staleness windows.
3. **SSH failure not independently surface-able** — When SSH fails, PARTIAL is set but the frontend can't distinguish "SSH failed" from "data stale" without inspecting the errors array.
4. **No retry or refresh mechanism** — If the file is stale, the frontend shows PARTIAL but has no way to trigger a re-read or alert the headless system.
