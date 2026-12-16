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

## Round 2: aiming for 10x

Measured the same day on a hidden tab, 9 runs each, medians. Test pages: a 400-row table, and a search box with a 300 ms debounce and a 150 ms API.

| Command                     | Before      | After  |
| --------------------------- | ----------- | ------ |
| click that changes the page | 0.69–0.99 s | 0.39 s |
| keypress Escape             | 0.84 s      | 0.25 s |
| scroll                      | 0.45 s      | 0.25 s |
| click Go (150 ms API)       | 0.98 s      | 0.41 s |
| fill a debounced search box | 1.50 s      | 0.72 s |

End to end, one search term (fill, then read the results): 5.24 s the old way (fill, Enter, `sleep 4`, eval), 0.70 s now. That is about 7.5x.

What changed:

1. The DOM rest after an action is 50 ms, not 100 ms. Only a search-like field (type=search, a combobox, or a name like search/filter/query) gets 450 ms after `fill` or `type`.
2. If a request starts during the rest, the rest ends at once and the action waits for the request.
3. A quick page check (`agent-browser-page-change-probe.ts`) hashes the page text, title, URL and field values before and after. If nothing changed and no node moved, the action skips the 0.3 s accessibility read and says `unchanged`. Pages with frames or shadow roots always get the full read.
4. Input never waits for the cursor to land. The cursor flies about 3x faster.
5. For `click` and `dblclick`, mouse moves are answered as soon as they reach Chromium. A hidden tab answers a move only on its next frame, about once a second. Chromium still runs the move before the press.
6. Navigation start grace is 15 ms.
7. `orca batch` runs several commands from stdin in one process, and stops at the first failure.

## Round 3: a precompiled client (orca-fast)

Each `orca` command used to start Electron as Node and load a 13 MB bundle: about 150 ms before any work. On this Mac (load average about 45), an empty Node start is about 70 ms, an empty Electron start about 80 ms, and an empty Bun start about 11 ms.

`orca-fast` (src/cli/fleet/fast-browser.ts) runs the same browser handlers with the same checks. Bun compiles it to bytecode, so an `eval` takes about 21 ms end to end, against 162 ms before. The dev launcher sends browser commands to it when `out/cli/orca-fast` exists. Help, typos, remote hosts and other commands run the full CLI. The live builder rebuilds it after each CLI build and deletes it if the build fails.

Proof: the same output and exit codes as the full CLI on 19 cases (reads, actions, errors, help, typos, non-browser commands).

| Command                 | Round 2 | Round 3 |
| ----------------------- | ------- | ------- |
| tab list                | 176 ms  | 39 ms   |
| eval                    | 162 ms  | 37 ms   |
| snapshot -i             | 326 ms  | 186 ms  |
| keypress                | 245 ms  | 110 ms  |
| scroll                  | 245 ms  | 114 ms  |
| click Go (150 ms API)   | 405 ms  | 269 ms  |
| fill a debounced search | 716 ms  | 584 ms  |

One search term end to end: 0.57 s, against 4.85 s for the sleep style in the same run (8.5x) and 5.24 s this morning (9.2x). The search page itself needs 0.45 s (300 ms debounce plus a 150 ms API).

Things that did not help: zod is 443 KB of the 630 KB bundle, but it checks every app reply, so it stays. Plain Node on the small bundle: 95 ms. Bun on the small bundle without bytecode: 46 ms.

## Left as is

- The `snapshot --delta` after each action. It costs about 0.1–0.3 s, and it saves the agent a whole turn to look at the page.
- Hover on a hidden tab still takes about 1 s. Hover needs a real frame, and a hidden tab draws one per second. Holding paint did not help.
- The accessibility read is about 0.3 s on a big page that did change.
- `orca batch` was not faster than single calls in the search test (0.95 s against 0.70 s), because `wait --text` polls. It helps most for steps that need no wait.
