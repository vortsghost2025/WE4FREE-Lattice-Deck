import type { ProvenanceLabel } from '@/components/ui/provenance-badge';

export function getProvenance(data: { _provenance?: string } | null | undefined): ProvenanceLabel {
  if (data?._provenance === 'LIVE') return 'LIVE';
  if (data?._provenance === 'PARTIAL') return 'PARTIAL';
  if (data?._provenance === 'STALE') return 'STALE';
  if (data?._provenance === 'ERROR') return 'ERROR';
  return 'MOCK';
}