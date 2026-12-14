# UX build 3: the last blind findings

Three fresh blind reviewers judged the build-2 result: "almost", "almost" and "no" (the Run path breaks its own
promise). Their reports: `review/ux3/{fable-afternoon,opus-control,fable-consistency}.md`. Read the report items your
package names; read `briefs/ux-build-2.md` § Rules and § Checks (they still bind), the sidebar contract in
`core/API.md` § 5b, the page template ("Internal pages"), and the kit API at the top of
`.work/browser-redesign/kit/components.js`. Founder decisions D1–D4 in `review/ux2/SYNTHESIS.md` still bind (the
Project title opens the one switcher; palettes and sheets centred). Verify only what you touch plus views that lean on
it; never wrap a script in `timeout`; AI states with `--config heaviest`. No git, never `pkill -f`/`killall`.

## F1 · the Run path (opus-control § 3 items about Runs)

Owns: `views/project-ops/project-ops.d.*` (17d-run-review/d), `views/runs-leases/*`, `views/_shared/astra.runs-leases.js`.
1. From ⌘K "Start a Run: “…”" the person reaches a visible "Start run" button; the page never says "Nothing runs until
   you press Start run." without that button on screen.
2. "Start run" opens the Run the person started (their task, their space), never a fixture Run elsewhere.
3. Time and tabs agree everywhere for one grant (one duration, one tab count).
4. The result names everything the Run did that matters: a sent form, an uploaded file.
Drive the whole path once with `review/drive.cjs` from ⌘K to the result, and say what each screen shows.

## F2 · frame, names, ⌘K (fable-afternoon top 3 and its smaller items; opus-control "AI off" items)

Owns: `core/frame.*`, `core/layouts/*`, `core/settings.js`, `core/settings-page.js`, `core/dunton.js`, `core/API.md`,
`kit/data.js`, `kit/data-clusters.js`, `ports/{03-home.d,07-command.d,10-switcher.e,11-spaces.b,17-workbench.e}.*`,
`views/_shared/{opus.command.*,opus.switcher.*,fable.spaces.js}`.
1. A Project can be opened: the switcher's first row is the current Project ("Open Onboarding redesign"), and it goes to
   the page that shows what the Project holds; Enter on the current Project never jumps to another Project's tab.
2. No two of Profile, space and Project share a word in the fixture (e.g. Profile "Halden (client)" vs space "Halden");
   update the name map at the top of `kit/data.js` and every `.paths.js` that names them (grep).
3. Switcher rows: the Project is the bold name, the space and Profile the quiet caption.
4. Picking a space closes the spaces panel.
5. ⌘K finds Dunton's own places and settings by name ("settings", "history", "downloads") before "Search Google for…".
6. The Browser menu does not repeat the Library's items.
7. Turning "Profile colour on the frame" says its scope and never silently saves for one space only.
8. Off means gone, from opus-control: with AI off, no Thread mark on a tab and no "AI in this Project / space" rows in
   the Project menu. Then run `scripts/ux/gone.cjs` on the frame and every view that draws tab marks, and add the
   failing case to `gone.cjs` only if it is not caught today (that file is yours for this one change).
9. 11/b: the selected row uses the kit's selected fill.

## F3 · one product (fable-consistency)

Owns: `views/identity/identity.d.*` (43/d), `views/threads-knowledge/threads-knowledge.{a,d}.*` (16/d, 18/a, 19/a),
`views/arrival/arrival.{a,d}.*` (00/a, 42/a, 08/d), `views/routing/24-route-rules.g.*`, `views/browser-basics/*`
(61/d, 70/g and the rest of that folder), `views/glance/*` (34/a, 35/d), `kit/components.*`.
1. Button pairs: main action last, secondary as text, in 43/d, 16/d, 19/a and any other pick you see drift.
2. Page headings: icon + small title (as Home, History, Run log) on 00/a, 42/a, 08/d, 24/g; 61/d drops its eyebrow and
   coloured square.
3. Selected rows: the kit fill in 34/a (no ring) and wherever else a pick draws a ring or text-only selection.
4. The toast never runs two actions together ("Change limitUndo", 35/d).
5. 70/g quiet draws a full-height page; no stray or empty focus rings in 70/g, 18/a, 19/a.

## Report (at most 10 lines)

Per item: done / not and why; checks; what a reviewer would still refuse.
