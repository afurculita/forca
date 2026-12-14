# Blind afternoon · Fable · Recommended preset · Sidebar layout · 1440 and 1024

Persona: a designer leaving Arc. Did: Home, ⌘K (empty and typed "vendor"), Browser menu, Spaces and Profiles popover,
switched to Bank review, Project button, Project switcher, a plain tab (Persona pricing), Settings, turned
"Profile colour on the frame" off, a Calendar link arriving as a Glance. Shots in scratch `ux5/fable-afternoon/`.

## 1. Verdict

**Almost.** The shell at rest is calmer than Arc and clearer than Chrome. What stops it shipping is not polish but
two things an Arc user hits inside an hour: the three-layer model (Project › Profile › space) is spelled out on almost
every surface, and the frame contradicts itself after a space switch (address bar, selected tab and page disagree).

## 2. Felt score (1 calm – 5 bloated)

| Surface | Score | Why |
| --- | --- | --- |
| Sidebar at rest | 2 | One address box, one header, tabs, one Library icon. Only the doubled "Onboarding redesign" adds weight. |
| ⌘K | 2 | Five rows and one footer. But it is an address box, not a palette, and it opens far from where you type. |
| Settings | 3 | Seven sections on one page; scope chips ("All Profiles ˅", "Only in Studio") under rows add a second reading pass. |
| Home | 3 | Good first screen, then a 300 px picture that says nothing, then "Other Projects". Two screens' worth for one job. |

## 3. The 10 worst problems left, ranked

1. **Space switch leaves the frame lying.** Where: Spaces popover → "Bank review". Words: address "figma.com", selected
   tab "Onboarding v3 · Review n…", but the page is still Home ("⌂ Onboarding redesign"), and the Home tab is gone from
   the list. Hurts: the first thing you check after a switch is "where am I", and three answers differ. Fix: after a
   switch, show the space's selected tab's page, or keep Home as the selected tab with an empty address.
2. **Three nouns to learn before one tab.** Where: sidebar header "Onboarding redesign / Studio · KYC flow"; Home row
   "KYC flow Studio · 6 tabs · you are here"; switcher "KYC flow · Studio · you are here". Hurts: Arc has two layers
   (Space, Profile); this shows three on every line and the bold one (Studio, the Profile) is the one you care least
   about. Fix: make the space the bold word and demote the Profile to its icon; say "Studio" only when it changes.
3. **⌘K is not a palette and opens away from the cursor.** Where: ⌘K focuses the small box top-left; the list drops at
   x≈520–1160 over the page. Empty, it lists five rows all labelled "Open tab" for tabs already visible 40 px to the
   left. Hurts: an Arc user expects commands ("Settings", "New space"); eyes bounce left to type, right to read. Fix:
   anchor the list under the address box, drop "Open tab" on rows that are open tabs, and add commands when the field
   is empty.
4. **The Spaces popover floats mid-page, far from its row.** Where: click "Studio · KYC flow" (sidebar, x≈130); the
   panel opens at x≈600. Also "General / General · 4 tabs" repeats the name. Hurts: no anchor means no sense of what
   you opened. Fix: anchor it to the row's right edge; replace the second "General" with the Project or "no Project".
5. **"Since you left · 13:20 → 15:20"** (Home). Hurts: the arrow reads like a time range of something; it is actually
   "you left at 13:20, it is 15:20". Fix: "Since 13:20:" and let the sentence follow.
6. **The picture under Home is dead weight.** Where: Home, a grey Figma frame ≈ 760×305 px, then "You left at 13:20 on
   Onboarding v3 · Flows." with a "Resume" button and a separate "↵" chip beside it. Hurts: the picture carries no
   information you can act on; two controls for one action. Fix: one row — small thumbnail, sentence, one "Resume ↵"
   button; or drop the picture (Settings already offers "Pictures on Home: Off").
7. **The Project switcher mixes kinds and shortcuts.** Where: "Go to a Project…"; rows "Open Onboarding redesign ✓ …
   Needs a decision", "Bank review · Studio ⌃1", "Staging · Halden ⌃2", "Async runtime evaluation ⌥Tab", "Moving to
   Lisbon ⌃4". Hurts: the title says Project, two rows are spaces; ⌃3 is missing; ⌥Tab is an OS-looking key; row one
   offers to "Open" the place you are in. Fix: title "Go to a Project or space"; show one key column with no gaps;
   first row reads "Onboarding redesign · you are here" with no verb.
8. **Settings rows ask two questions at once.** Where: "Default browser: Dunton | Safari" (picking Safari inside
   Dunton?), "Pictures on Home: Kept on this Mac | Off" (privacy and on/off in one segmented control), scope chips
   "All Profiles ˅" and "Only in Studio ˅" under rows in grey. Hurts: each needs a second read. Fix: "Make Dunton the
   default" button with the current state as a caption; "Pictures on Home: On | Off" and a caption "Kept on this Mac";
   move scope into the control's label ("Browser frame, all Profiles").
9. **Turning "Profile colour on the frame" off changes the wrong thing.** Where: Settings › Appearance. After the
   switch, the sidebar keeps its pink tint and the selected row stays pink, but the address box loses its field
   background and reads as plain text. The toast "Profile colour on the frame: Off / Undo" wraps to two lines over
   the "Answers and Runs" heading. Hurts: the one visible change is not the one promised. Fix: drop the pink tint and
   keep the address field; one-line toast in the bottom corner, not over a heading.
10. **The Glance from another app names two spaces at once.** Where: sidebar says "Studio · KYC flow"; the Glance
    header says "Studio · General", "Opened here from Calendar", "Change" (change what?). Two rows of chrome before
    the page. Hurts: "here" and "General" disagree with the sidebar. Fix: one header row — "From Calendar · opened in
    Studio › General · Change where links open · Open as tab · ×" — and if it opened in the current window, say so.

Smaller: the Home tab repeats the Project name already in the header 300 px above it; letter-square favicons (F, P, O,
D, L) look like placeholders; the Library icon bottom-left has no label; "Browser text · Standard / Bigger browser
text" and "Frame…" in the Browser menu are vague; the "Site settings" button in the address box is invisible at rest;
at 1024 Settings loses its section list and becomes one long scroll with no jump marks.

## 4. Three things better than Arc

1. **Links from other apps land in a Glance that says where it opened and lets you change it.** Arc's Little Arc
   loses the page the moment you close it and never says which Space will own it.
2. **Settings are sentences with a scope and an Undo.** "Links from other apps open as: A Glance | A tab", "Agent Runs:
   Off · Only in Studio", toast with Undo. Arc hides this in a preferences grid with no scope at all.
3. **Project Home shows what a Project holds across spaces** ("KYC flow · 6 tabs", "Bank review · 3 tabs", "Notes and
   sources: 23 sources · 7 decisions", "Resume"). Arc has no page that gathers one piece of work from several Spaces.

Also quietly good: a tab's title is the page's heading, so the sidebar reads like a table of contents; the sidebar at
rest has nothing Arc's does not need (no pinned grid, no favourites row).
