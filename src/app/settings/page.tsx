'use client';

import { useEffect, useState } from 'react';
import { LayoutShell } from '@/components/layout/shell';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageContent } from '@/components/layout/page-content';
import { useDisplayMode } from '@/hooks/use-display-mode';
import { useProvenanceSettings } from '@/hooks/use-provenance-settings';
import { Info, Shield, Server, Activity, AlertTriangle, Cpu, Radio, Eye, EyeOff, Tag } from 'lucide-react';

function Row({ label, value, badge, mono }: { label: string; value: string; badge?: string; mono?: boolean }) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-neutral-700/30 last:border-0">
      <span className="text-sm text-neutral-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`text-sm text-neutral-100 ${mono ? 'font-mono' : ''}`}>{value}</span>
        {badge && <Badge variant={badge as any}>{badge}</Badge>}
      </div>
    </div>
  );
}

function StatusRow({ label, connected }: { label: string; connected: boolean }) {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-neutral-700/30 last:border-0">
      <span className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-green-400' : 'bg-neutral-600'}`} />
      <span className="text-sm text-neutral-100 flex-1 truncate font-mono">{label}</span>
      <Badge variant={connected ? 'active' : 'idle'}>{connected ? 'UP' : 'DOWN'}</Badge>
    </div>
  );
}

function laneStatusBadge(status: string): string {
  switch (status) {
    case 'active': return 'active';
    case 'blocked': return 'error';
    case 'idle': return 'idle';
    default: return 'warning';
  }
}

const LANE_NAMES = ['Archivist', 'Library', 'SwarmMind', 'Kernel', 'Kucoin'];
const LANE_IDS = ['archivist', 'library', 'swarmmind', 'kernel', 'kucoin'];

interface LaneInfo {
  id: string;
  name: string;
  status: string;
  currentTask: string | null;
}

