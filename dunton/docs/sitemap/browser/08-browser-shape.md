---
page: 08-browser-shape
section: shell-foundation
status: proposed
phase: 5
---

# 08 — Browser Shape

## Purpose

Let a person decide what each space has and whether Dunton uses AI. A space is
a plain browser until it remembers; then it is a Project. Many people choose a
browser to get away from clutter and AI. For them, "off" has to mean gone, not
greyed out. People who turn everything on still get a calm screen: things wait
until the moment needs them. Owned by
[ADR-0034](../../decisions/ADR-0034-browser-shape.md) (amendment items 14–22
replace the old Minimal / Standard choice and the rejected 2026-11-03 presets).
A Project's four parts are owned by
[ADR-0035](../../decisions/ADR-0035-instructions-are-memory-and-project-parts.md).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The space-label menu → **Set up this space…**; ⌘K ("set up", "kit", "simple", "less clutter", "research", "project", "remember"); "Make this a Project…" on the space label and in ⌘K; Profile settings → Answers and Agent Runs; the first-run offer ([00](00-first-run-and-import.md)); Create Profile ([12](12-create-profile.md)). |
| Visible content | **Kit picker** (a new space, or "Change kit"): Browse, Research, Build, Banking and the person's own kits, each as a small picture of the window it gives with three lines of "what you will see". **Setup panel**: only what is on in this space, each with live status ("Knowledge: 14 pages, 6 notes"), one folded security row, and **+ Add to this space**, a search with suggestions from the work ("You wrote 2 to-dos → Tasks"). In a sub-space, items read "Same as <parent>". **Profile settings**: Library, Bangs, Attention controls and learned pins; the Answers and Agent Runs masters, rows collapsed, Models under Answers. |
| Allowed actions | Pick a kit. Add or remove an item in this space. Save as a kit…. Copy another space's setup (once, for a new space). Follow the parent, or stop one item following. Make this a Project… In Profile settings: tick or untick Answers; turn any switch on or off; in a Project or space, set an AI row to off only. Unpin, Pin for good, Forget learned choices. |
| Identity and route | Changes apply to this space only, or to the current Profile in Profile settings. Every open window of that space updates at once, except learned pins, which apply at the next new window. No navigation or routing change. Banking opens in its own Profile. |
| Preserved data | Space setup is kept with the space. A kit's template content (note headings, starting tasks) is copied once; a kit never holds saved pages or notes. Profile values are Profile-local. Learned counts are local, per Profile, and store no URL, title, query, or Project name. Whether the Project's AI setting travels on export is an [open question](../../features/browser-shape/open-questions.md). |
| Durable owner | Browser core owns space setup, kits, and learned pins. The Runtime owns AI switch values and enforces them. Knowledge, and Instructions inside it, belong to the Project. |
| Recovery / next state | Picking another kit changes no AI switch and deletes nothing. Undo is one exact reversal. AI `on → off` takes effect before that feature's next request; its running Runs stop. `off → on` makes the feature available; it still asks for Tier 1 consent and Run Grants as usual. Turning Knowledge off deletes nothing. |
| Focus / accessibility | Each item is a real toggle with its state announced. A master shows a mixed state when its rows disagree. Turning anything off asks for no confirmation. The kit pictures have text names and the three lines as their accessible description. |

## Required states

- **Frame at rest, plain space** — tabs, address bar, the space label
  (`<Profile> · <space>`), and the identity and safety indicators. Nothing else.
- **Frame at rest, a space that is a Project, Answers on** — the same frame;
  the label also names the Project. No Thread button, no AI button.
- **Frame with two learned pins** — two small slots right of the address bar,
  each with its "pinned by use" mark.
- **Something appearing on need** — "Read with Dunton" in the site button on a
  supported page; the frame itself unchanged.
- **Space-label menu** — "Set up this space…" and "Make this a Project…".
- **Kit picker** — four built-in kits and one saved kit, each a small window
  picture with three lines.
- **Setup panel, Browse** — almost empty: a plain browser, one security row,
  "+ Add to this space".
