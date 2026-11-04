# ADR-0034: Browser Shape — Interface level and AI Feature Switches

- **Status:** Proposed
- **Date:** 2026-09-11
- **Amended:** 2026-11-04 — Projects are a place, set up per space with kits;
  the reveal rule replaces the Interface level. See
  [Amendment 2026-11-04](#amendment-2026-11-04--places-space-setup-and-kits).

## Context

Founder direction (2026-09-11): many people dislike bloated browsers and
browsers with AI built in. Dunton must let each person decide how the browser
looks and whether it uses AI, per Profile or per Project.

Nothing today allows this:

- No feature has an off switch. The only way to avoid an AI feature is to not
  invoke it, while its buttons stay on screen.
- Project Threads Tier 0 runs a local model with no prompt at all
  ([ADR-0024](ADR-0024-central-project-threads.md)). "Nothing leaves the
  device" is not the same as "no AI".
- [ADR-0033](ADR-0033-run-permission-modes.md) lists "a Project-level or
  Profile-level default" as a revisit trigger, but only for Run permission
  modes.
- Visual preferences such as density are already Profile-local
  ([ADR-0016](ADR-0016-site-lenses.md)).

Two facts shape the answer. First, every model use in Dunton already passes
through the Runtime as a Run or a Thread tier, so the Runtime is one place
where AI can be refused. Second, Profile and Project mean different things
([ADR-0004](ADR-0004-profile-project-view-run.md)): a Profile is identity and
security, a Project is the work. "May this use AI?" is a security question.
"How busy should the screen be?" is a work question.

## Decision

> Items 1, 4, 11 and 12 are replaced, and item 6 is narrowed, by the
> [2026-11-04 amendment](#amendment-2026-11-04--places-space-setup-and-kits).
> They stay below as the original record.

1. **Browser Shape has two independent parts.** The **Interface level**
   (Minimal or Standard) sets how much Dunton UI is on screen. The **AI
   Feature Switches** set which AI features may exist at all. Minimal with AI
   and Standard without AI are both valid.
2. **Two master switches, with one switch per AI feature under each.** AI
   features fall into two groups: **Answers** (a model replies when the
   person asks) and **Acts** (a model starts or continues work on its own).
   Each group has a master switch. Every Dunton feature that runs a model,
   local or cloud, or integrates an AI provider has exactly one AI Feature
   Switch inside one group. A feature without a switch may not run a model.
   A feature is on only when its group master and its own switch are both
   on. Settings show the two masters; the per-feature detail sits collapsed
   under each. The [Browser Shape charter](../features/browser-shape/README.md)
   keeps the list. Turning both masters off is "all AI off".
3. **AI scope: the Profile sets the limit, a Project can only be stricter.**
   Each switch has a Profile value (on or off) and a Project value (inherit or
   off). The feature is on only when both allow it. A Project can never turn
   on a feature its Profile has off. This lets a sensitive Project be AI-free
   inside an AI-enabled Profile.
4. **Interface scope: the Profile sets the default, a Project may change it.**
   The Interface level has no security meaning, so a Project may pick either
   level.
5. **Shape is resolved per browsing space.** A window is bound to one
   browsing space, which has one Profile and one Project, so every window has
   exactly one effective Shape. The General space uses the Profile values.
6. **Off means gone.** An AI feature that is off shows no button, menu item,
   shortcut hint, placeholder, badge, or "try AI" prompt. No model is
   downloaded or started for it, and no provider connection is opened for it.
   The only place it appears is the Shape settings list.
7. **The Runtime enforces switches and fails closed.** Every model call and
   provider egress names the feature that asks for it. The Runtime refuses the
   request when that feature's switch is off, and writes a receipt. If the
   Runtime cannot read the switches, it treats every AI feature as off. This
   is the opposite of Attention Controls, which fail open
   ([ADR-0030](ADR-0030-attention-controls-and-quiet-browsing.md)), because a
   switch is a promise to the person, not a focus aid.
8. **Turning a switch on needs Dunton's own settings UI.** Only a direct
   gesture there turns a switch on. Web text, Thread content, skills, agents,
   and CLI or MCP clients can never turn one on. Any local actor may turn a
   switch off.
9. **Off takes effect before the next request.** Runs of that feature stop,
   and nothing new starts. Turning a switch on grants nothing by itself: Tier 1
   confirmation, Run Grants, and Ask / Full access still apply.
10. **An update never turns AI on.** An AI feature added by an update arrives
    off in every Profile.
11. **Minimal never hides identity or safety.** Minimal keeps the space label
    (Profile and Project), the Full access indicator
    ([ADR-0033](ADR-0033-run-permission-modes.md) item 7), the remembered Tier 1
    consent indicator ([ADR-0024](ADR-0024-central-project-threads.md)), and
    the browser's own security indicators. It hides the Project UI behind one
    button. Projects keep working: capture, Working Sets, and restore.
12. **First run offers three starting shapes beside a working browser.**
    The offer never blocks browsing
    ([sitemap 00](../sitemap/browser/00-first-run-and-import.md)). Until the
    person answers, the shape is Minimal with every AI switch off. The choices
    set the default Profile's values:
    - **Just a browser** — Minimal, every AI switch off.
    - **Browser and Projects** — Standard, every AI switch off.
    - **Projects and AI** — Standard. The **Answers** master turns on with
      all its features (Threads, Lens AI, Sweep, provider conversations). The
      **Acts** master stays off (Steward, browser agent Runs, Scheduled Runs,
      outside agents) until chosen in Settings.
    Ignoring the offer is a final answer. It does not come back, and Settings
    changes the shape later.
13. **Run permission modes do not change.** Ask and Full access stay a per-Run
    choice. This ADR adds no Profile or Project default mode.

## Amendment 2026-11-04 — places, space setup and kits

Founder direction (2026-11-03/04): Dunton must feel stripped down, and a
Profile for heavy research must still get everything it needs without filling
the screen. Progressive discovery and enhancement is a golden rule
([W-09](../soul/01-future-of-the-desktop-web.md),
[DUNTON.md principle 14](../DUNTON.md)). Three reviewers answered blind; the
records are in `.work/shape-presets/` (`synthesis.md`, `place-synthesis.md`,
`remember-synthesis.md`, `debate-synthesis.md`).

**Rejected: the 2026-11-03 draft.** It added a Profile-wide Projects master and
two presets, *Just a browser* and *Browser and Projects*. A global Projects
switch makes Projects a mode, which the 2026-10-31 ruling forbids ("Projects
are a place, never a mode", `.work/browser-redesign/one/core/API.md` §5c). A
Profile-wide preset also cannot give a bank space and a research space
different setups.

Why the Interface level goes: "Standard" meant "more on screen". That made a
heavier screen sound normal, and it gave the person no way to keep one thing
and drop another.

The Answers and Agent Runs masters stay exactly as items 2, 3, 5, 6, 7, 9 and
10 say. Item 2 calls Agent Runs "Acts", the old name.

14. **Projects are a place, never a mode.** This replaces items 1 and 4.
    There is no Interface level, no global Projects switch and no "Show
    Projects". A space is a plain browser until it remembers. "Make this a
    Project…" (on the space label and in ⌘K), or turning on Knowledge in
    "Set up this space…", makes it a Project. One space has at most one
    Project; one Project may span many spaces and Profiles
    ([ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md)).
    Profiles isolate; spaces organize.
15. **"Set up this space…".** The space-label menu item (also in ⌘K) opens
    the setup panel for that space. What a space has is set there, per space.
    The items are never called "tools" on screen, because "tools" also names
    what a model calls. AI stays a Profile limit: a space can only be stricter
    (item 3, **AI in this space**). Skills, Connections and Runs are not setup
    items; they appear where they are used
    ([ADR-0035](ADR-0035-instructions-are-memory-and-project-parts.md)).
16. **Kits.** A kit is a named starting set for a space. The built-in kits are
    **Browse**, **Research**, **Build** and **Banking**. "Save as a kit…" saves
    a space's setup as the person's own kit. A kit may carry template content,
    such as note headings and starting tasks. It never carries saved pages or
    notes. A kit may name suggested Skills. A kit never carries a Connection
    and never turns Agent Runs on. **Banking** sets up a space in its own
    Profile, because spaces in one Profile share cookies, passwords and
    extensions. A kit sets only what the space keeps and its security
    (founder, 2026-11-04): Browse keeps nothing; Research keeps Knowledge and
    Files; Build adds Code Environments and Development Sessions; Banking adds
    only-these-sites, lock when away and answers off. Reading view, Glance and
    Splits are helpers set per site or Profile, never by a kit.
17. **Following and copying.** A sub-space can follow its parent: each item
    reads "Same as <parent>". Changing one item stops only that item
    following. A new space can copy another space's setup once; after that the
    two are independent. Following and copying never carry a Connection from
    one Profile to another.
18. **The setup panel.** First the person picks a kit by a small picture of
    the window it gives, with three lines of "what you will see". Then the
    panel shows **only what is on**, each with live status ("Knowledge: 14
    pages, 6 notes"). **+ Add to this space** is a search with suggestions
    from the work ("You wrote 2 to-dos → Tasks"). Security folds into one row.
19. **Every space rests on the same frame.** This replaces item 11. At rest
    there are tabs, the address bar, the space label (Profile, and the Project
    when the space is one), and the identity and safety indicators item 11
    lists. No other Dunton item is on the frame at rest, except learned pins
    (item 20).
20. **The reveal rule: context plus learned.** Kept from the 2026-11-03 draft
    (founder decisions 3 and 4 of that day).
    - *Context.* An item that is on appears when a fact the browser already
      knows calls for it (DUNTON.md principle 4): the page kind (a Lens
      pattern, a loopback development origin), a selection, the Project state,
      or running work. It appears only in a slot that already exists: site
      button, selection menu, the space label, palette, band, or footer. It
      never adds a toolbar button. It appears at a stable moment (navigation
      done, selection made, menu opened, Project entered). It offers an action;
      it never performs it or takes focus.
    - *Learned.* Two fixed toolbar slots right of the address bar. Empty slots
      draw nothing. An item earns a slot when the person used it deliberately
      (click, palette pick, shortcut) on five separate days in the last
      fourteen. Counts are local, per Profile, one per item per day, and store
      no URL, title, query or Project name; private, Guest and locked-Profile
      use does not count. A new pin or swap applies only when the next window
      opens; an open window never changes. A pin carries a small "pinned by
      use" mark, and its menu says why ("used on 6 of the last 14 days") with
      Unpin, Pin for good, and Forget learned choices. An unpinned item does
      not come back on its own. Dunton never unpins on its own. A pin is a
      second route; the item's normal place does not move. Learning has its
      own Profile switch; turning it off deletes the counts.
    - *Discovery floor.* The palette lists every item that is on, one sentence
      each. No "try this", badge, toast, or panel, for any item, on or off.
21. **One exception to "off means gone".** This narrows item 6. When the
    person follows their own route to something that is off (a palette search,
    a deep link, a Thread link), a card may say what turns it on and open that
    place. Dunton never surfaces this card unasked.
22. **First run and migration.** This replaces item 12. First run asks no
    Project question. Until the person chooses, every space is plain and every
    AI switch is off. The separate **Answers** choice stays: offered beside
    the working browser and when a Profile is created, never blocking
    browsing, never repeating. No first-run choice turns Agent Runs on.
    Existing spaces in a Project stay Projects with what they have on. Other
    spaces stay plain. Every AI switch value is kept.

**Consequences of the amendment.**

- There is no Profile-wide shape to test. The test grid becomes kits × the
  Answers choice, plus a remembering and a plain space.
- Reach gains moments: "set up this space", "save as a kit", "make this a
  Project", "turn on Lens reading here", "unpin something".
- Spaces in one Profile still share browser state. A kit cannot wall off a
  bank; only a separate Profile can.
- Follow-on docs: the [Browser Shape charter](../features/browser-shape/README.md)
  and [sitemap 08](../sitemap/browser/08-browser-shape.md) change with this
  amendment. Sitemap pages 00 (first run) and 12 (Create Profile),
  `docs/product/16-heft-and-reach.md`, DUNTON.md principle 14 and soul W-09
  still name the rejected presets and must change.

**Revisit when** things that are on are not found in Cold find tests; people
look for a Profile-wide "simple" switch and miss "Set up this space…"; more
than a third of learned pins are unpinned within a week; or people misjudge
from the setup panel whether a space uses AI.

## Consequences

### Positive

- People who do not want AI can use Dunton without seeing or running any. The
  Runtime receipts let them check that promise.
- The daily interface can be as quiet as an ordinary browser, which serves
  priority 8 of [AGENTS.md](../AGENTS.md).
- One enforcement point. Features only have to name themselves; the Runtime
  decides.
- A Project can hold material that must never reach a model, whatever the
  Profile allows.

### Negative

- Every AI charter now owes a switch, a feature name on every model request,
  and a clean "off" state with no leftover UI.
- Test cost grows: each surface in two Interface levels, each AI feature on
  and off.
- "Just a browser" people meet little of what makes Dunton different. Dunton
  without AI has to be worth using on its own: spaces and routing, Projects,
  the continuity loop, and Lens reading. W-07 (the human's job becomes review)
  is a bet only for people who turn AI on.
- The [v1 launch bundle](../features/README.md#v1-launch-bundle) is mostly AI
  features. A person who picks "Just a browser" sees only part of it.

## Revisit when

- Most people pick one starting shape, or never change it. That would make
  the other choices dead weight.
- People ask for a "local models only" option across all features. The
  founder chose per-feature switches over Off / Local / Cloud levels on
  2026-09-11.
- An organization needs to lock a Profile's switches.
