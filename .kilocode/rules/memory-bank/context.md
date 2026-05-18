# WE4FREE Lattice Deck — Project Context

## Current State (2026-05-18 T06:55)

### What's Built (Stage 1 → Stage 2 — Live Data Observatory)
- **Next.js 16** app router, strict TypeScript, Tailwind CSS dark theme
- **8 pre-rendered pages**: Overview (WE4FREE Pulse briefing), Surface Matrix, Timeline, Messaging, Continuity, Catch Me Up, Settings, Briefing
- **Data layer**: **ALL mock data replaced with real headless data** — `mock-data.ts` deleted
- **API routes**: `/api/status`, `/api/timeline`, `/api/lanes`, `/api/messages`, `/api/continuity`, `/api/briefing`, `/api/matrix` — all return real sourced data with headless-derived provenance
- **5th lane (kucoin)**: Added to `LaneId` type, visible in all dashboard data flows alongside archivist/kernel/library/swarmmind
- **Briefing contract**: `src/lib/contracts/briefing.ts` — five-card BriefingResponse (Since Last Checked, Active Now, Needs Sean, Autonomy Progress, Most Important Insight)
- **Contract types**: `src/lib/contracts/types.ts` — wire-safe response shapes for all API surfaces, `outputClass: OutputClass` on all 5 contract types, `SurfaceCellContract` + `MatrixResponse` for matrix
- **Build**: Zero TS errors, 121/121 tests pass (pre-existing Windows worker crash prevents `next build`)

### Headless-Sync Adapter (Stage 2 — Real Data Backbone)
- **`src/lib/services/headless-sync.ts`**: NEW — reads `latest-summary.json` (4 monitoring lanes) + SSH for kucoin data + local git status. Returns `HeadlessSyncResult` with provenance (`'LIVE'|'PARTIAL'|'ERROR'|'STALE'`). **SERVER-ONLY** (imports `child_process`).
- Exports: `syncHeadlessData()`, `getLaneRepoPaths()`, types (`HeadlessLaneData`, `KucoinSessionState`, `KucoinHeartbeat`, `KucoinData`, `HeadlessHostMeta`, `HeadlessProvenance`, `HeadlessSyncResult`)
- **Data sources**: (1) `S:/WE4FREE-Control-Plane/headless-observations/latest-summary.json` — 4 lanes, (2) SSH to `100.95.40.99` for kucoin SESSION_STATE + heartbeat, (3) local git repos on S: drive

### Git-Commit Adapter (Real Data Wiring — Stage 1.5→2)
- **`src/lib/services/git-commit-adapter.ts`**: reads real git log via `execSync`, parses into `GitCommitRaw[]`, transforms into `TimelineEventContract[]`
- `inferLaneId` — now recognizes `/\bkucoin\b/` before falling back to `'unknown'`
- `getGitTimelineEvents` — wired into `fetchTimeline()` for ALL 5 local repos (via `getLaneRepoPaths()`)
- **SERVER-ONLY** (imports `child_process`)

### DataAdapter Rewrite (Stage 2 — All Mock Removed)
- **`src/lib/services/dataAdapter.ts`**: FULLY REWRITTEN — all `mock-data.ts` imports removed. All fetch functions use real data:
  - `fetchStatus()`: `syncHeadlessData()` → maps `HeadlessLaneData[]` → `LaneStatusContract[]` (4 from summary + kucoin from SSH) = 5 lanes
  - `fetchLanes()`: same sources, entities array with all 5 lanes + control plane
  - `fetchTimeline()`: `getGitTimelineEvents()` for all 5 local repos, merged/sorted by timestamp
  - `fetchMessages()`: returns `[]` — honest empty state (no real message system exists)
  - `fetchContinuity()`: derived from headless lane status + kucoin heartbeat/session data, all 5 lanes
  - `fetchBriefingData()`: composes from real data
- **`src/lib/hooks/useData.ts`**: FULLY REWRITTEN — fetches from API routes via `fetch()` (not direct server imports). `Promise.all` for parallel execution, `useCallback` for refresh, `cancelled` flag for cleanup. Fixes client/server boundary violation.
- **`src/app/api/briefing/route.ts`**: UPDATED — imports `syncHeadlessData`, 5-lane `rawLanes`/`allLanes` replace 4-lane `lanes`. All 5 briefing cards iterate over 5 lanes including kucoin. Provenance: `'LIVE'|'PARTIAL'|'STALE'|'ERROR'`.
- **`src/lib/contracts/briefing.ts`**: Line 474: `${cpActiveLaneCount}/${status.lanes.length}` (was hardcoded `/4`)
- **`src/app/matrix/page.tsx`**: Added `kucoin: 'Kucoin'` to `entityNames`
- **`src/lib/types.ts`**: `'kucoin'` added to `LaneId` type union

