import { useState } from 'react';

export type DisplayMode = 'default' | 'big-text';

const STORAGE_KEY = 'lattice-display-mode';

function getStoredMode(): DisplayMode {
  if (typeof window === 'undefined') return 'default';
  return (localStorage.getItem(STORAGE_KEY) as DisplayMode) || 'default';
}

export function useDisplayMode() {
  const [mode, setMode] = useState<DisplayMode>(getStoredMode);

  const toggle = () => {
    setMode((prev) => {
      const next = prev === 'big-text' ? 'default' : 'big-text';
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.setAttribute('data-mode', next);
      return next;
    });
  };

  const mounted = true;

  return { mode, toggle, mounted };
}
