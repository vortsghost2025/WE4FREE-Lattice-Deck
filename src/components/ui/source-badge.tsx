'use client';

import type { SourceKind } from '@/lib/contracts/data-truth';

const sourceStyles: Record<SourceKind, string> = {
  live: 'bg-green-500/15 text-green-400 border-green-500/30',
  derived: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  mock: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  static: 'bg-neutral-500/15 text-neutral-400 border-neutral-500/30',
  stale: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  unavailable: 'bg-red-500/15 text-red-400 border-red-500/30',
  unknown: 'bg-neutral-800/60 text-neutral-500 border-neutral-700/40',
};

const sourceLabels: Record<SourceKind, string> = {
  live: 'Live',
  derived: 'Derived',
  mock: 'Mock',
  static: 'Static',
  stale: 'Stale',
  unavailable: 'Unavailable',
  unknown: 'Unknown',
};

interface SourceBadgeProps {
  sourceKind: SourceKind;
  show?: boolean;
  className?: string;
}

export function SourceBadge({ sourceKind, show = true, className = '' }: SourceBadgeProps) {
  if (!show) return null;
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase border leading-none ${sourceStyles[sourceKind]} ${className}`}
      title={`Data source: ${sourceLabels[sourceKind]}`}
      aria-label={`Data source: ${sourceLabels[sourceKind]}`}
    >
      {sourceLabels[sourceKind]}
    </span>
  );
}