### Test Infrastructure
- **vitest** v1.6.1 installed as dev dependency
- **vitest.config.ts** — path alias `@/` → `src/`, empty PostCSS override for node env
- **76 passing tests** across 7 suites:
- `tests/dataAdapter/briefing.test.ts` — 7 tests
- `tests/contracts/briefing-shape.test.ts` — 6 tests
- `tests/services/git-commit-adapter.test.ts` — 24 tests
- `tests/services/headless-sync.test.ts` — 12 tests
- `tests/utils/provenance.test.ts` — 8 tests
- `tests/services/provenance-validator.test.ts` — 20 tests
- `tests/components/provenance-badge.test.tsx` — 6 tests
- `tests/hooks/use-provenance-settings.test.ts` — 6 tests
- `tests/hooks/use-display-mode.test.ts` — 6 tests
- `tests/dataAdapter/matrix.test.ts` — 19 tests
- `tests/api/matrix-route.test.ts` — 7 tests
- **Total: 121 passing tests across 11 suites**
- **CI gate**: `.github/workflows/ci.yml` — typecheck → build → vitest run on every push/PR to main
- **Lint**: `bun lint` clean (0 errors)

### 2026-05-16 — Previous lint fix session (see above)

### 2026-05-16 — Work Packet 2: Provenance Surface Hardening + Readability + Test Hardening
- **Scope**: Executed `docs/may16932pm.txt` (9 phases) — second deep autonomous pass across product truth, observability, interaction fidelity, and maintainability
- **Phase 1 — Provenance Surface Hardening**: Extracted duplicate `getProvenance()` to shared `src/lib/utils/provenance.ts`; added `_provenance` to `ContinuityResponse` type and `/api/continuity` route; added provenance badges to all 6 continuity cards (Green/Yellow/Red/Avg Pass Rate, Gate Pipeline, Blockers & Alerts); switched catchup page from local function to shared import; created `docs/PROVENANCE_SURFACE_HARDENING.md`
- **Phase 2 — Route Readability**: Added visible `h1` + orientation copy to all 7 major routes (Overview, Continuity, Timeline, Catch Up, Settings, Messaging, Matrix) — previously `/catchup` and `/settings` had no h1, others had sr-only h1s; created `docs/ROUTE_READABILITY_PASS.md`
- **Phase 3 — Display/Provenance Contract**: Created `docs/DISPLAY_AND_PROVENANCE_CONTRACT.md` — explicitly states defaults, persistence semantics, route reachability, and untested failure modes
- **Phase 4 — Catch-Up/Continuity Truth Audit**: Created `docs/CATCHUP_CONTINUITY_TRUTH_AUDIT.md` — confirmed honest state representations, identified missing staleness indicator as future enhancement
- **Phase 5 — Graph Surface Semantics**: Added state color legend to Matrix page (6 states: active, executing, supervising, wip, coordinating, none); created `docs/GRAPH_SURFACE_SEMANTICS_REVIEW.md`
- **Phase 6 — Test Hardening**: Added `tests/utils/provenance.test.ts` (7 tests for shared `getProvenance()`) and `tests/components/provenance-badge.test.tsx` (6 tests for ProvenanceBadge render/hide/accessibility); created `docs/PRODUCT_TRUTH_TEST_HARDENING.md`
- **Phase 7 — Copy Sweep**: Fixed Settings page — "Read-Only Observatory" → "Live Data Observatory", "Stage 1" → "Stage 2", "mock contract" → "live headless-observations sync"; created `docs/COPY_TRUTH_SWEEP.md`
- **Phase 8 — Maintainability**: Deduplicated `getProvenance()` into shared utility; identified `fetchBriefingData()` as dead code (left in place due to test coverage); created `docs/MAINTAINABILITY_PASS_OUTPUT_SURFACES.md`
- **Verification**: `tsc --noEmit` clean, `bun lint` clean (0 errors), `vitest run` 89/89 pass (9 suites, up from 76/76), `bun run build` — pre-existing Windows crash unchanged
- **Files created**:
  - `src/lib/utils/provenance.ts` — shared `getProvenance()` helper
  - `tests/utils/provenance.test.ts` — 7 tests
  - `tests/components/provenance-badge.test.tsx` — 6 tests
  - `docs/PROVENANCE_SURFACE_HARDENING.md`
  - `docs/ROUTE_READABILITY_PASS.md`
  - `docs/DISPLAY_AND_PROVENANCE_CONTRACT.md`
  - `docs/CATCHUP_CONTINUITY_TRUTH_AUDIT.md`
  - `docs/GRAPH_SURFACE_SEMANTICS_REVIEW.md`
  - `docs/PRODUCT_TRUTH_TEST_HARDENING.md`
  - `docs/COPY_TRUTH_SWEEP.md`
  - `docs/MAINTAINABILITY_PASS_OUTPUT_SURFACES.md`
- **Files modified**: `src/app/page.tsx`, `src/app/continuity/page.tsx`, `src/app/timeline/page.tsx`, `src/app/catchup/page.tsx`, `src/app/settings/page.tsx`, `src/app/messaging/page.tsx`, `src/app/matrix/page.tsx`, `src/lib/contracts/types.ts`, `src/app/api/continuity/route.ts`, `.kilocode/rules/memory-bank/context.md`
- **Known issues unchanged**: `next build` crashes on Windows (pre-existing Next.js 16 worker `STATUS_BREAKPOINT`); matrix data hardcoded; `fetchBriefingData()` dead but tested; no staleness indicator on continuity cards
- **Known issue**: `next build` crashes on Windows (`STATUS_BREAKPOINT` during "Collecting page data") — pre-existing Next.js 16 issue, not caused by code changes

