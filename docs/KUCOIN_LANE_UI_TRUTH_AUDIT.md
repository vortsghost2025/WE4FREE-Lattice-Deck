# KuCoin Lane UI Truth Audit

Generated: 2026-05-16T22:09-04:00
Phase: 4 of docs/may161005pm.txt

## What the Deck Can Truthfully Show Now

### KuCoin Lane — Live Data Path

KuCoin data enters through `syncHeadlessData()` in `headless-sync.ts`:

```
SSH to headless → reads SESSION_STATE.json + heartbeat.json
→ mapped by briefing route (api/briefing/route.ts) into:
  - lane status (active/idle/blocked)
  - current task description
  - session mode, phase, cycle
→ also mapped by dataAdapter.ts into:
  - LaneStatusContract (mapKucoinToContract)
  - ContinuityStateContract (mapKucoinToContinuity)
```

### Visible KuCoin Claims in UI

| Location | Claim | Classification | Action |
|----------|-------|---------------|--------|
| Settings → Lanes Configured | "Kucoin: Connected" with green badge | **unsupported** (hardcoded) | FIXED: now fetches live lane status from `/api/briefing` |
| Homepage → Active Right Now | KuCoin lane with live status dot | **proven by live data** | Status from SSH session state |
| Homepage → Autonomy Progress | KuCoin pass rate + iteration | **derived from live data** | Computed from session state |
| Catch Up → Lane Summary | KuCoin lane with live status | **proven by live data** | From same briefing API |
| Matrix page | KuCoin row in table | **placeholder** (entire page is MOCK) | Documented as MOCK in Phase 0 baseline |
| Messaging → Compose | KuCoin in recipient list | **static config** | Lane ID in recipient dropdown |

## What It Cannot Yet Know

1. **KuCoin trading runtime status** — The Deck knows the session state (mode, phase, step) but does not surface whether the KuCoin lane is actively trading, in dry-run, or in cold start. The heartbeat provides COLD_START vs running, but the deck doesn't distinguish these visually.

2. **SSH failure transparency** — When SSH to headless fails for reading SESSION_STATE.json or heartbeat.json, KuCoin data is null. The briefing route falls back to `kcStatus = 'idle'` and `kcTask = 'No active session'`. There is NO indicator that "this data source is currently unreachable" vs "KuCoin genuinely has no session." The PARTIAL provenance is set on the route but not KuCoin-specific.

3. **KuCoin git status** — Read locally via `readGitStatus` on `S:/kucoin-lane`. When this repo doesn't exist or is inaccessible, git status is null. This affects dataAdapter's derived status but not the briefing route directly.

4. **Per-cycle SESSION_STATE.json writer** — The SESSION_STATE.json is written by the KuCoin lane runtime. If this writer is broken or the file is stale on the headless, the Deck shows stale data as if current. No staleness check on the SSH-fetched file.

## What Would Be Needed to Make KuCoin Fully Live

| Gap | Needed Artifact |
|-----|----------------|
| Per-cycle SESSION_STATE.json freshness | Either SSH timestamp of file, or `generated_at` field inside the JSON |
| Trading runtime status (active vs dry-run vs cold start) | Already in SESSION_STATE.json (`mode`, `runtime_status`) but not surfaced with distinct visual treatment |
| SSH failure vs genuine idle distinction | Separate provenance per data source (local file vs SSH kucoin vs SSH heartbeat) |
| Real-time trading metrics (open orders, P&L, etc.) | New API or data file — not available in current Control Plane |

## Changes Made (Phase 4)

1. **Settings page fixed** — "Lanes Configured" now fetches `/api/briefing` and shows actual lane statuses instead of hardcoded "Connected" with green badge. Loading state shown while fetching. Unknown status shown if fetch fails.
2. **KuCoin-specific status shown honestly** — When SSH data is available: shows session mode/phase/cycle. When unavailable: shows "idle" with no task information.

## Remaining Unresolved Issues

1. **SSH failure vs idle idle** — Both produce "idle" status with no indicator of the difference. A determined operator would need to check the server-side logs.
2. **No KuCoin-specific freshness** — The `_observedAt` on the briefing response comes from `latest-summary.json`, not from the SSH-fetched KuCoin files. KuCoin data could be significantly older than the observed timestamp suggests.
3. **Phase / runtime caveat not in briefiing UI** — The KuCoolN lane's phase (dry_run, terminating, etc.) appears in "current task" text but is not visually distinguished from normal lane status text.
