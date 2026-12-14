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

> **Amended 2026-10-27 (founder): the frame is the person's choice.** Sidebar
> only, Vertical tabs, Tab strip, or One row; asked during onboarding and
> overridable per Profile and per space. Options B/C/D are back as choices.
> See [02](02-browser-chrome-anatomy.md). The 2026-08-20 resolution below now
> describes the Sidebar-only frame.
>
> **Resolved 2026-08-20 → Option A, and A only.** Dunton Browser is
> sidebar-only: no horizontal strip, no resting toolbar, no bookmarks bar in
> any configuration. Options B/C/D are retired. Chrome density is the
> configurable axis instead (Ghost / Spine / Hairline "Density Ladder",
> per-space default + per-window override). See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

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
│Pr│                │  │ ▭ ▭ ▭ ▭            │ │ ▭ ▭ ▭ ▭            │ │   Space · Profile  │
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
feel like an ordinary browser, and proof gate C measures exactly that. Each
rendered Window contains one named browsing space only: horizontal strips,
splits, and rails must never mix spaces. Comparing spaces means rendering two
identity-stable Windows, not a mixed strip.

---

## B2 — Browsing space and Profile identity indicator `safety-bound`

> **Resolved 2026-08-20 → Provenance Invariant + configurable placement.**
> The page origin joins the stack as its third fact (Profile ▸ Space ▸
> Origin). The invariant is fixed — *at least one always-visible surface
> carries all three together; the last surface standing inherits the whole
> stack* — while placement ships as a preference across the Density Ladder:
> sidebar masthead spine (default), ~24px Hairline strip, or the window-frame
> chip when the sidebar is hidden. The name-and-icon constraint below is
> unchanged. See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

The product's central safety promise made visual: you can always see which
named browsing space and backing Profile you are in, before anything
consequential happens. The label must not imply that the space itself isolates
storage or sessions.

**A. Paired chip.** One toolbar control showing `Space · Profile` as two
visually distinct segments. Compact, always present, one glance.

**B. Split placement.** The named space lives in the sidebar header; Profile
lives in the window corner near the ordinary browser account affordance.
Separates organization from identity spatially, matching the model.

**C. Window-frame treatment.** Profile is expressed by the window's own frame —
a titlebar band or border treatment — with the named space inside. Highly
legible across many open windows; risks reading as decoration.

**D. Persistent status rail.** A thin always-on rail carrying space, Profile,
route rationale, and any active lease together.

**Constraint (all options):** name **and** icon, never colour alone. Colour may
reinforce identity but must never be the only carrier — this is a hard rule from
[_design-context.md](_design-context.md) and it disqualifies any variant whose
Profiles are distinguishable only by hue. The indicator must survive the
narrowest supported width; it is the **last** element dropped, never the first.

Compare in [02](02-browser-chrome-anatomy.md), [10](10-project-switcher.md),
[11](11-browsing-spaces-and-profile-management.md).

---

## B3 — Command surface

> **Resolved 2026-08-20 → summoned palette that absorbs the omnibox (A+B
> merger).** In the Sidebar-only frame there is no resting text field (the
> other frames have an address bar; see B1): `⌘L` (current URL),
> `⌘K` (knowledge mode), and permanent type-to-navigate all summon one
> centered overlay. `⌘T` does too when the person chose the palette for New
> View; otherwise it opens a new tab with Project Home (founder, 2026-10-27:
> a first-run choice, see [03](03-new-tab-project-home.md)). The Find/Change/Ask constraint
> below is unchanged. See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

**A. Omnibox absorbs commands.** Type a URL, a search, or a Dunton verb in one
field. Fewest concepts; risks a crowded, ambiguous input.

**B. Separate palette.** A `⌘K` overlay distinct from the omnibox. Clean
separation of navigate-vs-command; adds a second thing to learn.

**C. Sidebar-anchored bar.** The command surface lives in the Project rail, so
commands read as Project operations rather than browser operations.

Quick-switch verbs to design against, from
[product/01](../../product/01-workspace-switcher.md): *Return to previous
Project*, *Show Projects needing attention*, *Open Scratch Project*, *Move
current resource to…*, *Bind this domain to…*, *Find the rollback decision*,
*Save this note*, *Correct this decision*, *Ask Dunton to compare these*.

**Constraint:** the Project Knowledge route must always state its Project and
scope, and visibly distinguish **Find** (local read), **Change** (typed
preview/review), and **Ask** (selected context → Grant → Thread/Run). It must
not look like a permanent ambient chat field, imply access to the active page
or another Project, or turn a textual request into a direct shared/external
write.