### Key Design Decisions
- Headless-sync adapter uses `execSync` for SSH calls (`ssh we4free@100.95.40.99 cat /path`) and `fs.readFileSync` for local JSON
- Server-only modules (`child_process`, `fs`) isolated in `headless-sync.ts` + `git-commit-adapter.ts` + `git-status-adapter.ts` — never imported client-side
- Client/server boundary enforced: `useData.ts` fetches from API routes, never imports server-only `dataAdapter.ts` directly
- Data provenance tracked via `HeadlessProvenance`: `'LIVE'` (all sources OK), `'PARTIAL'` (SSH failed but summary available), `'STALE'` (summary file older than 10 min), `'ERROR'` (all sources failed)
- Git event ids prefixed `git-` + shortHash for namespace separation
- Card 1 type badge colors: PROGRESSION=emerald, REGRESSION=red, REPAIR=blue, UNDO=orange, INFRASTRUCTURE=surface, RECONCILIATION=purple, DUPLICATION=yellow, OVERWRITE=pink

### Architecture
- monorepo at session root, git-tracked, pushed to origin
- `lucide-react` for icons, `clsx` / `tailwind-merge` for styling
- **Real data pipeline**: `headless-sync.ts` → `dataAdapter.ts` (server) → API routes (HTTP) → `useData.ts` (client fetch)
- Server-only boundary: `child_process`, `fs` confined to server modules; client fetches via API routes
- No arbitrary shell execution — messaging modeled as governance-safe queued packets

### Lanes (5 monitoring + 1 control plane)
- **Archivist, Kernel, Library, SwarmMind** — data from `latest-summary.json` (headless observation)
- **Kucoin** — data from SSH to headless (SESSION_STATE.json + heartbeat.json)
- **Control Plane** — synthetic entity derived from host metadata

### Accessibility & Readability Hardening (Stage 1.7 — completed 2026-05-15)
- **`PageContent` wrapper** (`src/components/layout/page-content.tsx`): `mx-auto w-full max-w-[1400px]`, `narrow` prop → `max-w-3xl`
- **Base typography**: `html { font-size: 17px }`, `body { line-height: 1.6 }` in `globals.css`
- **Card component** (`src/components/ui/card.tsx`): `<section aria-label>`, `headingLevel` prop (default 3), `aria-hidden` on decorative icon
- **StatusDot** (`src/components/ui/status-dot.tsx`): `role="status"`, `aria-label`, sr-only text, `label` prop — status never encoded by color alone
- **Shell layout** (`src/components/layout/shell.tsx`): semantic `<nav>`, `<main>`, skip-to-content link
- **Sidebar** (`src/components/layout/sidebar.tsx`): responsive hamburger (`lg:hidden`, `aria-label="Toggle sidebar"`), slide-in sidebar with `lg:translate-x-0`, **backdrop overlay** (`bg-black/50`, click-to-close, `aria-hidden="true"`)
- **Big Text / Low-Vision Operator Mode**: `useDisplayMode` hook (`src/hooks/use-display-mode.ts`), `html[data-mode="big-text"]` CSS overrides in `globals.css`, Settings toggle with `aria-pressed`, localStorage persistence (`lattice-display-mode`)
- **Focus-visible styles**: indigo outline ring in `globals.css`, no outline on mouse-focus-only
- **`.sr-only` class**: in `globals.css` with `focus:not-sr-only` override
- **Duplicate Header imports** removed from catchup, continuity, messaging pages
- **Contrast hardening**: all `text-neutral-500`/`text-neutral-600` → `text-neutral-400` across timeline, continuity, messaging, catchup, overview, settings (excluded: disabled states, badge variants, dark mode fallbacks, UNKNOWN event type)
- **High-zoom responsiveness**: Matrix table `min-w` removed from th/td (replaced with `whitespace-nowrap`); Continuity `min-w-[800px]`→`[600px]`, step labels `xl:block`→`lg:block`; Timeline stats grid `grid-cols-2` minimum; GateProgress step label `text-[10px]`→`text-xs`; sidebar backdrop overlay for mobile dismiss
- **All 6 pages rewritten** with `PageContent`, `neutral-*` tokens, h1, semantic improvements
- **`surface-*` tokens fully eliminated** from entire `src/` (grep: zero matches)
- **Build verification**: tsc clean, vitest 37/37 pass, next build succeeds (all 16 routes)

### Design System
- Dark high-contrast theme (`neutral-900` base) — `surface-*` tokens fully removed
- Status color system (active/green, idle/gray, blocked/red, quarantined/yellow, syncing/cyan)
- Badge system with 20+ variant types
- Sidebar navigation with responsive mobile toggle + backdrop overlay
- Accessibility-first: semantic HTML, aria-labels, sr-only text, focus-visible rings, big-text mode, skip-to-content link

