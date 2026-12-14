# 15 · Splits and layout · Fable variants

## What the current design gets wrong

1. The page lists "drag vs command vs picker" as rival mechanisms, but says nothing about where back, forward and the address apply once there are two panes. That is the question every split browser gets wrong first · Jakob's Law · sitemap `## Open challenges` and B11.
2. "Resizing is keyboard-operable" is stated, but no snap points, no readout and no reset are described, so the divider is a 2px target with no feedback · Fitts's Law, Doherty threshold · State brief, "Focus / accessibility" row.
3. The narrow case says "degrade to a single View with a visible, reversible control" without saying what the control is or what else could give way first (the sidebar can) · Pragnanz · Required states, "Narrow / reflow".
4. Cross-space is described as a refusal ("cannot become a mixed-identity pane") with no kind path forward at the moment the person tries it · Peak-end rule, error = fact + kept work + next action · State brief, "Identity and route".
5. Closing a pane has no undo and no statement of where the View went. People fear losing the page · Postel's Law, Peak-end · Required states, "Pane closed".
6. "Saving a layout" is left implicit. People will ask whether the arrangement follows the Project. It never does, and the UI should say so exactly once, where the layout is made · Jakob's Law (Arc and Edge both remember silently) · Boundaries.

## Shared answers (all three variants)

