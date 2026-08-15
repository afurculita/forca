# Dunton Browser — Cross-Cutting Design Questions

These are **design explorations, not product-policy decisions**. Every variation
must preserve the authority, identity, storage-tier, and recovery rules in
[state-contract.md](state-contract.md) and the relevant page brief.

Unlike the extension's challenge set, most of these are unresolved on purpose.
Dunton Browser is pre-gate: the point of this folder is to generate **several
strong, genuinely different answers per question** in Claude Design, let the
founder pick, and make the survivors configurable where a pick is a matter of
taste rather than safety.

## How to use this file

Each challenge lists concept-level options — **different ideas, not recolors**.
Ask Claude Design for one full variation per option, rendered in the winning
kit, at real content density. Record which option wins before the next round;
later rounds inherit the picks.

Options marked **`configurable`** are candidates to ship as a user preference
rather than a single answer. Options marked **`safety-bound`** interact with an
invariant and cannot be chosen on aesthetics alone — the constraint is named.

**Every challenge below is a live tweak axis**, not a pile of loose frames. Each
becomes a named axis in the Tweaks panel of the single unified prototype at the
top of the canvas, with its options as selectable values — so a choice is made by
flipping and watching every affected page re-render together.
[_unified-prototype.md](_unified-prototype.md) is the axis registry: it holds each
challenge's scope (`global` re-renders everything, `page-local` only its listed
pages), current default, status, and the combination checks that catch options
which are individually fine but jointly incoherent. This file owns the *ideas*;
the registry owns the *mechanism* — scope and status live there and only there.

---

## B1 — Navigation shell geometry

The single most consequential decision in the folder. Everything else inherits
its grammar.

**A. Vertical sidebar shell.** Views live in a vertical list inside a
persistent left rail, with Projects above them. Arc's lineage. Favors long
titles, deep Working Sets, and Project-first thinking. Costs horizontal room
and breaks the muscle memory of every other browser.

**B. Horizontal strip + Project rail.** A conventional top tab strip for Views,
plus a separate collapsible Project rail. Jakob's Law answer: nothing familiar
is taken away, Dunton is additive. Risks feeling like two products stapled
together.

**C. Hybrid — strip for Views, rail for Projects, unified on hover.** The strip
stays horizontal; the rail expands to reveal each Project's Working Set in
place. Aims to get familiarity and depth at once; risks a motion-heavy shell.

**D. Command-first minimal chrome.** Almost no persistent navigation — a thin
identity bar, everything else through the command surface (B3). The most
distinctive and the highest-risk; must prove that a first-time user can find a
second tab.

```text
A                      B                      C                      D
┌──┬────────────────┐  ┌────────────────────┐ ┌────────────────────┐ ┌────────────────────┐
│Pr│                │  │ ▭ ▭ ▭ ▭            │ │ ▭ ▭ ▭ ▭            │ │  Project · Profile │
│oj│                │  ├──┬─────────────────┤ ├──┬─────────────────┤ ├────────────────────┤
│──│                │  │Pr│                 │ │Pr│                 │ │                    │
│▭ │    page        │  │oj│     page        │ │oj│     page        │ │       page         │
│▭ │                │  │  │                 │ │▾ │                 │ │                    │
│▭ │                │  │  │                 │ │▭ │  (rail expands  │ │                    │
│  │                │  │  │                 │ │▭ │   on hover)     │ │   ⌘K for all       │
└──┴────────────────┘  └──┴─────────────────┘ └──┴─────────────────┘ └────────────────────┘
```

Compare in [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md).
**Constraint:** whichever wins, [04](04-ordinary-browsing-quality.md) must still
feel like an ordinary browser, and proof gate C measures exactly that.

---

## B2 — Project and Profile identity indicator `safety-bound`

The product's central safety promise made visual: you can always see which
Project and which identity you are in, before anything consequential happens.

**A. Paired chip.** One toolbar control showing `Project · Profile` as two
visually distinct segments. Compact, always present, one glance.

**B. Split placement.** Project lives in the sidebar header; Profile lives in
the window corner near the ordinary browser account affordance. Separates the
two concepts spatially, matching their separation in the model.

**C. Window-frame treatment.** Profile is expressed by the window's own frame —
a titlebar band or border treatment — with Project named inside. Highly legible
across many open windows; risks reading as decoration.

**D. Persistent status rail.** A thin always-on rail carrying Project, Profile,
route rationale, and any active lease together.

**Constraint (all options):** name **and** icon, never colour alone. Colour may
reinforce identity but must never be the only carrier — this is a hard rule from
[_design-context.md](_design-context.md) and it disqualifies any variant whose
Profiles are distinguishable only by hue. The indicator must survive the
narrowest supported width; it is the **last** element dropped, never the first.

