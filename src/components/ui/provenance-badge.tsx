'use client';

export type ProvenanceLabel = 'LIVE' | 'MOCK' | 'PARTIAL' | 'STALE' | 'ERROR';

interface ProvenanceBadgeProps {
  label: ProvenanceLabel;
  show?: boolean;
  className?: string;
}

const styles: Record<ProvenanceLabel, string> = {
  LIVE: 'bg-green-500/15 text-green-400 border-green-500/30',
  MOCK: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  PARTIAL: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  STALE: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  ERROR: 'bg-red-500/15 text-red-400 border-red-500/30',
};

export function ProvenanceBadge({ label, show = true, className = '' }: ProvenanceBadgeProps) {
  if (!show) return null;
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase border leading-none ${styles[label]} ${className}`}
      title={`Data provenance: ${label}`}
      aria-label={`Data provenance: ${label}`}
    >
      {label}
    </span>
  );
}
