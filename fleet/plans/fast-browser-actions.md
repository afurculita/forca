# Fast browser actions

Why agents were slow in Forca's browser, measured on 16 Dec 2026, and what changed.

## What we measured

- Each `orca` command costs about 0.13 s to start. Reads (`eval`, `screenshot`, `snapshot`) take 0.2–0.4 s.
- Actions (`click`, `fill`, `keypress`) took 0.45–1.0 s on a hidden tab. On a visible tab, each pointer action also waited for the cursor to fly to its target: 0.5–1.5 s, capped at 1.5 s.
- The real cost was elsewhere. In one agent session on a staging site, `sleep 4`, `sleep 5` and `sleep 6` written by the agent made up about 80% of the browser time. One loop ran 35.8 s, and 28 s of it was sleep.
- The agent slept because it could not trust an action's result. After Enter in a search box, the action said `settled: true, page: unchanged`, and the results came about 1 s later. The settle step only waited 100 ms for the DOM to go quiet. It did not wait for the request the action started.

## What changed

1. Actions wait for the fetch/XHR requests they start (`agent-browser-request-watch.ts`). The page's debugger already carries network events, because agent-browser turns them on. The wait is capped at 3 s. A request that starts while the DOM rests gets another round, up to three.
2. `fill` and `type` wait 450 ms of DOM quiet instead of 100 ms, so a debounced search starts inside the window.
3. The cursor flies about twice as fast, and an action waits at most 350 ms for it to land.
4. The browser guide says near the top: never `sleep`, read `effects`, use `wait --text/--selector/--fn`, and chain sure steps in one shell call.

## Left as is

- The `snapshot --delta` after each action. It costs about 0.1–0.3 s, and it saves the agent a whole turn to look at the page.
- The 0.13 s CLI start.