- **Setup panel, Research** — Knowledge with live status (its Instructions
  inside) and Files; a line naming suggested Skills. Reading view, Glance and
  Splits are not here: they offer themselves on the page (founder,
  2026-11-04).
- **"+ Add to this space" open** — a search field with two suggestions from
  the work.
- **Sub-space following its parent** — every item reads "Same as Thesis"; one
  item changed, and only that one says "Set here".
- **Banking** — the kit picker says it opens in its own Profile, and why.
- **Settings, Agent Runs expanded** — its four rows, all off, each with one sentence.
- **Learned pin menu** — "Pinned because you used Lens reading on 6 of the
  last 14 days", with Unpin, Pin for good, and Forget learned choices.
- **Off item reached on purpose** — the person searched ⌘K for something that
  is off. A card says what turns it on and opens that place. Dunton never
  shows this card unasked.
- **Project AI row under an AI-on Profile** — this Project turns Threads off.
  The row shows "Profile: on · This Project: off".
- **Project row locked by the Profile** — the Profile has an AI switch off.
  The Project row shows it as off and explains that the Profile sets the limit.
- **Refused request receipt** — an outside agent asked for a model while its
  switch was off. The receipt names the feature, the caller, and the time.

## Boundaries

Space setup never changes routing, Profiles, identity, attention rules, or Run
permission modes ([ADR-0033](../../decisions/ADR-0033-run-permission-modes.md)).
No setup hides identity or safety indicators. There is no global Projects
switch and no Profile-wide preset. Nothing outside Dunton's own settings UI can
turn a switch on. An update never turns an AI switch on. No kit and no card
turns Agent Runs on. No kit carries a Connection. Skills, Connections and Runs
are not setup items; they appear where they are used (⌘K, the Ask box, "Hand
this off…", the Project page). Nothing on screen calls these items "tools". A
revealed item never adds a toolbar button, never performs its action, and never
takes focus. No "try this", badge, toast, or panel for anything.

## UX laws

- **Hick's Law** — the panel shows only what is on. "+ Add" searches the rest
  instead of listing it.
- **Recognition over recall** — a kit is picked by a picture of the window it
  gives, not by its name alone.
- **Jakob's Law** — every space at rest must feel like the plain browsers
  people already use.
- **Aesthetic–Usability Effect** — a space with little on must look complete,
  not like a browser with holes where things were removed.
- **Fitts's Law / spatial memory** — learned pins change only in a new window;
  nothing moves under the pointer.

## Claude Design prompt

> **Goal.** A person sets up one space in a click, sees only what is on, trusts
> that "off" means gone, and sees a calm screen even when a space remembers
> everything.
>
> **Layout.** Show five frames: (1) a plain space at rest with a real page
> open; (2) a Research space that is a Project, Answers on, at rest on the same
> page, so the two look almost the same; (3) the space-label menu open on
> "Set up this space…"; (4) the kit picker: Browse, Research, Build, Banking
> as small window pictures, each with three lines; (5) the setup panel for
> Research: only what is on, live status, one security row, "+ Add to this
> space" with two suggestions.
>
> **Content.** Kit names: *Browse*, *Research*, *Build*, *Banking*. Menu item:
> *Set up this space…*. Status example: *Knowledge: 14 pages, 6 notes*. Add
> row: *+ Add to this space*. Never the word "tools".
>
> **Audience.** Someone who left their last browser because it kept pushing
> AI and toolbars at them, and a researcher who wants everything but not on
> screen all day.
>
> **Variations.** Two variations of the kit pictures: a window outline only,
> or an outline with the items drawn in place.
>
> **Must hold.** The space label and safety indicators stay visible in every
> space. Something that is off leaves no greyed-out button, badge, or hint. The
> panel never offers "on" for an AI feature the Profile has off. Frames 1 and
> 2 at rest differ only by the Project name in the label.

## Contract links

- [ADR-0034](../../decisions/ADR-0034-browser-shape.md)
- [Browser Shape charter](../../features/browser-shape/README.md)
- [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [12 — Create a Profile](12-create-profile.md)
- [Heft and Reach](../../product/16-heft-and-reach.md)
- [state contract](state-contract.md)