Compare in [02](02-browser-chrome-anatomy.md),
[07](07-knowledge-aware-command-box.md), and
[10](10-project-switcher.md).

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
`! decision required`, `✓ result ready`. These are exhaustive: show `blocked`
as a concise reason under `decision required`; show an unverifiable source as
`unverified since <time>` rather than as confident working, monitoring, or
result-ready work. A result-ready example must include Runtime-confirmed
termination plus a validated, addressable Change Set or Artifact receipt.

Compare in [10](10-project-switcher.md), [03](03-new-tab-project-home.md).

---

## B5 — Route rationale presentation

How a navigation explains where it landed and why — without making ordinary
browsing feel administratively heavy, which ADR-0012 names as its own risk.

**A. Transient annotation** under the omnibox; disappears on its own.
**B. Persistent route chip** in the toolbar, expandable to full rationale.
**C. Tab-level annotation** on the View itself, so the explanation travels with
the page.

**Constraint:** a deliberate click on a control labelled with the destination
space is silent; a resolver-selected destination the person did not choose is
explained. Design the silent case first; a variant that decorates every
navigation has failed regardless of how it looks.

Compare in [20](20-routeplan-resolution.md),
[23](23-cross-profile-announcement-and-undo.md).

---

## B6 — Conflict prompt ergonomics `safety-bound`

**A. Centered modal** — maximum weight for an identity decision.
**B. Omnibox-anchored sheet** — anchored to where the navigation came from.
**C. In-window card** — the decision rendered in the page area, Glance-like.

Every variant must show: origin, both candidate named spaces and their backing
Profiles, **whether each Profile already has a session for this origin**, the
rule that produced each candidate, and exactly what would be remembered. Four
actions, always:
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

**Note (glance-marker round):** eight candidate rail markers for signalling a
live Glance were tried at real geometry; none won. Whichever geometry above
ships, its marker must independently say **open**, **not filed here**, and
**disappears without asking**, and must survive greyscale.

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

**A. Drag to the tab strip / rail** — spatial and discoverable within the same
space.
**B. Explicit Promote control** — unmissable, least elegant.
**C. Keyboard-only** — fastest for repeat users, invisible to new ones.

**Constraint (all):** when the host cannot move the live page, the state-loss
warning is a real decision point naming what would be lost — typed input, login
flow, media, redirect chain — **before** it is lost. Never a toast afterwards.
A promotion or drag to another space is always a fresh open in another Window,
never a live move.

**Note (glance-marker round):** the same eight-candidate rail-marker survey
applies here — no winner picked. Whichever promotion affordance (A–C) ships,
the marker that precedes it must say **open**, **not filed here**, and
**disappears without asking**, and must survive greyscale.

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

**Constraint:** a split is one Window and therefore one named space. Comparing
two Profiles or spaces opens two Windows, each labelled with its space and
backing Profile. Below the minimum usable pane width, degrade to a single View
with a visible, reversible control.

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

## B16 — Conversation tab identity

> **Resolved 2026-08-20 → object/view split.** The Thread is a Project object
> living in the sidebar's Kept zone; opening it spawns a disposable Now tab
> that merely views it, so closing a tab can never lose a Thread. Rendering:
> thread glyph + the user's title, provider as a monochrome trailing badge,
> continuation state as a leading dot (● live / ◐ awaiting / ○ idle). The
> constraint below is unchanged. See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

An LLM Thread must be distinguishable in the tab strip and Project rail without
making provider branding, activity decoration, or an apparent login state more
prominent than the work itself.

**A. Compact provider glyph + contextual label.** A small provider/continuation
glyph appears beside the ordinary Thread title; Project membership appears on
focus or in the rail.

**B. Two-level tab label.** The ordinary title remains primary, with a compact
secondary Project/provider line in the active tab and rail.

**C. Context chip on selection.** The strip stays almost identical to ordinary
browser tabs; the active Thread exposes a labeled Project/provider chip in the
nearby chrome and rail.

**Constraint:** a provider glyph, color, or activity pulse may reinforce the
state but never be its only meaning. Provider Project Binding, Profile identity,
and Thread availability are three separate facts. Reference-only and
unavailable Threads must be recoverable without looking like a deleted tab.

Compare in [02](02-browser-chrome-anatomy.md),
[06](06-llm-conversation-tabs.md), and [19](19-provider-project-binding.md).

---

## B17 — Central workbench presence

The native Project workbench must feel central enough for re-entry, bounded
context selection, review, and recovery without making ordinary browsing feel
like a permanent chat application or obscuring the tab strip, omnibox, Project,
or Profile facts.

