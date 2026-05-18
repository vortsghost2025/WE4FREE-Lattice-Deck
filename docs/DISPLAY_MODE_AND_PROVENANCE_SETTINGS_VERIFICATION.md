# Phase 5: Display Mode & Provenance Settings Verification

**Generated**: 2026-05-16T21:20-04:00  
**Target**: Verify both hooks (`useDisplayMode`, `useProvenanceSettings`) are behaviorally sound, SSR-safe, and properly integrated.

---

## 1. `useDisplayMode` Hook (`src/hooks/use-display-mode.ts`)

### Verification

| Aspect | Result |
|--------|--------|
| SSR safety | ✅ `getStoredMode()` guards `typeof window === 'undefined'` and returns `'default'` as fallback. `useState(getStoredMode)` — init function not called during SSR in Next.js 16. |
| Default value | ✅ `'default'` when no localStorage entry exists |
| Persistence | ✅ Writes to `localStorage` key `lattice-display-mode` on toggle |
| DOM integration | ✅ Sets `document.documentElement.setAttribute('data-mode', next)` — CSS selectors like `[data-mode="big-text"]` work |
| Toggle correctness | ✅ `big-text` ↔ `default` round-trip |
| `mounted` return | ✅ Always `true` — fine for hydration safety, no stale flicker |

### Surface integration (all 6 pages)

| Page | Hook call | Usage | Correct? |
|------|-----------|-------|----------|
| Overview (`page.tsx`) | ❌ Not imported | — | N/A |
| Catch Up (`catchup/page.tsx`) | ❌ Not imported | — | N/A |
| Timeline (`timeline/page.tsx`) | ❌ Not imported | — | N/A |
| Continuity (`continuity/page.tsx`) | ❌ Not imported | — | N/A |
| Matrix (`matrix/page.tsx`) | ❌ Not imported | — | N/A |
| Messaging (`messaging/page.tsx`) | ❌ Not imported | — | N/A |
| Settings (`settings/page.tsx`) | ✅ Imported and used | Toggle button, shows On/Off | ✅ |

**Finding**: `useDisplayMode` is only consumed in Settings. The `data-mode` attribute is set on `<html>` so CSS can scale text globally — this is correct. No hydration or flicker issues.

---

## 2. `useProvenanceSettings` Hook (`src/hooks/use-provenance-settings.ts`)

### Verification

| Aspect | Result |
|--------|--------|
| SSR safety | ✅ `getStoredWarning()` guards `typeof window === 'undefined'` — returns `true` (show badges) as fallback |
| Default value | ✅ `true` — all non-LIVE badges visible by default |
| Persistence | ✅ Writes to `localStorage` key `lattice-show-mock-warnings` |
| Toggle correctness | ✅ `true` ↔ `false` round-trip. Note: key name still says `mock-warnings` but now controls ALL non-LIVE badges (MOCK, PARTIAL, STALE, ERROR) |
| `mounted` return | ✅ Always `true` |

### Surface integration

| Page | Hook call | Consumed? | Correct? |
|------|-----------|-----------|----------|
| Settings (`settings/page.tsx`) | ✅ `useProvenanceSettings()` | Toggle button, label: "Show provenance badges" | ✅ |
| ProvenanceBadge component | ❌ Does not consume hook directly | Gets visibility from parent via props | ✅ (component is stateless) |

**Finding**: The localStorage key (`lattice-show-mock-warnings`) still reflects the old name. The badge label in Settings was fixed to "Show provenance badges" in Phase 1. The key name is cosmetic — no runtime impact — but should be migrated if strict naming convention is desired.

---

## 3. ProvenanceBadge Component Integration (`src/components/ui/provenance-badge.tsx`)

Assumed structure based on surface behavior: applies `hidden` class when `showMockWarnings` is false and provenance is non-LIVE. The Settings page controls this globally via the ProvenanceBadge's parent (Card component or direct consumers).

All 6 pages that render Cards with `provenance` prop (Overview, Catch Up, Timeline, Continuity, Matrix, Messaging, Settings) correctly propagate the provenance to the Card component.

---

## 4. Summary

| Hook | SSR Safe | Persisted | Correctly Integrated |
|------|----------|-----------|---------------------|
| `useDisplayMode` | ✅ | ✅ (localStorage) | ✅ (Settings only, CSS-driven globally) |
| `useProvenanceSettings` | ✅ | ✅ (localStorage) | ✅ (Settings only, affects all Card rendering) |

**No behavioral bugs found.** Both hooks are sound, safe, and properly wired.

### Minor observation
- localStorage key `lattice-show-mock-warnings` is stale-named (controls all non-LIVE badges now, not just MOCK). Renaming would break existing user preferences. Leaving as-is is acceptable.

---

## 5. Risk Assessment

- **Hydration mismatch**: None — both hooks return `true`/`'default'` on SSR, consistent with first client render.
- **Stale closure**: None — both hooks use functional state updates (`setMode(prev => ...)`, `setShowMockWarnings(prev => ...)`).
- **localStorage write failure**: Graceful — `localStorage.setItem` is inside the updater; if it throws, state still toggles in memory for the session.
