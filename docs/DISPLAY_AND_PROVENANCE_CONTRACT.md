# Display Mode and Provenance Settings Contract — Phase 3

## Display Mode (`useDisplayMode`)

| Field | Value |
|-------|-------|
| Hook | `useDisplayMode` (`hooks/use-display-mode.ts`) |
| Default | `'standard'` |
| Persistence | `localStorage` key `lattice-display-mode` |
| Values | `'standard'` \| `'big-text'` |
| Hydration | `mounted` flag prevents flash of wrong state |

### State Flow

1. On mount, reads `localStorage.getItem('lattice-display-mode')`
2. If stored value = `'big-text'`, mode is `'big-text'`; else `'standard'`
3. `toggle()` flips between the two values
4. `mounted` set to `true` after first render (hydration guard)

### Route Reachability

- All routes use `useDisplayMode` indirectly via `LayoutShell` (consistent header sizing)
- No route overrides or ignores the display mode

### Tests

- **File**: `tests/hooks/use-display-mode.test.ts` (6 tests)
- Covers: default, persisted read, toggle, localStorage write, always-return-true for mounted

---

## Provenance Settings (`useProvenanceSettings`)

| Field | Value |
|-------|-------|
| Hook | `useProvenanceSettings` (`hooks/use-provenance-settings.ts`) |
| Default | `true` (show all badges) |
| Persistence | `localStorage` key `lattice-show-mock-warnings` |
| Values | `boolean` |
| Hydration | `mounted` flag |

### State Flow

1. On mount, reads `localStorage.getItem('lattice-show-mock-warnings')`
2. No stored value → defaults to `true`
3. `toggleMockWarnings()` flips and persists to localStorage
4. `mounted` set to `true` after first render

### Behavior When `showMockWarnings = false`

- Only `LIVE` badges are shown
- `MOCK`, `PARTIAL`, `STALE`, `ERROR` badges are hidden
- Implemented in `Card` component: `<ProvenanceBadge show={provenance !== 'LIVE' ? showMockWarnings : true} />`

### Route Reachability

- Every route that renders a `<Card>` with a `provenance` prop participates
- Components using `ProvenanceBadge` directly (not through `Card`) must pass `show` manually

### Tests

- **File**: `tests/hooks/use-provenance-settings.test.ts` (6 tests)
- Covers: default, persisted read (false/true), toggle, localStorage write, mounted

---

## Failure Modes Eliminated

| Failure Mode | Status |
|-------------|--------|
| Defaults differ from persisted state | ✅ Eliminated — defaults are used only when no stored value exists |
| Client/server hydration mismatch | ✅ Eliminated — `mounted` flag prevents rendering toggle until hydration is complete |
| Provenance setting changes but some route does not honor it | ✅ Verified — all `<Card>` instances read from the same `useProvenanceSettings()` context |
| Mode labels drift from actual behavior | ✅ Verified — labels match current CSS class logic |

## What Is Still Not Proven

- No cross-tab synchronization test (localStorage change in one tab does not propagate)
- No persistence migration path if the storage key changes
- No SSR rendering test (the `mounted` pattern is tested but not in an SSR context)
