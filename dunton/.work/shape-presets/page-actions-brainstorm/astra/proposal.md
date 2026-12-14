## 1. Pick

**Hover card:** title, domain, space, kept status; labelled Pin, Keep, Split and Ask actions.  
**Discovery:** one quiet, persistent **Page** menu beside the address, in every layout.  
**Completeness:** the menu explains every available page action; ⌘K exposes the same actions.  
**Chat:** Ask can invoke those actions, with the same scope, permissions and reversibility.  
**Answers off:** the Page menu still works; chat and model-dependent actions disappear.

## 2. Hover card

```text
┌─────────────────────────────────────┐
│ Designing a quieter web             │
│ example.com                         │
│ Research · Not kept                 │
│                                     │
│ Pin     Keep page     Split     Ask  │
│ Page actions…                       │
└─────────────────────────────────────┘
```

Use small icons **with visible labels**. No screenshot, generated summary or suggested question. Hover reads existing tab metadata; it performs no capture, page inspection or model request.

**Placement:** below the tab in Tab strip; beside the row in Vertical tabs and Sidebar only; below the tab entry in One row. A hidden tab gets the same card in its tab picker. Flip placement at window edges; never cover the originating tab.

**Timing:** open after roughly 450 ms of settled hover. Allow a 200 ms crossing grace period between tab and card. Keep it open while pointer or keyboard focus remains inside. Escape, outside click, scrolling the tab list or target navigation dismisses it. Hover never steals focus.

**Keyboard:** Shift–F10 on a focused tab opens the equivalent labelled menu. Keyboard focus remains until dismissal, then returns to the tab. **Phone:** an explicit menu button on each tab in the tab overview opens the same actions; long-press is an additional route.

**Tab kinds:**

- **Current:** actions target this document; Reading view becomes **Return to original** when active.
- **Background:** the card names its target. Content actions bring that tab forward before reading it; hovering never activates it.
- **Project:** show the Project name. Membership does not mean capture. **Not kept** and **Kept in Research** are distinct; keeping names its destination.
- **Banking:** omit Ask, Summarise, Reading view and Arrange. No disabled promotional substitutes.
- **Run-controlled:** show **Run in progress · View Run**. Actions that change its document require pausing first. Opening the card does not pause anything, and its actions never inherit the Run’s grant.

## 3. Page actions

Four possibilities:

1. **Palette alone.** The person presses ⌘K and searches. Complete and quiet, but discovery requires knowing either the command or the capability. It fails the founder’s blog-post moment.
2. **More contextual address icons.** Reading, summary, saving and splitting each appear when relevant. Immediate, but icons demand interpretation and accumulate. A missed offer remains a missed explanation.
3. **Ask as the directory.** “What can I do here?” returns capabilities. Useful as a second entrance; inadequate as the primary entrance because Answers can be off.
4. **A named Page menu.** The person sees **Page** beside the address. Opening it reveals actions with one short explanatory sentence each.

**Pick option 4**, supported by the existing book button and ⌘K. Keep the lock recognizably about site identity and permissions. Per-site helper settings remain there; Page-menu settings entries lead to them.

The menu has a stable order: reading and presentation, questions and summaries, keeping. Available actions come first. It is complete for this page, current selection and enabled features—not a catalogue of everything Dunton might support.

Important distinctions:

- **Reading view** uses an available local layout; it never silently invokes Arrange.
- **Arrange this page…** starts a reviewed Run when permitted.
- **Glance for links…** explains holding a link and opens its site setting. **Open in a Glance** belongs to a particular link’s menu.
- **Save as a Skill…** appears on a suitable Run receipt, not on an arbitrary blog post.
- Unsupported or sensitive Reading-view requests explain the reason without promoting another route.

**The blog-post moment:** the person misses the one-time offer. The book button remains, as decided, but **Page** also gives them an entrance whose meaning requires no feature vocabulary. Opening it shows **Reading view — Read this page in a simpler layout.** One click enters; **Return to original** reverses it.

This preserves progressive discovery: one structural menu at rest, detail only on request, no repeated offer, badge, toast or automatically opened panel. Nothing moves into the space panel.

Lessons from familiar browser patterns:

- **Safari:** Reader has a stable home; its icon and surrounding menu can still hide an unfamiliar capability.
- **Arc:** command search makes actions quick once learned; unknown commands remain hard to discover.
- **Dia:** the card clearly targets one tab; four unexplained icons underserve first use.
- **Edge:** contextual icons expose capabilities; accumulating them makes the address area compete with the page.
- **Chrome:** a side panel gives continuing work a home; opening one merely to discover reversible page actions is excessive.

## 4. Chat

The card’s **Ask** focuses the address bar with that exact page visibly selected. It sends nothing until submission. The answer opens beside that page; in a plain space its scope reads **About this page · not kept**. A Project tab does not silently broaden the question to all Project material.

“What can I do here?” uses the same action definitions as Page and ⌘K. It needs no page upload merely to enumerate capabilities.

“Make this easier to read” invokes Reading view when available, then offers **Return to original**. If arrangement requires a model, it presents **Arrange this page…** with the normal Run review. It does not silently escalate.

Answers may contain relevant action buttons when they fulfil the request. No standing suggestion carousel. Navigation invalidates buttons tied to the previous document.

With **Answers off**, there is no Ask entrance or answer panel. Summarise and model arrangement disappear. Local Reading view, existing local arrangements, Glance, Split and explicit keeping remain where permitted. Banking also removes Reading view.

## 5. Words

**Page · Page actions… · Pin tab · Unpin tab · Keep this page… · View kept copy · Open in split… · Ask about this page · Reading view · Return to original · Arrange this page… · Summarise this page · Glance for links… · Open in a Glance · Save as a Skill… · View Run · Pause Run**

## 6. Risks / rejected

- **Discovery risk:** test the missed-offer scenario without hints; finding Page must not require instruction.
- **Width risk:** preserve the word **Page** in compact layouts; do not replace it with another unexplained icon.
- **Rejected:** repeated Reading-view nudges, automatic answer chips and expandable capability dashboards.
- **Rejected:** treating hover, Project membership or a chat response as permission to capture, transmit or save.