Compare in [02](02-browser-chrome-anatomy.md), [10](10-project-switcher.md),
[11](11-profile-switcher.md).

---

## B3 — Command surface

**A. Omnibox absorbs commands.** Type a URL, a search, or a Dunton verb in one
field. Fewest concepts; risks a crowded, ambiguous input.

**B. Separate palette.** A `⌘K` overlay distinct from the omnibox. Clean
separation of navigate-vs-command; adds a second thing to learn.

**C. Sidebar-anchored bar.** The command surface lives in the Project rail, so
commands read as Project operations rather than browser operations.

Quick-switch verbs to design against, from
[product/01](../../product/01-workspace-switcher.md): *Return to previous
Project*, *Show Projects needing attention*, *Open Scratch Project*, *Move
current resource to…*, *Bind this domain to…*.

Compare in [02](02-browser-chrome-anatomy.md), [10](10-project-switcher.md).

---

## B4 — Project switcher form factor `configurable`

**A. Sidebar list** — always visible, spatial memory through stable position.
**B. Overlay grid** — richer per-Project state, more room for attention badges.
**C. Command palette** — fastest for large Project counts, weakest for
recognition.
**D. Peek rail** — collapsed icons that expand on hover; a compromise on space.

**Constraint:** switching must feel instant and must never make a hidden
identity switch. Attention badges aggregate; they never become a notification
rail. Icon states to render: `○ quiet`, `◔ monitoring`, `● working`,
`! decision required`, `✓ result ready`.

Compare in [10](10-project-switcher.md), [03](03-new-tab-project-home.md).

---

## B5 — Route rationale presentation

How a navigation explains where it landed and why — without making ordinary
browsing feel administratively heavy, which ADR-0012 names as its own risk.

**A. Transient annotation** under the omnibox; disappears on its own.
**B. Persistent route chip** in the toolbar, expandable to full rationale.
**C. Tab-level annotation** on the View itself, so the explanation travels with
the page.

**Constraint:** tier-4 and tier-5 routes — the overwhelming majority — must
produce **no** visible explanation at all. Design the silent case first; a
variant that decorates every navigation has failed regardless of how it looks.

Compare in [20](20-routeplan-resolution.md),
[23](23-cross-profile-announcement-and-undo.md).

---

## B6 — Conflict prompt ergonomics `safety-bound`

**A. Centered modal** — maximum weight for an identity decision.
**B. Omnibox-anchored sheet** — anchored to where the navigation came from.
**C. In-window card** — the decision rendered in the page area, Glance-like.

Every variant must show: origin, both candidate Projects and Profiles, **whether
each Profile already has a session for this origin**, the rule that produced
each candidate, and exactly what would be remembered. Four actions, always:
**Open once**, **Always open this site in…**, **Open in Glance**, **Cancel**.

**Constraint:** never pre-select **Always**, never default-focus the
cross-Profile option, and never appear for ordinary routing.

Compare in [21](21-route-conflict-prompt.md).

---

## B7 — Window Glance geometry `configurable`

**A. Compact centered window** — Little Arc's lineage; unmistakably temporary.
**B. Corner-docked panel** — stays out of the way of the source application.
**C. Cursor-anchored** — appears where the person was looking.
**D. Full-height side window** — best for reading, worst for "this is
temporary" legibility.

```text
A                      B                      C                      D
┌───────────────┐      ┌───────────────┐      ┌───────────────┐      ┌───────────────┐
│               │      │               │      │      ✛        │      │        ┌─────┐│
│   ┌───────┐   │      │               │      │   ┌──────┐    │      │        │     ││
│   │ glance│   │      │               │      │   │glance│    │      │        │  g  ││
│   └───────┘   │      │      ┌──────┐ │      │   └──────┘    │      │        │  l  ││
│               │      │      │glance│ │      │               │      │        │  a  ││
│               │      │      └──────┘ │      │               │      │        └─────┘│
└───────────────┘      └───────────────┘      └───────────────┘      └───────────────┘
```

**Constraint:** must not foreground the main Dunton workspace, must show origin
and URL clearly, and must carry close **and** promote controls.

Compare in [30](30-window-glance.md), [22](22-external-link-handoff.md).

---

## B8 — Inline Glance presentation

**A. Overlay card** over a dimmed source View.
**B. Slide-in beside** the source, briefly split-like.
**C. Expand-from-link** — the preview grows out of the clicked link, preserving
the sense of place.