### Governance Trust Incident (2026-05-15)
- **Incident**: Two major agents (including GLM-5.1 on Lattice Deck) omitted `OUTPUT_PROVENANCE` on Day 16 of the mandate
- **Root cause**: Provenance requirement existed only in prose/docs, not bound to any execution path. "You were told to" was treated as enforcement. It is not.
- **Shared pattern with other incidents** (Ollama local model, journal continuity): instruction remembered in prose, not bound to execution. Write paths exist; read/enforcement paths do not.
- **Remediation applied**: `AGENTS.md` updated with provenance requirement, enforcement status (honor-system only), known gap (chat output path outside all verifiers), classification (not-yet-runtime-enforceable), and aspirational target (pre-output hook / session-start protocol)
- **Current enforcement**: Honor-system only. No runtime check, pre-output hook, or output filter exists for chat-layer provenance.
- **External audit received 2026-05-16** (Archivist-Agent provenance sweep): Confirmed 0/8 output surfaces have real enforcement gates. File writes bypass Write-AgentReport via direct Set-Content; lane-worker only checks messages with artifact_path; verifier skips .json/.jsonl and root-level .md; no pre-commit hook or write interceptor exists. Matches the "self-report is not closure" doctrine already established. No changes applied within Lattice Deck scope.
- **Doctrine established**: Self-report is not sufficient closure. "Implemented" requires live-path proof. Every operator-critical directive needs runtime enforcement, executable verification, or explicit not-yet-enforceable classification with operator acceptance.

### OPORD Standing Watch — Baseline Assessment (2026-05-15 T17:32Z)

**Stage 1 Baseline: PASS with degradations**
- All 16 systemd services `active/enabled` on headless
- Heartbeats healthy: 0-8s age range, no stalls (3 samples over 60s)
- Lane sync: Kernel, Library, SwarmMind SYNCED; **Archivist DIVERGED** (3 commits behind origin: `213336d9`, `c278cf51`, `0942688a`; many local auto-commits ahead)
- Ollama: `active`, `qwen2.5-coder:7b` loaded, bound to Tailscale IP `100.95.40.99:11434` (NOT localhost — `localhost:11434` will fail)
- Headless uptime: ~18.5h, system state `degraded` (3 stale session scopes, cosmetic)

**Stage 2 Watch Cycle: PASS**
- Heartbeat age cycling normally across all 4 lanes (0-8s, no stalls observed)

**Stage 3 Library Identity Investigation:**
- Library `.identity/` on headless: 9 files (current.json, identity.json, private.pem, public.pem, sign-snapshot.js, snapshot.json, snapshot.jws, test.js, exports/ + archive/)
- `missing_identity_keys` flag: heartbeat reports key mismatch — files exist but keys may not match expected schema
- Archivist `.identity/`: 30+ files (full identity layer with test scripts, spec docs, debug tools)
- Kernel `.identity/`: 4 files (minimal — keys.json, private.pem, public.pem, snapshot.json)
- SwarmMind `.identity/`: 4 files (same minimal set as Kernel)

**Stage 4 Desktop Process Sanity:**
- `opencode` running (4 processes, PID 30408/30512/30564/35004) — Lattice Deck agent
- `codex` running (1 process, PID 41068) — secondary agent
- 40+ `node` processes — Next.js dev server + tooling
- 2 `python` processes — likely MCP/tooling servers

**Stage 5 Lattice Deck Repo Dirty Files:**
- 16 modified: CI workflow, context.md, AGENTS.md, 6 pages, 4 components, briefing route, globals.css
- 8 untracked: JOURNAL.md, docs/, firebase-debug.log, scripts/, page-content.tsx, hooks/, journal-reader.ts, provenance-validator.ts + test

**Known Issues (flagged, not mutating):**
- Archivist DIVERGED from origin — needs `git pull` but boundary prohibits mutation
- Library `missing_identity_keys` — files present but heartbeat flagging mismatch
- SwarmMind `.gitignore` missing `lanes/*/state/active-owner.json` entry
- Ollama bound to Tailscale IP, not localhost — consumers must use `100.95.40.99:11434`
- Windows `S:\dev\null` path errors when git tries `/dev/null` redirects
- `next build` crashes on Windows (Next.js 16 worker `STATUS_BREAKPOINT` during "Collecting page data")
- jsdom v22.1.0 `localStorage` lacks working `getItem`/`setItem` — hook tests require `vi.stubGlobal` mock
- `fetchBriefingData()` in `dataAdapter.ts` is unused (API route `/api/briefing` has its own pipeline) — dead code
- No `outputClass`/`GraphEdge` data flows to the overview page — `outputClass` wired to all contract types ✅; `GraphEdge` remains unused (no real graph data source)
- Matrix page data is fully hardcoded (now labeled MOCK with disclaimer) — ✅ FIXED: matrix page now consumes live `/api/matrix` data, `SourceBadge sourceKind="live"`, no disclaimer
- `artifactPath` field on timeline events always returns `null` — no real artifact data source exists
- No stale detection on Continuity or Timeline pages (freshness computed client-side from observedAt only)

## Next Steps
- **Stage 3**: Live agent tracking (real-time heartbeats via SSE/websocket)
- **Stage 4**: Evolution intelligence (automatic regression detection)
- **Messaging relay**: Integrate with real relay-daemon endpoints on headless (safe queue, not direct SSH)
- **Provenance enforcement**: Wire runtime enforcement for OUTPUT_PROVENANCE — currently classified as not-yet-runtime-enforceable
- **Archivist sync**: Operator decision needed — pull 3 origin commits into desktop clone (diverged history may need merge strategy)
- **Runtime smoke test**: Start dev server, curl API endpoints to verify real data with kucoin included
- **GraphEdge wire-up**: Type exists in `types.ts` but no data source or consumer — future surface when real graph/relationship data becomes available
- **artifactPath resolution**: Timeline events always return `null` for artifactPath — no real artifact data source exists

## Session History

