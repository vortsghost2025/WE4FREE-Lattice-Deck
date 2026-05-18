OUTPUT_PROVENANCE:
  agent: lattice-deck-deep-autonomy-agent
  lane: lattice-deck
  generated_at: 2026-05-16T21:30:00-04:00
  session_id: lattice-deck-deep-autonomy-packet
  target: docs/LATTICE_OUTPUT_TAXONOMY.md

# Phase 2 — Lattice Deck Output Taxonomy

## Current State

Lattice Deck has **no explicit output taxonomy** beyond what emerges from its contract types and UI surfaces. This document defines the taxonomy, then implements it as a concrete type.

---

## Output Classes (Defined)

### 1. `lane-status`
- **What**: Operational state of a lane (active/idle/blocked/etc.), heartbeat, git state, context percent
- **Contract**: `LaneStatusContract` (`types.ts:21-40`)
- **UI Surfaces**: Overview Card 2, Matrix, Settings
- **Source**: `headless-sync.ts` → `dataAdapter.fetchStatus()`
- **Current classification**: Type-level only (`LaneStatusContract`)

### 2. `timeline-event`
- **What**: Chronological event — commit, regression, repair, etc. with type, lane attribution, git ref
- **Subtypes**: `PROGRESSION | REGRESSION | REPAIR | UNDO | OVERWRITE | DUPLICATION | RECONCILIATION | INFRASTRUCTURE | UNKNOWN`
- **Contract**: `TimelineEventContract` (`types.ts:64-76`)
- **UI Surfaces**: Timeline page (full), Overview Card 1 (summary)
- **Source**: `git-commit-adapter.ts` → `dataAdapter.fetchTimeline()`

### 3. `continuity-state`
- **What**: Gate pipeline position per lane — which step it's at, pass rate
- **Subtypes**: `STOP | QUARANTINE | COMPACT_RESTORE | COMPARE_1 | SYNC | COMPARE_2 | UNBLOCK`
- **Contract**: `ContinuityStateContract` (`types.ts:143-150`)
- **UI Surfaces**: Continuity page, Overview Card 4
- **Source**: `dataAdapter.fetchContinuity()` (derived from headless + kucoin)

### 4. `briefing-card`
- **What**: A synthesized card answering one canonical question
- **Subtypes**: `since-last-checked | active-now | needs-sean | autonomy-progress | most-important-insight`
- **Contract**: `BriefingResponse` (`briefing.ts:16-32`) — actually composed of 5 sub-contracts
- **UI Surfaces**: Overview (`/`), Catch Up (`/catchup`)
- **Source**: `/api/briefing/route.ts` (live) or `buildBriefingFromStatus()` (tested only)
- **Current classification**: UI-inferred from card title only

### 5. `surface-matrix-cell`
- **What**: State of a lane on a specific execution surface (desktop/headless/gastown/vps)
- **Subtypes**: `active | executing | supervising | wip | coordinating | none`
- **Contract**: `SurfaceCellData` (local to `matrix/page.tsx:29-40`)
- **UI Surfaces**: Matrix page
- **Source**: Hardcoded mock — no API pipeline exists
- **Current classification**: None (no type export, no data source)

### 6. `message-packet`
- **What**: Inter-lane message with priority, type, action state, result artifact
- **Subtypes**: `action-required | informational | governance | audit`
- **Contract**: `MessagePacketContract` (`types.ts:107-122`)
- **UI Surfaces**: Messaging page
- **Source**: `dataAdapter.fetchMessages()` — returns `[]` (empty)
- **Current classification**: Type-level only

### 7. `control-plane-status`
- **What**: Orchestrator-level status — active lanes, pending decisions, queue depth
- **Contract**: `ControlPlaneContract` (`types.ts:42-53`)
- **UI Surfaces**: Overview Card 2 (meta), Settings
- **Source**: Derived from lane aggregation

### 8. `provenance-label`
- **What**: Data freshness/trustworthiness of any output surface
- **Subtypes**: `LIVE | MOCK | PARTIAL | STALE | ERROR`
- **Contract**: `ProvenanceLabel` (`provenance-badge.tsx`)
- **UI Surfaces**: Every Card component, via `ProvenanceBadge`
- **Source**: API route `_provenance` fields or hardcoded literals

---

## Where Classification Lives

| Output Class | Classification Location | Adequate? |
|---|---|---|
| `lane-status` | Contract type name only | No — no runtime label |
| `timeline-event` | `EventType` enum | Yes — well-defined subtypes |
| `continuity-state` | `GateStep` enum | Yes — well-defined steps |
| `briefing-card` | UI card title only | No — no machine-readable class |
| `surface-matrix-cell` | Local interface, no export | No — unrealized |
| `message-packet` | `MessageType` enum | Yes — well-defined subtypes |
| `control-plane-status` | Contract type name only | No — no runtime label |
| `provenance-label` | Component type `ProvenanceLabel` | Yes — used every card |

---

## Implementation: Add `OutputClass` to the Type System

To make the taxonomy real rather than purely descriptive, I'm adding a `OutputClass` union type to the core types and integrating it into the briefing card contract.

### Type addition (`src/lib/types.ts`)

```typescript
export type OutputClass =
  | 'lane-status'
  | 'timeline-event'
  | 'continuity-state'
  | 'briefing-card'
  | 'surface-matrix-cell'
  | 'message-packet'
  | 'control-plane-status'
  | 'provenance-label';
```

### Integration into BriefingResponse (`src/lib/contracts/briefing.ts`)

Each card in the briefing contract gets an `outputClass` field so the UI can render it with consistent labeling, filter by class, and provide semantic context.

The fields added:
- `sinceLastChecked.outputClass: 'timeline-event'`
- `activeNow.outputClass: 'lane-status'`
- `needsSean.outputClass: 'briefing-card'`
- `autonomyProgress.outputClass: 'continuity-state'`
- `mostImportantInsight.outputClass: 'briefing-card'`

This enables the Card component to render class-consistent headers, icons, and help text without relying on hardcoded title strings.

---

## UI Impact

With `outputClass` on each briefing card, the Card component can:
1. Render a consistent small label above the card title (e.g., "TIMELINE EVENT", "LANE STATUS", "BRIEFING CARD")
2. Enable future filtering/faceted browsing of output by class
3. Provide semantic hooks for accessibility (aria-describedby, role)

This is a structural improvement — not a visual overhaul — that makes the output taxonomy explicit at every level.

---

## Remaining Gaps

- `surface-matrix-cell` remains unrealized — no data source exists
- `message-packet` remains empty — no real relay
- `provenance-label` is well-implemented but the Settings toggle label was misleading (FIXED in Phase 1)
