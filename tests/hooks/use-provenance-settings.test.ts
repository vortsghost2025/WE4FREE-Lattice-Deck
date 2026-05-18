// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useProvenanceSettings } from '../../src/hooks/use-provenance-settings';

const STORAGE_KEY = 'lattice-show-mock-warnings';

function createMockStorage(initial: Record<string, string> = {}) {
  const store = { ...initial };
  const storage = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach(k => delete store[k]); },
    get length() { return Object.keys(store).length; },
    key: (i: number) => Object.keys(store)[i] ?? null,
  };
  return storage;
}

beforeEach(() => {
  const mock = createMockStorage();
  vi.stubGlobal('localStorage', mock);
});

describe('useProvenanceSettings', () => {
  it('defaults to true (show badges)', () => {
    const { result } = renderHook(() => useProvenanceSettings());
    expect(result.current.showMockWarnings).toBe(true);
    expect(result.current.mounted).toBe(true);
  });

  it('reads persisted false from localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'false');
    const { result } = renderHook(() => useProvenanceSettings());
    expect(result.current.showMockWarnings).toBe(false);
  });

  it('reads persisted true from localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'true');
    const { result } = renderHook(() => useProvenanceSettings());
    expect(result.current.showMockWarnings).toBe(true);
  });

  it('toggles between true and false', () => {
    const { result } = renderHook(() => useProvenanceSettings());
    expect(result.current.showMockWarnings).toBe(true);

    act(() => result.current.toggleMockWarnings());
    expect(result.current.showMockWarnings).toBe(false);

    act(() => result.current.toggleMockWarnings());
    expect(result.current.showMockWarnings).toBe(true);
  });

  it('persists to localStorage on toggle', () => {
    const { result } = renderHook(() => useProvenanceSettings());

    act(() => result.current.toggleMockWarnings());
    expect(localStorage.getItem(STORAGE_KEY)).toBe('false');

    act(() => result.current.toggleMockWarnings());
    expect(localStorage.getItem(STORAGE_KEY)).toBe('true');
  });

  it('mounted always returns true after hydration', () => {
    const { result } = renderHook(() => useProvenanceSettings());
    expect(result.current.mounted).toBe(true);
  });
});