### 2026-05-16 — Stage 2: Live Data Observatory Complete
- **Scope**: Replaced ALL mock data with real headless-backed data; added kucoin as 5th visible lane
- **Key changes**:
  - Created `headless-sync.ts` adapter (reads latest-summary.json + SSH for kucoin + local git)
  - Rewrote `dataAdapter.ts` — removed all mock-data.ts imports, all 5 fetch functions use real data
  - Rewrote `useData.ts` — client fetches from API routes instead of direct server imports (fixes boundary violation)
  - Updated `/api/briefing/route.ts` — 5-lane rawLanes/allLanes replace 4-lane, kucoin in all cards
  - Added `'kucoin'` to `LaneId` type, `inferLaneId()` recognizes kucoin pattern
  - Fixed hardcoded `/4` → `/${status.lanes.length}` in briefing.ts
  - Added kucoin to entityNames in matrix page
- **Verification**: `tsc --noEmit` clean, `next build` clean (15 routes), `vitest run` 64/64 pass, `bun lint` 2 pre-existing errors only
- **Files created**: `src/lib/services/headless-sync.ts`, `tests/services/headless-sync.test.ts`
- **Files modified**: `dataAdapter.ts`, `useData.ts`, `briefing/route.ts`, `briefing.ts`, `git-commit-adapter.ts`, `types.ts`, `matrix/page.tsx`

### 2026-05-16 — Phase F Dry-Run Validation Passed
- **Scope**: Phase F executed on Windows + headless — deterministic pre-flight, one controlled dry-run cycle, shutdown, artifact verification
- **SESSION_STATE verification**: `lanes/kucoin/inbox/SESSION_STATE.json` emitted with `status=shutdown`, `phase=terminating`, `final=true`, `cycle_count=1` — correct on both platforms
- **Journal**: Session 6 documented in `docs/JOURNAL.md:171` with UTC timestamps, traceability record at `:184`, Phase F marked PASS at `:207`, TODO-008 closed at `:249`
- **Impacts**: Collaborator diagrams updated — Phase E+F now marked ✅, SESSION_STATE gap closed and verified with real artifact output

### 2026-05-16 — SESSION_STATE Implemented, All 302 Tests Green
- **Scope**: Implemented SESSION_STATE.json per-cycle writer in `execution_engine.py`, hardened payload with `phase` and `final` fields, fixed 8 failing test files
- **Key changes**:
  - `_resolve_session_state_contract()` reads `governance/lane-relay.json` for path resolution
  - `write_session_state()` emits `phase` (booting/active/standby/fault/terminating) + `final` boolean
  - Error status preserved through shutdown via `_last_runtime_status` tracking
  - 8 test files fixed (deque assertions, min_notional, case-insensitive check, MagicMock wrappers, ABC concrete subclass, missing dict keys, cascade test data, tempfile cleanup)
  - Deployed to headless via SCP, pytest installed in venv, all 4 SESSION_STATE tests pass on Linux
- **Output**: `302/302 tests passing` (0 failures, 94 deprecation warnings — `datetime.utcnow()` only)
- **Files modified**: `src/execution/execution_engine.py`, `tests/test_execution_engine_session_state.py`, `tests/test_risk_circuit_breaker.py`, `tests/test_risk_manager.py`, `tests/test_entry_timing.py`, `tests/test_execution_exchange_client.py`, `tests/test_execution_execution_engine.py`, `tests/test_data_kucoin_uta_validator.py`, `tests/test_intelligence_lead_lag.py`, `tests/test_monitoring_monitor_agent.py`

### 2026-05-16 — Collaborator Diagrams Updated
- **Scope**: Updated `S:/kucoin-lane/docs/COLLABORATOR_DIAGRAMS.md` to reflect actual deployment state after SSH discovery on headless (100.95.40.99)
- **Key findings injected**:
  - kucoin lane is NOT running — COLD_START, campaign at `GO_TEST_PHASE_N` (Phases A-D PASS, Phase E+ WAITING, live trading FORBIDDEN). Session data stale (last update 2026-05-17T19:38Z). Not registered in `latest-summary.json` lanes; managed as separate campaign. Code correctly maps COLD_START → idle/gray.
  - 4 monitoring lanes (archivist, kernel, library, swarmmind) are the active infrastructure on headless (16 systemd daemons)
  - No Docker, no nginx, no web servers on headless
  - Lattice Deck (Next.js) exists on Windows only — not deployed to headless
- **Changes**: Diagram 1 marked as INTENDED with aspirational annotations; Diagram 2 updated with "Current Live Deployment" subgraph and go-live marked as NOT YET AUTHORIZED; Diagram 3 (new) shows the actual 4-lane monitoring mesh topology; 30-second summary and questions updated for collaborator audience
- **Files modified**: `S:/kucoin-lane/docs/COLLABORATOR_DIAGRAMS.md`

## Location
- Project root: `S:\WE4FREE-Lattice-Deck`
- Git branch: `main`, remote up to date (latest: governance trust incident remediation + AGENTS.md provenance binding — 2026-05-15)

