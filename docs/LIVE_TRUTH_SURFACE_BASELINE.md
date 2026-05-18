# LIVE TRUTH SURFACE BASELINE

Generated: 2026-05-16T22:07-04:00
Packet: docs/may161005pm.txt — Phase 0 deliverable

## Route Truth Matrix

| Route | Data Source | Truth Classification | UI Labels Accurately? | Test Coverage |
|-------|-------------|---------------------|----------------------|--------------|
| `/` (Briefing) | `/api/briefing` → headless sync → `latest-summary.json` + SSH | **LIVE** (PARTIAL/ERROR fallback) | Mostly — `_provenance` on all cards via shared helper, but no per-card freshness or staleness indicator | Briefing shape tests, dataAdapter tests; no route-level rendering tests |
| `/matrix` | Hardcoded `matrixData[4][4]` array | **MOCK** — fully static | Detail card labels MOCK (line 165) but table cells have no source labels; entire page looks operational | None |
| `/timeline` | `/api/timeline` → `fetchTimeline()` → 5 local git repos | **LIVE** | No provenance badge anywhere; no source kind shown on cards or events | None for route; git-commit-adapter tests exist (24) |
| `/messaging` | Interactive compose UI + hardcoded `sampleMsgs` array | **MIXED** — compose is live UI, Message History shows fake data that looks real | Compose: OK. Message History: shows unlabeled hardcoded samples with realistic Delivered/Read/Acknowledged badges — looks like real data | None |
| `/continuity` | `/api/continuity` → `fetchContinuity()` → headless + SSH | **LIVE** (PARTIAL/ERROR fallback) | `getProvenance(data)` on all 6 cards. No STALE detection. Per-lane freshness not surfaced. | Provenance badge unit tests (6); no route-level tests |
| `/catchup` | `/api/briefing` (same pipeline as `/`) | **LIVE** | `getProvenance(summary)` on all cards. Same limitations as homepage. | None for route |
| `/settings` | Static component copy | **STATIC** | Accurate — all descriptive static labels. "Live Data Observatory" badge. Big Text / Provenance toggles working. | Hook tests (12) for useDisplayMode + useProvenanceSettings |

## Data Source Inventory

| Source | Type | Used By | Freshness | Failure Mode |
|--------|------|---------|-----------|-------------|
| `latest-summary.json` (Control Plane observations) | Local file read (`fs.readFileSync`) | `/api/briefing` (primary pipeline), `/api/continuity`, `/api/status`, `/api/lanes` | Timestamp in `generated_at_iso` field | Missing → PARTIAL/ERROR. Stale → no detection |
| SSH `kucoin SESSION_STATE.json` | Remote SSH via `execSync` | Same above routes (kucoin portion) | `timestamp` in session state | SSH fail → PARTIAL, null data |
| SSH `kucoin heartbeat.json` | Remote SSH via `execSync` | Same above routes (kucoin heartbeat) | Heartbeat status | SSH fail → PARTIAL, null data |
| Local git repos (5 × S:/) | `execSync('git log')` | `/api/timeline` | Real git timestamps | Repo missing → skipped silently |
| Hardcoded `matrixData` | Static array in `matrix/page.tsx:42-67` | `/matrix` only | N/A — never updates | N/A |
| Hardcoded `sampleMsgs` | Static array in `messaging/page.tsx:205-208` | `/messaging` Message History | N/A — never updates | N/A |

## Current Provenance Labels

Labels defined in `ProvenanceLabel` type (`src/components/ui/provenance-badge.ts:3`):

| Label | Production Usage | Meaning |
|-------|-----------------|---------|
| LIVE | Emitted by briefiing + continuity API routes (via `headless-sync` provenance) | All data sources confirmed fresh |
| MOCK | Default fallback in `getProvenance()` when `_provenance` absent; matrix detail card | Data source not live or unknown |
| PARTIAL | Emitted by briefiing + continuity routes when SSH fails but local file OK | Some data sources unavailable |
| ERROR | Emitted when headless summary file missing or all sources fail | No trustworthy data |
| STALE | **Never emitted anywhere** — type exists, settings UI shows preview badge | Unused — no implementation |

## Current Ambiguities

1. **No STALE provenance ever emitted** — Type exists, Settings preview shows it, but no code path produces it. Freshness is all-or-nothing (LIVE/PARTIAL/ERROR).
2. **Per-card provenance is per-route**, not per-card — All cards on a route show the same `_provenance` from the response. Different cards may actually have different freshness (e.g., kucoin data may be stale while monitoring lanes are fresh).
3. **Matrix page looks operational but is fully hardcoded** — Interactive table with real-looking state colors, logs, timestamps. Only the detail card has `MOCK` badge (visible only when a cell is clicked). The table cells have no source labels.
4. **Messaging "Message History" shows unlabeled sample data** — Hardcoded messages show realistic badges (Delivered, Read, Acknowledged, Artifact →) with no indicator they're samples rather than real message history.
5. **Briefing API has its own decision/blocker logic** — `/api/briefing/route.ts` and `dataAdapter.ts` both compute `needsSean` independently. Route pipeline is the live one; `fetchBriefingData()` in dataAdapter is dead code (no caller).
6. **`_meta` field on briefing API not surfaced** — `host_uptime`, `host_load`, `all_healthy`, `services_down` exist in the API response but aren't displayed on the homepage.
7. **No loading state for `/matrix`** — Uses `useData()` but never shows loading state; data is hardcoded so loading is irrelevant, but the pattern is inconsistent.
8. **Timeline events have no provenance** — `/timeline` uses `useData().timeline` which comes from a live API, but no provenance indicator is shown anywhere on the page.
9. **`/catchup` and `/` are redundant** — Both fetch `/api/briefing` and display similar data. Catch Up is slightly reformatted but fundamentally the same data.
10. **Settings "Lanes Configured" shows all lanes as "Connected"** — Hardcoded, always shows green badges regardless of actual data availability. No connection check.

## High-Value Fixes Selected for This Packet

| Priority | Fix | Phase | Impact |
|----------|-----|-------|--------|
| P0 | Formalize `sourceKind` / `freshness` data truth contract with typed metadata | Phase 1 | Foundation for all other phases |
| P0 | Audit homepage briefing cards for truthfulness, add freshness cues | Phase 2 | First surface operator sees |
| P0 | Control plane summary ingestion — handle stale/missing/malformed | Phase 3 | Backbone data integrity |
| P0 | Kucoin lane truth audit — what can/cannot be truthfully shown | Phase 4 | Critical for accurate lane representation |
| P1 | Route-by-route degraded states (empty/stale/unavailable) | Phase 5 | Every route gets honest failure display |
| P1 | Extract reusable evidence-aware status components | Phase 6 | Stop ad-hoc patterns |
| P1 | Mock data leakage audit — find and fix remaining ambiguity | Phase 7 | Hide or label fake data |
| P1 | Catch Up readability upgrade — better operator return flow | Phase 8 | Direct operator usefulness |
| P2 | Settings truth and provenance label alignment | Phase 9 | Settings should match reality |
| P0 | Add tests covering the new/corrected behavior | Phase 10 | Verification |
