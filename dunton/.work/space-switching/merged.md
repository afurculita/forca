# Moving between spaces: merged (2026-11-04)

Sources: `opus/proposal.md`, `fable/proposal.md`, `astra/proposal.md`. Brief: `BRIEF.md`.

## The one model (all three agree)

**Your spaces sit in a line, one line per Profile. Swiping walks the line. "All spaces" lays every line
out at once. The Windows setting decides where a space appears.**

## Agreed

1. **The line** is the current Profile's spaces in the order you set (drag in All spaces or the space
   menu). Never by recency. Sub-spaces sit right after their parent; a Project's second space is its
   own stop, right after the first (one colour, a thin bracket: "Lighthouse lenses · 2 spaces").
   Personal: General → Lighthouse lenses → Lens drawings → Thesis → Thesis › Sources.
2. **A swipe never crosses a Profile.** At either end: a resisting edge and "Last space in Personal" with
   **All spaces**. No wrap-around. (Arc's cross-Profile swipe changes sign-ins silently; all three reject it.)
3. **Banking is never on a line.** It is reached on purpose (All spaces, space menu, ⌘K) and asks for
   Touch ID. Locked cards show the name and "Locked" only: no picture, no counts.
4. **The swipe:** two fingers over the frame (the tab column), never over the page (the page keeps
   back/forward). The tabs slide 1:1; the page crossfades on release; past half commits, short of half
   springs back; one swipe = one space. The label shows where you land: "Lens drawings · Personal".
   No dots at rest.
5. **Windows, default: one window per Profile.** Personal, Work and Banking each get their own window;
   the line runs inside it. **Opt-in: one window per space**: going to a space brings its window forward
   or opens one; windows are titled "Thesis › Sources · Personal"; closing a space's last window keeps
   the space ("No window" / "Put away"). A space shows in at most one window.
6. **All spaces** (the overview): opens over the current window, Esc returns. One row per Profile, in
   swipe order, so the overview teaches the swipe. Per space: name, Project or plain, tab count, "Run
   working", what changed since you were there, window state. A **New space** at the end of each row.
   Drag along a row to reorder. Type to find. It shows places only: Library is things you kept; the
   Project page (⌘J) is one Project's memory.
7. **Keyboard:** Previous / Next space and All spaces get shortcuts. Avoid ⌃←/→ and ⌃1…9 (macOS uses
   them for desktops). Proposed: ⌃⌘[ and ⌃⌘] (Astra); All spaces ⌘⇧\ (Opus). (Opus's ⌘⌥←/→ clashes
   with tab switching in Chrome; dropped.)

## Where they differ (to show the founder as screens)

| | Opus | Fable | Astra |
|---|---|---|---|
| Overview look | Cards with a small picture of the current page | Cards with pictures, "laid on the desk" | Text rows, no pictures (they age and expose content); a **Spaces / Projects** switch |
| Opening it | Pinch, key, menu, end-of-line card | Pull past the end, pinch, key, menu | Menu and ⌘K only (no gestures) |
| Swipe in Tab strip / One row | Yes, over the strip | Yes, over the strip | No (it fights tab scrolling); menu and keys |
| Windows setting | Three choices: everything / per Profile / per space | Two: per Profile (default) / per space | Two, plus "Open in separate window" on any space |
| Landing cue | Prev / current / next names in the label | Coloured ruler of dots for 1.2 s | "Lens drawings · Personal — 3 of 5" during the swipe |

## My recommendation

- **The overview:** Fable's and Opus's cards (the founder asked for "a full overview of the
  projects", and pictures make spaces recognisable at a glance), plus Astra's **Spaces / Projects**
  switch. Locked Banking cards never show a picture. Past ~12 spaces, the cards become compact tiles.
- **Opening it:** the space menu, ⌘K, ⌘⇧\, and the button on the end-of-line card. Pinch-in over the
  frame as well. No pull-past-the-end gesture (Fable's and Astra's own risk note: it misfires).
- **Swipe in all four layouts:** over the tab column in the vertical layouts, over the space label and
  the empty strip area in Tab strip and One row. The tabs themselves keep their own horizontal scroll.
- **Windows:** two choices, as Fable and Astra have it: **One window per Profile** (default) and
  **One window per space**, plus "Open in a new window" on any space card. Opus's third choice ("one
  window for everything") brings back the cross-Profile window that the line itself refuses.
- **Landing cue:** Astra's words during the swipe ("Lens drawings · Personal — 3 of 5"); nothing after.

## Open for the founder (shown as screens)

1. Overview: cards with pictures, or text rows?
2. Sub-spaces: a stop on the line, or only reachable from their parent (and All spaces)?
3. Default windows: one per Profile, or one window for everything?
