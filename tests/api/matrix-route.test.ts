import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';

const MOCK_LANE = {
  status: 'healthy',
  head: 'abc123',
  dirty: 0,
  chains_active: 1,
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
    { ...MOCK_LANE, lane: 'archivist' },
    { ...MOCK_LANE, lane: 'library' },
    { ...MOCK_LANE, lane: 'swarmmind' },
    { ...MOCK_LANE, lane: 'kernel' },
  ],
};

const MOCK_KUCOIN_SESSION = {
  lane: 'kucoin',
  cycle: 1,
  timestamp: '2026-05-18T00:00:00Z',
  mode: 'dry_run',
  executor_class: 'KucoinLaneExecutor',
  status: 'shutdown',
  runtime_status: 'completed',
  phase: 'terminating',
  final: true,
  step: 'shutdown',
  pid: null,
  uptime_seconds: 5,
  error: null,
};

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

vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn((data: unknown) => data),
  },
}));

describe('GET /api/matrix', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns JSON with cells, entities, surfaces', async () => {
    const mod = await import('../../src/app/api/matrix/route');
    const result = await mod.GET();

    expect(result).toHaveProperty('cells');
    expect(result).toHaveProperty('entities');
    expect(result).toHaveProperty('surfaces');
    expect(Array.isArray((result as any).cells)).toBe(true);
    expect(Array.isArray((result as any).entities)).toBe(true);
    expect(Array.isArray((result as any).surfaces)).toBe(true);
  });

  it('returns _provenance LIVE', async () => {
    const mod = await import('../../src/app/api/matrix/route');
    const result = await mod.GET();

    expect((result as any)._provenance).toBe('LIVE');
  });

  it('returns _observedAt as ISO string', async () => {
    const mod = await import('../../src/app/api/matrix/route');
    const result = await mod.GET();

    expect((result as any)._observedAt).toBeTruthy();
    expect(new Date((result as any)._observedAt).toISOString()).toBe((result as any)._observedAt);
  });

  it('calls NextResponse.json', async () => {
    const { NextResponse } = await import('next/server');
    const mod = await import('../../src/app/api/matrix/route');
    await mod.GET();

    expect(NextResponse.json).toHaveBeenCalled();
  });

  it('response includes all 5 entities', async () => {
    const mod = await import('../../src/app/api/matrix/route');
    const result = await mod.GET();

    expect((result as any).entities).toHaveLength(5);
    expect((result as any).entities).toContain('kucoin');
  });

  it('response includes all 4 surfaces', async () => {
    const mod = await import('../../src/app/api/matrix/route');
    const result = await mod.GET();

    expect((result as any).surfaces).toHaveLength(4);
  });

  it('response has 20 cells (5×4)', async () => {
    const mod = await import('../../src/app/api/matrix/route');
    const result = await mod.GET();

    expect((result as any).cells).toHaveLength(20);
  });
});
