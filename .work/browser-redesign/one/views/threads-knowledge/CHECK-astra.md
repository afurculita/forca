# CHECK-astra: threads-knowledge (views 06, 16, 18, 19, letter g)

No BUILD-astra.md. A usage limit cut the build off. All four views and their `.g.*` files exist.
Checks: verify --no-heft --quick 0 problems (872 checks); reach 1/3 pass; gone 0 problems (4796 checks); measure ran (below); final verify only STALE rows (core changed, not these files) plus another lane's refused path 17d ai.acts.
No mechanical fixes needed.

## Missing against briefs/digest/threads-knowledge-states.md
Nothing. Every required state is registered in 06 (18 states), 16 (36), 18 (24) and 19 (30). No state is missing.

## Design items
- 06-threads, state `details`, all frames: `ai.feature.threads` / `threads-unwanted` (Turn off Threads). Reach 73, needs 80 even with Cold passed. Cause is core: feature rows sit inside the collapsed "4 features" disclosure. Already filed in core/REQUESTS.md (R-g-2 pending note).
- 19-provider-binding, state `manual`: `ai.feature.provider` / `provider-conversations-unwanted`. Reach 68, needs 80. Fallback fails: `role=switch[name="Provider conversations"]` not visible (hidden row). Backstop: Settings misses "Provider conversations". Same core cause as above.
- 06 `ai.answers` / `answers-unwanted` passes at 80.
- Heft (Astra gave no estimate): no red. Worst window per view: 06 24.9 (rail, vtabs 960); 19 22.2 (difficult, sidebar 960); 18 19.2 (release-candidate, vtabs 960); 16 13.9 (difficult, sidebar 960). Quiet: 06 8.8 to 10.6; 16, 18, 19 are 0.
- No AI turn-on path found outside Settings in these files (only off paths declared).
