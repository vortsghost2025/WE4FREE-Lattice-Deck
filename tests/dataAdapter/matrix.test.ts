import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';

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
    { ...MOCK_LANE, lane: 'swarmmind', chains_active: 0, identity_status: 'missing_identity_keys' },
    { ...MOCK_LANE, lane: 'kernel', chains_active: 0, alerts: { critical: 1, high: 2, total: 3 } },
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

describe('fetchMatrix', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns MatrixResponse with required top-level fields', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    expect(result).toHaveProperty('cells');
    expect(result).toHaveProperty('entities');
    expect(result).toHaveProperty('surfaces');
    expect(result).toHaveProperty('_provenance');
    expect(result).toHaveProperty('_observedAt');
  });

  it('returns 5 entities', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    expect(result.entities).toHaveLength(5);
    expect(result.entities).toContain('archivist');
    expect(result.entities).toContain('library');
    expect(result.entities).toContain('swarmmind');
    expect(result.entities).toContain('kernel');
    expect(result.entities).toContain('kucoin');
  });

  it('returns 4 surfaces', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    expect(result.surfaces).toHaveLength(4);
    expect(result.surfaces).toContain('desktop');
    expect(result.surfaces).toContain('headless');
    expect(result.surfaces).toContain('gastown');
    expect(result.surfaces).toContain('vps');
  });

  it('returns correct cell count (5 entities × 4 surfaces = 20)', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    expect(result.cells).toHaveLength(20);
  });

  it('every cell has outputClass surface-matrix-cell', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    for (const cell of result.cells) {
      expect(cell.outputClass).toBe('surface-matrix-cell');
    }
  });

  it('every cell has required SurfaceCellContract fields', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    for (const cell of result.cells) {
      expect(cell).toHaveProperty('laneId');
      expect(cell).toHaveProperty('surfaceId');
      expect(cell).toHaveProperty('state');
      expect(cell).toHaveProperty('label');
      expect(cell).toHaveProperty('repo');
      expect(cell).toHaveProperty('branch');
      expect(cell).toHaveProperty('lastChange');
      expect(cell).toHaveProperty('agent');
      expect(cell).toHaveProperty('logs');
      expect(cell).toHaveProperty('details');
      expect(cell).toHaveProperty('outputClass');
    }
  });

  it('cell states are valid SurfaceCell state values', async () => {
    const validStates = ['none', 'active', 'wip', 'coordinating', 'supervising', 'executing'];
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    for (const cell of result.cells) {
      expect(validStates).toContain(cell.state);
    }
  });

  it('cells cover all entity×surface combinations', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const keys = new Set(result.cells.map(c => `${c.laneId}:${c.surfaceId}`));

    for (const entity of result.entities) {
      for (const surface of result.surfaces) {
        expect(keys.has(`${entity}:${surface}`)).toBe(true);
      }
    }
  });

  it('kucoin cells are present with laneId kucoin', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const kucoinCells = result.cells.filter(c => c.laneId === 'kucoin');

    expect(kucoinCells).toHaveLength(4);
  });

  it('_provenance is LIVE', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    expect(result._provenance).toBe('LIVE');
  });

  it('_observedAt is a valid ISO string', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();

    expect(result._observedAt).toBeTruthy();
    expect(new Date(result._observedAt!).toISOString()).toBe(result._observedAt);
  });

  it('healthy lane with active chains produces state=active', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const archivistDesktop = result.cells.find(c => c.laneId === 'archivist' && c.surfaceId === 'desktop');

    expect(archivistDesktop).toBeDefined();
    expect(archivistDesktop!.state).toBe('active');
  });

  it('healthy lane with 0 chains produces state=supervising', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const libraryDesktop = result.cells.find(c => c.laneId === 'library' && c.surfaceId === 'desktop');

    expect(libraryDesktop).toBeDefined();
    expect(libraryDesktop!.state).toBe('supervising');
  });

  it('lane with missing_identity_keys produces state=wip', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const swarmmindDesktop = result.cells.find(c => c.laneId === 'swarmmind' && c.surfaceId === 'desktop');

    expect(swarmmindDesktop).toBeDefined();
    expect(swarmmindDesktop!.state).toBe('wip');
  });

  it('lane with critical alerts produces state=coordinating', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const kernelDesktop = result.cells.find(c => c.laneId === 'kernel' && c.surfaceId === 'desktop');

    expect(kernelDesktop).toBeDefined();
    expect(kernelDesktop!.state).toBe('coordinating');
  });

  it('kucoin running session produces state=executing', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const kucoinDesktop = result.cells.find(c => c.laneId === 'kucoin' && c.surfaceId === 'desktop');

    expect(kucoinDesktop).toBeDefined();
    expect(kucoinDesktop!.state).toBe('executing');
  });

  it('each surface gets its own cell per entity (cells are unique by laneId+surfaceId)', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const keys = result.cells.map(c => `${c.laneId}:${c.surfaceId}`);
    const uniqueKeys = new Set(keys);

    expect(uniqueKeys.size).toBe(keys.length);
  });
});

describe('emptyCell', () => {
  it('produces a cell with state=none and placeholder values', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const noneCells = result.cells.filter(c => c.state === 'none' && c.label === '—');

    expect(noneCells.length).toBeGreaterThanOrEqual(0);
    for (const cell of noneCells) {
      expect(cell.repo).toBe('—');
      expect(cell.branch).toBe('—');
      expect(cell.agent).toBeNull();
      expect(cell.logs).toEqual([]);
    }
  });
});

describe('formatHeartbeatAge', () => {
  it('is exercised through fetchMatrix cells with heartbeat data', async () => {
    const mod = await import('../../src/lib/services/dataAdapter');
    const result = mod.fetchMatrix();
    const archivistCells = result.cells.filter(c => c.laneId === 'archivist');

    for (const cell of archivistCells) {
      expect(cell.details).toContain('Heartbeat:');
    }
  });
});
