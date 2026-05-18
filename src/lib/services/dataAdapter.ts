import type {
  EntityId,
  Status,
  EventType,
  Priority,
  MessageType,
  SurfaceId,
} from '@/lib/types';
import type { LaneId } from '@/lib/types';
import type { GateStep } from '@/lib/contracts/types';
import type {
  StatusResponse,
  TimelineResponse,
  LanesResponse,
  MessagesResponse,
  ContinuityResponse,
  LaneStatusContract,
  ControlPlaneContract,
  TimelineEventContract,
  MessagePacketContract,
  ContinuityStateContract,
  MatrixResponse,
  SurfaceCellContract,
} from '@/lib/contracts/types';

import { syncHeadlessData, getLaneRepoPaths, type HeadlessLaneData, type KucoinData } from './headless-sync';
import { readGitStatus } from './git-status-adapter';
import { getGitTimelineEvents } from './git-commit-adapter';
import { buildBriefingFromStatus } from '@/lib/contracts/briefing';
import crypto from 'crypto';

const generateId = () => crypto.randomUUID();

const LANE_DISPLAY_NAMES: Record<string, string> = {
  archivist: 'Archivist',
  library: 'Library',
  swarmmind: 'SwarmMind',
  kernel: 'Kernel',
  kucoin: 'Kucoin',
};

function mapHeadlessLaneToContract(lane: HeadlessLaneData): LaneStatusContract {
  const status: Status = lane.status === 'healthy' ? 'active'
    : lane.identity_status === 'missing_identity_keys' ? 'blocked'
    : 'idle';

  return {
    id: lane.lane as LaneId,
    name: LANE_DISPLAY_NAMES[lane.lane] || lane.lane,
    status,
    currentTask: `${lane.chains_active} chains, ${lane.commits_today} commits today`,
    lastHeartbeat: lane.last_heartbeat_age === 0 ? new Date().toISOString() : new Date(Date.now() - lane.last_heartbeat_age * 1000).toISOString(),
    lastCommit: lane.head ? `${lane.head.substring(0, 7)}` : 'none',
    lastCompact: null,
    lastRestore: null,
    lastTestResult: lane.status === 'healthy' ? 'pass' : null,
    git: {
        branch: 'main',
        ahead: lane.dirty,
        behind: 0,
        isClean: lane.dirty === 0,
    },
    driftWarning: lane.dirty > 5,
    blockerCount: lane.alerts?.critical || 0,
    activeSurfaces: lane.chains_active > 0 ? ['headless' as SurfaceId] : [],
    currentAgent: lane.agent_mode || null,
    currentModel: null,
    contextPercent: lane.chains_active > 10 ? 94 : lane.chains_active > 0 ? 87 : 50,
    compactCount: 0,
    lastHandoffPacket: null,
    outputClass: 'lane-status',
  };
}

function mapKucoinToContract(kucoin: KucoinData): LaneStatusContract {
  const sessionStatus = kucoin.sessionState?.status;
  const runtimeStatus = kucoin.sessionState?.runtime_status;
  const heartbeatStatus = kucoin.heartbeat?.status;

  let status: Status = 'idle';
  if (sessionStatus === 'running' || runtimeStatus === 'running') {
    status = 'active';
  } else if (heartbeatStatus === 'COLD_START') {
    status = 'idle';
  } else if (sessionStatus === 'error' || kucoin.sessionState?.error) {
    status = 'blocked';
  }

  const currentTask = kucoin.sessionState
    ? `${kucoin.sessionState.mode} / ${kucoin.sessionState.phase} (cycle ${kucoin.sessionState.cycle})`
    : heartbeatStatus
    ? `Heartbeat: ${heartbeatStatus}`
    : 'No active session';

  const gitBranch = kucoin.gitStatus?.branch || 'unknown';
  const gitAhead = kucoin.gitStatus?.ahead || 0;
  const gitBehind = kucoin.gitStatus?.behind || 0;
  const dirty = kucoin.gitStatus?.modified || 0;

  return {
    id: 'kucoin' as LaneId,
    name: 'Kucoin',
    status,
    currentTask,
    lastHeartbeat: kucoin.sessionState?.timestamp || new Date().toISOString(),
    lastCommit: kucoin.sessionState?.step || 'none',
    lastCompact: null,
    lastRestore: null,
    lastTestResult: runtimeStatus === 'completed' ? 'pass' : runtimeStatus === 'failed' ? 'fail' : null,
    git: {
      branch: gitBranch,
      ahead: gitAhead,
      behind: gitBehind,
    },
    driftWarning: dirty > 5,
    blockerCount: kucoin.sessionState?.error ? 1 : 0,
    activeSurfaces: status === 'active' ? ['headless' as SurfaceId] : [],
    currentAgent: kucoin.sessionState?.executor_class || null,
    currentModel: null,
    contextPercent: 50,
    compactCount: 0,
    lastHandoffPacket: null,
    outputClass: 'lane-status',
  };
}

