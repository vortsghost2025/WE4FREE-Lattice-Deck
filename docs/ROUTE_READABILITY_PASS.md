# Route Readability Pass — Phase 2

## Rationale

A fresh operator or reviewer landing on any major route should immediately understand the page's purpose without reading code or documentation.

## Changes

| Route | Before | After | Rationale |
|-------|--------|-------|-----------|
| `/` (`page.tsx`) | `h1` was `sr-only` ("WE4FREE Pulse Overview") | Visible `h1` + orientation sentence describing the 5-card briefing layout | First page users see; must be immediately understandable |
| `/continuity` | `h1` was `sr-only` ("Continuity") | Visible `h1` + orientation sentence describing restore gate pipeline | Key operational view; users need to know this is about compact/restore/comparison |
| `/timeline` | `h1` was `sr-only` ("Timeline") | Visible `h1` + orientation sentence describing evolution audit | Search/discovery page; users need to know what kind of events are shown |
| `/catchup` | No `h1` at all | Visible `h1` + orientation sentence | Summary view; must state its purpose (decisions, blockers, lane status) |
| `/settings` | No `h1` at all | Visible `h1` + orientation sentence | Configuration page; lists the 4 setting groups visible below |
| `/messaging` | `h1` was `sr-only` ("Messaging") | Visible `h1` + orientation sentence describing governance-safe relay | Action page; users need to know messages are governance-safe relay packets |
| `/matrix` | Only `h2` existed | Upgraded to `h1` (was already visible) | Consistent top-level heading hierarchy |

## Routes Intentionally Not Changed

- None — every major route received an `h1` upgrade. All routes now have a visible `h1` at the same level.

## Pattern Applied

All routes now follow:
1. `h1` at `text-2xl font-bold`
2. Short `<p>` orientation line below (`text-sm text-neutral-400`)
3. Original page content unchanged below these
