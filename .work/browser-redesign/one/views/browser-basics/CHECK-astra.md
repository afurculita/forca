# CHECK astra g, browser-basics (04, 05, 60, 61, 62, 63, 70)

Checks: verify --no-heft --quick 0 problems (1096 checks); reach 9/9 moments pass; gone first run 142 problems, after fix 0; measure run in 3 parallel batches (a single 7-view run hit the 600 s limit: exit 124, machine load ~100); final verify 0 problems in 3288 checks. Only red line: the 17d ai.acts refusal (other lane, ignored); Heft rows reported stale after the integrator's changes.
Mechanical fix (60-history.g.js, 62-library.g.js): the "Details" button had aria-label "Details for <page title>". With AI off, gone.cjs flagged the title word "Thread" in "Thread-per-core, measured". Replaced with aria-labelledby (button + the title link, both given ids). Same spoken name, no visible change. 05-extensions uses the same pattern but passed.

Design items for the blind review (measured vs Astra's estimate):
- 04-browsing: quiet rest 12.6 (vtabs) and 12.8 (sidebar) are AMBER; Astra estimated 0 extra at rest, so something shows at rest that she did not expect. Worst window 13.2 vs 31.
- 63-bangs: same quiet amber (12.6 vtabs, 12.8 sidebar) vs estimate 0 extra. Worst window 19.2 (known, vtabs 960) vs 34-39.
- 05: quiet 0 vs estimate 22; worst 19.2 vs 39. 60: quiet 9.6 vs 17; worst 23.9 (capture) vs 36-39. 61: quiet 0 vs 18; worst 13.3 vs 39-42. 62: quiet 5 vs 18; worst 25.5 (export) vs 38-43. 70: quiet 0; worst 9 (rendered) vs 37-42.
- Estimates are far above measured; no view is red. Not audited line by line: required-state completeness against briefs/digest/browser-basics-states.md.
