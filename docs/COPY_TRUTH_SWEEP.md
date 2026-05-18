# Dead Copy / Misleading Copy Sweep — Phase 7

## Settings Page Issues Found

| Location | Before | After | Why |
|----------|--------|-------|-----|
| System Information → Mode | "Read-Only Observatory" (badge: warning) | "Live Data Observatory" (badge: active) | Stage 2 live data is deployed; the app ingests real headless observations |
| Architecture → Stage | "1 — Read-Only Observatory" | "2 — Live Data Observatory" | Same reason — the observatory stage has progressed |
| Safety Settings warning | "All data rendered via dataAdapter mock contract" | "All data sourced from live headless-observations sync. No mock contract." | `mock-data.ts` was removed in prior packet work; data now flows from live `syncHeadlessData()` |

## Pages/Components Inspected (No Changes Needed)

| Route | Finding |
|-------|---------|
| `/` (Overview) | All copy is derived from live briefing data — no hardcoded overclaims |
| `/continuity` | All copy describes the gate pipeline accurately; labels match data shapes |
| `/timeline` | Filter labels are factual; no architectural claims |
| `/catchup` | Copy is data-driven from `/api/briefing` — no stale references |
| `/messaging` | "Governance-Safe Packet Preview" is accurate; no overclaims about delivery |
| `/matrix` | Labels match the hardcoded data; no false claims about live data |

## Principle Applied

- Changed only copy that was materially misleading about the current architecture state
- Did not rewrite the project voice or add new explanatory text beyond fixing inaccuracies