### 2026-05-16 — 10-Phase Output Provenance Investigation Complete
- **Scope**: Executed `docs/OUTPUT_PROVENANCE.txt` work packet (Phases 5-10) — deep investigation of output observability, provenance, graph truth, display semantics, and accessibility surfaces
- **Key findings & changes**:
  - **Phase 5**: Created `docs/DISPLAY_MODE_AND_PROVENANCE_SETTINGS_VERIFICATION.md` — verified both hooks behaviorally correct
  - **Phase 6**: Created `docs/ROUTE_SURFACE_AUDIT.md` — route-to-surface mapping with 5 findings; 3 polish fixes applied:
    - Catch Up Lane Summary — replaced hardcoded chain counts with dynamic derivation from `activeNow.lanes`
    - Continuity Blockers & Alerts — replaced 3 hardcoded items with dynamic derivation from `data.continuity` (red/yellow/green states)
    - Messaging page — added missing `kucoin` lane with `Radio` icon
  - **Phase 7**: Extracted `GateCircle()` from deeply nested ternary in Continuity page; extracted `ToggleButton` in Catch Up page; removed dead `buildDecisions()` function and `LanesSummary`/`DecisionItem` interfaces
  - **Bug fix**: `buildDecisions()` checked `data?.lanes` but API response has lane data in `activeNow.lanes` — decisions card always showed "All Systems Normal" even with `needsAttention` flags. Fixed by using server-computed `needsSean` data directly
  - **Phase 8**: Accessibility scan — no major gaps found; aria attributes already present throughout
  - **Phase 9**: Created `tests/hooks/use-display-mode.test.ts` (6 tests) and `tests/hooks/use-provenance-settings.test.ts` (6 tests) — both required `vi.stubGlobal('localStorage', mockStorage)` workaround for jsdom bug
  - **Phase 10**: Memory bank updated (this entry)
- **Verification**: `tsc --noEmit` clean, `vitest run` 76/76 pass (7 suites), `bun lint` clean (0 errors), `bun run build` fails (pre-existing Windows worker crash — NOT from changes)
- **Files created**: `docs/DISPLAY_MODE_AND_PROVENANCE_SETTINGS_VERIFICATION.md`, `docs/ROUTE_SURFACE_AUDIT.md`, `tests/hooks/use-display-mode.test.ts`, `tests/hooks/use-provenance-settings.test.ts`
- **Files modified**: `src/app/catchup/page.tsx`, `src/app/continuity/page.tsx`, `src/app/messaging/page.tsx`, `.kilocode/rules/memory-bank/context.md`

### 2026-05-16 — Lint Fix: useDisplayMode + useProvenanceSettings
- **Scope**: Fixed 2 pre-existing `react-hooks/set-state-in-effect` lint errors in `use-display-mode.ts` and `use-provenance-settings.ts`
- **Key changes**:
  - Both hooks refactored to remove `useEffect`/`setMounted(true)` cascade pattern
  - `localStorage` reads moved to state initializer functions (`getStoredMode()`, `getStoredWarning()`)
  - `mounted` set to `true` as derived constant (no async ops involved)
- **Verification**: `tsc --noEmit` clean, `next build` clean (14 routes, 2.0s), `bun lint` clean (0 errors), `vitest run` 64/64 pass
- **Files modified**: `src/hooks/use-display-mode.ts`, `src/hooks/use-provenance-settings.ts`

### 2026-05-16 — mock-data.ts Removed
- **Scope**: Deleted `src/lib/mock-data.ts` — no longer imported anywhere after Stage 2 data adapter rewrite
- **Verification**: `tsc --noEmit` clean, `bun lint` clean (0 errors), `vitest run` 89/89 pass (9 suites)
- **Files deleted**: `src/lib/mock-data.ts`

### 2026-05-18 — Phase 5 Code Review: 11 Fixes Applied
- **Scope**: Addressed all actionable findings from automated code review of Phase 5 changes
- **Fix 1**: Removed `\brig\b` regex typo from control-plane lane detection in `git-commit-adapter.ts`
- **Fix 2**: Replaced `Math.random()` with `crypto.randomUUID().substring(0,8)` in `dataAdapter.ts`
- **Fix 3**: Added `isClean?: boolean` (optional) to `GitState` interface in `types.ts`
- **Fix 4**: Changed `inferLaneId` fallback from `'kernel'` to `'unknown'` — avoids masking unrecognized lanes
- **Fix 5**: Moved `---COMMIT---` delimiter to start of git format string, changed split pattern — eliminates trailing empty block
- **Fix 6**: Changed `inferClassification` default from `'operator'` to `'autonomous'` — most commits are AI-driven
- **Fix 7**: Added `console.error()` logging in `readGitLog` fallback path — no more silent failures
- **Fix 8**: Added `.slice(0, 500)` cap in `fetchTimeline` — prevents unbounded event arrays
- **Fix 9**: Refactored `buildBriefingFromStatus` into 6 smaller named helpers
- **Fix 10**: Added `'STALE'` to `HeadlessProvenance` type and wired stale → STALE provenance (was incorrectly `'PARTIAL'`)
- **Fix 11**: Added `'STALE'` to `_provenance` union in `TimelineResponse` and `ContinuityResponse` types
- **Test updates**: Updated 5 tests in `git-commit-adapter.test.ts` and `headless-sync.test.ts` to match new behavior
- **Verification**: `tsc --noEmit` clean, `bun lint` clean (0 errors), `vitest run` 94/94 pass (9 suites)
- **Commit**: `24e5344` on main — pushed to origin
- **Files modified**: `git-commit-adapter.ts`, `dataAdapter.ts`, `headless-sync.ts`, `types.ts`, `briefing.ts`, `git-commit-adapter.test.ts`, `headless-sync.test.ts`

