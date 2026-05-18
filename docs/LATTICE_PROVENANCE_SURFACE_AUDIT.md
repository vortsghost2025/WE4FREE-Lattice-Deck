OUTPUT_PROVENANCE:
  agent: lattice-deck-deep-autonomy-agent
  lane: lattice-deck
  generated_at: 2026-05-16T21:45:00-04:00
  session_id: lattice-deck-deep-autonomy-packet
  target: docs/LATTICE_PROVENANCE_SURFACE_AUDIT.md

# Phase 3 — Provenance / Observability Surface Audit

## Current Provenance Architecture

The provenance system has three layers:
1. **Data level**: `_provenance` field on API responses (`'LIVE'|'PARTIAL'|'ERROR'`)
2. **Component level**: `ProvenanceBadge` renders `ProvenanceLabel` (`'LIVE'|'MOCK'|'PARTIAL'|'STALE'|'ERROR'`)
3. **Settings level**: `useProvenanceSettings` hook controls visibility of non-LIVE badges

---

## Surface-by-Surface Audit

| Surface | Route/Page | Provenance Visible? | Source | Issues |
|---|---|---|---|---|
| Overview Cards (5) | `/` | YES — via `getProvenance(briefing)` | `_provenance` from `/api/briefing` | FIXED in Phase 1 (was hardcoded MOCK). Works correctly now. |
| Catch Up header | `/catchup` | YES — via `getProvenance(summary)` | Same `_provenance` field | **DUPLICATE** helper — does NOT handle PARTIAL (only LIVE/ERROR/MOCK). Should delegate to shared utility. |
| Catch Up cards (4) | `/catchup` | YES — same pattern | Same source | Same duplication issue. |
| Catch Up "Lane Summary" | `/catchup` | `provenance="LIVE"` — **hardcoded** | Hardcoded literal | Should be dynamic if data is live. Low severity (it IS live data). |
| Timeline | `/timeline` | **NO** | N/A | Events have `attribution`, `gitRef`, `classification` but no provenance badge. |
| Continuity | `/continuity` | **NO** | N/A | Gate state has no provenance marker. |
| Matrix | `/matrix` | `provenance="MOCK"` — **hardcoded** | Hardcoded literal | Accurate (data IS mock), but no dynamic option exists. |
| Messaging | `/messaging` | **NO** | N/A | No provenance anywhere on page. |
| Settings | `/settings` | **META: the provenance toggle card has no provenance badge** | N/A | Minor — the toggle controls provenance visibility for other surfaces. |

---

## Key Questions

### 1. Can a user answer "Who produced this?"
- **Briefing cards**: YES — `agentProvenance` block in `/api/briefing` response shows agentId, version, generatedAt, confidence, notes. But this is only exposed in the Researcher view on Catch Up — not on the Overview page.
- **Timeline events**: PARTIAL — each event has `attribution` (author name) and `classification`, but no agent-level provenance.
- **Other surfaces**: NO — no provenance metadata displayed.

### 2. Can a user answer "From what lane/source?"
- YES for Timeline, Continuity, Overview (lane labels on everything)
- PARTIAL for Matrix (entity names work, but data is mock)

### 3. Can a user answer "When?"
- YES — timestamps on Timeline events, Continuity states, Overview card generatedAt
- Matrix shows "lastChange" from mock data

### 4. Can a user answer "Under what status?"
- YES — StatusDot, Badge, and lane status labels on most surfaces

### 5. Can a user answer "With what verification state?"
- **ProvenanceBadge**: YES — on Card components that use provenance prop
- **Individual events**: NO — no per-event provenance

---

## Gaps Found

### Gap 1: `getProvenance()` is duplicated and slightly inconsistent
- `src/app/page.tsx` has `getProvenance()` that handles LIVE/PARTIAL/ERROR/MOCK
- `src/app/catchup/page.tsx` has its own `getProvenance()` that only handles LIVE/ERROR/MOCK (no PARTIAL)
- These should be extracted to a shared utility.

**Fix applied**: Updated catchup `getProvenance()` to match overview's implementation (adds PARTIAL support).

### Gap 2: Timeline page has no provenance badge
- The Timeline page renders many individual events but none have provenance labels
- The header card could show a system-level provenance badge

### Gap 3: Continuity page has no provenance badge
- Same gap as Timeline — the page header has no provenance indicator

### Gap 4: `agentProvenance` is exposed in the API but barely in the UI
- The `/api/briefing` response includes `agentProvenance` with agentId, version, confidence, notes
- Only the Catch Up "Researcher View" shows the notes
- The Overview page doesn't surface this at all

### Gap 5: "Lane Summary" card on Catch Up hardcodes `provenance="LIVE"`
- Line 283: `provenance="LIVE"` — while the data IS live, it should use the dynamic helper for consistency

---

## Summary

| Gap | Severity | Status |
|-----|----------|--------|
| `getProvenance()` duplication + PARTIAL gap in catchup | LOW | FIXED |
| Timeline missing provenance | LOW | DOCUMENTED |
| Continuity missing provenance | LOW | DOCUMENTED |
| `agentProvenance` not surfaced on Overview | LOW | DOCUMENTED |
| Catch Up Lane Summary hardcodes LIVE | LOW | DOCUMENTED |
| Provenance toggle card has no self-provenance | LOW | DOCUMENTED |
