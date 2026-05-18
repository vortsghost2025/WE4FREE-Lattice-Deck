'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LayoutShell } from '@/components/layout/shell';
import { PageContent } from '@/components/layout/page-content';
import { getProvenance } from '@/lib/utils/provenance';
import { SourceBadge } from '@/components/ui/source-badge';
import { FreshnessMarker } from '@/components/ui/freshness-marker';
import { computeDataTruth } from '@/lib/contracts/data-truth';
import {
  AlertTriangle, CheckCircle2, Clock, RefreshCw,
  Volume2, ChevronDown, ChevronUp, XCircle, Activity, List,
} from 'lucide-react';

function ToggleButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={active}
      className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-indigo-500 text-white' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}>
      {label}
    </button>
  );
}

export default function CatchUpPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<'human' | 'researcher'>('human');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/briefing');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setSummary(data);
      setError(null);
    } catch (err) {
      console.error('Failed to load briefing:', err);
      setError('Could not load briefing data. Using fallback view.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const needsSean = summary?.needsSean;
  const decisions = needsSean?.decisions || [];
  const blockers = needsSean?.blockers || [];
  const totalItems = decisions.length + blockers.length;

  const summaryTruth = summary && '_provenance' in summary
    ? computeDataTruth(summary._provenance, summary._observedAt || null)
    : null;

  const speakSummary = () => {
    if (!summary) return;
    if (!('speechSynthesis' in window)) return;
    const parts: string[] = [];
    if (totalItems > 0) {
      parts.push(`${totalItems} item${totalItems > 1 ? 's' : ''} need your attention.`);
      decisions.forEach((d: any) => parts.push(`${d.title}. ${d.description}`));
      blockers.forEach((b: any) => parts.push(`${b.title}. ${b.description}`));
    }
    parts.push(summary.sinceLastChecked?.summary || '');
    if (summary.needsSean?.hasUrgent) {
      parts.push(summary.needsSean.summary);
    }
    const text = parts.join(' ');
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.85;
    utter.volume = 1;
    window.speechSynthesis.speak(utter);
  };

  return (
    <LayoutShell title="Catch Me Up">
      <PageContent>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-100">Catch Me Up</h1>
          <p className="text-sm text-neutral-400 mt-1">Quick orientation — recent events, decisions needing your input, blockers, and lane-level summaries</p>
        </div>
        <div className="space-y-5">
          {/* Header */}
          <Card title="Catch Me Up" icon={<Clock size={18} />} provenance={getProvenance(summary)} sourceKind={summaryTruth?.sourceKind} observedAt={summaryTruth?.observedAt}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-base text-neutral-400">
                {summary
                  ? `Last updated: ${new Date(summary.generatedAt).toLocaleString()}`
                  : 'Loading latest state...'}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={speakSummary}
                  aria-label="Read summary aloud"
                  className="flex items-center gap-2"
                >
                  <Volume2 size={16} />
                  Read Aloud
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadData}
                  aria-label="Refresh data"
                  className="flex items-center gap-2"
                >
                  <RefreshCw size={16} />
                  Refresh
                </Button>
              </div>
            </div>
            <div className="flex gap-3 mt-4 flex-wrap">
              <ToggleButton active={viewMode === 'human'} onClick={() => setViewMode('human')} label="Human Summary" />
              <ToggleButton active={viewMode === 'researcher'} onClick={() => setViewMode('researcher')} label="Researcher View" />
            </div>
          </Card>

          {/* Decisions & Blockers Needed — always visible */}
        <Card
          title={totalItems > 0 ? `${totalItems} Item${totalItems > 1 ? 's' : ''} Needing Attention` : 'All Systems Normal'}
          icon={<AlertTriangle size={18} />}
          className={totalItems > 0 ? 'border-red-500/20' : 'border-green-500/20'}
          provenance={getProvenance(summary)}
          sourceKind={summaryTruth?.sourceKind}
          observedAt={summaryTruth?.observedAt}
        >
            {totalItems > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {decisions.map((d: any, i: number) => (
                  <div key={`d-${d.id || i}`} className="p-4 rounded-lg bg-red-500/5 border border-red-500/20">
                    <div className="flex items-start gap-3">
                      <Badge variant={d.priority as any} className="mt-0.5 shrink-0">{d.priority}</Badge>
                      <div className="min-w-0">
                        <div className="text-base font-semibold text-red-400 mb-1">{d.title}</div>
                        <p className="text-sm text-neutral-400">{d.description}</p>
                        <span className="text-xs text-neutral-500 mt-1 inline-block">Lane: {d.laneId || 'unknown'}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {blockers.map((b: any, i: number) => (
                  <div key={`b-${b.id || i}`} className="p-4 rounded-lg bg-orange-500/5 border border-orange-500/20">
                    <div className="flex items-start gap-3">
                      <XCircle size={18} className="text-orange-400 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-base font-semibold text-orange-400 mb-1">{b.title}</div>
                        <p className="text-sm text-neutral-400">{b.description}</p>
                        <span className="text-xs text-neutral-500 mt-1 inline-block">Lane: {b.laneId || 'unknown'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4">
                <CheckCircle2 size={32} className="text-green-400 mx-auto mb-2" />
                <p className="text-base text-neutral-300">No decisions required right now.</p>
                <p className="text-sm text-neutral-400 mt-1">All lanes operating within expected parameters.</p>
              </div>
            )}
          </Card>

          {loading && !summary && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
              <span className="ml-3 text-sm text-neutral-400">Loading summary...</span>
            </div>
          )}

          {error && !summary && (
            <Card title="Error" className="border-red-500/20" provenance="ERROR">
              <p className="text-base text-red-400">{error}</p>
              <Button variant="outline" size="sm" onClick={loadData} className="mt-3">Retry</Button>
            </Card>
          )}

          {summary && viewMode === 'human' && (
            <>
              {/* One-liner status */}
              <Card title="Current Status" icon={<Activity size={16} />} provenance={getProvenance(summary)} sourceKind={summaryTruth?.sourceKind} observedAt={summaryTruth?.observedAt}>
              <p className="text-lg font-semibold text-neutral-100 mb-2">
                {summary.mostImportantInsight?.headline || 'All systems nominal'}
                </p>
                <p className="text-base text-neutral-400">
                  {summary.mostImportantInsight?.body || 'No action required at this time.'}
                </p>
                {summary.mostImportantInsight?.supportingData && (
                  <div className="flex flex-wrap gap-4 mt-3">
                    {summary.mostImportantInsight.supportingData.slice(0, 4).map((d: any, i: number) => (
                      <div key={i} className="text-sm">
                        <span className="text-neutral-500">{d.label}: </span>
                        <span className="text-neutral-200 font-medium">{d.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Since you last checked */}
              <Card title="Since You Last Checked" icon={<Clock size={16} />} provenance={getProvenance(summary)} sourceKind={summaryTruth?.sourceKind} observedAt={summaryTruth?.observedAt}>
                <p className="text-base text-neutral-400 mb-3">
                  {summary.sinceLastChecked?.summary || 'No recent activity'}
                </p>
                {summary.sinceLastChecked?.notableChange && (
                  <div className={`mb-3 px-4 py-3 rounded-lg border ${
                    summary.sinceLastChecked.notableChange.severity === 'critical'
                      ? 'border-red-500/30 bg-red-500/5'
                      : summary.sinceLastChecked.notableChange.severity === 'warning'
                      ? 'border-yellow-500/30 bg-yellow-500/5'
                      : 'border-blue-500/30 bg-blue-500/5'
                  }`} role="alert">
                    <p className="text-base font-medium text-neutral-200">
                      {summary.sinceLastChecked.notableChange.title}
                    </p>
                    <p className="text-sm text-neutral-400 mt-1">
                      {summary.sinceLastChecked.notableChange.description}
                    </p>
                  </div>
                )}
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="flex items-center gap-1 text-sm text-indigo-400 hover:text-indigo-300"
                  aria-expanded={expanded}
                >
                  {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {expanded ? 'Hide events' : `Show ${summary.sinceLastChecked?.events?.length || 0} events`}
                </button>
                {expanded && summary.sinceLastChecked?.events?.length > 0 && (
                  <div className="space-y-2 mt-3 max-h-64 overflow-y-auto">
                    {summary.sinceLastChecked.events.slice(0, 12).map((event: any, idx: number) => {
                      const typeColors: Record<string, string> = {
                        PROGRESSION: 'text-emerald-400 border-emerald-500/30',
                        REGRESSION: 'text-red-400 border-red-500/30',
                        REPAIR: 'text-blue-400 border-blue-500/30',
                        UNDO: 'text-orange-400 border-orange-500/30',
                        INFRASTRUCTURE: 'text-neutral-400 border-neutral-500/30',
                      };
                      const cc = typeColors[event.type] || 'text-neutral-400 border-neutral-500/30';
                      return (
                        <div key={event.id || idx} className="flex items-start gap-2 text-sm">
                          <span className={`shrink-0 mt-0.5 px-1.5 py-0.5 rounded border font-mono text-xs ${cc}`}>{event.type}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-neutral-200 truncate">{event.title}</p>
                            <p className="text-neutral-500 text-xs">
                              {event.timestamp ? new Date(event.timestamp).toLocaleString() : ''}
                              {event.gitRef ? ` · ${event.gitRef}` : ''}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Lane summary */}
              <Card title="Lane Summary" icon={<List size={16} />} provenance={getProvenance(summary)} sourceKind={summaryTruth?.sourceKind} observedAt={summaryTruth?.observedAt}>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {['archivist', 'kernel', 'library', 'swarmmind', 'kucoin', 'control-plane'].map(l => {
                    const laneData = summary.activeNow?.lanes?.find((x: any) => x.id === l);
                    const statusColor = laneData?.status === 'blocked' ? 'text-red-400' : laneData?.status === 'active' ? 'text-green-400' : 'text-neutral-500';
                    return (
                      <div key={l} className="p-3 rounded-lg bg-neutral-800/50 border border-neutral-700/30">
                        <div className="text-sm font-semibold text-neutral-100 capitalize">{laneData?.name || l}</div>
                        {laneData ? (
                          <>
                            <div className={`text-xs font-medium mt-1 ${statusColor}`}>{laneData.status}</div>
                            {laneData.currentTask && (
                              <div className="text-xs text-neutral-500 mt-0.5 truncate">{laneData.currentTask}</div>
                            )}
                          </>
                        ) : (
                          <div className="text-xs text-neutral-500 mt-1">No data</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}

          {summary && viewMode === 'researcher' && (
            <Card title="Researcher View" icon={<Activity size={16} />} provenance={getProvenance(summary)} sourceKind={summaryTruth?.sourceKind} observedAt={summaryTruth?.observedAt}>
              <div className="space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {summary.sinceLastChecked?.events?.slice(0, 8).map((ev: any, i: number) => (
                    <div key={i} className="p-3 rounded-lg bg-neutral-800/40 border border-neutral-700/30">
                      <div className="text-xs text-neutral-500">{ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ''}</div>
                      <div className="text-sm text-neutral-200 mt-1">{ev.title}</div>
                      <Badge variant={ev.type?.toLowerCase() as any} className="mt-1">{ev.type}</Badge>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-neutral-400 mt-2">
                  {summary.agentProvenance?.notes || ''}
                </p>
              </div>
            </Card>
          )}
        </div>
      </PageContent>
    </LayoutShell>
  );
}
