import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { readGitStatus, type GitStatusResult } from './git-status-adapter';

export interface HeadlessLaneData {
  lane: string;
  status: string;
  head: string;
  dirty: number;
  chains_active: number;
  chains_completed: number;
  commits_today: number;
  last_heartbeat_age: number;
  identity_status: string;
  agent_mode: string;
  uptime_seconds: number;
  alerts: { critical: number; high: number; total: number };
}

export interface KucoinSessionState {
  lane: string;
  cycle: number;
  timestamp: string;
  mode: string;
  executor_class: string;
  status: string;
  runtime_status: string;
  phase: string;
  final: boolean;
  step: string;
  pid: number | null;
  uptime_seconds: number;
  error: string | null;
}

export interface KucoinHeartbeat {
  status: string;
  mode: string;
  cycle_count: number;
}

export interface KucoinData {
  sessionState: KucoinSessionState | null;
  heartbeat: KucoinHeartbeat | null;
  gitStatus: GitStatusResult | null;
}

export interface HeadlessHostMeta {
  generated_at_iso: string;
  host_uptime: string;
  host_load: string;
  all_healthy: boolean;
  services_down: string[];
  needs_attention: string[];
  lane_count: number;
}

export type HeadlessProvenance = 'LIVE' | 'PARTIAL' | 'ERROR' | 'STALE';

export interface HeadlessSyncResult {
  lanes: HeadlessLaneData[];
  kucoin: KucoinData;
  hostMeta: HeadlessHostMeta;
  provenance: HeadlessProvenance;
  errors: string[];
  isStale: boolean;
  isMalformed: boolean;
}

const CONTROL_PLANE_PATH = path.resolve(
  process.cwd(),
  '..',
  'WE4FREE-Control-Plane',
  'headless-observations',
  'latest-summary.json'
);

const HEADLESS_HOST = 'we4free@100.95.40.99';
const SSH_TIMEOUT = 10000;

const STALE_THRESHOLD_MS = 10 * 60 * 1000;

const KUCOIN_SESSION_PATH =
  '/home/we4free/agent/repos/kucoin-lane/lanes/kucoin/inbox/SESSION_STATE.json';
const KUCOIN_HEARTBEAT_PATH =
  '/home/we4free/agent/repos/Archivist-Agent/lanes/kucoin/state/heartbeat.json';

const LANE_REPO_PATHS: Record<string, string> = {
  archivist: 'S:/Archivist-Agent',
  library: 'S:/Library-Agent',
  swarmmind: 'S:/SwarmMind-Agent',
  kernel: 'S:/Kernel-Agent',
  kucoin: 'S:/kucoin-lane',
};

function sshCat(remotePath: string): string | null {
  try {
    const result = execSync(`ssh ${HEADLESS_HOST} cat ${remotePath}`, {
      encoding: 'utf-8',
      timeout: SSH_TIMEOUT,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return result;
  } catch {
    return null;
  }
}

function readLocalJson(filePath: string): any | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function hasRequiredSummaryFields(summary: any): boolean {
  if (!summary || typeof summary !== 'object') return false;
  return Array.isArray(summary.lanes);
}

function isFileStale(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    return Date.now() - stat.mtimeMs > STALE_THRESHOLD_MS;
  } catch {
    return false;
  }
}

export function syncHeadlessData(): HeadlessSyncResult {
  const errors: string[] = [];
  let localFileOk = false;
  let sshOk = false;
  let isStale = false;
  let isMalformed = false;

  const summary = readLocalJson(CONTROL_PLANE_PATH);
  if (summary) {
    if (hasRequiredSummaryFields(summary)) {
      localFileOk = true;
      isStale = isFileStale(CONTROL_PLANE_PATH);
      if (isStale) {
        errors.push('latest-summary.json is stale (last modified > 10 min ago)');
      }
    } else {
      isMalformed = true;
      errors.push('latest-summary.json is malformed — missing required fields');
    }
  } else {
    errors.push('latest-summary.json not found or unreadable');
  }

  const sessionRaw = sshCat(KUCOIN_SESSION_PATH);
  const heartbeatRaw = sshCat(KUCOIN_HEARTBEAT_PATH);
  if (sessionRaw !== null || heartbeatRaw !== null) {
    sshOk = true;
  } else {
    errors.push('SSH to headless failed for kucoin data');
  }

  let sessionState: KucoinSessionState | null = null;
  if (sessionRaw) {
    try {
      sessionState = JSON.parse(sessionRaw);
    } catch {
      errors.push('Failed to parse kucoin SESSION_STATE.json');
    }
  }

  let heartbeat: KucoinHeartbeat | null = null;
  if (heartbeatRaw) {
    try {
      heartbeat = JSON.parse(heartbeatRaw);
    } catch {
      errors.push('Failed to parse kucoin heartbeat.json');
    }
  }

  let kucoinGit: GitStatusResult | null = null;
  try {
    kucoinGit = readGitStatus({
      repoPath: LANE_REPO_PATHS.kucoin,
      fallbackOnError: true,
    });
  } catch {
    errors.push('kucoin git status read failed');
  }

  const lanes: HeadlessLaneData[] = summary?.lanes || [];

  const effectiveProvenance: HeadlessProvenance = isStale
    ? (localFileOk ? 'STALE' : 'ERROR')
    : localFileOk && sshOk
      ? 'LIVE'
      : localFileOk
        ? 'PARTIAL'
        : 'ERROR';

  const hostMeta: HeadlessHostMeta = {
    generated_at_iso: summary?.generated_at_iso || new Date().toISOString(),
    host_uptime: summary?.host_uptime || 'unknown',
    host_load: summary?.host_load || 'unknown',
    all_healthy: isStale ? false : (summary?.all_healthy ?? false),
    services_down: isStale ? ['summary-stale'] : (summary?.services_down || []),
    needs_attention: summary?.needs_attention || [],
    lane_count: lanes.length + 1,
  };

  return {
    lanes,
    kucoin: {
      sessionState,
      heartbeat,
      gitStatus: kucoinGit,
    },
    hostMeta,
    provenance: effectiveProvenance,
    errors,
    isStale,
    isMalformed,
  };
}

export function getLaneRepoPaths(): Record<string, string> {
  return { ...LANE_REPO_PATHS };
}