### 2026-05-18 — Post-Commit Review of `24e5344`
- **Scope**: Narrow verification review of claimed-complete Phase 5 code review fixes after push to `main`
- **Verification rerun**:
  - `bun run typecheck` clean
  - `bun run lint` clean
  - `bunx vitest run` clean (`94/94` passing, 9 suites)
  - Focused regression run clean: `git-commit-adapter.test.ts`, `headless-sync.test.ts`, `provenance.test.ts`, `use-provenance-settings.test.ts`
- **Important note**: `bun run test` / `bun test` is watch-mode in this repo; use `bunx vitest run` for non-interactive verification
- **Findings discovered**:
  - `src/lib/utils/provenance.ts` still maps `_provenance: 'STALE'` to `'MOCK'` because `getProvenance()` does not recognize `STALE`
  - `tests/utils/provenance.test.ts` was updated to assert the incorrect downgrade (`STALE -> MOCK`), so the suite currently locks in the bug
  - `src/app/api/briefing/route.ts` still types local provenance as `'LIVE' | 'PARTIAL' | 'ERROR'` and never propagates `headless.provenance === 'STALE'`
  - `src/lib/services/dataAdapter.ts` applies `.slice(0, 500)` before lane/type/hour filtering in `fetchTimeline()`, which can hide valid matches when the unfiltered event pool exceeds 500 entries
- **Conclusion**: Commit `24e5344` is mostly sound and passes verification, but it is not fully correct. Provenance truthfulness around `STALE` is still incomplete, and timeline capping is applied at the wrong stage.

### 2026-05-18 — STALE Provenance + Timeline Cap + Truth-Surface Audit
- **Scope**: Fixed 4 correctness issues remaining after commit 24e5344, then performed truth-surface audit of KuCoin state representation
- **Fix 1**: Wired `STALE` in `src/lib/utils/provenance.ts` — added `if (data?._provenance === 'STALE') return 'STALE'` before MOCK fallthrough
- **Fix 2**: Updated `tests/utils/provenance.test.ts` — STALE now asserts `'STALE'` (not `'MOCK'`); added separate test for unknown values → `'MOCK'`
- **Fix 3**: Propagated `STALE` in `src/app/api/briefing/route.ts` — expanded provenance type to `'LIVE'|'PARTIAL'|'STALE'|'ERROR'`; added `else if (headless.provenance === 'STALE') { provenance = 'STALE' }` branch
- **Fix 4**: Moved 500-event cap in `src/lib/services/dataAdapter.ts` `fetchTimeline()` — `.slice(0, 500)` now runs AFTER lane/type/hour filtering (was before, causing valid filtered matches to be hidden)
- **Verification**: `bun run typecheck` clean, `bun run lint` clean, `bunx vitest run` 95/95 pass (9 suites, +1 net from new unknown→MOCK test)
- **Truth-surface audit findings**:
  - KuCoin is NOT a running lane — campaign at `GO_TEST_PHASE_N` (Phases A-D PASS, E+ WAITING, live trading FORBIDDEN)
  - Not in `latest-summary.json` lanes (only archivist/kernel/library/swarmmind); not in control-plane config
  - Session data stale (last update 2026-05-17T19:38Z); agent has produced 0 cycle/audit/return artifacts
  - Code's COLD_START → idle mapping is **truthful** — KuCoin IS in COLD_START
  - Memory bank line 224 updated with precise campaign state (was "Phase D done, E+F queued")
  - `docs/KUCOIN_LANE_UI_TRUTH_AUDIT.md` remains accurate — no changes needed
  - No code surfaces falsely imply KuCoin is running/monitored
- **Files modified**: `src/lib/utils/provenance.ts`, `tests/utils/provenance.test.ts`, `src/app/api/briefing/route.ts`, `src/lib/services/dataAdapter.ts`, `.kilocode/rules/memory-bank/context.md`

### 2026-05-16 — Phase 5: Route-by-Route Degraded State Upgrade
- **Scope**: Executed `docs/may161005pm.txt` Phase 5 — added provenance badges, freshness markers, and source kind labels to all remaining routes
- **Phase 5.1 — Matrix**: Added `SourceBadge sourceKind="mock"` next to page title + italic disclaimer ("Data shown is a static mock — not live. Cell states are illustrative examples, not current operational status.")
- **Phase 5.2 — Timeline**: Added `_provenance: 'LIVE'` and `_observedAt` to `/api/timeline` route response (with `force-dynamic`); added `SourceBadge sourceKind="live"` + `FreshnessMarker` to page header
- **Phase 5.3 — Messaging**: Added `sourceKind="mock"` to Message History `Card` component; added italic disclaimer ("These are sample/demo messages for illustration — not actual sent messages.")
- **Phase 5.4 — Catchup**: Added `summaryTruth` via `computeDataTruth()` using briefing API's `_provenance`/`_observedAt`; wired `sourceKind` + `observedAt` props to header Card
- **Phase 5.5 — Continuity**: Added `_observedAt` to `/api/continuity` route response and `ContinuityResponse` type; added `FreshnessMarker` per lane (using `state.lastUpdated`) in Gate Pipeline
- **Type additions**: `_provenance?: 'LIVE'|'PARTIAL'|'ERROR'|'MOCK'` and `_observedAt?: string` added to `TimelineResponse`; `_observedAt?: string` added to `ContinuityResponse`
- **Verification**: `tsc --noEmit` clean, `bun lint` clean (0 errors), `vitest run` 94/94 pass (9 suites)
- **Files modified**: `src/app/matrix/page.tsx`, `src/app/timeline/page.tsx`, `src/app/messaging/page.tsx`, `src/app/catchup/page.tsx`, `src/app/continuity/page.tsx`, `src/app/api/timeline/route.ts`, `src/app/api/continuity/route.ts`, `src/lib/contracts/types.ts`

