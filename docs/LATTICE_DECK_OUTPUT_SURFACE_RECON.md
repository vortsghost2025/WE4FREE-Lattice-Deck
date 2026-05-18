# Lattice Deck — Output Surface Reconnaissance

**Phase 0 Deliverable** — Product contract reconstruction and output surface map.

---

## 1. Core Purpose

Lattice Deck is a **Next.js 16 command bridge** — a read-only observatory (Stage 1) that visualizes the state of a 5-lane + Control Plane AI governance organism. It sources real data from:

- `latest-summary.json` (local: `WE4FREE-Control-Plane/headless-observations/`)
- SSH to `100.95.40.99` for kucoin lane session state + heartbeat
- Local git repos on S: drive for timeline events

It does NOT mutate any lane state. Messages are simulated (queued locally, never relayed).

---

## 2. What Counts as an "Output" in This Repo

There is **no explicit output taxonomy** in code or docs. The following are the implicit output classes:

| # | Output Class | Route(s) | UI Surface(s) | Source |
|---|-------------|----------|---------------|--------|
| 1 | **Lane Status** | `/api/status`, `/api/lanes` | Overview (briefing Card 2), Matrix | `headless-sync.ts` → `dataAdapter.ts` |
| 2 | **Timeline Events** | `/api/timeline` | Timeline page, Briefing Card 1 | `git-commit-adapter.ts` (5 repos) |
| 3 | **Continuity/Gate State** | `/api/continuity` | Continuity page, Briefing Card 4 | `dataAdapter.ts`: `mapHeadlessLaneToContinuity` |
| 4 | **Briefing Cards** (5) | `/api/briefing` | Overview page (`/`), Catch Up page | `briefing/route.ts` (separate from `buildBriefingFromStatus`) |
| 5 | **Surface Matrix** | (hardcoded in `matrix/page.tsx`) | Matrix page | **HARDCODED MOCK** — `matrixData` literal in `page.tsx` |
| 6 | **Message Packets** | `/api/messages` | Messaging page | **EMPTY** — `fetchMessages()` returns `[]` |
| 7 | **Control Plane Status** | Injected into status/lanes/briefing | Overview, Settings | `buildControlPlane()` in `dataAdapter.ts` |
| 8 | **Artifact Paths** | (field on TimelineEventContract) | Timeline expanded view (if present) | **ALWAYS NULL** from real data — `git-commit-adapter` sets `artifactPath: null` |
| 9 | **Provenance Badges** | (component on Card) | All cards, Catch Up cards | `provenance-badge.tsx`, `Card` component |
| 10 | **Settings/System Info** | (static) | Settings page | Hardcoded strings |

---

## 3. Expected vs Actual

### Where outputs DO appear:
- **Lane status**: Appears on 3 surfaces — Overview (Card 2), Matrix, Settings — but inconsistent data shapes
- **Timeline events**: Well-rendered on Timeline page with filters, expand/collapse, type colors
- **Continuity**: Clean gate pipeline view with per-lane progress
- **Briefing**: 5 cards rendered, but **all labeled with `provenance="MOCK"`** even when data is LIVE
- **Settings**: System info, lanes, surfaces, connections — mostly hardcoded, partially inaccurate

### Where outputs are MISSING or BROKEN:

1. **Kucoin lane absent from Settings "Lanes Configured"** (`settings/page.tsx:141`): Only lists 4 lanes (Archivist, Library, SwarmMind, Kernel). Kucoin omitted.

2. **`artifactPath` always null from real data**: The `TimelineEventContract` has `artifactPath: string | null`, but `git-commit-adapter.ts:97` hardcodes `artifactPath: null`. Real artifacts exist on headless but are never surfaced.

3. **`resultArtifact` never displayed**: `MessagePacketContract` has `resultArtifact: string | null`, but the Messaging UI doesn't render it.

4. **Surface matrix is fully hardcoded mock data**: `matrix/page.tsx:42-67` is a static `matrixData` array — not sourced from any API. It doesn't show kucoin lane at all (4 entities only: archivist, library, swarmmind, kernel).

