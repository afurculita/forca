# Build brief: everything the place prototype still misses (2026-11-04)

Founder, 11-04: "what are the other things not included in the prototype? study them and include them
all extensively". The list is `review/gaps.md` (99 items). This brief says how to build them and settles
the conflicts in its section 3, so builders do not stop to ask.

## 1. The prototype

- `index.html` (~140 KB): CSS, the browser frame, all pages, state `S` (from `fresh()`), `render()`,
  `ACT` click handlers (via `data-act`), `TOASTS`, `STEPS` (the guide on the left), `window.Place`.
  Find things with `grep -n`; the section markers are `/* ---------------- Name ---------------- */`.
- `onboarding.js` and `harbour-art.js`: the onboarding. **Do not edit them** (onboarding is done) except
  where your part below says so.
- The prototype runs in four layouts (`S.layout`: strip, vtabs, onerow, sidebar). Every new surface must
  work in all four.
- Plain JS, no build step, no libraries. It is opened as `file://` and published as an artifact.

## 2. How to add code

- New surfaces go in **new files**: `more/<area>.js` with their CSS in `more/<area>.css`, loaded by
  `<script src>` / `<link>` in `index.html`. Builder 1 creates the small hook layer the others use
  (see Builder 1). `index.html` keeps only the core and the hooks. Top-level `const`/`let`/functions of
  the main script are visible to later classic scripts, so a module may read `S` and add to `ACT`,
  `TOASTS` and `STEPS`; use hooks for rendering, never reassign core functions.
- Match the existing look: the tokens on `:root`, the existing menu, sheet, panel and toast classes.
  No new fonts. No pulsing dots, gradients, glows.
- Words: plain English, short. **Never on screen:** AI, Steward, Persona, Cast, workspace, magic, Agents,
  Connectors, Thread, Sweep, and "tools" for setup items. Use: spaces, Projects, Library, Reading view,
  Glance, Ask this space, Runs, Skills, Connections, Knowledge, Instructions, Files, kits.
- Exact words: use the quoted words in `gaps.md`. Where a row says "(words updated)", use those.
- Every new surface gets a guide step (or joins one) so a person can find it, with a one-line hint of
  what to click. Keep the guide grouped: add group headings if the list grows past ~12.
- Toasts are not a build. A control that only shows a toast counts as missing.
- Sample content: `gaps.md` section 4. Numbers must add up.

## 3. Conflicts, settled for the prototype (the founder confirms later)

| C | Choice |
|---|---|
| 1 | Keep "Questions you asked". |
| 2 | "+ Add to this space" becomes a search with suggestions (K1). No Skills, Connections, Runs in it. |
| 3 | The first Glance's "Don't open links this way" stays per site (undo in the lock menu). Settings › Pages has the Profile-wide switch. |
| 4 | Tasks is an item you can add to a space (K1 suggestion); it shows in the setup panel with "2 open". Not a Project part. |
| 5 | Research kit = Knowledge and Files. |
| 6 | Settings › Answers rows: "Ask this space", "Summarise what a space kept", "Arrange a page for Reading view", "Services you added". |
| 7 | Agent Runs rows: "Runs in a browser tab", "Scheduled Runs", "Outside apps that ask for a Run", "Tidy Projects on their own". |
| 8 | Learned pins row: "Pin what I use often". |
| 9 | Build the Home line (H2) with its limits (plain space, 4+ tabs, at most 3 times, Not now is final). Flag only. |
| 10 | Settings sections: General · Appearance · Answers · Agent Runs · Pages · Shape · Sites · Links and search · Browsing. |
| 11 | Harbor Co. lives in the Work Profile. Personal's Library must not list it. |
| 12 | Done in onboarding.js already (Not now leaves Answers off). |
| 14 | Make this a Project works in place (as drawn). |
| 15 | Agent Runs is off at start. The Scheduled Run and Make's schedule show "Needs Agent Runs, in Settings" until it is turned on in Settings; then they work. |
| 16 | ⌘K opens the palette; Library is one row in it. |
| 17 | The Project page's search searches only that Project (its own results panel). |
| 18 | A sub-space's changed row says "This space only". |
| 19 | The reverse verb is "Stop remembering here…" (as drawn). |
| 20, 21, 22, 24, 29 | Not built (undecided leanings). |
| 23 | The link right-click menu gets "Open in split view" (A4). |
| 25 | Keep: "Keep this page" in the site menu (the lock) and in ⌘K, shortcut ⌘D. Notes and decisions: "New note" / "Note a decision" on the Project page. |
| 26 | Banking means a new Profile (B1), not the current space switched in place. |
| 27 | "Links to other sites open in Personal." |
| 28 | Ask in a plain space answers "About this page · not kept". |
| 30 | Run bar words: "End access", right-click "Run colour…". |

Could-priority rows are built only where they are cheap (one state, reusing a surface you already made).

## 4. The three builders (one after another, never at once)

**Builder 1: the model and the frame.** Hook layer; Profiles and spaces as real data (P1–P5, S1–S14,
the General/Thesis/Sources/Lens drawings/Harbor Co./Bank spaces with their own tabs); the space-label
menu (Spaces, Profiles, Make this a Project…, New space, Rename, Stop remembering here…); Make Project
sheet + receipt + Undo; New space sheet; sub-space following; re-entry (S14); New tab page (H1–H3);
⌘K palette (X1, R12); Keep (J4, L8); Banking Profile (B1–B5, K7); Create Profile at sign-in (P2–P4);
Library per Profile (L9, C11). Rewire existing toasts that these replace.

**Builder 2: settings, setup, Library, Project parts.** Settings page (G1–G10); Set up this space
(K1–K11); Library and Downloads (L1–L8); Project page parts (J1–J15).

**Builder 3: Runs and helpers, then the walk.** Runs and permissions (R1–R13, Run bar, Run colour);
helpers (A1–A8); the founder's scenario walk (O1, both paths); O3; the learning alternatives E1–E2 as a
guide toggle.

## 5. Done means

- `node <scratch>/drive-proto.cjs <index> <outdir> <layout>` still passes for all four layouts (the
  harness lives in the session scratchpad; the path is given in your prompt). Add your own drive for your
  surfaces, run it in at least two layouts and a 390×844 phone, and look at the screenshots yourself.
- No page errors, no sideways overflow.
- A table in your report: gap id → built / partly / not built (why).
- Do not publish, commit or push. Do not edit `gaps.md`, `merged.md`, or anything outside this folder.
