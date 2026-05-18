OUTPUT_PROVENANCE:
  agent: lattice-deck-deep-autonomy-agent
  lane: lattice-deck
  generated_at: 2026-05-16T21:55:00-04:00
  session_id: lattice-deck-deep-autonomy-packet
  target: docs/LATTICE_GRAPH_TRUTH_GAP_ANALYSIS.md

# Phase 4 — Graph Truth Gap Analysis

## Finding: No Graph Infrastructure Exists

Lattice Deck has **zero graph visualization components, types, or data structures**. Despite "Lattice" in the name and "Deck" implying a visual surface, the product is currently a **read-only observatory** showing lane state through cards, tables, and timelines.

### What DOES exist (graph-adjacent):

| Concept | Implementation | Where |
|---|---|---|
| Entity→Surface relationships | `entityNames` map, `SurfaceCellData` interface | `matrix/page.tsx` (hardcoded mock) |
| Lane→Event associations | `TimelineEventContract.laneId` | Every timeline event |
| Continuity gate steps | Sequential pipeline per lane | Continuity page |
| Lane status aggregation | `ControlPlaneContract.activeLaneCount` | All routes |

### What DOES NOT exist:

| Required Concept | Missing |
|---|---|
| Graph visualization component | No canvas/SVG/D3/vis component |
| Node type | No `GraphNode` type |
| Edge type | No `GraphEdge` type |
| Graph data route | No `/api/graph` endpoint |
| Paper references | No paper/document model anywhere |
| Repo connection model | No repo→lane→output mapping |
| Governance doc references | No governance document model |
| Authority links | No authority/trust model |
| Contradiction/quarantine links | No contradiction relationship type |

---

## High-Confidence Improvement: Formalize Entity→Surface Graph Edges

The one graph-like relationship that already exists in the data is the entity-to-surface mapping (which lane runs on which surface). This is currently:
- Defined implicitly in the mock `matrixData` in `matrix/page.tsx`
- Partially derivable from `LaneStatusContract.activeSurfaces`

I'm adding a lightweight `GraphEdge` type that captures this relationship formally, and integrating it into the `SurfaceCell` type.

```typescript
export type GraphEdgeType = 'deploys-to' | 'monitors' | 'reports-to' | 'depends-on';

export interface GraphEdge {
  sourceId: EntityId;
  targetId: EntityId | SurfaceId;
  edgeType: GraphEdgeType;
  label: string;
  verified: boolean;
  lastObserved: string | null;
}
```

This is a contract-level addition only — no visualization yet. It provides the data shape that a future graph component would consume.

---

## Graph Truth Scorecard

| Criteria | Score | Notes |
|---|---|---|
| Papers represented | ✗ | No paper model |
| Repos represented | ✗ | Repos appear in matrix mock data only |
| Governance docs represented | ✗ | No governance doc model |
| Outputs/artifacts represented | PARTIAL | `artifactPath` in TimelineEventContract but always null |
| Authority links represented | ✗ | No authority model |
| Contradiction/quarantine links | ✗ | No contradiction type |
| Entity→Surface connections | PARTIAL | `activeSurfaces` field exists, matrix is mock |
| Lane→Event connections | ✓ | `TimelineEventContract.laneId` links events to lanes |
| Gate step pipelines | ✓ | Continuity page shows per-lane gate progress |

**Overall**: The lattice has node types (entities, surfaces) but no edges, no graph data structure, no visualization, no paper/repo/governance model. The product name promises a "lattice" that doesn't exist yet.

---

## Recommendation

Move graph visualization to Stage 3 or Stage 4 scope. The current Stage 1 (Read-Only Observatory) lacks the data model foundations for a meaningful graph. The `GraphEdge` type added here is a forward contract — it defines the shape for when graph data becomes available.
