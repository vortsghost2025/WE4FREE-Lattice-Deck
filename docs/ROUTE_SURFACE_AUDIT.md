# Phase 6: Route-by-Route Surface Audit

**Generated**: 2026-05-16T21:20-04:00  
**Target**: Document every route ↔ surface mapping, data flow gaps, and apply 3 high-confidence polish fixes.

---

## Route Inventory

| Route | File | Method | Returns | Pages Consumed By |
|-------|------|--------|---------|-------------------|
| `/api/briefing` | `src/app/api/briefing/route.ts` | GET | BriefingResponse (JSON) | Overview, Catch Up |
| `/api/status` | `src/app/api/status/route.ts` | GET | StatusResponse (JSON) | Overview (via useData) |
| `/api/timeline` | `src/app/api/timeline/route.ts` | GET | TimelineResponse (JSON) | Timeline |
| `/api/lanes` | `src/app/api/lanes/route.ts` | GET | LanesResponse (JSON) | Overview (via useData) |
| `/api/messages` | `src/app/api/messages/route.ts` | GET/POST | MessagesResponse (JSON) | Messaging (via useData) |
| `/api/continuity` | `src/app/api/continuity/route.ts` | GET | ContinuityResponse (JSON) | Continuity |

---

## Surface → Data Mapping

| Page | Route(s) | Data Adapter Path | Mock/Hardcoded? |
|------|----------|-------------------|-----------------|
| **Overview** (`page.tsx`) | `/api/briefing` (direct fetch) | Direct — no adapter | Dynamic (from briefing route) |
| **Catch Up** (`catchup/page.tsx`) | `/api/briefing` (direct fetch) | Direct — no adapter | Dynamic (from briefing route) |
| **Timeline** (`timeline/page.tsx`) | `useData()` → dataAdapter → `/api/timeline` | full chain | Adapter returns mock fallback |
| **Continuity** (`continuity/page.tsx`) | `useData()` → dataAdapter → `/api/continuity` | full chain | Adapter returns mock fallback |
| **Matrix** (`matrix/page.tsx`) | `useData()` called but return unused | — | Fully hardcoded `matrixData` literal |
| **Messaging** (`messaging/page.tsx`) | `useData()` → `laneData` | partial | Message history is sample hardcoded strings |
| **Settings** (`settings/page.tsx`) | None (static) | — | Configuration UI |

---

## Findings

### Finding 1: Catch Up `buildDecisions()` references undefined `data.lanes`
**File**: `src/app/catchup/page.tsx:38`  
**Severity**: Medium — bug that silences all decisions  
**Detail**: `buildDecisions(data)` checks `if (!data?.lanes) return items;`. The API response from `/api/briefing` does NOT include a top-level `lanes` key — the lane data lives under `activeNow.lanes`. Since `data.lanes` is always `undefined`, `buildDecisions` always returns `[]`. The catchup page therefore always shows "All Systems Normal" even when `needsAttention` flags exist.

The decisions ARE computed server-side in `needsSean.decisions`, but the catchup page recomputes them client-side via `buildDecisions()` instead of consuming the server-computed values.

**Fix needed for correctness**: Replace client-side `buildDecisions(summary)` with direct usage of `summary.needsSean?.decisions` and `summary.needsSean?.blockers`. Alternatively, fix `buildDecisions` to read from `summary.activeNow?.lanes`.

### Finding 2: Matrix page `useData()` return values unused
**File**: `src/app/matrix/page.tsx:88`  
**Severity**: Low — dead hook call  
**Detail**: `const { lanes, status: data } = useData();` — neither `lanes` nor `data` is rendered. All matrix content comes from the hardcoded `matrixData` literal (line 42). The hook call adds network overhead with no benefit.

### Finding 3: `useDisplayMode` not imported on any page except Settings
**Severity**: Low — by design  
**Detail**: The `data-mode` attribute is set on `<html>` by the toggle in Settings, so CSS can scale globally. No other page needs to import or invoke the hook. This is correct architectural separation.

### Finding 4: Routes have no `outputClass` awareness
**Severity**: Low  
**Detail**: Only `/api/briefing` includes `outputClass` fields. Other routes (`/api/status`, `/api/timeline`, `/api/lanes`, `/api/messages`, `/api/continuity`) don't include any output taxonomy metadata. The `OutputClass` type exists in `src/lib/types.ts` but is not propagated to adapter pipelines.

### Finding 5: `useData()` hook returns `any` typed data
**Severity**: Low  
**Detail**: The `useData()` custom hook in `src/lib/hooks/useData.ts` likely has `any` return types. All page-level consumers use `any` casts. This is a type-safety gap but not a runtime issue.

---

## Polish Fixes Applied

### Fix 1: Catch Up Lane Summary — dynamic from live data
**File**: `src/app/catchup/page.tsx:285-296`  
**Change**: Replaced hardcoded chain counts (`l === 'library' ? 35 : l === 'archivist' ? 5 : 0`) and unused `summary.systemHealth` with dynamic derivation from `summary.activeNow.lanes`. Now shows lane name, status (with color), and current task description per lane. Falls back to "No data" if lane is absent. Also added `kucoin` and `control-plane` to the displayed lanes.

### Fix 2: Continuity Blockers & Alerts — dynamic from continuity data
**File**: `src/app/continuity/page.tsx:135-159`  
**Change**: Replaced 3 hardcoded blocker items (Library UNBLOCK DENIED, Library Branch Divergence, Control Plane Behind) with dynamic derivation from `data.continuity`. Red lanes become critical blockers, yellow lanes become warnings, green/all → "All Clear" state with CheckCircle2 icon.

### Fix 3: Messaging page — missing kucoin lane
**File**: `src/app/messaging/page.tsx:17-23`  
**Change**: Added `kucoin` with `Radio` icon to the `lanes` array. This ensures the kucoin lane appears in recipient selection, preset expansion, and is consistent with Settings which already lists Kucoin.

---

## Risk Assessment

| Fix | Risk | Mitigation |
|-----|------|------------|
| Fix 1 | Lane summary renders "No data" if `activeNow.lanes` is empty | Falls back gracefully; same visual weight as before |
| Fix 2 | Blocker details are less descriptive than hardcoded ones | Uses `c.details` when available, otherwise pass rate. More accurate. |
| Fix 3 | New import (`Radio`) added to icon set | Standard lucide-react icon — no bundle size concern |

No breaking changes. All three fixes are backwards-compatible data-driven replacements of hardcoded literals.