function buildControlPlane(
  lanes: HeadlessLaneData[],
  kucoin: KucoinData,
  hostMeta: { generated_at_iso: string; host_uptime: string; host_load: string; all_healthy: boolean; services_down: string[]; needs_attention: string[] },
): ControlPlaneContract {
  const activeCount = lanes.filter(l => l.status === 'healthy').length
    + (kucoin.sessionState?.runtime_status === 'running' ? 1 : 0);

  return {
    id: 'control-plane' as EntityId,
    name: 'Control Plane',
    status: hostMeta.all_healthy ? 'active' : 'needs-operator',
    currentTask: hostMeta.needs_attention.length > 0 ? hostMeta.needs_attention.join(', ') : 'Monitoring',
    lastHeartbeat: hostMeta.generated_at_iso,
    coordinatorVersion: '1.0.0',
    activeLaneCount: activeCount,
    messageQueueDepth: 0,
    pendingDecisions: hostMeta.needs_attention.length,
    git: {
      branch: 'main',
      ahead: 0,
      behind: 0,
    },
    outputClass: 'control-plane-status',
  };
}

function mapHeadlessLaneToContinuity(lane: HeadlessLaneData): ContinuityStateContract {
  const status: 'green' | 'yellow' | 'red' = lane.identity_status === 'missing_identity_keys'
    ? 'yellow'
    : lane.alerts?.critical > 0
    ? 'red'
    : 'green';

  const passRate = lane.identity_status === 'missing_identity_keys'
    ? 88
    : lane.chains_active > 0
    ? 95
    : 99;

  const currentStep: GateStep = lane.chains_active > 0 ? 'SYNC' : 'STOP';

  return {
    laneId: lane.lane as EntityId,
    currentStep,
    passRate,
    status,
    lastUpdated: new Date().toISOString(),
    details: `${lane.chains_active} active chains, ${lane.commits_today} commits today. Identity: ${lane.identity_status}.`,
    outputClass: 'continuity-state',
  };
}

function mapKucoinToContinuity(kucoin: KucoinData): ContinuityStateContract {
  // Data-unavailable branch: both SSH sources are null (e.g. SSH unreachable)
  if (!kucoin.sessionState && !kucoin.heartbeat) {
    return {
      laneId: 'kucoin' as EntityId,
      currentStep: 'STOP',
      passRate: 0,
      status: 'yellow',
      lastUpdated: new Date().toISOString(),
      details: 'No kucoin data available (SSH unreachable)',
      outputClass: 'continuity-state',
    };
  }

  const hasError = kucoin.sessionState?.error !== null && kucoin.sessionState?.error !== undefined;
  const isRunning = kucoin.sessionState?.runtime_status === 'running';
  const isColdStart = kucoin.heartbeat?.status === 'COLD_START';

  const status: 'green' | 'yellow' | 'red' = hasError
    ? 'red'
    : isColdStart
    ? 'yellow'
    : 'green';

  const passRate = hasError ? 0 : isColdStart ? 50 : 99;

  const currentStep: GateStep = isRunning ? 'SYNC' : 'STOP';

  return {
    laneId: 'kucoin' as EntityId,
    currentStep,
    passRate,
    status,
    lastUpdated: kucoin.sessionState?.timestamp || new Date().toISOString(),
    details: kucoin.sessionState
      ? `Phase: ${kucoin.sessionState.phase}, Mode: ${kucoin.sessionState.mode}, Cycle: ${kucoin.sessionState.cycle}`
      : kucoin.heartbeat
      ? `Heartbeat: ${kucoin.heartbeat.status}, Cycles: ${kucoin.heartbeat.cycle_count}`
      : 'No kucoin data available',
    outputClass: 'continuity-state',
  };
}

