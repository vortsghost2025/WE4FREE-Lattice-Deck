# Graph Surface Semantics Review — Phase 5

## Page: `/matrix` (Surface Matrix)

### State Colors (6 states)

| State | Visual Color | Cell Style | Meaning |
|-------|-------------|------------|---------|
| `active` | Green | `bg-green-500/15 text-green-400 border-green-500/20` | Lane is actively running on this surface |
| `executing` | Green | Same as `active` | Executing a CI/task loop (semantically same tier as active) |
| `supervising` | Blue | `bg-blue-500/15 text-blue-400 border-blue-500/20` | Monitoring/supervising without active execution |
| `wip` | Yellow | `bg-yellow-500/15 text-yellow-400 border-yellow-500/20` | Manual work in progress on this surface |
| `coordinating` | Purple | `bg-purple-500/15 text-purple-400 border-purple-500/20` | Cross-lane awareness/coordination |
| `none` | Muted gray | `bg-neutral-800/40 text-neutral-500 border-neutral-700/30` | No lane presence on this surface |

### Issues Found & Fixed

1. **No legend existed** — The 6 state colors were visible in the table but had no key explaining their meaning. A new operator could not tell whether "supervising" was better or worse than "coordinating" without reading code.

2. **`active` and `executing` share the same color** — Both use green. This is intentional: both represent the lane being actively present and working on the surface. The difference is task type, not health. No change needed.

3. **Matrix data is entirely hardcoded** — `matrixData` is a static literal. The detail card correctly shows `provenance="MOCK"`. This is semantically honest.

4. **Filter behavior** — No filtering exists on the matrix page. All 4 entities × 4 surfaces are always shown. No hidden filtering choices can mislead the operator.

### Changes Made

- Added a state legend row between the table and the detail card section
- Legend shows a colored dot + state name for all 6 states
- "none" state includes explanation "(no presence)" for clarity

### Remaining

- Matrix data remains hardcoded. A future live-data upgrade should replace `matrixData` with an API-backed response and derive provenance from the actual source.
