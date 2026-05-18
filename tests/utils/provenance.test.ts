import { describe, it, expect } from 'vitest';
import { getProvenance } from '@/lib/utils/provenance';

describe('getProvenance', () => {
  it('returns LIVE when data has _provenance === "LIVE"', () => {
    expect(getProvenance({ _provenance: 'LIVE' })).toBe('LIVE');
  });

  it('returns PARTIAL when data has _provenance === "PARTIAL"', () => {
    expect(getProvenance({ _provenance: 'PARTIAL' })).toBe('PARTIAL');
  });

  it('returns ERROR when data has _provenance === "ERROR"', () => {
    expect(getProvenance({ _provenance: 'ERROR' })).toBe('ERROR');
  });

  it('returns STALE when data has _provenance === "STALE"', () => {
    expect(getProvenance({ _provenance: 'STALE' })).toBe('STALE');
  });

  it('returns MOCK for unknown _provenance values', () => {
    expect(getProvenance({ _provenance: 'GARBAGE' })).toBe('MOCK');
  });

  it('returns MOCK when data is null', () => {
    expect(getProvenance(null)).toBe('MOCK');
  });

  it('returns MOCK when data is undefined', () => {
    expect(getProvenance(undefined)).toBe('MOCK');
  });

  it('returns MOCK when data has no _provenance field', () => {
    expect(getProvenance({})).toBe('MOCK');
  });
});
