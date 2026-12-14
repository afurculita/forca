# Arrival · Astra g · check

Mechanical fix made: 00-first-run.g.js undo of the first Shape choice now refocuses the heading on the next tick (was: focus lost).

## Design items (not fixed)
1. 00-first-run/g, state `first-paint`, all frames (measured at strip 1440/960): measure fails 8 checkpoints. The frame's fake page (`div.site`) is not exempt because the Shape question sits in the same page surface. Astra's hand estimate ~4 at rest; measured quiet is 0. `first-paint` is declared as the quiet state but shows the question.
2. 00-first-run/g, state `frame`, moments `first-frame-strip/vtabs/sidebar/onerow` (reach pending 85-95 with the hover preview off, all pass): hovering a frame option calls `previewFrame`, which re-lays the window, so the click lands on a moved target and the choice is lost. Reach FAIL with the preview on ("frame is not vtabs", no Undo). Needs a different preview (for example preview on focus, or a fixed-position picture).
3. 00-first-run/g, state `shape-projects`, moment `first-answers`: choosing "Projects and AI" also writes `ai.acts=false`, so another row changes, and Undo does not put `ai.answers` and `ai.acts` back (reach FAIL, score 100 before fails). The commit must write only the chosen row, or the preset must be declared.
4. 08-shape/g, state `answers-on`, moments `turn-off-lens/sweep/provider/helper/scheduled/outside`: the Settings search fallback finds no switch named "Reading help", "Sweep", "Provider conversations", "Project helper", "Scheduled Runs", "Outside agents" (6 FAIL; threads and runs pass). This is Astra's own R-arrival-g-2 (feature search). `turn-off-helper` also fails Undo ("not everything was put back").
5. Hand estimates vs measure (worst window): 00 est ~35-43 / measured 19; 01 est <=27 / 10.9; 08 est ~30-39 / 13.9; 42 est ~35-43 / 20.2. All green; the estimates were high.