**A. Rail to central canvas.** A quiet Project rail opens a bounded central
workbench over or alongside the current View, with an obvious return to the
page.

**B. Persistent companion sidecar.** A resizable pane stays beside the View
and collapses to a compact Project header when no Project action is underway.

**C. Focus mode.** The rail opens a dedicated Project-focused View that keeps
browser chrome and a reversible return route visible.

**D. Command-first entry.** The workbench is entered through the command
surface and appears only for a focused Project action or review.

**Constraint:** opening the workbench performs no model request, page capture,
navigation, named-space change, Profile change, or browser action. Project,
space, Profile, Browser Context, RoutePlan, and lease remain separate facts in
every option. The
scoped composer appears only after its Run/consent gate and never grants
ambient browser or provider access.

Compare in [02](02-browser-chrome-anatomy.md) and
[17](17-project-workbench-copilot.md); use
[_project-workbench-layout-variants.md](_project-workbench-layout-variants.md)
for the non-canonical geometry comparison.

---

## B18 — Knowledge intake and review

Project Knowledge must make keeping a useful source, note, answer, or finding
nearly effortless while keeping the distinction among a captured source, a
proposal, and accepted Project knowledge unmistakable.

**A. Inline keep menu.** A contextual action beside a source, answer passage,
search result, or Run finding exposes the exact durable result before save.

**B. Library-first rail.** A quiet Project Knowledge rail makes Sources,
Remembered entries, Outputs, and Review consistently visible beside the work.

**C. Review inbox.** Direct saves stay compact; proposals and automation
results collect in a dedicated, count-bearing review surface.

**D. Command-first intake.** The command surface accepts **Find**, **Keep**,
**Note**, **Remember**, or **Change** intent. It shows the exact
Project/result, target/base revision, and direct-save versus Review path before
it commits; a conversational **Ask** explicitly hands off to a Thread/Run.

**Constraint:** automatic indexing, deduplication, source links, and freshness
candidates may be quiet. No option may silently read a page, Thread, history,
or account; accept a model-generated Memory; send Project Knowledge to a
provider; or make a Profile/automation policy change. A result's source,
status, target/effect, and review path must be legible without color alone.

Compare in [06](06-llm-conversation-tabs.md),
[07](07-knowledge-aware-command-box.md), [16](16-project-knowledge.md), and
[17](17-project-workbench-copilot.md).

---

## B19 — Knowledge scope and release

Later Organization and Team knowledge must be useful inside a Project without
reading like an invisible inherited memory hierarchy or an enterprise admin
console. A person needs to see what is Project-owned, what is available from
Team/Organization sources, and what will be published when learning is shared.

**A. Scope chips.** A compact Library switcher moves among **This Project**,
**Team Y**, **Organization X**, and **All available**, keeping source owner and
version on every mixed result.

**B. Source-owner rail.** A quiet ownership rail remains visible beside search
and browsing; shared-domain availability is a stable orientation cue rather
than a query-time menu.

**C. Publication-first review.** The library stays compact, while a Project
release opens a dedicated review that compares source Project records against
the proposed Team publication version and audience.

**D. Command-first.** A command begins **Find in Team**, **Pin this version**,
or **Share learning with Team**, then reveals the exact domain/version/result
before any write or publication review.

**Constraint:** Organization/Team availability is neither Profile identity nor
Run authority. No option may import a whole domain, infer membership from a
Profile, turn a result into model context, overwrite Project Memory/Decisions,
or auto-publish a semantic finding. Owner, source, version, classification,
and the difference between *available*, *pinned*, *selected for Run*, and
*published* must be legible without colour alone.

Compare in [16](16-project-knowledge.md),
[17](17-project-workbench-copilot.md), and
[18](18-scoped-knowledge-domains.md).

---

## B20 — Export and destination-sync clarity

People need to take work elsewhere without mistaking a Notion page, folder, or
provider object for the canonical Project. The UI must make scope, destination,
fidelity, approval, and recovery legible before any external write.

**A. Scope-first.** Start with **Full Project**, **Project Knowledge**,
**Selected items**, or **Artifact**, then reveal destinations that can receive
that scope and an exact/transformed/reference-only/redacted/omitted plan.

**B. Destination-first.** Start with **Export package**, **Notion**, or another
adapter, then make its declared capability and loss/fallback shape the next
choice before the person selects material.

**C. Diff-first.** Show the frozen source revision, target, and creates/updates/
redactions/omissions immediately; scope and destination controls remain
available in a compact plan header.