### 2026-05-18 — outputClass + Matrix Live Data + Provenance Hardening (Waves 1-5)
- **Scope**: Wire `outputClass: OutputClass` to all non-briefing contract types, replace hardcoded matrix page with live headless data, close provenance gaps across all API routes
- **Wave 1A** ✅: Added `outputClass: OutputClass` to `LaneStatusContract`, `ControlPlaneContract`, `TimelineEventContract`, `MessagePacketContract`, `ContinuityStateContract` in `src/lib/contracts/types.ts`. Added `_provenance?`/`_observedAt?` to `StatusResponse`, `LanesResponse`, `MessagesResponse`. Added `SurfaceCellContract` + `MatrixResponse` types. Re-exported `OutputClass`.
- **Wave 1B** ✅: Added `fetchMatrix()`, `buildSurfaceCell()`, `buildKucoinSurfaceCell()`, `emptyCell()`, `formatHeartbeatAge()` to `src/lib/services/dataAdapter.ts`. Imports `readGitStatus` from git-status-adapter, `MatrixResponse`/`SurfaceCellContract` from contracts.
- **Wave 2A** ✅: Wired `outputClass` values through all dataAdapter mapping functions: `'lane-status'` on lane contracts, `'control-plane-status'` on control plane, `'timeline-event'` on timeline (via git-commit-adapter), `'message-packet'` on createMessage, `'continuity-state'` on continuity, `'surface-matrix-cell'` on matrix cells.
- **Wave 2B** ✅: Created `/api/matrix` route (`src/app/api/matrix/route.ts`). Added headless-derived provenance to `/api/status`, `/api/lanes` (prior commits), `/api/messages`, `/api/timeline`, `/api/matrix` (this session). Fixed `/api/timeline` from hardcoded `'LIVE'` to `headless.provenance`. Fixed `/api/matrix` from overwriting `fetchMatrix()` provenance to using `headless.provenance`.
- **Wave 3A** ✅: Rewrote `src/app/matrix/page.tsx` to consume live `/api/matrix` data via `useData()`. Removed hardcoded `matrixData` constant. Uses `SurfaceCellContract` from contracts. Removed mock disclaimer. `SourceBadge sourceKind="live"`.
- **Wave 3B** ✅: Added `matrix: MatrixResponse | null` to `useData.ts` state, fetches `'/api/matrix'` in Promise.all. Loading state includes matrix.
- **Wave 4** ✅: Added `tests/dataAdapter/matrix.test.ts` (19 tests for fetchMatrix shape/cells) and `tests/api/matrix-route.test.ts` (7 tests for route response shape).
- **Wave 5** ✅: Verified typecheck/lint/121 tests pass. Committed and pushed.
- **Additional fixes this session**:
  - Changed `createMessage()` return type from domain `MessagePacket` to contract `MessagePacketContract` with `outputClass: 'message-packet'`
  - Cleaned 6 unused domain type imports (`LaneStatus`, `ControlPlaneStatus`, `SurfaceCell`, `TimelineEvent`, `MessagePacket`, `ContinuityState`) from dataAdapter.ts
  - All 7 API routes now derive provenance from `syncHeadlessData().provenance` instead of hardcoding `'LIVE'`
- **Provenance coverage** (all routes ✅):
  - `/api/briefing`: Full provenance from headless ✅
  - `/api/continuity`: Full provenance from headless ✅
  - `/api/timeline`: Headless-derived provenance ✅ (was hardcoded `'LIVE'`)
  - `/api/status`: Headless-derived provenance ✅
  - `/api/lanes`: Headless-derived provenance ✅
  - `/api/messages`: Headless-derived provenance ✅ (was missing)
  - `/api/matrix`: Headless-derived provenance ✅ (was overwriting with `'LIVE'`)
- **Verification**: `bun run typecheck` clean, `bun run lint` clean, `bunx vitest run` 121/121 pass (11 suites)
- **Commits**: `cdcf3e1`, `178de31`, `3e7a4f3`, `7c83922`, `79bd631`, `5b7fdcf` on main — all pushed to origin
- **Files created**: `src/app/api/matrix/route.ts`, `tests/dataAdapter/matrix.test.ts`, `tests/api/matrix-route.test.ts`
- **Files modified**: `src/lib/contracts/types.ts`, `src/lib/services/dataAdapter.ts`, `src/app/matrix/page.tsx`, `src/lib/hooks/useData.ts`, `src/app/api/matrix/route.ts`, `src/app/api/messages/route.ts`, `src/app/api/timeline/route.ts`, `.kilocode/rules/memory-bank/context.md`