**Constraint:** the source View must remain *perceivable*, not merely present.
Escape dismisses; focus returns exactly to the originating link.

Compare in [31](31-inline-glance.md).

---

## B9 — Promotion affordance

**A. Drag to the tab strip / rail** — spatial and discoverable.
**B. Explicit Promote control** — unmissable, least elegant.
**C. Keyboard-only** — fastest for repeat users, invisible to new ones.

**Constraint (all):** when the host cannot move the live page, the state-loss
warning is a real decision point naming what would be lost — typed input, login
flow, media, redirect chain — **before** it is lost. Never a toast afterwards.

Compare in [32](32-glance-promotion.md).

---

## B10 — Lease visibility `safety-bound`

An agent holding access to a human Profile is the highest-stakes state the
product has.

**A. Persistent chrome band** across the window while a lease is active.
**B. Toolbar chip with a live countdown.**
**C. Window-frame treatment** — the leased window looks materially different.

**Constraint:** Profile, target, duration, and revocation must be unmistakable
(proof gate B). Revocation is reachable in one action from wherever the lease is
shown, and the chrome indicator and the audit view must never disagree about
whether a lease is live.

Compare in [51](51-browser-lease-grant.md),
[52](52-lease-audit-and-revocation.md), [02](02-browser-chrome-anatomy.md).

---

## B11 — Split and layout controls `configurable`

**A. Drag-to-split** from the strip or rail.
**B. Command and keyboard** driven.
**C. Layout picker** with preset arrangements.

**Constraint:** panes under different Profiles must each label their identity —
a shared window frame must never imply a shared identity. Below the minimum
usable pane width, degrade to a single View with a visible, reversible control.

Compare in [15](15-splits-and-layout.md), [70](70-native-lens-views.md).

---

## B12 — Lens reading register

**A. Full replacement** of the source page with **Return to original** always
present.
**B. Split source and Lens** — the browser's native advantage over the
extension.
**C. Overlay reader** — lightest, closest to the extension's behavior.

**Constraint:** every generated item retains a source anchor; the projection is
discarded on navigation or close; a Lens must **improve** accessibility over the
source page, never degrade it.

Compare in [70](70-native-lens-views.md).

---

## B13 — Settings and isolation density

**A. Single settings tree** with Profile as a scope selector.
**B. Per-Profile settings surface** — you enter a Profile's settings, not a
global tree.
**C. Inline-in-context** — permissions and storage managed where they are
encountered.

**Constraint:** every list states its Profile scope **in text**, not by icon
alone, and there is no cross-Profile aggregate view of cookies, sessions,
passwords, or storage.

Compare in [43](43-per-profile-isolation.md),
[41](41-profile-groups-and-resume.md), [05](05-extension-compatibility.md).

---

## B14 — Onboarding and import register

**A. Full-screen wizard** — thorough, and the most likely to be skipped.
**B. Inline non-blocking checklist** beside a working browser.
**C. Post-hoc offer** — start browsing immediately; import when the person
misses something.

**Constraint:** first paint is a working browser. Import defaults to the
least-sensitive set; sessions, cookies, passwords, and extensions are never
on by default and each needs its own confirmation. A failed item never aborts
the batch.

Compare in [00](00-first-run-and-import.md),
[42](42-profile-import-assistant.md), [01](01-default-browser-handoff.md).

---

## B15 — Theme, density, and Profile expression `configurable`

**A. Dark-primary** with a light counterpart — Dunton's established direction.
**B. Light-primary** — more conventional for a default browser.
**C. Profile-expressive theming** — each Profile carries its own accent or
surface treatment, so identity is felt continuously rather than checked
deliberately.

Option C is the most interesting and the most dangerous: it makes identity
ambient, which is the goal, but it edges toward colour-as-identity, which is
forbidden. If C wins, it must be **additive on top of** name and icon, and must
degrade to a fully legible neutral theme for anyone who cannot rely on hue.

Density should be a live Tweaks-panel axis (compact / comfortable) in every
round, not a separate exploration.

**Never:** Instrument Sans or Instrument Serif, in any variant.

---

## Cross-challenge dependencies

Design in this order; later challenges inherit earlier picks.

```text
B1 shell ──┬─→ B2 identity ──┬─→ B5 route rationale ──→ B6 conflict prompt
           │                 └─→ B10 lease visibility
           ├─→ B3 command ───→ B4 switcher
           └─→ B11 splits ───→ B12 lens register

B7 window glance ──→ B8 inline glance ──→ B9 promotion

B13 settings, B14 onboarding, B15 theme — resolvable in parallel, but B15
inherits whatever B2 decides about colour.
```
