# Decision and learning log

Every founder decision and every lesson learned, newest first, one line each
where possible. Each entry says where the full text lives (an ADR, a sitemap
page, the canvas). Append here in the same turn a decision is made. ADRs stay
the record for architecture; this log is the index that misses nothing.

Canvas: [Dunton — Projects as a place](https://claude.ai/artifact/EzB54n2ZZvGumV573VG52z)

## Decisions

### 2026-11-04

- **The Library has no resting icon in any layout.** The 11-04 Library
  decision wins over the prototype's Sidebar floor icon (and the Vertical tabs
  one build 7 added): it opens from the space-label menu or ⌘K, as a panel
  beside the page. Prototype build 8; ADR-0025 amendment.
- **All four layouts stay** (Tab strip, Vertical tabs, One row, Sidebar only)
  and get the same review and fixes the Sidebar got. Onboarding asks the layout
  that is the default for every space; a space or Profile can override it.
  Prototype build 7 (`.work/browser-redesign/one/briefs/ux-build-7.md`).
- **Onboarding keeps the Answers question and asks it last** (layout → bring
  over → Answers), naming the Profile it applies to and how to change it later.
  ADR-0034 § 12 stands. Prototype build 7.
- **The Run colour is a person's setting** (Lavender, Sand, Sage, Slate;
  Settings › Appearance, or right-click the Run bar). Prototype build 7.
- **The one prototype gets today's decisions.** Handed to the prototype
  session (workspace-0d) with a brief:
  `.work/shape-presets/handoff-to-one-prototype.md`. Founder request.
- **"Arrange this page" ships with the first Reading view release**, beside
  the article layout, not after the hand-built site layouts. Why: only the
  model arrangement makes Reading view universal; a built-in layout is just a
  hand-written map of the same kind. ADR-0016 amendment; architecture/11.
- **A Glance opens by holding a link (or a force click), or from the
  right-click menu.** No modifier key: ⌘, ⇧, ⌥ and ⌃ clicks all already mean
  something in browsers. Sitemap 31; glance README; product/09; canvas row 12.
- **Kits set only what a space keeps and its security.** Reading view, Glance
  and Splits left the kits (they are helpers, set per site or Profile).
  Banking turns answers off. ADR-0034 item 16; charter; sitemap 08; open
  question 9 resolved except suggested Skills.
- **Reading view is set per Profile, per space and per site.** A good default
  for the Profile; a space or a site may override it; the most specific wins.
  Why: people read different sites in different ways (founder). Changes the
  "Profile-local preference" line in [sitemap 70](../sitemap/browser/70-native-lens-views.md)
  and [architecture/11](../architecture/11-site-lenses.md). ADR-0016 amendment;
  canvas row 14.
- **Reading view is universal, not only for articles.** Product pages,
  discussion threads (with the original post shown at the top), and more.
  Why: founder, "it should be universal".
- **When no layout fits, a model arranges the page** on request. It returns a
  map of the page's parts, not new prose: the page's own words, each with a
  source anchor; what was left out is listed. A normal Run; the model on this
  Mac by default and only that in Banking; never on sensitive routes. An
  arrangement can be kept for a site by explicit choice, so later visits send
  nothing to a model. Open: when it ships. ADR-0016 amendment; canvas rows
  14–15.
- **Helpers show up where they help.** The space panel holds only what the
  space keeps (Knowledge with its Instructions, Files, and the four parts).
  Ask and Summarise are typed in the address bar; the words Thread and Sweep
  do not appear on screen. Reading view and Glance offer themselves on the
  page once, switch off in place, and are undone from the site menu (the
  lock). Why: founder could not tell what Thread, Sweep, Reader and Previews
  were, or why they were on the panel. Canvas rows 12–13. The Glance key
  was decided later the same day (see above).
- **Make may later grow to designs, slides and documents**, like Claude's
  Design. First version is Crafts only. ADR-0013/0014 amendments.
- **Crafts keep their late timing.** "Make inside the Project" decides where,
  not when. ADR-0013 amendment.
- **ADR-0034 stays Proposed.**
- **The browsing journal may offer "Teach a Skill?"** for a repeated pattern.
  Offer only; no steps taken from the journal. ADR-0036 item 13; RFC-0018
  decision 5.
- **"Make" lives inside the Project**, opened on request, offered after a
  useful Run ("Make a tracker"). A Craft holds and shows; Runs do the work.
  Forgehouse stays off screen. Verb Make, noun Craft. ADR-0013/0014
  amendments; canvas row 11.
- **Library:** one Profile, every space; only things you kept, made or added
  (unkept downloads stay out). One panel beside the work, opened from the
  space-label menu or ⌘K; Expand widens it in place. The Downloads page stays,
  with a "Search Downloads" line. ADR-0025 amendment; canvas row 9.
- **Signed-in sites can be Connections** (read only, lent to one Run at a
  time). **All three sensitive-site guards**: exact rows shown on this Mac,
  local model only in Banking, ask page by page even in Full access.
  **Skills come from both** "Save as a Skill" on a receipt and "Teach a
  Skill". ADR-0036.
- **A Project's parts are Knowledge, Skills, Connections, Runs.** No Agents
  object; a saved or scheduled Run is what people call an agent.
  Permissions are per Run (ADR-0033), Schedules are Scheduled Runs, Models
  live in Profile Settings › Answers. ADR-0035; canvas row 10.
- **Instructions are a section at the top of Knowledge**, each rule a Memory
  record; proposals need Adopt. Chosen over the reviewers' majority for a
  separate part. ADR-0035.
- **Setup is called "Set up this space…" and offers kits** (Browse, Research,
  Build, Banking, your own). Setup items are never called "tools". Panel
  shape: only what is on, opened from kit previews (canvas row 8, C from D),
  now narrowed by the helpers decision above.
- **The canvas moved to the current account.** The old one is unreachable.

## Learnings

### 2026-11-04

- **Internal names on screen fail the founder's bar.** Thread, Sweep,
  Previews and Reader meant nothing to a first-time person. Name the outcome
  ("Ask this space", "Summarise what this space kept", "Reading view").
- **Don't mix kinds of thing in one grid.** What a space holds (nouns), what
  you do (verbs) and how pages open (behaviours) need different homes: the
  panel, the address bar, the page itself.
- **Put the off switch where the annoyance happens.** Settings pages are for
  undo, not for first contact.
- **Separate where from when in a decision.** "Make inside the Project" read
  as overruling "Crafts are late" until the amendment said timing is
  unchanged.
- **The docs already planned most of "universal" Reading view.** Site Lenses
  (ADR-0016, architecture/11) list built-in layouts and a discussion reader.
  Search the docs for the internal name before designing from scratch.
- **Have a model return structure, not prose.** A map of a page's parts keeps
  the source's own words, keeps anchors, can be saved as data and reused
  without sending the page again.
- **Every modifier click is taken.** Before choosing a gesture, list what each
  browser already does with it; an unused gesture (holding a link) costs no
  habit.
- **Canvas frames:** the local preview must pass each frame's `data-props`
  defaults, or prop-driven frames are never seen in their set state;
  `<sc-for>` inside `<table>` is moved out by the browser, so use a grid of
  divs; prefix frame CSS classes so they can't collide with the shared
  stylesheet.
