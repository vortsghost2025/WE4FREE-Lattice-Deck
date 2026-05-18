'use client';

import { useState, useMemo } from 'react';
import { useData } from '@/lib/hooks/useData';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageContent } from '@/components/layout/page-content';
import { LayoutShell } from '@/components/layout/shell';
import { Info, Server } from 'lucide-react';
import { ShieldIcon } from '@/components/ui/shield-icon';
import { SourceBadge } from '@/components/ui/source-badge';
import { FreshnessMarker } from '@/components/ui/freshness-marker';
import { computeFreshness } from '@/lib/contracts/data-truth';
import type { SurfaceId, EntityId } from '@/lib/types';
import type { SurfaceCellContract } from '@/lib/contracts/types';

const surfaceColors: Record<SurfaceId, string> = {
  desktop: 'from-blue-500/20 to-blue-600/20',
  headless: 'from-green-500/20 to-green-600/20',
  gastown: 'from-purple-500/20 to-purple-600/20',
  vps: 'from-orange-500/20 to-orange-600/20',
};

const entityNames: Record<EntityId, string> = {
  archivist: 'Archivist',
  library: 'Library',
  swarmmind: 'SwarmMind',
  kernel: 'Kernel',
  kucoin: 'Kucoin',
  'control-plane': 'Control Plane',
};

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-neutral-400 uppercase tracking-wider font-medium">{label}</span>
      <span className="text-sm font-semibold text-neutral-100 font-mono">{value}</span>
    </div>
  );
}

const stateStyles: Record<SurfaceCellContract['state'], string> = {
  active: 'bg-green-500/15 text-green-400 border-green-500/20',
  executing: 'bg-green-500/15 text-green-400 border-green-500/20',
  supervising: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  wip: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
  coordinating: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  none: 'bg-neutral-800/40 text-neutral-500 border-neutral-700/30',
};

export default function MatrixPage() {
  const { matrix, loading } = useData();
  const [selected, setSelected] = useState<{ entity: EntityId; surface: SurfaceId } | null>(null);

  const cellGrid = useMemo(() => {
    if (!matrix) return [];
    const map = new Map<string, SurfaceCellContract>();
    for (const c of matrix.cells) map.set(`${c.laneId}:${c.surfaceId}`, c);
    return matrix.entities.map(eid =>
      matrix.surfaces.map(sid => map.get(`${eid}:${sid}`) ?? {
        laneId: eid,
        surfaceId: sid,
        state: 'none' as const,
        label: 'None',
        repo: '—',
        branch: '—',
        lastChange: null,
        agent: null,
        logs: [],
        details: `No ${entityNames[eid] ?? eid} presence on ${sid} surface.`,
        outputClass: 'surface-matrix-cell' as const,
      })
    );
  }, [matrix]);

  const cell = selected
    ? matrix?.cells.find(c => c.laneId === selected.entity && c.surfaceId === selected.surface) ?? null
    : null;

  const surfaces = matrix?.surfaces ?? (['desktop', 'headless', 'gastown', 'vps'] as SurfaceId[]);

  if (loading) {
    return (
      <LayoutShell title="Surface Matrix">
        <PageContent>
          <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">Loading live data…</div>
        </PageContent>
      </LayoutShell>
    );
  }

  return (
    <LayoutShell title="Surface Matrix">
      <PageContent>
        <div className="space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-neutral-100">Surface Matrix</h1>
              <SourceBadge sourceKind="live" />
              {matrix?._observedAt && <FreshnessMarker freshness={computeFreshness(matrix._observedAt)} observedAt={matrix._observedAt} />}
            </div>
            <p className="text-sm text-neutral-400 mt-1">Where each lane is alive across execution surfaces — Desktop, Headless, Gastown, and VPS</p>
          </div>
          <div className="overflow-x-auto rounded-lg border border-neutral-700/30">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-neutral-900/80">
                  <th className="text-left p-3 text-xs text-neutral-400 uppercase tracking-wider font-medium border-b border-neutral-700/30">Lane / Surface</th>
                  {surfaces.map(s => (
                    <th key={s} className="p-3 text-center text-xs text-neutral-400 uppercase tracking-wider font-medium border-b border-neutral-700/30 whitespace-nowrap">
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cellGrid.map((row) => {
                  const eid = row[0].laneId;
                  return (
                    <tr key={eid} className="border-b border-neutral-700/20">
                      <td className="p-3 align-top bg-neutral-950/50 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-lg text-neutral-400">
                            {eid === 'control-plane' ? <ShieldIcon size={14} /> : <Server size={14} />}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-neutral-100">{entityNames[eid] ?? eid}</div>
                            <div className="text-xs text-neutral-400 font-mono">{eid}</div>
                          </div>
                        </div>
                      </td>
                      {row.map((c) => {
                        const isSel = selected?.entity === c.laneId && selected?.surface === c.surfaceId;
                        const sc = stateStyles[c.state];
                        return (
                          <td key={c.surfaceId} className="p-2 align-top cursor-pointer" onClick={() => setSelected(isSel ? null : { entity: c.laneId, surface: c.surfaceId })}>
                            <div className={`rounded-lg p-3 border ${sc} transition-colors hover:brightness-110 ${isSel ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-neutral-950' : ''}`}>
                              <div className="text-sm font-medium">{c.label}</div>
                              {c.state !== 'none' && (
                                <div className="text-xs mt-1.5 text-neutral-400 space-y-0.5">
                                  <div className="font-mono truncate">{c.repo}/{c.branch}</div>
                                  {c.lastChange && <div>Last: {c.lastChange}</div>}
                                  {c.agent && <div>Agent: {c.agent}</div>}
                                </div>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-4 p-4 bg-neutral-800/30 rounded-lg border border-neutral-700/30 text-xs">
            <span className="text-neutral-400 font-medium uppercase tracking-wider">State Legend:</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400" /> active</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400" /> executing</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400" /> supervising</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-400" /> wip</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-400" /> coordinating</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-neutral-500" /> none (no presence)</span>
          </div>

          {cell && (
            <Card
              title={`${entityNames[cell.laneId] ?? cell.laneId} — ${cell.surfaceId}`}
              icon={<Info size={16} />}
              provenance={matrix?._provenance ?? 'LIVE'}
              headerAction={<Badge variant={cell.state === 'none' ? 'idle' : 'active'}>{cell.state}</Badge>}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Metric label="Repository" value={cell.repo} />
                  <Metric label="Branch" value={cell.branch} />
                  <Metric label="Last Change" value={cell.lastChange || '—'} />
                  <Metric label="Agent" value={cell.agent || '—'} />
                </div>
                <div>
                  <div className="text-xs text-neutral-400 uppercase tracking-wider font-medium mb-1">Details</div>
                  <p className="text-sm text-neutral-300">{cell.details}</p>
                </div>
                {cell.logs.length > 0 && (
                  <div>
                    <div className="text-xs text-neutral-400 uppercase tracking-wider font-medium mb-1">Recent Logs</div>
                    <div className="bg-neutral-900 rounded-lg p-3 font-mono text-xs space-y-0.5 max-h-40 overflow-y-auto border border-neutral-700/30">
                      {cell.logs.map((l, i) => <div key={i} className="text-neutral-400">{l}</div>)}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </PageContent>
    </LayoutShell>
  );
}