**Constraint:** A destination is neither a Profile/account switch nor a hidden
background writer. No option may connect an account, export a linked
Organization/Team library, treat a generic document provider as bidirectional
sync, silently resolve drift, hide a redaction/omission, or let remote deletion
delete Project work. The difference between **export once**, **mirror**,
**import**, and **sync peer** must be readable without colour alone.

Compare in [25](25-project-export-and-sync-destinations.md),
[16](16-project-knowledge.md), [17](17-project-workbench-copilot.md), and
[18](18-scoped-knowledge-domains.md).

---

## B21 — Open Vault and reconciliation clarity

Opening an Obsidian-like local Project Vault should feel as familiar as opening
a folder in an editor, while remaining explicit that the editor is working in a
bounded local view and Dunton is still reconciling changes into the canonical
Project. The critical design distinction is between *local external edit* and
the separate **Export**, **Mirror**, **Import**, and **sync peer** flows.

**A. Local-editor handoff.** A quiet Project action opens/reveals the Vault;
the return state carries a compact local-only label, base revision, and changed
count. Reconciliation expands only when the person returns or a change is
detected.

**B. Vault status card.** Project Home, Knowledge, and the workbench show a
stable compact card for clean/open, external changes, and needs-review states.
The card uses a one-step action to open the focused reconciliation view.

**C. Reconciliation-first review.** The Vault route opens a clear three-way
base/current/external preview with file-level dispositions, then offers a
separate quiet editor/reveal action. It optimizes for a person who frequently
edits Project documents outside Dunton.

**Constraint:** no option may imply that a local editor becomes a Project
owner, Profile, Connection, model tool, export, remote destination, import, or
sync peer. Detection/hashing/diff construction may follow an explicit opening
inside the named Vault; accepted semantic change, protected-record change,
archive/delete, conflict resolution, policy change, and egress remain reviewed.
Every state must name the Project, base revision, local-only scope, and exact
next action without colour alone.

Compare in [03](03-new-tab-project-home.md),
[07](07-knowledge-aware-command-box.md), [16](16-project-knowledge.md),
[17](17-project-workbench-copilot.md),
[25](25-project-export-and-sync-destinations.md), and
[26](26-open-project-vault.md).

---

## B22 — Project Home access

Home is one page; the boards argued **how you get to it**, not what appears
once you do.

**A. The name is the door.** The Project name in the header/rail opens Home
directly; a separate chevron still opens the switcher. Risks two targets 4px
apart meaning different things.

**B. Pinned, first, permanent.** Project Home and Knowledge render as the
Project's own authored rows, above Pinned, in one fixed position — never
closable, never counted among the person's pins.

**C. It has an address.** Home is reachable at a stable location, surfaces
first in the omnibox before any site result, and answers a dedicated shortcut.
The only door that also answers "what was I looking at" after a restart.

**D. A new View lands here.** An empty new tab opens to Home instead of a
blank page, offering **Restore working set** and **Search kept**.

**E. The empty space fills itself.** When every View in a space closes, the
space renders Home rather than a blank page — not really a door so much as a
floor: a Project space is never shown nothing.

**Recommendation (boards):** ship **B + C + E** together — the pinned row
teaches Home exists, the address makes it a real, restorable destination, and
the empty-space case is the floor everyone eventually hits. **A** is a cheap
discovery bonus only if its two targets can be told apart; **D** should be a
preference, not the default — a new View is usually about a URL, not the
Project.

**Constraint:** every door lands on the identical Home contract in
[03](03-new-tab-project-home.md) — selecting is never activating, regardless
of which door was used.

Compare in [03](03-new-tab-project-home.md).

---

## B23 — Project Home reading order

The same six Home facts — objective, resume point, next step, last receipt,
working-set size, and review count — argued as three different priority
orders.

**A. Objective brief.** One column, one order: objective, then resume, then
next step, then last receipt — read like a memo. No scanning; the objective is
the largest thing on the page because it outranks everything under it.

**B. Card board.** All facts as equal-weight cards in a grid. Scans fastest
and extends cleanly as the Project grows, but equal-weight cards claim equal
priority when only Review is ever actually urgent.

**C. Traverse log.** A chronological history of what happened in the
Project — compared, appended, read, next — with the objective pinned above it
as a fixed datum. Answers "what did I already do"; weakest when returning
after a short absence and wanting only the next step.

**Recommendation (boards):** **objective brief** as the default, with the
traverse log one click below it — the common case is returning to remembered
work, and the brief answers that in one pass. The card board wins only once
Home has to carry Runs, leases, and team review, at which point the objective
should stop being the page's headline. This axis orders the *page*; where B17
renders the workbench in an overlay or popover, it keeps the brief regardless —
at that size a card board is only a smaller brief.

