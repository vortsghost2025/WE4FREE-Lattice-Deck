// Data Truth Contract
// Smallest reusable metadata structure to make data truthfulness explicit per card/route.
// Complements the existing ProvenanceLabel system with per-card source kind + freshness.

export type SourceKind =
  | 'live'        // Directly observed from live source right now
  | 'derived'     // Computed from live data (not directly observed)
  | 'mock'        // Intentionally fake/placeholder data
  | 'static'      // Configuration or build-time constant (never changes)
  | 'stale'       // Was once live but hasn't updated within expected interval
  | 'unavailable' // Source could not be reached or returned nothing
  | 'unknown';    // No information about data source

export interface DataTruth {
  sourceKind: SourceKind;
  observedAt: string | null;
  freshness: 'fresh' | 'stale' | 'unknown';
  degradedReason: string | null;
  confidence: number | null;
}

const STALE_THRESHOLD_MS = 5 * 60 * 1000;

export function computeFreshness(observedAt: string | null): 'fresh' | 'stale' | 'unknown' {
  if (!observedAt) return 'unknown';
  const elapsed = Date.now() - new Date(observedAt).getTime();
  if (elapsed < STALE_THRESHOLD_MS) return 'fresh';
  return 'stale';
}

export function computeDataTruth(provenanceLabel: string | undefined, observedAt: string | null, degradedReason: string | null = null): DataTruth {
  let sourceKind: SourceKind;

  switch (provenanceLabel) {
    case 'LIVE':
      sourceKind = observedAt && computeFreshness(observedAt) === 'stale' ? 'stale' : 'live';
      break;
    case 'PARTIAL':
      sourceKind = 'derived';
      break;
    case 'ERROR':
      sourceKind = 'unavailable';
      break;
    case 'MOCK':
      sourceKind = 'mock';
      break;
    default:
      sourceKind = 'unknown';
  }

  return {
    sourceKind,
    observedAt,
    freshness: computeFreshness(observedAt),
    degradedReason,
    confidence: deriveConfidence(sourceKind),
  };
}

function deriveConfidence(kind: SourceKind): number {
  switch (kind) {
    case 'live': return 10;
    case 'derived': return 7;
    case 'stale': return 4;
    case 'mock': return 1;
    case 'static': return 9;
    case 'unavailable': return 0;
    case 'unknown': return 0;
  }
}

export function sourceKindLabel(kind: SourceKind): string {
  switch (kind) {
    case 'live': return 'Live';
    case 'derived': return 'Derived';
    case 'mock': return 'Mock';
    case 'static': return 'Static';
    case 'stale': return 'Stale';
    case 'unavailable': return 'Unavailable';
    case 'unknown': return 'Unknown';
  }
}
