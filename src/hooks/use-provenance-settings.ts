import { useState } from 'react';

const STORAGE_KEY = 'lattice-show-mock-warnings';

function getStoredWarning(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored !== null ? stored === 'true' : true;
}

export function useProvenanceSettings() {
  const [showMockWarnings, setShowMockWarnings] = useState<boolean>(getStoredWarning);

  const toggleMockWarnings = () => {
    setShowMockWarnings((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const mounted = true;

  return { showMockWarnings, toggleMockWarnings, mounted };
}
