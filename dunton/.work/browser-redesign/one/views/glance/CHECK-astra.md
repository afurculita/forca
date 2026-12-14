# CHECK astra g, glance (views 30-35)

Checks (no browser by Astra; run here): verify --no-heft --quick 0 problems (544 checks); reach 6/6 moments pass; gone 0 problems (2992 checks); measure ran, all green; final verify 0 problems in 1632 checks. Only red lines: the 17d-run-review/g ai.acts refusal (other lane, ignored) and STALE Heft rows (core/kit changed under us, not Astra's files).
Mechanical fixes: none needed. No view tags its own web page region; all use ctx.contentRegion.

Design items: none red. Notes for the blind review, measured worst window vs Astra's busiest-window estimate:
- 30: 5.8 (opened, vtabs 1440) vs 27-33. 31: 5.9 vs 28-35. 32: 5.8 vs 34-41. 33: 14.4 (typed-input-present, sidebar 960) vs 38-43. 34: 20.7 (populated, vtabs 960) vs 28-36. 35: 7.1 vs 34-41.
- Measured numbers sit far below the estimates; the estimates were hand guesses (Astra said so). The measure may not reach the heavy states (combined-risks, close-options, review-open-glances); treat with `measure.cjs --states <ids> --fresh` after the integrator's title change settles.
- Required-state completeness against briefs/digest/glance-states.md was not re-audited line by line; Astra's list registers 68 states.
