# CHECK-astra: routing (views 20-24, letter g)

No BUILD-astra.md. A usage limit cut the build off. All five views and their `.g.*` files exist.
Checks: verify --no-heft --quick 0 problems (640 checks); reach 4/5 pass on first run, 5/5 after the fix below (one undo-timing flake on 23 passed on rerun); gone 0 problems (3520 checks); measure and final verify: 0 problems in routing files (exit 1 only from another lane's refused path, 17d ai.acts).

## Mechanical fix made
- `views/_shared/astra.routing.js` `focusHeading`: focus now also lands after the next frame. Before, the dialog heading never got focus, so Tab needed 10 stops (limit 8) and 21 `routes/remember-exact-site` failed. Normal state looks the same.

## Missing against briefs/digest/routing-states.md
- 22-external-link: "Site-to-persona preference (later, gated)" has no state of its own (only 2 text mentions of persona in the file). Not built.
- 24-route-rules: all digest states exist (no-rules, list, detail, editing, paused, unavailable, retired, deleted-profile, conflicting, last-fired). Nothing missing.
- 20, 21, 23: every required state is registered (20 includes suggested, run-target, provider).

## Design items
- Heft: no red. Worst window 18.7 in 21-route-conflict, conflict, sidebar 960 (Astra gave no estimate; no BUILD file). 20 worst 15.6 (hazard, sidebar 960); 24 worst 13.3 (list, strip 960); 23 worst 10.9; 22 worst 7.4. Quiet 8.8 to 10.6 in 20, 21, 23; 0 in 22 and 24.
- Reach: pending scores 90 to 100 in 21/23/24, 93 in 22 (both settings moments). 23 `routes/unexpected-destination` scored 90 once with "undo not shown within 400 ms" at sidebar 1440; passed at 100 on rerun. Watch for real slowness.
- Process note: the 17d `ai.acts` refused-path line is another lane's; ignored.
