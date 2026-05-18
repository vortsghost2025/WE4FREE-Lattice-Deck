import { describe, it, expect, vi, beforeEach } from 'vitest';

const MOCK_LANE = {
  lane: 'archivist',
  status: 'healthy',
  head: 'abc123',
  dirty: 0,
  chains_active: 3,
  chains_completed: 5,
  commits_today: 42,
  last_heartbeat_age: 0,
  identity_status: 'ratified',
  agent_mode: 'governing',
  uptime_seconds: 600,
  alerts: { critical: 0, high: 0, total: 0 },
};

const MOCK_SUMMARY = {
  generated_at_iso: '2026-05-18T00:00:00+00:00',
  host_uptime: '1 week',
  host_load: '1.0, 1.0, 1.0',
  all_healthy: true,
  needs_attention: [],
  services_down: [],
  lane_count: 4,
  lanes: [
    MOCK_LANE,
    { ...MOCK_LANE, lane: 'library', chains_active: 0 },
    { ...MOCK_LANE, lane: 'swarmmind', chains_active: 0 },
    { ...MOCK_LANE, lane: 'kernel', chains_active: 0 },
  ],
};

const MOCK_KUCOIN_SESSION = {
  lane: 'kucoin',
  cycle: 1,
  timestamp: '2026-05-18T00:00:00Z',
  mode: 'dry_run',
  executor_class: 'KucoinLaneExecutor',
  status: 'shutdown',
  runtime_status: 'running',
  phase: 'executing',
  final: false,
  step: 'trade',
  pid: 12345,
  uptime_seconds: 300,
  error: null,
};

// Hoisted mock — default behavior: SSH works, summary available
vi.mock('child_process', () => ({
  execSync: vi.fn((cmd: string) => {
    if (cmd.includes('SESSION_STATE')) return JSON.stringify(MOCK_KUCOIN_SESSION);
    if (cmd.includes('heartbeat')) return JSON.stringify({ status: 'COLD_START', mode: 'dry_run', cycle_count: 0 });
    if (cmd.includes('git status')) return '# branch.oid abc\n# branch.head main\n';
    throw new Error('unknown command');
  }),
}));

vi.mock('fs', () => {
  const statSync = vi.fn(() => ({ mtimeMs: Date.now() }));
  return {
    existsSync: vi.fn(() => true),
    readFileSync: vi.fn(() => JSON.stringify(MOCK_SUMMARY)),
    statSync,
    default: { existsSync: vi.fn(() => true), readFileSync: vi.fn(() => JSON.stringify(MOCK_SUMMARY)), statSync },
  };
});

describe('fetchContinuity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns ContinuityResponse with continuity array and threshold', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    expect(result).toHaveProperty('continuity');
    expect(result).toHaveProperty('threshold');
    expect(Array.isArray(result.continuity)).toBe(true);
    expect(typeof result.threshold).toBe('number');
  });

  it('includes all 5 lanes in continuity', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    expect(result.continuity).toHaveLength(5);
    const laneIds = result.continuity.map((c: any) => c.laneId);
    expect(laneIds).toContain('archivist');
    expect(laneIds).toContain('library');
    expect(laneIds).toContain('swarmmind');
    expect(laneIds).toContain('kernel');
    expect(laneIds).toContain('kucoin');
  });

  it('every continuity entry has outputClass continuity-state', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    for (const entry of result.continuity) {
      expect(entry.outputClass).toBe('continuity-state');
    }
  });

  // DEFECT-2 fix: when SSH fails (both sessionState and heartbeat are null),
  // kucoin continuity should return yellow/0, not green/99
  it('kucoin returns yellow/0 when both sessionState and heartbeat are null (SSH unreachable)', async () => {
    // Override child_process mock to simulate SSH failure
    const { execSync } = await import('child_process');
    const mockFn = execSync as any;
    mockFn.mockImplementation(() => {
      throw new Error('SSH connection refused');
    });

    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    const kucoinEntry = result.continuity.find((c: any) => c.laneId === 'kucoin');
    expect(kucoinEntry).toBeDefined();
    expect(kucoinEntry!.status).toBe('yellow');
    expect(kucoinEntry!.passRate).toBe(0);
    expect(kucoinEntry!.details).toContain('SSH unreachable');
    expect(kucoinEntry!.currentStep).toBe('STOP');
  });

  it('kucoin returns red/0 when session has error', async () => {
    const { execSync } = await import('child_process');
    const mockFn = execSync as any;
    const errorSession = { ...MOCK_KUCOIN_SESSION, error: 'Connection lost' };
    mockFn.mockImplementation((cmd: string) => {
      if (cmd.includes('SESSION_STATE')) return JSON.stringify(errorSession);
      if (cmd.includes('heartbeat')) return JSON.stringify({ status: 'COLD_START', mode: 'dry_run', cycle_count: 0 });
      if (cmd.includes('git status')) return '# branch.oid abc\n# branch.head main\n';
      throw new Error('unknown command');
    });

    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    const kucoinEntry = result.continuity.find((c: any) => c.laneId === 'kucoin');
    expect(kucoinEntry).toBeDefined();
    expect(kucoinEntry!.status).toBe('red');
    expect(kucoinEntry!.passRate).toBe(0);
  });

  it('kucoin returns yellow/50 when COLD_START with data available', async () => {
    const { execSync } = await import('child_process');
    const mockFn = execSync as any;
    mockFn.mockImplementation((cmd: string) => {
      if (cmd.includes('SESSION_STATE')) return JSON.stringify({ ...MOCK_KUCOIN_SESSION, runtime_status: 'stopped', error: null });
      if (cmd.includes('heartbeat')) return JSON.stringify({ status: 'COLD_START', mode: 'dry_run', cycle_count: 5 });
      if (cmd.includes('git status')) return '# branch.oid abc\n# branch.head main\n';
      throw new Error('unknown command');
    });

    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    const kucoinEntry = result.continuity.find((c: any) => c.laneId === 'kucoin');
    expect(kucoinEntry).toBeDefined();
    expect(kucoinEntry!.status).toBe('yellow');
    expect(kucoinEntry!.passRate).toBe(50);
  });

  it('kucoin returns green/99 when no error and not cold start', async () => {
    const { execSync } = await import('child_process');
    const mockFn = execSync as any;
    const healthySession = { ...MOCK_KUCOIN_SESSION, runtime_status: 'running', error: null };
    mockFn.mockImplementation((cmd: string) => {
      if (cmd.includes('SESSION_STATE')) return JSON.stringify(healthySession);
      if (cmd.includes('heartbeat')) return JSON.stringify({ status: 'healthy', mode: 'dry_run', cycle_count: 10 });
      if (cmd.includes('git status')) return '# branch.oid abc\n# branch.head main\n';
      throw new Error('unknown command');
    });

    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchContinuity();

    const kucoinEntry = result.continuity.find((c: any) => c.laneId === 'kucoin');
    expect(kucoinEntry).toBeDefined();
    expect(kucoinEntry!.status).toBe('green');
    expect(kucoinEntry!.passRate).toBe(99);
  });
});
