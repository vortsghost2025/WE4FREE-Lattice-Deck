// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDisplayMode } from '../../src/hooks/use-display-mode';

const STORAGE_KEY = 'lattice-display-mode';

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
  document.documentElement?.removeAttribute('data-mode');
});

describe('useDisplayMode', () => {
  it('defaults to default mode', () => {
    const { result } = renderHook(() => useDisplayMode());
    expect(result.current.mode).toBe('default');
    expect(result.current.mounted).toBe(true);
  });

  it('reads persisted big-text mode from localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'big-text');
    const { result } = renderHook(() => useDisplayMode());
    expect(result.current.mode).toBe('big-text');
  });

  it('toggles between default and big-text', () => {
    const { result } = renderHook(() => useDisplayMode());
    expect(result.current.mode).toBe('default');

    act(() => result.current.toggle());
    expect(result.current.mode).toBe('big-text');

    act(() => result.current.toggle());
    expect(result.current.mode).toBe('default');
  });

  it('persists to localStorage on toggle', () => {
    const { result } = renderHook(() => useDisplayMode());

    act(() => result.current.toggle());
    expect(localStorage.getItem(STORAGE_KEY)).toBe('big-text');

    act(() => result.current.toggle());
    expect(localStorage.getItem(STORAGE_KEY)).toBe('default');
  });

  it('sets data-mode attribute on documentElement', () => {
    const { result } = renderHook(() => useDisplayMode());

    act(() => result.current.toggle());
    expect(document.documentElement.getAttribute('data-mode')).toBe('big-text');

    act(() => result.current.toggle());
    expect(document.documentElement.getAttribute('data-mode')).toBe('default');
  });

  it('mounted always returns true after hydration', () => {
    const { result } = renderHook(() => useDisplayMode());
    expect(result.current.mounted).toBe(true);
  });
});