5. **Messages API always returns `[]`**: `fetchMessages()` returns empty array. No real message relay exists.

6. **Briefing page hardcodes `provenance="MOCK"`**: The Overview page (`page.tsx`) passes `provenance="MOCK"` to all 5 Card components (lines 85, 150, 179, 211, 242). The `/api/briefing` route returns `_provenance`, but the UI ignores it.

7. **Two separate briefing pipelines exist**: 
   - `/api/briefing` route has its own briefing logic (288 lines) that duplicates `buildBriefingFromStatus()`
   - `buildBriefingFromStatus()` in `briefing.ts` is the canonical version
   - The page fetches from `/api/briefing` (which uses the route's own logic, NOT `buildBriefingFromStatus`)
   - Catch Up page also fetches `/api/briefing` but has its own `buildDecisions()` helper

8. **Settings "Lanes Configured" says "Connected" for all**: No dynamic status — all hardcoded as `badge="active"`.

9. **No graph/edge/node infrastructure**: Despite the project name "Lattice Deck" implying a graph/lattice visualization, there are zero graph visualization components, no `graphData` anywhere, no `edge` or `node` types in the source. The "lattice" is conceptual — expressed through the Matrix table and the gateway pipeline, not an actual graph.

---

## 4. First Identified Gaps

| Gap | Severity | Root Cause | Impact |
|-----|----------|------------|--------|
| Briefing page shows `provenance="MOCK"` for all cards | **HIGH** | Page hardcodes string literal instead of reading `_provenance` from API response | Every briefing card mislabels itself as MOCK even when data is LIVE. Directly erodes trust in output provenance. |
| Surface matrix is 100% hardcoded mock | **HIGH** | `matrixData` literal in `matrix/page.tsx`; no API support exists | Kucoin omitted entirely. No surface info reflects real headless state. |
| `artifactPath` always null | **MEDIUM** | `git-commit-adapter.ts` never populates it | Timeline events show "Artifact: —" instead of linking to real artifacts |
| Kucoin missing from Settings | **LOW** | Settings page hardcodes 4-lane list | Inconsistent with every other surface that shows 5 lanes |
| Messages always empty | **MEDIUM** | No real relay | Honest empty state, but "Message History" section shows hardcoded sample messages that don't exist in API |
| Two briefing pipelines that diverge | **MEDIUM** | `/api/briefing/route.ts` duplicates briefing logic | Risk of divergence — route uses different algorithm than `buildBriefingFromStatus()` |
| No graph visualization exists | **LOW** | Project is Stage 1 (observatory only) | Product name implies lattice/graph; no visual graph means the "lattice" is invisible |
| Messaging page doesn't show resultArtifact | **LOW** | UI never references the field | Contract field exists but has zero UI representation |

---

## 5. Candidate Root Causes for "Output Is Not Listed as Expected"

1. **`provenance="MOCK"` hardcoded on every briefing card** — The operator sees "MOCK" badges everywhere even when data is LIVE. This alone would make output feel untrustworthy.

2. **Two briefing pipelines** — Data shown on the Overview page may differ from what the API actually returns, making it hard to trace which "truth" is being displayed.

3. **Surface matrix is fully mock** — No real data appears on the Matrix page. 4 of 5 lanes shown, kucoin absent.

4. **Messages always empty but UI shows fake history** — The "Message History" section renders hardcoded sample messages that don't exist in API data.

5. **No output listing page or taxonomy** — There's no single place that says "here are all outputs." The operator may expect a unified output list that doesn't exist yet.

---

## 6. Next Actions (Phase 1)

1. Fix `provenance="MOCK"` hardcode on the Overview briefing page — read actual `_provenance` from API
2. Fix Settings "Lanes Configured" to show 5 lanes including kucoin
3. Investigate the two-briefing-pipeline divergence
4. Trace `artifactPath` gap in `git-commit-adapter.ts`
5. Trace the surface matrix data pipeline (or lack thereof)
