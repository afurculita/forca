# Dunton Browser: everyday views review

2026-10-27. Eight views, six variants each, 48 working prototypes. A–C by Fable (make the earlier picks as good
as they can be). D–F by Opus (challenge them, after reading Fable's notes and a written critique).

**How to look:** open `index.html` in this folder. Click a preview to open it. Each prototype has a toolbar at the
bottom left: Cream / Ink / Paper, Compact, Greyscale, and a list of its states. Each view folder has
`NOTES-fable.md` and `NOTES-opus.md`. Both start with "What the current design gets wrong" and end with the
agent's pick.

## Recommendation per view

| View | Pick | Take from the others | Why it wins |
| --- | --- | --- | --- |
| 02 Browser frame | **E · Profile frame** | D: `[S] Studio › Halden onboarding` before the address; Project as the first entry | The whole frame wears the active Profile (tint + survey contours), so you feel which identity you are in, even in greyscale. A lease turns the frame to violet hatching with Revoke. Fallback if Chrome familiarity matters most: **D**. |
| 03 Project Home | **D · Snapshot** | E: the "You left here" line and "nothing new since"; Fable A: the objective as headline | A picture of where you left off is recognised before you read a word. The General space finally has a job. |
| 07 Command box | **D · Address bar, grown in place** | F: outline the target Thread tab during Ask; Fable B: a "what Enter will do" pane on wide windows | Pure browser habit (⌘L, type, Enter). Nothing in the Project is read until you press Tab or ⌘K. |
| 10 Project switcher | **D · Window stage** | F: ⌥1–⌥9 slot keys | Holding ⌥Tab shows live Windows on Profile shelves; the chosen one flies forward. "A Window never mixes spaces" becomes something you watch. |
| 11 Spaces and Profiles | **E · Lanes** | D: whole-window tint and texture per Profile; Fable C: "moved Views reopen with the new Profile's sign-ins" | The swipe stops where the Profile stops, so the rule teaches itself. Moving and reordering are drag-and-drop on live previews. |
| 14 Working Set restore | **D · Already back** | E: the full-window locked-Profile door; F: dashed rows and ⌘Z undo | The browser just opens. Problems appear only on the affected tab (form text lost, sign-in needed). |
| 15 Splits and layout | **D · Lean** | E: a docked margin for a Thread or PDF; F: a third page joins as a tab, never a 330 px column | The focused page gets the room; the other zooms to fit and keeps its layout. Mixing spaces opens a real second Window beside this one instead of refusing. |
| 17 Project workbench | **D · Letter** | E: review one finding at a time (K keep, S skip) | One sentence answers what changed and what needs you: "Since you left at 13:20, Run r-412 finished. One decision still needs you." Then two steps. |

**The pattern:** Opus won all eight. The earlier picks (sidebar-only frame, no address bar, a summoned palette as the
only way to type) lost each time to familiar browser shapes with Dunton's identity added on top. Fable's sets were
correct and honest, but crowded with small grey details and mostly varied *where* things sit, not *how* they work.

## Decisions only you can make

1. **The frame. Decided 2026-10-27:** the person picks one of four frames during onboarding (Sidebar only 02-A/B,
   Vertical tabs 02-E, Tab strip 02-D, One row 02-F) and can override it per Profile and per space; the Tab strip is
   used until they answer. So every view's merged design must work in all four frames: build the frame once as a
   shared module with four layouts, and mount each view into it.
2. **Restore without asking.** 14 D–F reopen last session at launch with no question, behind a setting you choose
   once. The sitemap says restoring "is always a deliberate choice". Restoring one Project's Working Set stays a
   deliberate act in all six.
3. **New Tab Page. Decided 2026-10-27:** the person chooses at first run what New View does: a new tab showing Home
   (03-D) or the palette over the current page with Home as a pinned tab (03-F). A new tab is the behaviour until
   they choose. Both designs are needed.
4. **When typing may search the Project.** Fable 07-A searches the Project from the first typed word (labelled
   "this Project only · local"). 07-D searches only after Tab or ⌘K. The sitemap asks for "an explicitly labelled
   Project action". I read 07-A as a grey area, not a breach.
5. **Type anywhere to navigate.** The sitemap's "permanent type-to-navigate" would take keystrokes from Gmail,
   GitHub and YouTube shortcuts. 02 D–F start typing only when focus is on the browser's own bars.
6. **Mixing spaces in a split.** Fable refuses and offers a new Window. Opus opens and tiles the second Window in
   one step, with "Put back". Both keep the rule that a Window never mixes spaces.

## Keyboard clashes to fix before any port

| Variant | Uses | Clashes with | Use instead |
| --- | --- | --- | --- |
| Fable 03 | ⌘N for New Project, ⌘1–6 for Projects | New Window, go to tab N | ⌥⌘N, ⌃1–6 |
| Fable 02 | ⌘⇧R to revoke a lease | Hard reload | ⌥⌘. |
| Fable 15 | ⌥⌘←/→ for pane focus, ⌘Z to reopen a pane | Next/previous tab, Undo | ⌃⌥←/→, ⌘⇧T |
| Fable 10 | ⌃Tab | Swallowed by every browser | ⌥Tab (already accepted) |

## Kit fixes before the next round

- `data.js`: a shape and texture per Profile (Studio square + lines, Personal circle + dots, Halden shield +
  hatching), a Project mark that is not a letter (Fable used "H", which the Halden Profile already has), sign-ins and
  extensions per Profile, an archived Project, one objective sentence per Project, event times, a lease.
- `sites.js`: Onfido, Drive PDF, Linear, Confluence, a provider Thread page; narrow layouts; a class name other than
  `.site` (it collided with variants' own classes); inject its styles before page styles so pages can override.
- `dunton.css`: icon set, keycap, receipt, toast, Profile mark, `[hidden]{display:none!important}`.

## Next step

One merge round: after you choose the frame and the eight picks, one agent per view builds the single chosen design
with its "take from the others" items, all in that frame. Then the sitemap pages and DESIGN.md are updated to match.
