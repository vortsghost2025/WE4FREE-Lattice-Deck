# Home Briefing Truth Review

Generated: 2026-05-16T22:09-04:00
Phase: 2 of docs/may161005pm.txt

## Old Behavior

- All 5 briefing cards used the same `getProvenance(briefing)` label — no per-card distinction
- `_meta` (host_uptime, host_load, services_down, all_healthy) existed in the API response but was never displayed
- `_observedAt` did not exist in the API response — no way to show data freshness
- No freshness indicators (time since observation) on any card
- SourceKind badges did not exist — only ProvenanceBadge (LIVE/MOCK/PARTIAL/ERROR) was shown
- When headless summarizer was unavailable, the ERROR response returned placeholder data but no error state was visible beyond the provenance badge

## New Behavior

1. **System Health Bar** added below the title, showing:
   - Overall system health (healthy/degraded/critical) with color-coded dot + label
   - Host uptime (from `_meta.host_uptime`)
   - Host load (from `_meta.host_load`)
   - Services down count (from `_meta.services_down`) — shown in red when present
   - Last observed timestamp (from `_observedAt`)
   - Non-LIVE provenance indicator (yellow badge text when PARTIAL/ERROR)

2. **Per-card data truth** — each card now receives its own `sourceKind` and `observedAt` computed via `computeDataTruth()`, rendering as:
   - `SourceBadge` (Live/Derived/Mock/Static/Stale/Unavailable/Unknown) in the card header
   - `FreshnessMarker` (green/orange dot + "Xm ago") showing last observation freshness

3. **API route enriched** with `_observedAt` field from `summary?.generated_at_iso`, enabling freshness tracking across the whole page.

## Cards Audited

| # | Card | Source | SourceKind | Freshness | Notes |
|---|------|--------|-----------|-----------|-------|
| 1 | Since You Last Checked | Headless summary events | live (or unavailable on ERROR) | `_observedAt` | Events rendered with timestamps, summary string shows lane activity |
| 2 | Active Right Now | Headless summary lane identity | live (or unavailable on ERROR) | `_observedAt` | Lane status dots + count summary. KuCoin status from heartbeat |
| 3 | Needs Sean | Computed from lane identity + alerts + services_down | derived (or unavailable on ERROR) | `_observedAt` | Decisions/blockers/warnings computed from raw lane data |
| 4 | Autonomy Progress | Computed from lane stats + pass rates | derived (or unavailable on ERROR) | `_observedAt` | Per-lane pass rates + overall average |
| 5 | Most Important Insight | Computed from all data + pattern detection | derived (or unavailable on ERROR) | `_observedAt` | Headline/body/action computed by route logic |

## Cards That Could Imply "Live" Without Proof

- **All cards** now carry explicit SourceBadge + FreshnessMarker, removing ambiguity
- The System Health Bar surfaces the actual observation timestamp and services_down count
- When headless summarizer is unavailable, placeholder data carries ProvenanceBadge=ERROR

## Evidence

- `src/app/api/briefing/route.ts` — added `_observedAt` field (line ~285)
- `src/components/ui/card.tsx` — added `sourceKind`, `observedAt`, `showFreshness` props with SourceBadge + FreshnessMarker
- `src/app/page.tsx` — added System Health Bar, per-card `cardTruth()` computation, SourceBadge + FreshnessMarker on all 5 cards
- `bun run typecheck` — 0 errors

## Unresolved Gaps

1. **Per-card freshness is not truly per-card** — all cards share the same `_observedAt` from the summary's `generated_at_iso`. Per-card freshness would require per-card timestamps from the backend.
2. **`STALE` provenance still not emitted** — `_observedAt` enables freshness computation client-side, but `computeDataTruth` currently maps LIVE provenance + stale observedAt → `sourceKind='stale'`. This works but the backend never sets `_provenance: 'STALE'` itself.
3. **`_meta.host_load` format is raw** — the headless summarizer may emit load as a string like "0.5 1.0 0.8" (uptime-style). Not formatted for display, but shown as-is.
4. **No stale threshold configured** — `STALE_THRESHOLD_MS` in data-truth.ts is hardcoded at 5 minutes. No per-data-source stale threshold.
