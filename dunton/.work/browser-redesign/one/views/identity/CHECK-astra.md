# Identity · Astra g · check

Mechanical fix made: 43-isolation.g.js `setState('permissions')` now selects the figma tab, so the `call-page-site-menu` moment finds "Site settings for figma.com" (was not visible in all frames; reach now passes).

Founder decisions: 12 uses the fixture labels "Keep work and personal separate" / "Use another account on a website" (from `ctx.data.createChoice`) and reads Sign-in / Sign-ins. No Persona wording found. No item.

## Design items (not fixed)
1. 40-space-binding/g, state `repair-tabs`, sidebar 960 (heaviest): measured window Heft 34.4, Astra estimate 34-39. Amber, inside the estimate; Astra's one-line reason stands.
2. 43-isolation/g, state `scoped` (quiet), all frames: rest Heft 14.3 measured vs Astra's ~17 (15-20). Green. No problem.
3. Hand estimates for the busiest states were not all re-checked (worst window per view is shown above): 12 measured 19.5 vs est 26-29; 41 measured 11.3 vs est 32-38; 43 measured 16 vs est 30-36.
