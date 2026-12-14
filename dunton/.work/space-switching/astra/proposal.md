**1. Pick**

Swipe through a stable line of spaces inside the current Profile.  
Sub-spaces follow their parent; a Project’s second space gets its own stop.  
Default: reuse the current window within a Profile; another Profile uses another window.  
Opt-in: selecting a space focuses its window or opens one.  
“All spaces” provides the complete overview, including a Projects view.  
One model: **choose a space; the window preference determines where it appears.**

**2. Swipe**

Personal’s line is: General → Lighthouse lenses → Lens drawings → Thesis → Thesis › Sources. Work and Banking have separate lines. Order is manual, never rearranged by recency or Run activity. Collapsing a parent in the overview does not change the swipe order.

Proposed sub-space rule: same Profile and, when applicable, same Project as its parent. Its indentation means organization and inherited setup, never private Knowledge. Two spaces belonging to Lighthouse remain two destinations sharing one Project.

A two-finger horizontal trackpad gesture over the sidebar previews the next space’s name, Profile, colour wash and position: “Lens drawings · Personal — 3 of 5.” Colour supplements text. The current page remains until release commits; reversing cancels. One gesture advances one space; momentum cannot cascade through several.

At either end, show “Last space in Personal” and “Show all spaces.” No wrapping, automatic overview, or second shove into Work. Unavailable destinations retain their position and explain the problem.

Banking requires explicit selection and authentication before revealing content. Cancelling leaves the current space intact. Leaving Banking locks its Profile; opening its own menu does not count as leaving. Locked entries expose names and lock state only—no thumbnails, tab counts or activity. Hidden Profiles follow the existing authenticated “Hidden spaces” route.

Vertical tabs and Sidebar only support the gesture. Tab strip and One row use the space menu and keyboard; horizontal scrolling over tabs remains scrolling. A destination’s layout override applies after commitment, with remaining gesture momentum discarded.

Provide remappable “Previous space” and “Next space” commands, initially ⌃⌘[ and ⌃⌘]. ⌘K finds destinations by name. Leave ⌃←/→ and ⌃1…9 available for macOS desktop shortcuts. Apple already assigns Control-arrows to desktop Spaces. [Apple](https://support.apple.com/en-lamr/guide/mac-help/mh14112/27/mac/27)

At phone width, tapping the space label opens the same destinations in a full-height sheet. No hover or gesture is required.

**3. Windows**

The default is the useful middle ground: reuse a window within its Profile. Selecting another Profile’s **named space** focuses an existing destination window or opens one. A bare Profile heading expands its spaces.

“Open in separate window” supports deliberate side-by-side work. If that destination is already displayed elsewhere, focus it instead of silently moving it between displays.

“One window per space” opens windows lazily, only when visited. Selecting or swiping to a space focuses its existing main window, restores it if minimized, or creates one. The swipe preview says “Switch to window” or “Open window.” Existing windows keep their display, desktop and geometry. Necessary site pop-ups remain possible.

⌘N opens a space chooser in this mode: choose an existing space’s window or create a new space. Turning the mode on never opens every space or closes existing windows.

Window titles begin “Thesis › Sources · Personal,” followed by the page title. The native Window menu uses those names; ⌘` retains native window cycling. Mission Control and Stage Manager retain ordinary macOS behavior. [Apple shortcuts](https://support.apple.com/en-us/102650)

Closing the last window preserves the space and saved tabs. It does not delete the Project. A Run dependent on a closing tab pauses visibly; independent work can continue.

This proposes an explicit amendment to [ADR-0012](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md): permit same-Profile space replacement inside a window while preserving each tab’s context and prohibiting mixed-space strips and splits.

**4. Overview**

“All spaces” opens from the space-label menu or ⌘K. It temporarily fills the content area; Escape returns to the previous page and focus. It creates no tab. No pinch or end-of-line gesture is necessary.

Use Dunton’s cream surface, existing typography and clear text rows. The top contains “Find a space or Project,” “Spaces / Projects,” and “New space…”. Below, Profile headings organize the Spaces view. Each parent is followed by indented children. All groups initially show their contents; larger collections scroll rather than shrink.

Each row shows:

- Space name and Profile.
- “Plain space” or “Project: Lighthouse.”
- Tab count and whether its window is open.
- A factual status when relevant: “1 Run working,” “Needs your review,” or “2 results since your last visit.”

No page thumbnails by default: they consume room, age badly and expose content. Selecting a row resumes that exact destination. Status text opens the relevant Run or change; it never marks a result reviewed merely because the overview was opened.

The Projects view lists each Project once, with its named space destinations underneath. Lighthouse therefore appears once with two choices. A Project without a space offers “Choose a space…”. Cross-Profile destinations remain explicitly labelled.

Drag to reorder within a Profile; moving a parent carries its children. Reordering never changes parentage, Profile or Project. Equivalent “Move earlier” and “Move later” commands support keyboard users. “New space…” asks for its Profile; “New sub-space…” states what it inherits. Plain spaces offer “Make this a Project…”.

Background Runs retain their original space, grants and leased tabs. Switching never retargets them or steals focus. A Run awaiting approval waits; taking over its tab pauses it. Shared Project results are counted once in Projects view.

Library answers “what did I keep?” The Project page answers “what belongs to this Project?” This overview answers “where can I work?”

Every action works with keyboard and screen reader. Announce the destination after commitment; preserve visible focus, support larger text and reduced motion, and provide 44-point touch targets.

**5. Words**

Use “All spaces,” “Find a space or Project,” “Spaces,” “Projects,” “Previous space,” “Next space,” “New space…,” “New sub-space…,” “Open in separate window,” “One window per space,” and “Unlock Banking.”

For shared context: “These spaces share Lighthouse’s Knowledge.”  
For closure: “Close window. This space stays saved.”

**6. Rejected and risks**

The comparison judgments are specific to Dunton:

- **Arc:** its sidebar swipe makes neighboring places tangible; dots become an inadequate map for many spaces, and Profile-per-Space configuration needs clearer identity labels here. [Arc](https://arc.net/)
- **Dia:** swipeable Profiles make switching quick; that terminology would blur Dunton’s distinction between identity and place. [Dia](https://www.diabrowser.com/changelog)
- **Safari:** Profiles containing Tab Groups provide a useful hierarchy; allowing same-window Profile changes only from empty/start pages creates an exception users must remember. [Safari](https://support.apple.com/en-gb/105100)
- **Chrome:** explicit Profile selection makes account separation recognizable; its Profile switcher cannot provide Dunton’s Project overview. [Chrome](https://support.google.com/chrome/answer/2364824?hl=en)
- **Edge:** same-window and separate-window choices fit this problem; its recency ordering would undermine a learned swipe sequence. [Edge](https://support.microsoft.com/en-us/edge/getting-started-with-microsoft-edge-workspaces)
- **macOS:** Mission Control reveals windows and Stage Manager groups them well; neither inventories closed Projects, so Dunton still needs its overview. [Apple](https://support.apple.com/guide/mac-studio/manage-windows-on-your-mac-apd2345fc25d/mac)

Rejected: cross-Profile swiping, automatic recency ordering, permanent dot rails, thumbnail walls, and gestures that unexpectedly open another interface.

Risks: window-binding and sub-space contracts need amendments; prototypes must test accidental diagonal swipes, layout changes, forty-space collections, background Runs and Banking leakage through OS previews.

**7. Two questions for the founder**

1. Default to **reuse a window within each Profile**, or **reuse one window across Profiles too**?
2. Should **every sub-space be a swipe stop**, or should swiping visit **parents only, with children selected explicitly**?