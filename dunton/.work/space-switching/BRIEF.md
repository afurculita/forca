# Brainstorm brief: moving between spaces (2026-11-04)

You are one of three brainstormers (Opus, Fable, Astra). Each writes alone; one person merges, then the
best options are built as clickable screens for the founder. Explore widely, then commit.

## The founder's words (verbatim)

"We want to support being able to switch between spaces by swiping left or right while hovering over
the sidebar, like in Dia or Arc. Brainstorm how to do it, given that our space model is more complex.
We should also allow the user to enable one window per space mode where it opens a new window when you
do want to switch to another space/profile. … I want the best UX. I like working in a window and
swapping between projects. But I like having a full overview of the projects."

## Dunton's space model (why it is harder than Arc's)

- A **Profile** (Personal, Work, Banking, …) isolates sign-ins, cookies, history, extensions. Banking
  is its own Profile, locks when away, has no answers.
- A Profile holds **spaces**. Each space has its own tabs and its own setup (a kit). Example, Personal:
  General (plain), Lighthouse lenses (a Project), Lens drawings (a second space of the same Project),
  Thesis (a Project) with a **sub-space** Thesis › Sources (follows its parent's setup). Work: Harbor
  Co. Banking: Bank.
- A **Project** is a space that remembers (Knowledge, Files, Skills, Connections, Runs, Chats). One
  Project can span two spaces. A plain space can become a Project ("Make this a Project…").
- **Four layouts**, chosen per person, overridable per space: Tab strip (tabs on top), Vertical tabs
  (tabs in a left column, toolbar on top), One row (tabs and address in one row), Sidebar only (one left
  column, no top bar). Only two of the four have a sidebar.
- The space label ("Lighthouse lenses · Personal") opens the space menu (spaces, Profiles, Make this a
  Project…, New space ⌃⇧N). ⌘K is the palette. ⌘J opens the Project page.
- A Run can be working in a tab of a space you are not looking at.
- Golden rule: progressive discovery, nothing heavy at rest. Never on screen: AI, Agents (except
  "Outside agents"), Thread, Sweep, Connectors, magic, workspace, "tools" for setup items.
- Read for detail, in parts only: `docs/decisions/LOG.md` (2026-11-04 decisions),
  `docs/features/browser-shape/README.md`. Grep the docs for "space" decisions if you need one
  (`grep -rn "sub-space\|one window\|window per" docs | head`).

Also use what you know of Arc (Spaces, two-finger swipe, the space dots at the bottom, Profiles per
Space), Dia, Safari Profiles and Tab Groups, Chrome profiles and windows, Edge workspaces, and macOS
Spaces / Mission Control / Stage Manager. Say what each gets right and wrong here.

## Questions to answer

1. **Swipe between spaces.** What order do swipes follow (within a Profile only? across Profiles? do
   sub-spaces and a Project's second space sit in the line, or under their parent)? What does the
   person see during the swipe (which space is next, its colour, its Profile)? What happens at a
   Profile boundary, at Banking (locked), at the end of the line? How does it work in the two layouts
   with no sidebar (Tab strip, One row): swipe over the tab strip? the toolbar? not at all? Keyboard
   (⌃1…9? ⌃←/→?). Phone width has no hover.
2. **One window per space** (an opt-in mode). What exactly opens a new window and what reuses one; how
   windows are named and found (Window menu, ⌘`, Mission Control titles); what happens to swipe in this
   mode; what a Profile switch does in each mode; what happens when you close a space's last window.
   Is there a better middle ground (for example: one window per Profile, swipe inside it)?
3. **A full overview of the projects.** The founder wants to see everything at once. Design the
   overview: how it opens (a pinch, a key, the space label, a gesture at the end of the swipe line?),
   what each space shows (name, Profile, Project or plain, tab count, a Run working, what changed since
   last visit, a thumbnail?), how you reorder, make, and jump. How it differs from Library (things) and
   the Project page (one Project).
4. **How the three fit together** so there is one mental model, not three features.

## Output

Return your proposal as your **final message** (do not write files; the merger saves it). At most
1,400 words:
1. **Pick** in six lines: swipe, one window per space, the overview, and the one model that joins them.
2. **Swipe:** the line, what the person sees, edges, per layout, keyboard, phone.
3. **Windows:** the mode, and your middle ground if any.
4. **Overview:** contents, entry, actions. Describe it precisely in words (no ASCII drawings).
5. **Words:** the exact on-screen labels.
6. **Rejected and risks:** one line each.
7. **Two questions for the founder**, each a real either/or.
