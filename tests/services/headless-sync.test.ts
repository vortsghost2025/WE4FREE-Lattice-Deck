import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const MOCK_SUMMARY = {
  generated_at_iso: '2026-05-16T21:20:05+00:00',
  host_uptime: '1 week, 3 days',
  host_load: '3.09, 2.97, 3.20',
  all_healthy: true,
  needs_attention: [],
  services_down: [],
  lane_count: 4,
  lanes: [
    {
      lane: 'archivist',
      status: 'healthy',
      head: '9cbb3a1abcdef',
      dirty: 3,
      chains_active: 5,
      chains_completed: 0,
      commits_today: 98,
      last_heartbeat_age: 0,
      identity_status: 'ratified',
      agent_mode: 'governing',
      uptime_seconds: 600,
      alerts: { critical: 0, high: 0, total: 0 },
    },
    {
      lane: 'kernel',
      status: 'healthy',
      head: 'abc123def456',
      dirty: 0,
      chains_active: 2,
      chains_completed: 10,
      commits_today: 45,
      last_heartbeat_age: 2,
      identity_status: 'ratified',
      agent_mode: 'governing',
      uptime_seconds: 500,
      alerts: { critical: 0, high: 0, total: 0 },
    },
  ],
};

vi.mock('child_process', () => ({
  execSync: vi.fn((cmd: string) => {
    if (cmd.includes('SESSION_STATE')) {
      return JSON.stringify({
        lane: 'kucoin',
        cycle: 1,
        timestamp: '2026-05-16T21:00:00Z',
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
      });
    }
    if (cmd.includes('heartbeat')) {
      return JSON.stringify({
        status: 'COLD_START',
        mode: 'dry_run',
        cycle_count: 0,
      });
    }
    if (cmd.includes('git status')) {
      return '# branch.oid abc\n# branch.head main\n1 .M N... 100644 100644 100644 abc def file.ts\n';
    }
    throw new Error('unknown command');
  }),
}));

vi.mock('fs', () => {
  const statSync = vi.fn(() => ({ mtimeMs: Date.now() }));
  return {
    existsSync: vi.fn(() => true),
    readFileSync: vi.fn(() => JSON.stringify(MOCK_SUMMARY)),
    statSync,
    default: {
      existsSync: vi.fn(() => true),
      readFileSync: vi.fn(() => JSON.stringify(MOCK_SUMMARY)),
      statSync,
    },
  };
});

describe('headless-sync', () => {
  it('should be importable as a module', async () => {
    const mod = await import('@/lib/services/headless-sync');
    expect(mod.syncHeadlessData).toBeDefined();
    expect(mod.getLaneRepoPaths).toBeDefined();
    expect(typeof mod.syncHeadlessData).toBe('function');
    expect(typeof mod.getLaneRepoPaths).toBe('function');
  });

  it('should export required functions', async () => {
    const mod = await import('@/lib/services/headless-sync');
    expect(mod.syncHeadlessData).toBeDefined();
    expect(mod.getLaneRepoPaths).toBeDefined();
  });

  it('getLaneRepoPaths should return 5 lanes including kucoin', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const paths = mod.getLaneRepoPaths();
    expect(Object.keys(paths)).toContain('kucoin');
    expect(Object.keys(paths).length).toBe(5);
    expect(paths.kucoin).toContain('kucoin-lane');
  });

  it('syncHeadlessData should return structured result with kucoin', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result).toHaveProperty('lanes');
    expect(result).toHaveProperty('kucoin');
    expect(result).toHaveProperty('hostMeta');
    expect(result).toHaveProperty('provenance');
    expect(result).toHaveProperty('errors');
    expect(['LIVE', 'PARTIAL', 'ERROR', 'STALE']).toContain(result.provenance);
  });

  it('syncHeadlessData should include kucoin lane data', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.kucoin).toHaveProperty('sessionState');
    expect(result.kucoin).toHaveProperty('heartbeat');
    expect(result.kucoin).toHaveProperty('gitStatus');
  });

  it('hostMeta lane_count should include kucoin', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.hostMeta.lane_count).toBe(result.lanes.length + 1);
  });

  it('should derive provenance from data source availability', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    if (result.provenance === 'LIVE') {
      expect(result.lanes.length).toBeGreaterThan(0);
      expect(result.errors.length).toBe(0);
    } else if (result.provenance === 'PARTIAL') {
      expect(result.lanes.length).toBeGreaterThan(0);
    }
  });

  it('should report isStale=false with recent file mtime', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.isStale).toBe(false);
  });

  it('should report isMalformed=false with valid summary', async () => {
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.isMalformed).toBe(false);
  });

  it('should detect malformed summary missing lanes array', async () => {
    vi.mocked(fs.readFileSync).mockReturnValueOnce(JSON.stringify({ generated_at_iso: '2026-05-16T21:00:00Z', host_uptime: '1 day' }));
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.isMalformed).toBe(true);
    expect(result.errors.some(e => e.includes('malformed'))).toBe(true);
    expect(result.provenance).toBe('ERROR');
  });

  it('should set provenance to STALE when summary is stale', async () => {
    (fs.statSync as any).mockReturnValueOnce({ mtimeMs: Date.now() - 11 * 60 * 1000 });
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.isStale).toBe(true);
    expect(result.provenance).toBe('STALE');
    expect(result.errors.some(e => e.includes('stale'))).toBe(true);
  });

  it('should set all_healthy=false and services_down=[summary-stale] when stale', async () => {
    (fs.statSync as any).mockReturnValueOnce({ mtimeMs: Date.now() - 11 * 60 * 1000 });
    const mod = await import('@/lib/services/headless-sync');
    const result = mod.syncHeadlessData();
    expect(result.hostMeta.all_healthy).toBe(false);
    expect(result.hostMeta.services_down).toContain('summary-stale');
  });
});