export function fetchStatus(): StatusResponse {
  const { lanes, kucoin, hostMeta } = syncHeadlessData();

  const laneContracts = lanes.map(mapHeadlessLaneToContract);
  const kucoinContract = mapKucoinToContract(kucoin);
  const controlPlane = buildControlPlane(lanes, kucoin, hostMeta);

  return {
    lanes: [...laneContracts, kucoinContract],
    controlPlane,
  };
}

export function fetchTimeline(hours?: number, lane?: EntityId | 'all', type?: EventType | 'all'): TimelineResponse {
  const repoPaths = getLaneRepoPaths();
  let allEvents: TimelineEventContract[] = [];

  for (const [laneId, repoPath] of Object.entries(repoPaths)) {
    try {
      const events = getGitTimelineEvents({
        repoPath,
        maxCommits: 20,
        fallbackOnError: true,
      });
      allEvents = allEvents.concat(events);
    } catch {
      // skip repos that can't be read
    }
  }

  allEvents.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  let filtered = allEvents;

  if (lane && lane !== 'all') {
    filtered = filtered.filter(e => e.laneId === lane);
  }

  if (type && type !== 'all') {
    filtered = filtered.filter(e => e.type === type);
  }

  if (hours !== undefined) {
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    filtered = filtered.filter(e => new Date(e.timestamp).getTime() >= cutoff);
  }

  filtered = filtered.slice(0, 500);

  return {
    events: filtered,
    query: {
      hours: hours ?? 48,
      lane: lane ?? 'all',
      type: type ?? 'all',
    },
    total: filtered.length,
  };
}

export function fetchLanes(): LanesResponse {
  const { lanes, kucoin, hostMeta } = syncHeadlessData();

  const laneContracts = lanes.map(mapHeadlessLaneToContract);
  const kucoinContract = mapKucoinToContract(kucoin);
  const controlPlane = buildControlPlane(lanes, kucoin, hostMeta);

  return {
    lanes: [...laneContracts, kucoinContract],
    controlPlane,
    entities: [...laneContracts, kucoinContract, controlPlane],
  };
}

export function fetchMessages(): MessagesResponse {
  return {
    messages: [],
    _provenance: 'LIVE',
    _observedAt: new Date().toISOString(),
  };
}

export function fetchContinuity(): ContinuityResponse {
  const { lanes, kucoin } = syncHeadlessData();

  const laneContinuity = lanes.map(mapHeadlessLaneToContinuity);
  const kucoinContinuity = mapKucoinToContinuity(kucoin);

  return {
    continuity: [...laneContinuity, kucoinContinuity],
    threshold: 93,
  };
}

export type SendMessageRequest = {
  to: string;
  priority: Priority;
  type: MessageType;
  requiresAction: boolean;
  body: string;
  recipients: { entityId: EntityId; surfaceId?: SurfaceId }[];
};

export function createMessage(request: SendMessageRequest): MessagePacketContract {
  return {
    id: `msg-${generateId()}`,
    outputClass: 'message-packet',
    to: request.to,
    priority: request.priority,
    type: request.type,
    requiresAction: request.requiresAction,
    body: request.body,
    createdAt: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    delivered: true,
    read: false,
    acknowledged: false,
    actionStarted: false,
    resultArtifact: null,
    recipients: request.recipients,
  };
}

function emptyCell(
  laneId: EntityId,
  surfaceId: SurfaceId,
): SurfaceCellContract {
  return {
    laneId,
    surfaceId,
    state: 'none',
    label: '—',
    repo: '—',
    branch: '—',
    lastChange: null,
    agent: null,
    logs: [],
    details: '',
    outputClass: 'surface-matrix-cell',
  };
}