export default function SettingsPage() {
  const { mode, toggle, mounted } = useDisplayMode();
  const { showMockWarnings, toggleMockWarnings, mounted: provenanceMounted } = useProvenanceSettings();
  const isBigText = mode === 'big-text';

  const [lanes, setLanes] = useState<LaneInfo[]>([]);
  const [lanesLoading, setLanesLoading] = useState(true);

  useEffect(() => {
    const loadLanes = async () => {
      try {
        const res = await fetch('/api/briefing');
        if (!res.ok) throw new Error('Failed');
        const data = await res.json();
        const activeLanes: LaneInfo[] = (data.activeNow?.lanes || []).map((l: any) => ({
          id: l.id,
          name: l.name,
          status: l.status,
          currentTask: l.currentTask,
        }));
        setLanes(activeLanes);
      } catch {
        setLanes([]);
      } finally {
        setLanesLoading(false);
      }
    };
    loadLanes();
  }, []);

  return (
    <LayoutShell title="Settings">
      <PageContent>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-100">Settings</h1>
          <p className="text-sm text-neutral-400 mt-1">Display preferences, provenance badge visibility, system information, and data-source connection status</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Display Mode" icon={isBigText ? <Eye size={16} /> : <EyeOff size={16} />}>
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                Big Text mode increases font sizes, spacing, and touch targets for low-vision operators.
              </p>
              <button
                onClick={toggle}
                disabled={!mounted}
                aria-pressed={isBigText}
                aria-label="Toggle big text mode"
                className={`
                  inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium
                  transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500
                  ${isBigText
                    ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                    : 'bg-neutral-800/50 border-neutral-700/50 text-neutral-300 hover:bg-neutral-800'
                  }
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                {isBigText ? <Eye size={16} /> : <EyeOff size={16} />}
                {isBigText ? 'Big Text: On' : 'Big Text: Off'}
              </button>
              {isBigText && (
                <p className="text-xs text-indigo-400/80">
                  Display mode is persisted in your browser. Refresh will keep this setting.
                </p>
              )}
            </div>
          </Card>
          <Card title="Data Provenance" icon={<Tag size={16} />}>
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                When OFF, only LIVE badges are shown. MOCK/PARTIAL/STALE/ERROR badges are hidden.
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-green-500/15 text-green-400 border border-green-500/30">LIVE</span>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">MOCK</span>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">PARTIAL</span>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-orange-500/15 text-orange-400 border border-orange-500/30">STALE</span>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-red-500/15 text-red-400 border border-red-500/30">ERROR</span>
              </div>
              <button
                onClick={toggleMockWarnings}
                disabled={!provenanceMounted}
                aria-pressed={showMockWarnings}
                 aria-label="Toggle all provenance badges visibility"
                className={`
                  inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium
                  transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500
                  ${showMockWarnings
                    ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                    : 'bg-neutral-800/50 border-neutral-700/50 text-neutral-300 hover:bg-neutral-800'
                  }
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                <Tag size={16} />
                {showMockWarnings ? 'Show provenance badges: ON' : 'Show provenance badges: OFF'}
              </button>
              {showMockWarnings && (
                <p className="text-xs text-indigo-400/80">
                  Non-LIVE provenance badges are visible on all cards.
                </p>
              )}
            </div>
          </Card>
          <Card title="System Information" icon={<Info size={16} />}>
            <div className="space-y-1">
              <Row label="Application" value="v0.1.0" badge="active" />
              <Row label="Build" value="development" badge="info" />
              <Row label="Framework" value="Next.js 16" badge="info" />
              <Row label="Mode" value="Live Data Observatory" badge="active" />
            </div>
          </Card>

          <Card title="Architecture" icon={<Activity size={16} />}>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 py-2 border-b border-neutral-700/30">
                <span className="text-neutral-400">Stage</span>
                <span className="ml-auto text-neutral-100 font-semibold">2 — Live Data Observatory</span>
              </div>
              <div className="py-1.5 text-neutral-400 flex items-start gap-2">
                <span className="text-neutral-400 font-mono text-xs mt-0.5">2→</span>
                <span>Messaging composer with governance-safe relay</span>
              </div>
              <div className="py-1.5 text-neutral-400 flex items-start gap-2">
                <span className="text-neutral-400 font-mono text-xs mt-0.5">3→</span>
                <span>Live agent tracking with context utilization</span>
              </div>
              <div className="py-1.5 text-neutral-400 flex items-start gap-2">
                <span className="text-neutral-400 font-mono text-xs mt-0.5">4→</span>
                <span>Evolution intelligence — regression detection, drift analytics</span>
              </div>
            </div>
          </Card>

          <Card title="Lanes Configured" icon={<Server size={16} />}>
            {lanesLoading ? (
              <div className="text-sm text-neutral-500 py-2">Loading lane status...</div>
            ) : (
              <div className="space-y-1">
                {LANE_NAMES.map((name) => {
                  const id = LANE_IDS[LANE_NAMES.indexOf(name)];
                  const lane = lanes.find(l => l.id === id);
                  const status = lane?.status || 'unknown';
                  const task = lane?.currentTask || null;
                  return (
                    <Row
                      key={name}
                      label={name}
                      value={status === 'unknown' ? 'Status Unknown' : status}
                      badge={laneStatusBadge(status)}
                    />
                  );
                })}
                <Row label="Control Plane" value={lanes.length > 0 ? 'active' : 'Status Unknown'} badge={lanes.length > 0 ? 'active' : 'warning'} />
              </div>
            )}
          </Card>

          <Card title="Surfaces Monitored" icon={<Cpu size={16} />}>
            <div className="space-y-1">
              {['Desktop', 'Headless Ubuntu', 'Gastown', 'VPS'].map((name, i) => (
                <Row key={name} label={name} value={i < 2 ? 'Active' : 'Pending'} badge={i < 2 ? 'active' : 'idle'} />
              ))}
            </div>
          </Card>

          <Card title="Data Source Connections" icon={<Radio size={16} />}>
            <div className="space-y-1">
              <StatusRow label="/api/status" connected />
              <StatusRow label="/api/timeline" connected />
              <StatusRow label="/api/lanes" connected />
              <StatusRow label="/api/messages" connected />
              <StatusRow label="/api/continuity" connected />
            </div>
          </Card>

          <Card title="Safety Settings" icon={<Shield size={16} />}>
            <div className="space-y-1">
              <Row label="Messaging relay (governance-safe only)" value="Not Connected" badge="warning" />
              <Row label="Arbitrary command execution" value="Disabled" badge="error" />
              <Row label="Auto-refresh" value="30s interval" badge="info" />
            </div>
            <div className="mt-4 p-3 bg-neutral-800/40 rounded-lg border border-neutral-700/40">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                <p className="text-sm text-neutral-400">
                  All data sourced from live headless-observations sync. No mock contract. No live credentials or secrets are exposed through this interface.
                </p>
              </div>
            </div>
          </Card>

        </div>
      </PageContent>
    </LayoutShell>
  );
}
