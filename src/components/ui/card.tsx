'use client';

import React from 'react';
import { ProvenanceBadge, type ProvenanceLabel } from '@/components/ui/provenance-badge';
import { SourceBadge } from '@/components/ui/source-badge';
import { FreshnessMarker } from '@/components/ui/freshness-marker';
import { useProvenanceSettings } from '@/hooks/use-provenance-settings';
import type { SourceKind } from '@/lib/contracts/data-truth';

interface CardProps {
  title?: string | React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerAction?: React.ReactNode;
  icon?: React.ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  provenance?: ProvenanceLabel;
  sourceKind?: SourceKind;
  observedAt?: string | null;
  showFreshness?: boolean;
}

export function Card({ title, children, className = '', headerAction, icon, headingLevel = 3, provenance, sourceKind, observedAt, showFreshness = true }: CardProps) {
  const HeadingTag = `h${headingLevel}` as keyof React.JSX.IntrinsicElements;
  const { showMockWarnings } = useProvenanceSettings();

  return (
    <section aria-label={typeof title === 'string' ? title : undefined}>
      <div className={`bg-neutral-900 border border-neutral-700/50 rounded-xl overflow-hidden ${className}`}>
        {title && (
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-700/30">
            <div className="flex items-center gap-2">
              {icon && <span className="text-lg" aria-hidden="true">{icon}</span>}
              <HeadingTag className="text-base font-semibold text-neutral-100 tracking-tight">{title}</HeadingTag>
              {provenance && (
                <ProvenanceBadge
                  label={provenance}
                  show={provenance !== 'LIVE' ? showMockWarnings : true}
                />
              )}
              {sourceKind && <SourceBadge sourceKind={sourceKind} />}
              {showFreshness && observedAt && <FreshnessMarker freshness="fresh" observedAt={observedAt} />}
            </div>
            {headerAction && <div>{headerAction}</div>}
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </section>
  );
}