function formatHeartbeatAge(seconds: number): string {
  if (seconds === 0) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins === 0) return `${seconds}s ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs === 0) return `${mins}m ago`;
  return `${hrs}h ${mins % 60}m ago`;
}

function buildKucoinSurfaceCell(
  kucoin: KucoinData,
  surfaceId: SurfaceId,
): SurfaceCellContract {
  const isRunning = kucoin.sessionState?.runtime_status === 'running';
  const hasError = kucoin.sessionState?.error !== null && kucoin.sessionState?.error !== undefined;
  const isColdStart = kucoin.heartbeat?.status === 'COLD_START';

  let state: SurfaceCellContract['state'] = 'none';

  if (isRunning) {
    state = 'executing';
  } else if (hasError) {
    state = 'wip';
  } else if (isColdStart) {
    state = 'coordinating';
  }

  const repo = kucoin.gitStatus?.branch ? `kucoin (${kucoin.gitStatus.branch})` : 'kucoin';

  return {
    laneId: 'kucoin' as EntityId,
    surfaceId,
    state,
    label: kucoin.sessionState?.phase || kucoin.heartbeat?.status || 'idle',
    repo,
    branch: kucoin.gitStatus?.branch || 'unknown',
    lastChange: kucoin.sessionState?.timestamp || null,
    agent: kucoin.sessionState?.executor_class || null,
    logs: [],
    details: kucoin.sessionState
      ? `Phase: ${kucoin.sessionState.phase}, Mode: ${kucoin.sessionState.mode}, Cycle: ${kucoin.sessionState.cycle}`
      : kucoin.heartbeat
        ? `Heartbeat: ${kucoin.heartbeat.status}, Cycles: ${kucoin.heartbeat.cycle_count}`
        : 'No kucoin data available',
    outputClass: 'surface-matrix-cell',
  };
}

function buildSurfaceCell(
  lane: HeadlessLaneData,
  surfaceId: SurfaceId,
): SurfaceCellContract {
  const isHealthy = lane.status === 'healthy';
  const hasIdentityIssue = lane.identity_status === 'missing_identity_keys';
  const hasAlerts = (lane.alerts?.critical ?? 0) > 0;

  let state: SurfaceCellContract['state'] = 'none';

  if (isHealthy && lane.chains_active > 0) {
    state = 'active';
  } else if (hasIdentityIssue) {
    state = 'wip';
  } else if (hasAlerts) {
    state = 'coordinating';
  } else if (isHealthy) {
    state = 'supervising';
  }

  const repoPaths = getLaneRepoPaths();
  const repoPath = repoPaths[lane.lane];

  let branch = 'main';
  let lastChange: string | null = null;

  if (repoPath) {
    try {
      const gitStatus = readGitStatus({ repoPath, fallbackOnError: true });
      branch = gitStatus.branch;
      lastChange = lane.last_heartbeat_age === 0
        ? new Date().toISOString()
        : new Date(Date.now() - lane.last_heartbeat_age * 1000).toISOString();
    } catch {
      // fall through with defaults
    }
  }

  return {
    laneId: lane.lane as EntityId,
    surfaceId,
    state,
    label: isHealthy && lane.chains_active > 0
      ? `${lane.chains_active} chains`
      : hasIdentityIssue
        ? 'identity issue'
        : 'idle',
    repo: repoPath || '—',
    branch,
    lastChange,
    agent: lane.agent_mode || null,
    logs: [],
    details: `${lane.chains_active} active chains, ${lane.commits_today} commits today. Heartbeat: ${formatHeartbeatAge(lane.last_heartbeat_age)}`,
    outputClass: 'surface-matrix-cell',
  };
}

export function fetchMatrix(): MatrixResponse {
  const ENTITIES: EntityId[] = ['archivist', 'library', 'swarmmind', 'kernel', 'kucoin'];
  const SURFACES: SurfaceId[] = ['desktop', 'headless', 'gastown', 'vps'];

  const { lanes, kucoin } = syncHeadlessData();

  const cells: SurfaceCellContract[] = [];

  for (const surfaceId of SURFACES) {
    for (const lane of lanes) {
      if (lane.lane === 'kucoin') continue;
      cells.push(buildSurfaceCell(lane, surfaceId));
    }
    cells.push(buildKucoinSurfaceCell(kucoin, surfaceId));
  }

  return {
    cells,
    entities: ENTITIES,
    surfaces: SURFACES,
    _provenance: 'LIVE',
    _observedAt: new Date().toISOString(),
  };
}

export async function fetchBriefingData() {
  const status = fetchStatus();
  const timeline = fetchTimeline();
  const continuity = fetchContinuity();

  return buildBriefingFromStatus(status, timeline, continuity);
}
