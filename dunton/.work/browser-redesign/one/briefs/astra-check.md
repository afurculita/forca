# Check Astra's build (letter g)

Astra built your cluster without a browser, so no browser check ever ran on it. You run the checks and fix
only mechanical errors. Astra does not get a fix pass: anything about design goes in a file for the blind review.

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/one/`.

## Read (large files by grep or offset; never re-read what is in your context)

1. `views/<cluster>/BUILD-astra.md`: what Astra says it built (files, view and state ids, estimates). If it is
   missing, the build was cut off: list what exists and what the digest requires.
2. `briefs/cluster-build.md` § Rules and § Checks (the checks and their flags).
3. `core/API.md`: only the sections an error message points at.
4. `briefs/digest/<cluster>-states.md`: the required states, to tell which are missing.

## Checks

Run them in this order, from the repo root, with `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`,
each under `timeout 600`, using `--views <view>/g,…` for Astra's views only:
`verify.cjs --no-heft --quick`, then `reach.cjs`, then `gone.cjs`, then `measure.cjs`, then `verify.cjs`.
Run the full measure once, last, as one background command with the final verify; wait on its exit line.

## What you may fix (mechanical)

Script errors, API misuse (a wrong `ctx` call, a wrong option name), tag or key spelling, file names, a state that
fails to register, a `.paths.js` that does not run, a slot that breaks the contract (focus trap means dialog).
A fix is mechanical when it makes the build do what `BUILD-astra.md` already says, and what a person sees in the
normal state does not change.

## What you must not fix (design)

Words, layout, controls, colours, order, and anything done only to lower Heft. A red Heft, a Reach failure that
needs a different place, an off-means-gone failure that needs a visible change, and a missing required state all
go in `views/<cluster>/CHECK-astra.md`. Write one item each: view, state id, frame, the measured number, Astra's
estimate, and what fails, in one or two lines.

## Ignore

Rows marked "stale, not your files"; anything caused by Run access bars (R-52d-2, core, being fixed); another
lane's refused paths line (17d). Write only `views/<cluster>/*.g.*`, `views/_shared/astra.<cluster>.*` and
`CHECK-astra.md`. Never edit core, other letters, or other lanes' shared files. No git. Never `pkill -f` or
`killall`.

## Report (at most 10 lines per cluster)

Checks result (each exit code and problem count), the mechanical fixes made, how many CHECK items, and the
worst measured Heft beside Astra's estimate.
