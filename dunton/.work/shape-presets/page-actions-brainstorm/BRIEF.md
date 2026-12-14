# Brainstorm brief: the tab hover card, and showing what a page can do (2026-11-04)

You are one of three brainstormers (Opus, Fable, Astra). Each writes alone; one person merges after.
Explore widely, then commit to a recommendation. Do not ask the founder a menu of questions.

## The founder's words (verbatim)

"I like this Dia feature, where a hover over a tab gets you this. We need to decide what to put in there.
Also one frustration for me is that in the current design if i go to a blog post page and I don't know
that i can have a Reading view enabled - brainstorm on the best way to show to the user all the actions
he can do with the current page. Also integrate this in the chat?"

Picture: `dia-tab-hover.png`. In Dia, hovering a tab in the vertical tab list shows a card: the title,
the domain, and four icon buttons (pin, bookmark, split view, chat about this tab).

## Three questions

1. **The tab hover card.** What goes on it, in every layout (Tab strip, Vertical tabs, One row, Sidebar
   only)? When does it appear and go away? What does it do for a tab that is not the current one, a tab
   in a Project space, a Banking tab, a tab a Run is working in?
2. **"What can I do with this page?"** The founder went to a blog post and did not know Reading view
   existed. Find the best way to show every action available on the current page (Reading view, Glance,
   Ask about this page, Keep this page, Split, Summarise, Arrange this page, Save as a Skill, …) without
   breaking the golden rule below. Several options, then a pick.
3. **"Integrate this in the chat?"** Dunton's chat is Ask: typed in the address bar ("Ask this space"),
   answered in a side panel; in a plain space it answers "About this page · not kept". How should page
   actions and the chat meet? (For example: the chat knows the page's actions and can do them; "make this
   easier to read" turns on Reading view; the hover card's chat button; the answer panel offers actions.)
   Say what must stay true when Answers is off (then there is no chat at all).

## What is already decided (do not propose against these; you may name a tension)

Read only these, in this order. They are short or read in parts:
- `docs/decisions/LOG.md` (the 2026-11-04 decisions section).
- `docs/features/browser-shape/README.md`, the "Helpers" section (grep `### Helpers`).
- `docs/sitemap/browser/70-native-lens-views.md` and `31-inline-glance.md`: skim the states.

The key rules:
- **Progressive discovery is the golden rule.** Nothing heavy at rest. Helpers "show up where they help":
  Reading view and Glance offer themselves on the page **once**, switch off in place, and are undone from
  the site menu (the lock). ADR-0034 item 20: "No 'try this', badge, toast, or panel, for any item."
  The founder's frustration is a direct test of this rule: an offer shown once and dismissed or missed
  leaves the person not knowing. Your answer must resolve that, not ignore it.
- ⌘K is the palette; it lists every item that is on, one sentence each.
- The space panel holds only what a space keeps (Knowledge, Files). Ask and Summarise are typed in the
  address bar. Reading view has a book icon by the address after its first offer.
- Never on screen: AI, Steward, Agents, Connectors, Thread, Sweep, magic, workspace, "tools" for setup.
  Use: spaces, Projects, Library, Reading view, Glance, Ask this space, Runs, Skills, Connections.
- Answers can be off for a whole Profile; Banking spaces have no Answers and no Reading view.
- No default AI-UI tropes (sparkle icons, pulsing dots, gradients). The founder's UX bar: slight
  confusion = refused.

Also look at how other browsers solve it (from your own knowledge; no web needed): Safari's Reader button
and page menu, Arc's command bar and page actions, Dia's chat and hover card, Edge's address-bar icons,
Chrome's side panel. Say what each gets right and wrong for this case.

## Output

One file in your own folder (`opus/`, `fable/`, `astra/`) named `proposal.md`, at most 1,100 words:
1. **Pick** in five lines: the hover card, the "what can I do" answer, the chat integration.
2. **Hover card:** contents per tab kind, timing, keyboard, phone (no hover), with a small ASCII sketch.
3. **Page actions:** 3–4 options with what the person sees, then the pick and why. Name how it keeps the
   golden rule, and exactly where the founder's blog-post moment ends better.
4. **Chat:** how it ties in; what changes when Answers is off.
5. **Words:** the exact labels you would put on screen.
6. **Risks / rejected:** one line each.

Write nowhere else. Do not edit the prototype or any doc.