- Each pane keeps its own history. `⌘[` `⌘]` act on the focused pane. `⌘L` edits the focused pane's address. The focused pane shows its full URL; unfocused panes show the page title. Identity (space + Profile, name and mark) is in the sidebar, in every command box and in every refusal.
- Divider: 10px hit area, 2px line that grows on hover, snap points at 1/3 · 1/2 · 2/3 with ticks and a mono `50 · 50` readout while dragging, `⌥` to skip snapping, double-click resets. Keyboard: Tab to the divider, `←` `→` 5%, `⇧←` `⇧→` jump between snap points, `Enter` resets, `Home`/`End` thirds. Minimum pane 380px.
- Closing a pane (`⌘W`, the ×, the menu) keeps the View in the sidebar, keeps the survivor's scroll and history, and offers Undo (`⌘Z`) in the toast.
- Promote = "Make this the only View here" (page stays as it is). "Open a copy in another space" lists every other space with its Profile mark and name and says the copy loads fresh in a new Window on that Profile.
- Cross-space attempt (Lisbon's Idealista View): named with its space and Profile, explained in two sentences, one safe action ("Open a new Window"), one quiet exit ("Not now"). Never a mixed split.
- Three panes is the limit. The Thread pane is tagged `Thread` in the sidebar and the pane bar.
- Restored after restart: the two panes that can return to the same space and Profile come back; the one that lost its page state is explained and offered back as a fresh load in the same space. No mixed layout is ever restored.

## Variants

### A · Edge drop (`a-edge-drop.html`)
- Idea in one sentence: drag a View from the sidebar onto the left or right edge of the page to open it beside; each pane carries its own back · forward · address bar, so a pane is just a smaller browser.
- Borrows from / beats: Arc's drag-to-split and Edge split screen, but with explicit edge drop zones that name what will happen ("Open on the right", "Replace Persona", "Swap with…"), and VS Code editor groups' per-pane nav, which Arc and Chrome both lack. Beats all three on the focus question: the focused pane is the one showing a URL and a `⌘L` hint; the others show a title on a sunken bar.
- Fixes: 1, 2, 3 (the sidebar becomes a 56px rail first and the split survives at 960; the space and Profile move to a line above the panes), 4, 5, 6 (footer of the command box).
- Trade-off: two or three nav bars cost 40px of page height per pane and repeat chrome. Drag needs a mouse; the keyboard path (`⌘\`, `⌘K` → Split with…) is complete but second.
- Keys: `⌘K` commands · `⌘\` split with the next View (`⇧` for the left side) · `⌥⌘\` swap · `⌥⌘←/→` focus pane · `⌘[ ⌘]` back/forward in the focused pane · `⌘L` address of the focused pane · `⌘W` close pane · `⌘Z` undo close · divider keys above · `Esc` closes everything.
- States: split · single · three · thread beside its source · cross-space refused · pane menu (promote / copy) · pane closed with undo · narrow collapsed (segmented pane switcher, "Keep only this one") · restored after restart.

### B · Follow focus (`b-follow-focus.html`) — the bold one
- Idea in one sentence: one glass nav line floats over the top of all panes; its back · forward · address controls physically sit over the focused pane and slide (needle ease, 440 ms) when focus moves, so "which pane does this bar control" is answered by position, not by a colour.
- Borrows from / beats: Chrome's and Arc's single omnibox that silently retargets to the focused pane. Same muscle memory (one address bar, like every browser), but the bar visibly moves, and the unfocused columns show the other panes' titles as click-to-focus targets. Command and keyboard first (B11-B): `⌘\` opens the next View beside the focused one, the palette previews the resulting arrangement next to each candidate, `⌃⌥←/→` resizes without touching the divider.
- Fixes: 1 (strongest answer), 2, 4, 5, 6 (the sidebar's "Side by side" block states the layout is View state, kept with the Window, restored after a restart, never written to the Project).
- Trade-off: one set of controls means back/forward on an unfocused pane is two steps (click its title, then back). The glass line covers the top 52px of each page, which the pages pad for. Keyboard shortcuts are many; the sidebar footer teaches them.
- Keys: as A, plus `⌘⇧\` split with a picked View · `⌃⌥←/→` widen/narrow the focused pane · `⌃⌥=` equal widths · `⌥⌘←/→` focus (the nav line slides).
- States: same nine as A; narrow collapses the panes to one with a segmented switcher inside the nav line and a note that they return when wider (the sidebar keeps its full width so identity stays readable).

### C · Layout deck (`c-layout-deck.html`)
- Idea in one sentence: a layout button in the stage corner opens a glass picker with five arrangements (Single · Halves · Wide left · Wide right · Thirds, keys 1–5), numbered pane slots filled from a list, and a device-local "Remember this layout for Halden onboarding on this Mac" switch.
- Borrows from / beats: Edge split screen's and Vivaldi's tiling presets, macOS tiling. Beats them with an honest empty pane (a real "pick a View" surface inside the pane that lists this space's Views and shows other spaces as "opens a new Window instead"), a visible "Halves · adjusted" label when a divider was dragged off the preset, and the only explicit answer to "is this saved?" (off by default; never the Project; never another Mac).
- Fixes: 2, 3 (narrow shows "Halves paused: not enough room" with the pane switcher in the stage bar and the layout button still there), 4 (refusal inside the picker, slot unchanged), 5, 6 (explicitly).
- Trade-off: presets add a vocabulary (pane numbers, arrangement names) that drag or `⌘\` do not need; the picker is a second place to look. Native `<select>` for slots is plain but keyboard-honest.
- Keys: `⌘⇧L` layout picker · `1`–`5` arrangement · `Tab` through slots · `⌘\` next View into the first empty pane (grows Halves → Thirds when full) · `⌘W` closes a pane and shrinks the arrangement · `⌥⌘\` swap · `⌥⌘←/→` focus · `⌘L`, `⌘[ ⌘]` per focused pane.
- States: halves · single · thirds · wide left (Onfido | Thread) · picker with cross-space refusal · halves with an empty pane · pane closed with undo · narrow paused · restored (remembered Thirds came back as Halves, Onfido offered back).

## My pick

B should win. It is the only one that answers the first question people ask of a split browser, "where does this address bar point", with something the eye reads before the brain does: the controls are over the pane they drive, and they move when focus moves. It keeps one address bar like every browser (Jakob), keeps `⌘[` `⌘]` `⌘L` meaning "the focused pane", and it is the most Dunton-looking surface of the three: glass over the page, the accent wash as the signature active state, a springy slide. It should steal two things: A's edge drop zones, because people will drag whatever we say (B already has the model; it only needs A's `dragover` zones), and C's empty-pane "pick a View" surface for the moment `⌘\` has nothing left to open. C's remember switch is worth keeping as a Settings line, not as picker UI.
