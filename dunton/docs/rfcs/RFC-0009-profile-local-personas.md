---
title: Profile-local Personas
type: rfc
surface: browser
status: accepted-through-amendments
date: 2026-08-20
review: accepted 2026-08-20 — concept/naming/UX review applied; disposition through amendments
series: RFC-0009
---

# RFC-0009: Profile-local Personas

> **Amendment 2026-10-28 (founder): the UI name is "Sign-in", and creation splits the two jobs.** "Persona"
> stays the internal and glossary term; people see **Sign-in** (Settings list: **Sign-ins**, under the
> Profile; menu: "Open as Client A"). Creating asks one question: *Keep work and personal separate* makes a
> **Profile**; *Use another account on a website* makes a **Sign-in**. The Sign-in creating screen says once
> that passwords, history and bookmarks stay shared with the Profile. The feature's boundary is unchanged
> (sign-ins only). Evidence: blind naming and cold-read rounds in
> `.work/browser-redesign/one/review/naming/RESULT.md`. If real people keep confusing Sign-ins with
> Profiles, this RFC's own fallback applies (drop it for fast Profiles).

## Disposition

**Accepted through the 2026-08-20 amendments** to
[Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md#profile-local-personas-several-accounts-in-one-space)
(new § Profile-local Personas) and
[ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
(Amendment 2026-08-20: Profile-local Personas), with matching state
additions to the
[browser state contract](../sitemap/browser/state-contract.md),
[Browsing spaces and Profile management](../sitemap/browser/11-browsing-spaces-and-profile-management.md),
[Per-Profile isolation](../sitemap/browser/43-per-profile-isolation.md),
[RoutePlan resolution](../sitemap/browser/20-routeplan-resolution.md), and
[External link handoff](../sitemap/browser/22-external-link-handoff.md)
sitemap pages, [glossary](../GLOSSARY.md) entries, a non-queue note in the
[features index](../features/README.md), and a gated row in
[STATUS](../STATUS.md). This RFC is retained as review history; the product
contract and ADR control if they differ. The accepted contract change is a
subordinate per-tab session selector (`personaId`) inside one
Profile-backed named space; no new core primitive exists and the Dunton for
Chrome permission posture is unchanged. The feature is chartered as future
browser work in
[features/profile-local-personas](../features/profile-local-personas/README.md)
— outside the delivery queue, with § Delivery gates as its first work; no
implementation is scheduled until those proofs pass.

This proposal preserves the accepted four-object model:

- **Profile** remains the long-lived identity, storage, and security boundary.
- **Project** remains the durable, portable work boundary.
- **View** remains the spatial/device boundary.
- **Run** remains the bounded execution boundary.

A **Persona** is a browser-local, Profile-owned sub-identity for web session
state. It is not a fifth core object, a Profile, a browsing space, a Project,
a Run context, or a promise of anonymity.

### Naming

An earlier draft of this RFC called the concept **Account Containers**. The
rename is deliberate, for three reasons:

1. The Dunton glossary already uses "container" generically: a Browser
   Context is described as a "concrete, host-local browsing container," and
   DPPS prose refers to a "Profile storage container." A third, capitalized
   meaning of the same word inside one document set invites drift.
2. "Container" names the mechanism — an isolated session store — while
   "Persona" names the job: being a different signed-in account on the same
   site. The mechanism name also suggests a peer isolation boundary and
   invites Profile-grade expectations the capability matrix disclaims.
3. A Persona is a subordinate *session selector* within a Browser Context,
   not a peer boundary; it deserves a lightweight, human name in the style of
   Dunton's other objects.

Research sections below retain "Container" when describing Firefox and Zen
features, which own that name.

## Executive proposal

Dunton Browser should support several simultaneous website accounts inside one
Profile and one named browsing space. Personas provide separate site session
stores while retaining the Profile's shared browser environment: extensions,
bookmarks, history, password manager, settings, policy, and Project
association.

The ownership rule is:

> **Profiles own Personas; spaces consume them; tabs carry them.**

In concrete terms:

1. Every persistent Persona belongs to exactly one Profile.
2. Every named space backed by that Profile can use the same Persona.
3. A space may pin, recommend, hide, or choose a default Persona, but never
   owns or copies one.
4. Every web tab has the Window's immutable `contextId` and an additional
   `personaId | null` session selector.
5. Tabs in one Window and split may use different Personas only when those
   Personas belong to the Window's backing Profile.
6. Moving a tab among same-Profile spaces is a fresh open under the existing
   cross-space invariant, but the new open may preserve the selected
   `personaId` because that identity exists throughout the Profile.
7. Crossing Profiles never transfers a Persona session. Dunton may copy a
   definition template after an explicit action, but never cookies, tokens,
   storage, credentials, or active login state.

The primary product outcome is a comparison workflow that can run side by
side:

```text
Work Profile
├── Personas: Admin · Customer A · Customer B · Viewer
│
└── Demo Lab space
    ├── left pane:  Admin       → app.example.com/dashboard
    ├── right pane: Customer A  → app.example.com/dashboard
    └── quick switch: Viewer    → app.example.com/dashboard
```

The person can change something as Admin and immediately observe the result as
Customer A or Viewer without logging out, changing Profiles, or leaving the
space.

## Why this is worth doing

Profiles solve broad separation. They are intentionally rare, long-lived, and
heavy: authentication, cookies, history, extensions, bookmarks, settings,
policy, and other browser data are scoped together. That is correct for Work
versus Personal, separate people, protected work, or incompatible extension
sets. It is inefficient when the actual job is "show me this service as three
different users."

Spaces solve organization. Dunton has already accepted that a named browsing
space is one persistent Profile-backed Browser Context and that same-Profile
spaces share browser identity. Making a new space for every SaaS account would
therefore either fail to isolate the accounts or quietly turn spaces into a
misleading identity boundary.

Personas fill the missing middle:

| Need | Correct primitive |
| --- | --- |
| Different extensions, history, policy, password store, or human identity | Profile |
| Different work/project organization with the same browser identity | Named browsing space |
| Different signed-in website accounts with the same browser setup | Persona |
| Temporary clean session that disappears when closed | Guest/Private under [RFC-0007](RFC-0007-project-scoped-ephemeral-browsing.md) |
| Bounded agent browser execution | Disposable or restricted Run context |

This middle layer enables jobs that are awkward in conventional browsers:

- administer a tenant while viewing the customer experience;
- compare owner, editor, viewer, suspended, and anonymous states;
- demonstrate real-time chat, presence, approval, and notification flows;
- operate several customer organizations in the same SaaS product;
- reproduce a support issue without leaving an internal operator account;
- test buyer, seller, moderator, and support roles together;
- compare several brand or publishing accounts;
- inspect paid/free, new/existing, configured/unconfigured account states; and
- validate cross-account propagation during a sales demo or QA session.

## Research synthesis

### Direct Zen inspection

On 2026-08-20, direct inspection of the installed Zen Browser showed the
following current interaction model:

- the tab context menu exposes **Open in New Container Tab**;
- the built-in set includes Personal, Work, Banking, and Shopping;
- Container settings allow name, color, and icon customization;
- settings can ask for a Container on every new tab;
- Container management lives inside the active Firefox/Zen Profile; and
- a Workspace can be associated with a default Container.

Zen's own documentation describes Container Tabs as separate cookie sessions
inside one browser Profile, lists right-click entry points for tabs and links,
and explicitly says history and extensions are not separated. It also lets a
Workspace choose a default Container and optionally redirects a Container tab
to the Workspace where that Container is the default. See
[Zen Workspaces and Container Tabs](https://docs.zen-browser.app/user-manual/workspaces).

The useful lesson is the low-friction per-tab identity and visible color/icon.
The part Dunton should not inherit unchanged is Workspace ownership or forced
Workspace redirection. Dunton's named spaces already have stronger Project,
routing, Window, and Profile semantics. A Persona must remain usable from
every same-Profile space, and an explicit Persona choice must never silently
move the person into another Project space.

A second lesson is the default set itself. Personal, Work, Banking, and
Shopping are *activity* containers, shipped when Firefox profiles were too
heavy for casual separation and when tracking limitation was the pitch. In
Dunton those jobs map to other primitives; see
[Default set and migration posture](#default-set-and-migration-posture).

### Firefox contextual identities

Firefox calls the underlying feature **contextual identities**. Each identity
has a name, color, icon, and unique `cookieStoreId`; a tab is created with that
store and the store is not shared with other identities. Mozilla documents the
feature specifically as a way to use personal and work accounts side by side.
See the official
[contextualIdentities API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/contextualIdentities)
and
[contextual identity guide](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Work_with_contextual_identities).

Mozilla's APIs propagate `cookieStoreId` through tabs, windows, downloads,
requests, proxy callbacks, and selected storage-clearing operations. That is an
important systems lesson: session identity is not merely a cookie lookup at
page load. It must accompany new tabs, pop-ups, downloads, redirects, service
workers, requests, and lifecycle operations consistently.

The Mozilla Multi-Account Containers project adds site assignments and
management conveniences over the browser primitive. Its official repository
summarizes the value as separate cookies and simultaneous identities, while
its developer documentation stores site-to-container assignments separately
from Container definitions. See
[mozilla/multi-account-containers](https://github.com/mozilla/multi-account-containers)
and its
[developer documentation](https://github.com/mozilla/multi-account-containers/wiki/Developer-Documentation).

### Arc Profiles and Spaces

Arc provides a useful control case. Arc Profiles scope logins, cookies,
history, extensions, favorites, and settings, and one Profile may serve
multiple Spaces. Spaces organize tabs and visual context. See Arc's official
[Profiles](https://resources.arc.net/hc/en-us/articles/19227964556183-Profiles-Separate-Work-Personal-Browsing)
and
[Spaces](https://resources.arc.net/hc/en-us/articles/19228064149143-Spaces-Distinct-Browsing-Areas)
documentation.

That architecture aligns with Dunton's accepted "Profiles isolate; spaces
organize" rule but leaves the multi-account-in-one-Profile job unresolved.
Personas extend the model without weakening it.

### Chromium feasibility

Dunton Browser is Chromium-based, while Firefox contextual identities are not
a cross-browser WebExtensions capability. Chromium's public model treats a
Profile as a `BrowserContext`; its internal `StoragePartition` abstraction
defines the persistent state a renderer can access, including cookies and
local storage. See Chromium's
[profile guidance](https://new.chromium.org/developers/creating-and-using-profiles/)
and
[`StoragePartition` interface](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/content/public/browser/storage_partition.h).

This suggests a possible host implementation seam, not a proven solution.
Correct Persona behavior may require a Dunton-owned Chromium integration
rather than an extension or ordinary embedder setting. The public product
contract in this RFC must therefore be proven against the chosen host before
implementation is scheduled.

## Product model

### Ownership hierarchy

```text
Browser installation
└── Profile
    ├── Profile-wide browser data
    │   ├── history
    │   ├── bookmarks / Profile Library
    │   ├── extensions and extension data
    │   ├── password manager / passkeys / autofill
    │   ├── settings, policy, certificates, downloads
    │   └── default site-session store (Default session)
    │
    ├── Persona registry
    │   ├── Admin        → isolated site-session store
    │   ├── Customer A   → isolated site-session store
    │   └── Viewer       → isolated site-session store
    │
    └── Named browsing spaces
        ├── Development  → may use any Profile Persona
        ├── Demo Lab     → may use any Profile Persona
        └── Support      → may use any Profile Persona
```

The Persona registry and its storage are Profile-local browser state. They
are never DPPS, Project metadata, Runtime input, model context, export
content, or a cloud provider binding.

### Definitions

**Persona**

A persistent, Profile-owned site-session identity with a browser-local ID,
human name, icon, color, and isolated web-session store. A Persona is who the
Profile is currently signed in as on websites — nothing more.

**Default session**

The Profile's ordinary site-session store, represented by `personaId: null` —
never by a synthetic user-created Persona. Pickers and badges present it as
**Default — {Profile name}** (for example, `Default — Work Profile`), so the
default reads as the Profile itself rather than as the absence of something.
Existing Profile browsing remains understandable and compatible.

**Persona presentation preference**

A space-local reference that pins, hides, orders, or chooses a default among
the backing Profile's Personas. It changes presentation and new-tab defaults
only; it neither owns nor copies the Persona.

**Cast**

A Profile-owned, ordered group of Personas, such as Admin + Editor + Viewer.
A Cast is a launcher: given a URL at launch time — the current page, a
bookmark, or a typed address — it opens fresh views in each member Persona,
typically as a comparison layout. A Cast stores no cookies, URLs, credentials,
or Project content. (An earlier draft defined a "Container set" and a "role
matrix" as separate concepts; they were one object with and without a bound
URL, and this revision merges them.)

### Persona identity and browser context

The named space remains the Browser Context exposed by the existing Dunton
contract. A Persona is a subordinate session selector, not a replacement
`contextId`:

```ts
interface PersonaSummary {
  /** Opaque Browser-Core-local identifier. */
  id: string;
  /** Immutable owner. */
  profileId: string;
  name: string;
  icon: string;
  color: string;
  /**
   * Deliberately the literal `true` in v1. Introducing a non-persistent
   * Persona later is a breaking contract change and must be reviewed as
   * one, not slipped in as a widened type.
   */
  persistent: true;
}

interface BrowserTabSummary {
  id: string;
  windowId: string;
  /** Must equal the immutable parent Window contextId. */
  contextId: string;
  /** null means the Profile's Default session. */
  personaId: string | null;
  kind: BrowserViewKind;
  resourceId: string | null;
  url: string;
  title: string;
}
```

The following invariant is mandatory:

```ts
function personaIsEligibleForTab(
  tab: BrowserTabSummary,
  window: BrowserWindowSummary,
  context: BrowserContextSummary,
  persona: PersonaSummary | null,
): boolean {
  return (
    tab.contextId === window.contextId &&
    context.id === window.contextId &&
    context.kind === "profile-backed" &&
    context.persistent === true &&
    (persona === null || persona.profileId === context.profileId)
  );
}
```

This keeps every Window bound to one named space while allowing several
web-session identities from the same Profile inside that Window. A split is
still within one Profile, Project association, space, and Browser Context; its
panes may differ only at the Persona layer.

### Capability matrix

Product copy must say exactly what Personas isolate. "Tracking separation" is
too broad unless the host proves the relevant storage and request behavior.

| Capability | Across Personas in one Profile | Required v1 posture |
| --- | --- | --- |
| HTTP cookies | Isolated | Must isolate |
| DOM local/session storage | Isolated | Must isolate |
| IndexedDB and origin private file systems | Isolated | Must isolate |
| Cache Storage and service workers | Isolated | Must isolate or block shipment |
| Shared workers, broadcast channels, Web Locks | Persona-aware | Must not cross Persona boundaries |
| Authentication redirects and pop-ups | Inherit initiating Persona | Must prove |
| HTTP authentication and connection-level auth caches | Host-dependent risk | Must prove and document |
| Per-site permissions | Open design question | Prefer Persona-scoped where host supports it; otherwise disclose Profile scope |
| Browser history and suggestions | Shared by Profile | Explicitly shared |
| Bookmarks and Profile Library | Shared by Profile | Explicitly shared |
| Passwords, passkeys, and autofill | Shared by Profile | Explicit use may sign into any Persona |
| Extensions and extension data | Shared by Profile | Explicitly shared; extension sees only what its granted APIs permit |
| Downloads and download history | Shared by Profile | Persona shown at initiation where useful; files are ordinary Profile/OS effects |
| Certificates, policy, settings, DNS, IP address | Shared | Never claim network anonymity |
| Browser fingerprint | Substantially shared | Never claim anti-fingerprinting |

The minimum honest promise is therefore:

> Keep website sessions and origin-bound site storage separate inside one
> Profile. History, extensions, browser identity, device, and network remain
> shared.

If the Chromium host can isolate cookies but not the other origin-bound state
required above, Dunton may prototype internally but must not ship the feature
as Personas.

### Tracking posture and claim staging

Session isolation delivers, as a side effect, a reduction in same-browser
tracking correlation that relies on shared site state. This RFC nevertheless
withholds any tracking-protection claim at v1. That restraint is a staged
position with an explicit upgrade path, not a permanent refusal:

1. **Why the claim is withheld.** An honest "limits cross-site tracking"
   promise requires fingerprinting resistance and network-identity
   separation, neither of which this RFC builds. Against a motivated
   tracker, cookie isolation without those is approximately no protection;
   a partial privacy promise invites reliance it cannot support, which is a
   harm vector rather than a feature.
2. **The platform has absorbed the honest bulk of it.** Engine-level
   partitioning — Chromium storage partitioning and CHIPS, Firefox Total
   Cookie Protection, Safari ITP — already delivers most of what
   activity-shaped containers promised in 2016, and Dunton inherits it for
   free. The durable, unabsorbed gap is multiple simultaneous first-party
   sessions on one origin, which no platform roadmap addresses. This RFC
   spends its engineering there.
3. **Claim staging.** The product claim escalates only behind published
   proof:
   - **v1:** "separate website sessions" — nothing more.
   - **After Gate 2** publishes the shared/isolated conformance matrix, copy
     may add "reduces some tracking that relies on shared site data." The
     claim follows the proof; it never precedes it.
   - **Phase 4+ research** may evaluate per-Persona proxy support (Firefox
     containers demonstrate feasibility) only with a dedicated abuse-model
     review, and never combined with fingerprint spoofing. The paying market
     for per-identity IP plus fingerprint evasion is service-policy
     violation, which the Non-goals section excludes.
4. **Posture falsifier.** If engine-level partitioning regresses or the
   platform re-opens major cross-site tracking vectors, the calculus behind
   this section changes and it must be revisited by amendment.

## Primary experiences

### Create a Persona once, use it throughout the Profile

Persona creation lives in Profile management and inline at the moment of
need: every "…as" picker (see below) ends with **New Persona…**, which asks
only for name, icon, and color and then completes the original action
immediately in the new Persona. One step creates and opens; configuration
never requires a settings detour. The result is immediately available to
every named space backed by that Profile.

Creating a Persona does not:

- create or associate a Project;
- create a space or Window;
- copy another Persona's session;
- copy credentials or sign the person in;
- create a site routing rule; or
- grant a Steward, Worker, extension, or integration access.

### Default set and migration posture

Dunton ships **no pre-created Personas**. The registry starts empty, and the
Default session is the normal path. Default sets are the strongest
mental-model teacher a feature has, and Firefox's Personal / Work / Banking /
Shopping set taught a decade of users that containers are about life areas —
the exact misconceptions Gate 4 screens for. In Dunton those jobs already
have primitives:

| Firefox/Zen default | Dunton primitive |
| --- | --- |
| Personal | A Profile (or simply the Default session) |
| Work | A Profile, with named spaces for organization inside it |
| Banking | Default session plus the sensitive-origin confirmation; a Persona only for multiple bank logins |
| Shopping | Usually nothing; a Persona only for multiple accounts on one shop |

Consequences:

- Creation templates suggest **job-shaped names** — Admin / Editor / Viewer,
  Client A / Client B — and deliberately offer no activity-shaped templates
  such as Banking or Shopping.
- The Persona settings surface includes a short explainer for Firefox/Zen
  switchers: "Coming from Firefox Containers? Personal and Work are Profiles
  in Dunton; Personas are for multiple accounts on one site."
- Zen's "select a container for each new tab" behavior maps to the existing
  space-level **ask every time** preference; it needs no separate mechanism.

### Open, duplicate, and compare

Persona actions share one grammar: **as**, the language of acting under an
identity. Every ordinary web surface exposes the same small set:

- **New tab as…**
- **Open link as…**
- **Duplicate as…** — the menu item states the consequence, for example
  "Duplicate as Admin — reloads the page"
- **Reopen as…**
- **Compare as…**

`Duplicate as` means a fresh navigation to the same safe URL under a
different session store. It never transfers renderer state, POST bodies, form
values, scroll state, media state, in-memory application state, or
credentials. Unsafe or non-replayable URLs must refuse or fall back to a
normal blank tab.

`Compare as…` opens one URL in two or more selected Personas and arranges the
results in a split or small comparison layout. The layout remains one View
composition inside one named space. Each pane carries a persistent text/icon
Persona badge; color alone is insufficient. A running comparison supports
**Add a role…** (opens one more Persona pane on the same URL) and **Swap
panes**; both are pure View-composition operations with no session
semantics.

### Casts

A Cast is a saved launcher recipe, not stored web state:

```text
SaaS demo
  Admin      → launch URL
  Editor     → launch URL
  Viewer     → launch URL
```

The launch URL is supplied at invocation — current page, bookmark, or typed
address. Useful first-party templates may suggest role names, but Dunton does
not infer roles from cookies, inspect account names, or claim that a named
Persona has the permissions implied by its label. "Admin" is the person's
label, not a verified authorization fact.

Later experiments may offer synchronized navigation or scrolling. They must be
opt-in, visible, and limited to safe GET navigation or presentation state.
Clicks, writes, form submission, clipboard use, payments, permissions, and
other consequential actions are never mirrored automatically.

### Persona visibility

Persona identity must be legible at the point of action:

- every Persona tab and split pane shows icon plus name on hover/focus;
- **focus follows identity**: when focus enters a pane, that pane's border
  weight increases and the address bar shows the focused pane's Persona
  chip, while unfocused panes' badges dim slightly — the active identity is
  readable in peripheral vision at the point of typing, not only on
  inspection;
- hovering any Persona badge answers "why this Persona?" from the resolved
  `BrowserSessionSelection.source`: "You chose it," "Inherited from the
  opening tab," "Site preference," "Space default," or "Profile default" —
  available from Phase 1;
- privileged-looking labels receive no special authority, only presentation;
- address-bar chrome can show the active Persona beside the space/Profile;
- account-sensitive actions can expand the full chain:
  `Demo Lab · Work Profile · Admin`;
- keyboard and screen-reader announcements name the Persona; and
- the Default session is stated plainly as `Default — {Profile name}` when a
  comparison or routing decision would otherwise be ambiguous.

The interface should remain quiet for people who never create a Persona.
`personaId: null` is the normal path and adds no permanent chrome.

### Grouping tabs by Persona

A tab list — especially a vertical one — may optionally cluster same-Persona
tabs under a Persona header. Grouping is a derived presentation lens over
each tab's `personaId`, never a stored membership:

- there is no group object: membership is computed from `personaId`, a
  cluster header shows icon plus name — never color alone — and a cluster
  disappears with its last tab;
- renaming or recoloring a Persona updates its header everywhere, because
  the Persona definition is canonical;
- grouping is off by default and enabled per space as a presentation
  reference or a transient view toggle. Tabs otherwise stay in task order
  with badges, because the comparison workflow deliberately mixes Personas
  side by side; and
- dragging a tab into another Persona's cluster is never a silent rebind.
  The drop is either refused or interpreted as the explicit
  **Reopen as {Persona} — reloads the page** action, with the consequence
  stated before it runs. Persona identity changes only through the "as"
  grammar.

If Dunton later ships user-curated tab groups, they remain a separate
mechanism: a manual group may hold mixed Personas for one task. Persona
clustering is a computed lens; giving it stored membership would let a
presentation structure acquire identity semantics.

### Keyboard and command access

- A cycling shortcut — **Reopen as next Persona** — steps the current tab
  through the Profile's Personas as fresh opens, in the pinned order. This
  is the demo flow: show Admin, cycle to Viewer, cycle back.
- [RFC-0006](RFC-0006-dunton-bangs.md) reserves the session modifier `!as`
  (amended 2026-08-20): `!as admin app.example.com` resolves through the
  normal navigation pipeline with `source: "explicit"`. This respects
  RFC-0006's invariant that a bang never selects a Profile, space, or
  Project — `!as` feeds only the subordinate Persona selector after
  routing, as a dated carve-out recorded in RFC-0006 itself — and it never
  bypasses eligibility; it is spelling for the same resolver.

### Notifications

Several Personas from one origin may be active simultaneously, so
attribution is mandatory:

- browser-surfaced notifications carry the Persona icon and name;
- where an OS notification surface cannot show the chip, the title is
  prefixed (for example, `[Admin] New approval request`); and
- activating a notification focuses or opens a tab **in the originating
  Persona**. Site preferences never reroute notification activation.

### Space preferences without Space ownership

A space may store Profile-local presentation references:

- preferred Persona order;
- pinned Persona launchers;
- hidden Personas for that space;
- a default for brand-new blank tabs;
- an "ask every time" preference;
- a "group tabs by Persona" view preference; and
- pinned Casts.

**Hiding affects menus only, never resolution.** A hidden Persona does not
appear in that space's pickers, but a site preference, explicit action, or
tab inheritance may still resolve to it, and its badge still shows normally.
A presentation preference must never become a silent routing override.

These references must say **from Work Profile** and are destroyed or repaired
if the Persona is deleted. Deleting a space never deletes, clears, renames,
or signs out a Persona. Renaming a Persona updates every same-Profile space
because there is one canonical definition.

## Navigation and routing

Persona choice composes after the existing RoutePlan selects one destination
named space. It must not compete with or bypass space/Profile routing.

```text
URL / user action
  → resolve destination named space (existing RoutePlan)
  → derive eligible Profile
  → resolve Persona selection within that Profile
  → validate space + Persona pair
  → navigate
```

The resolved human navigation target gains a session selector:

```ts
interface BrowserSessionSelection {
  personaId: string | null;
  source:
    | "explicit"
    | "source-tab-inheritance"
    | "site-preference"
    | "space-default"
    | "profile-default";
}

interface BrowserResolvedRoutePlan {
  // Existing fields...
  contextId: string;
  session: BrowserSessionSelection;
}
```

Resolution rules:

1. A directly selected Persona wins when it belongs to the resolved Profile.
   Browser Core never silently substitutes another Persona.
2. **Inheritance is unconditional for continuation flows.** Navigation inside
   an existing tab, redirects, authentication pop-ups, and every child tab —
   including `target=_blank` launches — inherit the source tab's Persona,
   unless the person explicitly chooses another "as" action. Site
   preferences never apply to child tabs of an existing Persona flow;
   preference-overrides-on-`_blank` would fight the central multi-account
   use case exactly the way compulsory site ownership does.
3. A saved site preference may select a Persona for a newly initiated
   navigation: a typed address, an external open, a bookmark launch, or a
   new tab. It never changes an already loaded tab's Persona.
4. A space default applies to a new blank tab when no URL-specific preference
   or explicit selection exists.
5. Otherwise the Profile's Default session is used.
6. If the destination space's Profile and selected Persona disagree, the
   plan is non-executable and must ask or offer a fresh open in an eligible
   Persona. It never copies or reparents the session.

### Site preferences, not compulsory ownership

Mozilla's "Always open in this Container" pattern is convenient but can fight
the central Dunton use case: opening the same origin as several accounts. V1
therefore models a **preferred Persona for new visits**, not exclusive domain
ownership.

An explicit action such as **Open as Customer B** always overrides the saved
preference for that navigation. The preference UI must say what it affects:
new tabs and external opens, not existing tabs, not redirects already inside
a Persona flow, and not another Profile.

Origin-to-space rules and site-to-persona preferences remain separate:

```text
Origin-to-space rule
  destination: named space / contextId

Site-to-persona preference
  scope: one Profile
  destination: personaId | Default session
```

The resolver validates the pair after both have been selected. A setting that
targets a Persona in a different Profile is invalid rather than a reason to
change Profiles.

## Lifecycle, deletion, and recovery

### Profile lifecycle

Profile deletion remains total. Its preflight must include Personas, Persona
stores, active tabs, site preferences, space presentation references, and
Casts. Confirmation destroys them with the rest of the Profile's
browser-local identity state. No Project retains an orphaned Persona
reference.

A locked Protected Profile locks every Persona with it. Unlocking one space
therefore makes that Profile's eligible Personas available in all its live
spaces; re-lock quiesces all related renderers together. A Persona cannot be
independently "protected" while sibling Personas remain readable through the
same Profile-wide history, password manager, extensions, and chrome.

### Signing out and Persona deletion

Clearing one Persona's session store without touching its definition is a
first-class action presented in outcome language: **Sign out everywhere
(this Persona)**. It removes website logins and origin-bound storage for that
Persona only, leaving siblings and the Default session untouched. This is the
same operation Gate 6 proves; naming it by outcome keeps the promise honest —
Personas hold sessions, so emptying one is signing out, nothing more private
than that.

Deleting a Persona is destructive to its isolated session store. Preflight
must name:

- active tabs and splits using it;
- saved site preferences;
- pinned launchers and Casts that reference it;
- affected downloads or permission records where applicable; and
- the fact that website logins and origin-bound storage will be removed.

Open pages are closed or explicitly reopened in the Default session after a
fresh-load warning; they are never silently rebound. Definition metadata may
remain in a short recoverable tombstone, but deleted cookies, tokens,
IndexedDB, service workers, and caches must not be retained merely to make
undo convenient.

### Rename and appearance

Renaming, recoloring, or changing an icon does not change identity. The
opaque `personaId` is stable, all Profile spaces update, and no site data
moves.

### Promotion to a Profile

Some Personas outgrow the shared browser environment: the client engagement
that now needs its own extensions, history, or a protected lock. The correct
primitive for that is a Profile, and the bridge is **Promote to Profile** —
a metadata-only operation:

- it creates a new Profile and copies the Persona's definition metadata:
  name, icon, color, and optionally its site preferences after review;
- it never copies cookies, tokens, storage, credentials, or login state
  (executive invariant 7 — sessions never cross Profiles), so the person
  signs in afresh in the new Profile; and
- the original Persona remains, untouched, until explicitly deleted.

Promotion is Phase 4 work. It is recorded now so that it is designed as a
definition copy from the start, rather than requested later as a session
migration that would have to be refused ad hoc.

### Sync and export

V1 is device-local. Dunton must not sync or export Persona cookies, sessions,
tokens, storage, passkeys, permission grants, or account names.

A later explicit **Persona template** export may carry only:

- name;
- icon and color;
- ordered Cast membership; and
- optional site preference patterns after review.

Import creates new IDs and empty stores in a selected Profile. Templates are
never portable Project state and never claim to reproduce an authenticated
environment. Metadata sync should wait for a Profile-sync architecture and a
threat model for site-preference leakage.

## Interaction with existing Dunton contracts

### Projects and named spaces

A Project never owns a Persona. A Project may have a Demo Lab space whose
local presentation references selected Personas, but deleting or exporting
the Project cannot delete, export, or enumerate those Profile identities.

Shared Project UI receives no raw Persona inventory. Browser-owned chrome
may show the person the selected Persona. Explicit capture produces ordinary
Project content; the Persona name, cookies, account, and ID do not enter DPPS
or model context. If a browser-local provenance sidecar is later judged
useful, it may retain only an opaque Persona reference, must be destroyed on
Persona/Profile deletion, and cannot become a resolver signal.

### Private and Guest windows

[RFC-0007](RFC-0007-project-scoped-ephemeral-browsing.md) remains distinct:

- Guest has no Profile and therefore cannot use persistent Personas.
- Private derives from a Profile but uses off-the-record lifetime semantics;
  v1 does not mount persistent named Personas into Private.
- "Open as a stranger" stays Guest, not a disposable Persona.
- Persona tabs are resumable Profile state and must not be described as
  private browsing.

### Profile Library and bookmarks

Bookmarks, history, and the Profile Library remain Profile-scoped. Saving a
bookmark from a Persona records a normal safe URL under ADR-0025; it does not
bind the bookmark to that Persona or preserve authentication. A later
**Open bookmark as…** action may select a Persona at launch time.

### Extensions

Extensions remain Profile-scoped. Dunton must not imply that Persona A and
Persona B have different extension sets or extension storage. Extension APIs
that can observe or affect Persona requests require explicit host design and
compatibility testing. No extension receives a general "enumerate logged-in
Personas" API.

### Runs and automation

A Persona does not grant browser authority. Stewards, Workers, Runtime,
extensions, MCP servers, and local integrations may not enumerate raw
Persona state, inspect cookies, infer account identity, or route by examining
sessions.

If a person explicitly asks a Run to act through a human Persona, the
existing restricted lease model must be extended to name one exact source
space and one exact Persona target, with time bounds, visible use,
revocation, and receipts. The agent still receives no cookie material or
ambient access to sibling Personas. This is a later contract, not part of v1.

### Dunton for Chrome

This RFC is Dunton Browser only. Chromium extensions do not expose Firefox's
contextual-identities primitive, and the current Dunton for Chrome MVP
explicitly avoids cookies, history, debugger, and ambient tab access. The
extension must not simulate Personas with hidden windows, cookie mutation,
incognito abuse, or remote browser profiles.

## Security and privacy boundaries

### Threat model

Personas address accidental account mixing and some same-browser tracking
correlation through shared site state (see
[Tracking posture and claim staging](#tracking-posture-and-claim-staging)).
They do not protect against:

- shared IP address or network observers;
- browser/device fingerprinting;
- a malicious or over-privileged Profile extension;
- OS malware or an administrator;
- deliberate data transfer by the person;
- server-side correlation using email, payment, phone, or behavior;
- shared password manager, history, downloads, or clipboard; or
- websites communicating through an explicitly used common account.

The product must say **separate website sessions**, not "anonymous,"
"unlinked," "secure browser," or "complete tracking protection."

### Confused-deputy risks

The main product risk is acting as the wrong account. Mitigations:

- Persona identity visible on every pane before input, with focus-follows
  identity in comparison layouts;
- high-contrast but non-color-only labels;
- a confirmation for sensitive origins when the active Persona differs from
  the preferred one — seeded with a small, static, locally evaluated
  category list (banking, government, payment processors), enabled by
  default and user-editable; matching uses origin lists only, never page
  content;
- no automatic inference from account names or page content;
- explicit Persona preservation on pop-ups and authentication flows; and
- no silent fallback to the Default session if a Persona becomes
  unavailable.

### Cross-persona web channels

The host spike must test and, where necessary, block cross-Persona leakage
through opener relationships, BroadcastChannel, SharedWorker, service workers,
Cache Storage, Web Locks, HTTP auth caches, client certificates, TLS
connection reuse, DNS/network caches, push messaging, notifications, and
extension APIs. Process isolation alone is not evidence of storage isolation.

### Telemetry

Product analytics may record coarse, opt-in feature outcomes such as
"comparison layout opened" or "wrong-persona warning shown." It must not
record Persona names, account identifiers, origins, URLs, cookie-store IDs,
role labels, or the combination of Project and Persona identity.

## Options considered

| Option | Assessment | Decision |
| --- | --- | --- |
| **A. Profile-owned Personas reusable across all same-Profile spaces** | Matches storage ownership, supports fluid workflows, preserves the existing space model | **Recommend** |
| B. Space-owned Personas | Duplicates logins, makes space deletion identity-destructive, and turns organization into a misleading security boundary | Reject |
| C. One Profile per account | Strong isolation but too heavy for comparison work; duplicates extensions/settings and makes side-by-side work cumbersome | Keep as the stronger-separation option, reachable via metadata-only Promote to Profile |
| D. Project-owned or DPPS Personas | Would place sessions/identity near portable Project state and violate existing authority boundaries | Reject |
| E. Treat each Persona as a named Browser Context | Conflicts with one-context-per-Window splits and risks isolating more Profile data than promised | Reject as the public model; internal host implementation remains a spike question |
| F. Force each Persona into one preferred space, Zen-style | Convenient for simple work/personal separation but breaks multi-space reuse and explicit side-by-side comparison | Reject; allow non-owning space preferences only |
| G. Implement in the current Chrome extension | No supported contextual-identity primitive; would require unacceptable permissions or brittle cookie manipulation | Reject |

## Delivery gates

No feature charter or implementation work should begin until all gates have a
written result.

### 1. Chromium host proof

Prove on the chosen host that multiple persistent session stores can coexist
inside one Profile-backed named space and one Window without creating a hidden
Profile per Persona. The proof must cover tab creation, splits, pop-ups,
redirects, restore, crashes, and teardown.

### 2. Storage-isolation conformance

Build a hostile test site and demonstrate isolation for cookies, local
storage, IndexedDB, Cache Storage, service workers, shared workers,
BroadcastChannel, Web Locks, and relevant file-system APIs. Test cross-origin
and same-origin flows, redirects, iframes, OAuth, SAML, WebAuthn, HTTP auth,
push, and notifications. Publish the exact shared/isolated matrix; the
tracking-posture claim staging keys off this publication.

### 3. Extension compatibility

Test common MV3 extensions and the Browser Core extension bridge. Document
whether extensions see a Persona identifier, whether background/service
worker state is shared, and how incognito/persona permissions differ. No
general cookie/session enumeration may be introduced.

### 4. Mental-model research

Participants must distinguish Profile, space, Persona, and Guest without
believing that:

- spaces isolate logins;
- Personas isolate extensions or history;
- Persona names verify account roles;
- Guest is a persistent Persona; or
- a Persona follows a Project to another device.

Test both ordinary users and the high-value audience: developers, support,
consultants, sales engineers, QA, and multi-tenant SaaS operators. Include
Firefox/Zen container users to verify the migration posture corrects, rather
than inherits, the activity-container mental model.

### 5. Wrong-account safety

Measure whether people can identify the active Persona before a consequential
action in a four-pane comparison. Validate keyboard, screen-reader, color-
vision, compact-mode, full-screen, picture-in-picture, notification,
permission-prompt, and grouped-tab-list presentations, including
focus-follows identity.

### 6. Lifecycle and loss

Prove rename, Persona deletion, sign-out-everywhere, Profile deletion, crash
recovery, session restore, locked-Profile quiescence, unavailable Profile
recovery, and clearing one Persona without affecting siblings or the Default
session.

### 7. Performance and resource limits

Measure startup, memory, renderer/process count, service-worker retention,
network/cache duplication, restore time, and teardown with realistic sets of
4, 12, and 30 Personas. Define caps or unloading behavior from evidence, not
arbitrary UI limits.

### 8. Contract review

Acceptance requires explicit amendments to the Window/context invariant,
RoutePlan session selection, browser state contract, routing UI, per-Profile
isolation page, extension compatibility page, and Profile deletion preflight.
The current loose `packages/browser-contracts` types must first land the
already-accepted ADR-0012 discriminated contract; Personas must not be added
on top of a knowingly conflicting seam.

## Success measures

The feature is successful when it reduces account-switching friction without
creating identity mistakes.

Suggested research and product measures:

- median time to open one origin as Admin, Customer, and Viewer;
- **time to first Persona**: elapsed time from feature discovery to the
  first successful second-account sign-in through a Persona — the
  adoption-side complement to the wrong-account rate, and the direct test of
  inline creation;
- log-out/log-in cycles avoided during a task;
- successful real-time two-role and three-role demonstrations;
- wrong-account action rate, including caught-before-submit and
  after-submit;
- percentage of participants who correctly state what history, extensions,
  passwords, and network identity are shared;
- Persona leakage conformance failures (target: zero for required state);
- session-restore correctness after crash and upgrade;
- memory/CPU cost per active and unloaded Persona; and
- deletion/recovery comprehension and successful cleanup.

An adoption count alone is insufficient. High use with frequent wrong-account
actions would be a product failure.

## Phased delivery

### Phase 0 — Host and language research

- Chromium isolation spike and conformance harness.
- Mental-model prototypes for Profile → Space → Persona.
- No production state, migration, or feature flag exposed to users.

### Phase 1 — Explicit Personas

- Profile-local create/rename/icon/color/delete, plus inline **New
  Persona…** creation inside every "as" picker.
- New tab as… / Open link as… / Duplicate as… in a selected Persona.
- Strong tab and address-bar identity, focus-follows identity, and the
  badge-hover "why this Persona?" source explanation.
- No site preferences, Casts, sync, or automation access.

### Phase 2 — Comparison workflow

- Persona-aware Split View.
- Compare as… and Cast launchers, with Add a role… and Swap panes.
- Safe fresh-load semantics, persona-aware pop-ups, and notification
  attribution.
- Usability and wrong-account evidence gate.

### Phase 3 — Preferences and routing composition

- Preferred Persona for new visits.
- Space presentation references and default/ask controls, with the
  hidden-affects-menus-only rule surfaced.
- The group-tabs-by-Persona lens, with the derived-membership drag rule.
- Conflict, repair, deletion, and full route explanation surfaces.
- A one-time mental-model nudge when one origin is open in two same-Profile
  spaces — "Spaces share logins. For a separate account on this site, use a
  Persona." — using URL-level browser metadata only, never page content or
  account inference.
- Explicit override always remains available.

### Phase 4 — Advanced, only with evidence

- Metadata-only templates or Profile sync.
- Promote to Profile (metadata-only).
- Safe synchronized navigation/scrolling experiments.
- Exact-Persona restricted Run leases.
- Per-Persona proxy research under the tracking-posture conditions.
- Enterprise policy hooks.

None of Phase 4 is implied by accepting the core model.

## Open questions

Three questions from the earlier draft are resolved in this revision and
removed from the list: link inheritance is unconditional for continuation
flows (routing rule 2), the null state is presented as **Default — {Profile
name}** while the contract keeps `personaId: null`, and notifications carry
Persona attribution and activate in the originating Persona.

1. Can the chosen Chromium host provide persistent per-tab storage partitions
   with the required service-worker and process semantics, or does this
   require a deeper fork than Dunton should maintain?
2. Should site permissions be Persona-scoped, Profile-scoped with explicit
   disclosure, or selectively scoped by capability?
3. Should history display the originating Persona as browser-local UI while
   remaining Profile-wide, or would that make history feel falsely isolated?
4. What is the correct behavior for pinned tabs shared across spaces when the
   tab has a Persona identity?
5. Can a Persona be safely unloaded while retaining service-worker/push
   correctness, and what visible state does unloading need?
6. Casts are Profile-owned definitions with space-local pins in this RFC;
   research should test whether that split matches how people expect saved
   comparisons to travel.
7. Should Persona metadata ever sync before Profile data itself has a
   complete encryption, conflict, deletion, and device-loss model?

## Explicit falsifiers

Do not implement this RFC if any of the following remains true after the host
spike:

1. service workers, origin-bound storage, authentication pop-ups, or requests
   can silently cross Persona boundaries;
2. implementation requires exposing raw cookies or ambient session access to
   shared Project UI, Runtime, extensions, or agents;
3. a Window cannot render mixed same-Profile Personas without violating the
   accepted immutable named-space context;
4. Persona deletion cannot reliably destroy its isolated browser state;
5. the interface cannot keep the active Persona legible in splits and
   consequential prompts; or
6. users consistently confuse Personas with Profiles, Spaces, Guest, or
   verified account roles after iterative design.

In those cases, Dunton should retain Profiles plus Guest/Private contexts and
avoid making a weaker isolation promise.

## Non-goals

- Anti-detection, fingerprint spoofing, proxy rotation, IP separation, or
  anonymity.
- Evading service policies, account limits, or abuse controls.
- Copying, exporting, syncing, or migrating authenticated sessions —
  including during Promote to Profile, which copies definition metadata
  only.
- Shipping pre-created activity-shaped default Personas (Banking, Shopping);
  see the migration posture.
- Giving each Persona separate extensions, bookmarks, history, settings, or
  password storage; use Profiles for that.
- Making a Persona a Project, space, Browser Context, Run, or portable DPPS
  record.
- Automatically discovering account names or roles from page content.
- Automatically mirroring consequential actions across accounts.
- Implementing Personas in Dunton for Chrome.

## Recommendation

Adopt the direction for further review:

> **Profiles own Personas; spaces consume them; tabs carry them.**

This is the smallest model that supports multi-account comparison without
weakening Dunton's established identity architecture. It preserves the
Profile as the security boundary, keeps spaces organizational, and makes the
high-value Cast comparison workflow a first-class browser capability.
Acceptance should remain gated on Chromium storage proof and wrong-account
safety research; a compelling interaction concept is not enough to justify an
inaccurate isolation promise.
