# Product Truth Test Hardening — Phase 6

## Tests Added

### 1. `tests/utils/provenance.test.ts` (7 tests)

Tests for the shared `getProvenance()` utility extracted in Phase 1.

| Test | Why It Matters |
|------|---------------|
| Returns LIVE for LIVE | Core mapping — every card depends on this |
| Returns PARTIAL for PARTIAL | Core mapping for mixed-accuracy data |
| Returns ERROR for ERROR | Core mapping for failed/incomplete data |
| Returns MOCK for unknown values | Defensive fallback for unexpected input |
| Returns MOCK when data is null | Error handling — null/undefined must not crash |
| Returns MOCK when data is undefined | Error handling |
| Returns MOCK when no _provenance field | Legacy data must not produce false LIVE |

### 2. `tests/components/provenance-badge.test.tsx` (6 tests)

Tests for the `ProvenanceBadge` component's visible behavior.

| Test | Why It Matters |
|------|---------------|
| Renders LIVE badge with correct text | Core rendering — badge must appear |
| Renders MOCK badge with correct text | Non-LIVE labels must also render |
| Renders PARTIAL when show=true | `show` prop controls visibility |
| Hides badge when show=false | `show=false` must suppress all labels |
| Has accessible label | `aria-label` on badge for screen readers |
| Renders by default when show is omitted | Default behavior must match "always show" |

## Test Counts

| Suite | Tests | Status |
|-------|-------|--------|
| `tests/utils/provenance.test.ts` | 7 | ✅ New |
| `tests/components/provenance-badge.test.tsx` | 6 | ✅ New |
| `tests/hooks/use-display-mode.test.ts` | 6 | ✅ Existing |
| `tests/hooks/use-provenance-settings.test.ts` | 6 | ✅ Existing |
| `tests/services/provenance-validator.test.ts` | 20 | ✅ Existing |
| `tests/services/headless-sync.test.ts` | 7 | ✅ Existing |
| `tests/services/git-commit-adapter.test.ts` | 24 | ✅ Existing |
| `tests/contracts/briefing-shape.test.ts` | 6 | ✅ Existing |
| `tests/dataAdapter/briefing.test.ts` | 7 | ✅ Existing |
| **Total** | **89** | ✅ All passing |

## Command Results

- `tsc --noEmit`: CLEAN (0 errors)
- `bun lint`: CLEAN (0 errors)
- `vitest run`: 89/89 pass (9 suites, 38.8s)
