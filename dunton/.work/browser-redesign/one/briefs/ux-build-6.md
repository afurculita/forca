# UX build 6: the third blind round's findings

The third blind round said "almost" three times: `review/ux5/{fable-afternoon,opus-control,fable-consistency}.md`.
Read your package's report items there, the founder block "2026-10-31 21:45" at the end of
`../consult/synthesis.md`, and § Rules and § Checks of `briefs/ux-build-2.md` (they still bind). Projects are subtle
(`core/API.md` § 5c); the Sidebar is the default. Verify only what you touch plus views that lean on it; never wrap a
script in `timeout`; AI states with `--config heaviest`. Run each check with full output to a log file and read its
tail; never pre-filter a check's output. Before you rewrite a keyboard path, print the real Tab stops in every layout.
No git, never `pkill -f`/`killall`.

## S1 · frame, spaces, ⌘K (Opus)

Owns: `core/frame.*`, `core/layouts/*`, `core/API.md`, `ports/{07-command.d,10-switcher.e,11-spaces.b}.*`,
`views/_shared/{opus.command.*,opus.switcher.*,fable.spaces.js}`.
1. Truth (fable-afternoon 1): after switching space, the address, the selected tab and the page always agree; a space
   with no open tab shows its own empty state, never another space's tab or address.
2. Space rows (fable-afternoon 2): the space is the bold word; the Profile appears only where it is not already clear.
   No row carries three nouns.
3. ⌘K (fable-afternoon 3): the list sits under the field you type in (Sidebar: anchored to the sidebar field, not
   mid-page) and never repeats tabs already visible in the sidebar without saying why.
4. Founder: 11/b shows one pane under 1000 px (Profiles or spaces), with a clear way between them. Measure
   `11-spaces.b` at 960 in all frames: no red.
5. Anything else in fable-afternoon that lives in your files (Spaces popover far from its row; "Since you left ·
   13:20 → 15:20" reads as a range; Profile colour off removes the address field fill).

## S2 · AI truth and Settings (Opus)

Owns: `core/settings.js`, `core/settings-page.js`, `core/dunton.js`, `views/project-ops/*`, `views/runs-leases/*`,
`views/_shared/astra.runs-leases.js`, `views/threads-knowledge/*`.
1. Truth (opus-control 1): a Run never uploads or sends anything outside "What it gets"; when it needs to, it pauses
   and asks, and the log says so.
2. Mixed scope (opus-control 2): a switch whose value differs across the scope it shows draws a mixed state, and the
   first press turns it off; never a press that turns AI on everywhere.
3. AI off (opus-control 3): one plain way to turn AI off everywhere, findable by Settings search and ⌘K; "AI in this
   space" names the space; rows above never still say "On" when a stricter row turns them off.
4. The rest of opus-control's list that lives in your files.
5. From fable-consistency: the Threads/Knowledge panel tabs (06, 16) use the kit's selected fill (pink pill), as 17
   does; no underline.

## S3 · one product (Fable)

Owns: `kit/*` and every `views/**` and `ports/*` file that S1 and S2 do not own.
1. Founder: secondary buttons are plain text everywhere, primary last and the only filled button (fix every view the
   report names, and any other you see).
2. One "on" colour: no black or red checkboxes (14-restore, 42-profile-import, 43-isolation).
3. Filters sit beside the title (17e-health like 60, 61, 18); 61's popover lays its two actions on one line.
4. The rest of fable-consistency's list (06 and 16 tabs are S2's).

## Report (at most 10 lines)

Per item: done / not and why; checks; what a reviewer would still refuse.
