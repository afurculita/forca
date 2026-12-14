# 07 · Knowledge-aware command box · Opus variants

Territory: Challenge. Fable's A, B and C are one species: a centred modal over the page, summoned from nothing,
with lanes guessed from grammar. D, E and F each question the surface itself.

## What the current design gets wrong

1. There is no resting address. To see where you are, or which Project the box is bound to, you must summon a palette · Jakob's law, recognition over recall · sitemap "Resolved direction (2026-08-20, B3)".
2. Ordinary typing reads Project Knowledge: "onfido" in the box becomes a Find on its own, but the page says navigation does not read Project Knowledge "unless the person selects the knowledge-aware route" · identity and consent before consequence · sitemap Required states, "Navigation and deterministic command".
3. Find, Change and Ask are hidden until you guess a prefix or pick a mode, so the person can't see which lanes exist · Hick, Jakob · `_challenges.md` B3 constraint ("visibly distinguish Find, Change and Ask").
4. A centred modal covers what you were reading and puts the results far from where your eyes were (the address, the caret) · Fitts, proximity, common region · B3 options A/B/C.
5. The type is 11–12 px with a key footer repeated in every state: small to read, and loud chrome · DESIGN.md Typography ("Body floor is 13px") · Fable set.
6. Ask never shows *where* in the browser the answer will land, and it can send a stale finding without a warning · sitemap "Grant and conversational Thread", B18 ("status … legible without colour alone").

## Variants

### D · Address bar, grown in place (`d-address-bar.html`)
- Idea: a resting address field in a Chrome/Edge-style toolbar. ⌘L or a click grows it in place into one glass surface (the field and its results together). The Project is a keyword scope you enter with **Tab**, exactly like Chrome's "Tab to search": until you press it, nothing in the Project is read.
- Borrows from / beats: Chrome omnibox (same place, same ⌘L, same inline autocomplete, same "Switch to tab"), but the Project scope is explicit and the selected row alone shows its verb and key. Beats Arc's command bar, because a View in another space names that space and its Profile before you switch. Beats Fable A by keeping the address visible at rest and obeying the "no Project read without selection" rule. Beats Fable B, because the proposal's before/after diff opens in place under its row, so there is no second pane to learn.
- Fixes: 1, 2, 4, 5 (19 px input, 15 px rows, no footer), 6 (Ask card names the landing tab and flags the stale finding).
- Trade-off: a toolbar row costs 52 px of page height that the sidebar-only frame saved. Tab-to-Project is one extra key for Knowledge, though ⌘K jumps there directly.
- Keys: ⌘L address (URL selected) · ⌘T new · ⌘K Project route · Tab / ⇧Tab enter or leave the Project · ⌫ at start leaves it · ↑↓ move (in a preview: kind or destination) · ↵ act · ⇧↵ search the web · ⌘↵ Ask about this · ⌥A ⌥R ⌥D on a proposal · ⌥1–4 toggle a source · ⌘Z undo on the receipt · Esc.
- States: Find "onfido" (proposal diff in place), opened with ⌘K, typing a URL (switch Window in another space), Change preview, receipt (printed under the Project chip, which shows rev 42), Ask handoff, Runtime unavailable (both verdicts; web rows still live), no results, no Project (Gmail in General), at rest.

### E · Four lanes (`e-four-lanes.html`)
- Idea: Safari-compact frame (the active tab is the address). ⌘K drops a tall sheet where **Go, Find, Change and Ask sit side by side**. Each lane shows what your one line of text would do there, with the focused lane widened. You choose by looking, not by learning a grammar. Prefixes only move the focus.
- Borrows from / beats: Raycast and Linear ⌘K hide their actions behind a list or a second panel. Here all four consequences are visible at once, so "onfido" visibly *finds* 4 records, *would write* a Note, and *would send* 3 sources. Beats Fable B, which shows one consequence for one row. Zone hues (chrome, tray, review, status) plus the lane name orient you. ⌘L keeps the Project lanes behind a dashed "closed" door that says nothing is read.
- Fixes: 2, 3 (the strongest fix), 4 partly, 5. The receipt prints inside the Change lane while the other lanes reset, so the next command can follow straight away (peak-end, chaining).
- Trade-off: the heaviest surface: a plain URL still opens a sheet, and at 960 px the three unfocused lanes are about 140 px wide with clipped titles. Four parallel readings ask more of the eye (Hick), even though there is nothing to recall.
- Keys: ⌘K / ⌘L / ⌘T · ⌘1–4 or Tab / ⇧Tab move lanes (leaving Go opens the Project) · ↑↓ rows, kind or destination · ↵ acts in the focused lane · ⌥A ⌥R ⌥D · ⌥1–4 sources · ⌘Z · Esc.
- States: same ten as D. Runtime unavailable shows Go still live beside one status block across the three paused lanes.

### F · Command line (`f-command-line.html`)
- Idea: the address moves to a line along the bottom edge. The line always holds who you are (space and Profile), the Project it is bound to (with its revision) and the Runtime's state, so the binding is visible even when nothing is open. Results rise toward the caret, best match nearest (the way fzf and terminals do it). A shell-style prompt word (`web ›` `find ›` `decide ›` `ask ›`) names the lane. One sentence above the caret says exactly what ↵ will do. A Change prints its receipt up out of the line, like a till.
- Borrows from / beats: Spotlight and Raycast forget what they did, while F's line keeps the revision bump and the receipt in place. The VS Code status bar and the Emacs minibuffer are always present but never show consequences, and F does. iOS Safari's bottom bar is a known shift, now on a desktop. Beats Fable C's slot chips with one plain sentence that is also announced. Beats every other variant at a visible handoff: the target Thread tab is outlined, with "the answer lands in this Thread", before anything is sent.
- Fixes: 1 (strongest: identity, Project and Runtime are always on screen), 2, 4, 5, 6.
- Trade-off: the most unfamiliar placement (Jakob cost). Bottom-up result order inverts the ↑↓ habit for lists (↑ goes to weaker matches). The bottom line costs 58 px of page height.
- Keys: same as D. ↑ walks away from the caret, ↓ comes back.
- States: same ten as D. Runtime unavailable also flips the line's "Runtime ready" to "Runtime not answering".

## My pick

**D · Address bar, grown in place**, across all six. It is the only variant where the common path is pure browser muscle memory (⌘L, type, ↵, Tab into a scope) and where the spec's quiet rule holds literally: typing reads nothing in the Project until Tab or ⌘K says so. Fable A reads Knowledge from the first word. D should steal three things. From **F**: the Runtime state and the Project revision living permanently in the chrome, and the outlined target Thread tab during Ask, the clearest "visibly hands off" of the six. From **Fable B**: the right-hand consequence pane, when the window is wider than about 1280 px, so a proposal diff never pushes results down. From **E**: the dashed "closed" note when ⌘L is used in a Project space, which teaches that the Project lanes exist without reading them.

Shared files: `_shared-opus.css`, `_shared-opus.js` (local matcher over `kit/data.js`, cards, controller, ten states). Invented values, marked here so nobody mistakes them for data: base rev 41 (Fable's), Runtime outage "since 15:18", Grant budget "1 answer · up to 20k tokens · ends 15:50", DuckDuckGo as the search engine (Fable's).
