# Build every effect idea from all agents (2026-11-07)

Founder: "Build ALL the ideas from all agents."

There are two builders working at the same time on the same prototype. Each owns its own files, listed below.

## House rules (both builders)

Read `.work/feel/BRIEF.md` (the "For the builders" part) and `.work/feel/MOMENTS-PORT-BRIEF.md` (how the last port hooked in). Then look at what is already in `.work/shape-presets/place-prototype/more/moments.js` and `moments.css`.

- **One meaning per image:**
  - water means a boundary or a change;
  - the lamp means "look here";
  - the boat is used only for Keep and Undo;
  - paper and rope mean "joined" or "tied".
- **Colours:** ink and wash, never pink. Dark mode gets its own pigments.
- **Timing:**
  - The result shows at once. An effect never blocks a key or a click.
  - Effects are short: about 0.15 to 0.45s.
  - The same effect never plays twice within 10 seconds.
- **Never animate:**
  - typing, scrolling, hover or ordinary tab switches;
  - errors, warnings, permission prompts, sign-in or payments;
  - Banking, Reading-view text or Settings.
- **Reduce Motion:** a still form for every effect. **Reduce transparency:** respected.
- **No layout shifts.** At most a page "gives" 8px and springs back.
- **Every effect must look right in all nine window styles** (`data-wlook`), in light and dark, and in all four layouts.
- **Banned on-screen words:**
  - AI, Steward, Persona;
  - Agents (except "Agent Runs" and "Outside agents");
  - Thread or threads, Sweep, Connectors, magic, workspace, Reader mode;
  - "Ask" as the chat name;
  - "tools" for setup items.
- **Plain simple words** on screen.
- **Don't touch:** `.work/browser-redesign/*`, `scripts/ux`, `TRACKER.md`, `competitors/` and `hero-worlds-colour`.
- **Shared files:** the other builder may edit them too (`index.html`, `switching.js`, `newtab.js`, `pages.js` and others). Before each Edit, read the exact lines again. Make small insertions only, such as one hook call. Never rewrite or reformat a shared file.
- Never commit.

## Builder 1: the six new moments

You own `.work/feel/moments/index.html`, plus the new files `more/moments-more.js` and `more/moments-more.css` in the prototype.

1. **Design each moment on the Moments page first,** as a new group. Give each moment one variant, or two where there is a real second idea. Add the usual Replay control, a ¼-speed control and a Reduce Motion view.
   - **Back or Forward with no history left** (Fable): the same narrow tide as the space-line end, at the toolbar edge by the button. It means "nowhere further to go".
   - **Dragging a tab** (Fable): the tab tilts with the drag speed, at most 8°, and settles to 0 in 0.3s with the needle ease. It means "it is being carried".
   - **A tab dropped into place** (Astra): the drop marker flexes like a mooring rope, then straightens, in 0.16s. It means "here is where it landed".
   - **A page joining a chat** (Astra): a folded paper corner settles 8px into its chip, in 0.18s. It means "this joins the context".
   - **A space restored** (Astra): a short mooring line straightens under its name, in 0.22s, then goes. It means "you are back".
   - **An import finishing** (Astra): the waterline in the progress area settles, in 0.24s. Counts and failures stay written out in words. It means "it all came over".
2. **Then put them into the prototype,** in `more/moments-more.js` and `.css`. Link them in `index.html` with one line each.
   - Find where each moment happens in the prototype: the toolbar Back and Forward buttons, the tab strip or sidebar tabs, the composer's "Add a page", reopening a space from All spaces, and the onboarding import in `onboarding.js`.
   - If a surface is missing, say so in your report. For example, the prototype may not let you drag tabs. In that case add the smallest real version: dragging a tab to reorder it within its list, with a visible drop marker. Nothing more.
3. Write new judge sheets for the new group in `moments/shots/sheets/`, as JPG. Reuse `moments/shots/check.cjs`.

## Builder 2: the already-designed moments, into the prototype

You own `more/moments.js` and `more/moments.css`, which are already in the prototype. Extend them. Don't touch the Moments page.

Port the judges' top pick of each moment from `.work/feel/moments/index.html`. Read those variants with Grep and offset+limit.

- **Keep this page:** `keep-a`, a paper boat to Knowledge, with "Kept in Lighthouse lenses" (or the real space name) at the row.
- **Citation opened:** `cite-ab`. The lamp points, then the nib underline stays until it is dismissed or another citation is picked.
- **Crossing into another Profile:** `profile-a`, the tide along the boundary, then the bleed. It plays on the first crossing in a session only. After that, use `profile-b`, the bleed only. Don't double the swipe's own crossing colour; replace it if the two would stack.
- **Run finished:** `run-a`. The lantern fills and "Ready" shows on the Runs icon until the Run is opened. It never pulses.
- **Undo close tab:** `undo-b`. The tab is back at once, then inked round.
- **Last tab closed:** `last-b`, Low tide, with a clear New Tab button.

The other variants stay on the Moments page as the founder's alternates.

## Checks (both)

- The prototype walk-through: reuse the check scripts that exist under `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/` (search for `*sweep*` and `*drive*` `.cjs`) or under `.work/feel/`. Run it from `/Users/afurculita/Developer/dunton`. It must be clean.
- Add a check per moment:
  - it fires at the right place;
  - the result is there on the first frame;
  - no page errors and no sideways scroll;
  - no box moves more than 8px;
  - Reduce Motion gives the still form.
- Run it in Harbour glass and Classic, light and dark.
- Save frame strips (JPG) to `.work/feel/port-shots/` in your own subfolder: `new/` for builder 1, `picked/` for builder 2.

## Report

At most 200 words, plain simple English:
- what you built and where each moment fires;
- the files you touched;
- anything missing or that didn't fit;
- the check results.