**Constraint:** the order never invents an objective, never runs anything
(opening Home reads no page and calls no model), and Home remains a real page
with an address and a back button — never chrome that can trap a Window the
way a modal can.

Compare in [03](03-new-tab-project-home.md).

---

## B24 — Project nav as chrome

Home and Knowledge are not Views a person opened — they are the two surfaces
every Project has. An earlier labelled-section treatment made them look like a
third list of collected tabs.

**A. Segmented pair.** One control, two halves, in the rail, with the filled
half showing position. Reads as a switch, not a list; always costs one row;
narrow rails squeeze both labels.

**B. Two chips.** Loose, unenclosed Home/Knowledge chips. Lightest weight and
wraps at any rail width, but free-floating chips read as filters and nothing
says the two belong together.

**C. Glyph duo in the header.** Two icon-only controls beside the Project
name. Costs no rail height and sits with Project identity, but the affordance
must be learned and Knowledge has no obvious icon.

**D. Labelled list.** What the rail had before — a "Project" section heading
with a count, listing Home and Knowledge as rows. The only option that names
the rows in words, and the only one that reads as the working set: a heading
and a count invite exactly the "tabs I collected" misreading this axis exists
to correct.

**Settled (boards): the segmented pair (A) ships**, with the glyph duo (C) as
the accepted fallback at compact density where a full row is too expensive.
This is not an open design question — treat both Home and Knowledge as chrome:
no heading, no count, nothing to close, and a fixed position that does not
move as the working set grows.

Compare in [02](02-browser-chrome-anatomy.md), [03](03-new-tab-project-home.md),
[16](16-project-knowledge.md).

---

## B25 — Knowledge presence

The Claude Design boards used the label **"B18"** for this axis. Repo B18 is a
different, already-recorded question — **Knowledge intake and review** — so
this axis takes the next free number instead of colliding with it.

How a person notices that a page, passage, or finding is already Project
Knowledge, asked at the moment they are looking at it rather than only inside
the Library.

**A. Omnibox origin tick.** A small mark beside the address when the current
page is already kept.

**B. Margin anchors.** Anchors in the page's own margin, at the passage level,
where a specific selection was kept.

**C. Arrival whisper.** A brief, dismiss-on-its-own notice on navigating to a
page that is already kept — present once, then gone.

**D. Tab-rail ticks.** A tick on the tab itself, in the strip or Project rail,
for a kept page.

**Constraint:** these four are composable, not exclusive — a page can carry
several at once. The boards catalogued six answers in total, and only **one**
of the six presents as an actual tab; this axis must stay distinct from B16
conversation tab identity, which is about a Thread's tab, not a kept page's
presence cue. Every answer opens the identical **page record**: kept date,
citing claims, in-review status, and changed-since-kept — never a different
summary depending on which presence cue was clicked.

Compare in [16](16-project-knowledge.md).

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

B16 conversation identity inherits B1 shell geometry and B2's greyscale
identity constraint, but remains a page-local tab/rail treatment.

B17 central workbench presence inherits B1 shell geometry, B2 identity, and
B3 command surface. It must be checked against B10 so an active lease remains
legible outside the focused workbench.

B18 Knowledge intake and review inherits B1 shell geometry and B3 command
surface. It must remain distinct from B16 Thread identity until a model-backed
Ask explicitly creates/resumes a Thread, and be checked with B17 so a central
workbench does not become a permanent knowledge dashboard.

B19 Knowledge scope and release inherits B18's source/proposal/accepted
distinction and B17's ordinary-browsing restraint. It must show a shared-domain
reference and a publication review as different states, never as a global
context toggle.

B20 Export and destination-sync clarity inherits B18/B19's ownership and
publication distinctions plus B10's approval visibility. It must retain the
portable Project as the safe exit even when an external destination is partial.

B21 Open Vault and reconciliation clarity inherits B18's direct-change/review
distinction and B20's transfer vocabulary. It must make a device-local external
edit plus reconciliation preview visibly different from a destination plan,
foreign import, and DPPS-aware peer conflict.

B22 Project Home access and B23 Project Home reading order are page-local axes
scoped to page 03; both are Tweaks-panel axes but neither carries B15's
greyscale/colour constraint.

B24 Project nav as chrome is resolved, not an open axis — it inherits B1 shell
geometry and is checked against B17 so the segmented pair never collides with
the workbench's own entry point.

B25 Knowledge presence (boards' "B18") inherits B18 Knowledge intake and
review's source/status legibility and must stay distinct from B16 Thread
identity; check it against B7/B9 so a Glance-sourced kept page's presence cue
does not compete with the Glance marker for the same visual register.
```
