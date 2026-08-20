# ADR-0012: Profile-bound Browser Contexts and safe link handoff

- **Status:** Accepted (founder, 2026-08-17)
- **Date:** 2026-08-14
- **Amended:** 2026-08-17

## Context

Dunton Browser needs to make project-aware browsing feel automatic while
preserving the accepted distinction between Profile, Project, View, and Run.
Profile-management products such as [Donut Browser](https://donutbrowser.com/)
show that persistent local isolation and explicit incoming-link routing can be
easy to use. Their anti-detection positioning, however, is neither needed nor
compatible with Dunton’s trust model.

Without a crisp policy, a Project switch could be mistaken for an identity
switch, route suggestions could leak a tab into the wrong logged-in Profile,
or a portable Project could accidentally acquire browser session state.

## Decision

1. Preserve the four core primitives in [ADR-0004](ADR-0004-profile-project-view-run.md).
   A Project is never a cookie container and a Profile is never a durable
   Project workspace.
2. **Superseded by the 2026-08-17 amendment.** The original Browser Context
   rule did not make its persistent human form or Window containment visible.
3. **Superseded by the 2026-08-17 amendment.** The original direct
   Profile-Binding routing policy is replaced by local origin-to-space rules.
4. **Superseded by the 2026-08-17 amendment.** The original RoutePlan shape is
   replaced by a named destination Browser Context, with Project/Profile
   derived from it.
5. Treat system default-browser registration, Profile import, and local
   integrations as explicit, reversible browser onboarding. Dunton Desktop and
   the extension installer must not scan or import external browser Profile
   data.
6. Keep Worker Runs isolated by default. Access to a human Profile requires a
   user-granted, time-bounded, reviewable lease; raw browser storage and an
   ambient DevTools endpoint are never granted.
7. Do not implement fingerprint spoofing, anti-detection, account-evasion,
   proxy rotation, or automatic credential/session migration as part of this
   direction.

The earlier `BrowserContextKind = "profile" | "project" | "run"` draft
predated this decision and was superseded on 2026-08-16. The current typed
contract uses `"profile-backed" | "disposable" | "restricted"`, with an
explicit nullable `projectId` association. It is still a drafted seam, not a
browser implementation, but it can no longer mistake a Project association for
a storage or identity context.

### Amendment (2026-08-17): Named browsing spaces and identity-stable Windows

This amendment supersedes Decision items 2–4 wherever they conflict. It does
not add a fifth durable Project primitive or change the separation established
by [ADR-0004](ADR-0004-profile-project-view-run.md). It makes an existing
local Browser Context user-visible as a named browsing space and makes its
identity spatially legible.

#### Named spaces and Window containment

A **Project browsing space** is exactly one persistent, Profile-backed Browser
Context with a non-null `projectId`. Its identity is the existing
`BrowserContext.id`; there is no separate durable `spaceId` and no
Profile-linked structure in DPPS. A Project may contain one or more such
spaces. With one space, the concept may remain visually quiet.

> Profiles isolate; spaces organize.

A space inherits all of its backing Profile's storage and security state. It
does not partition cookies, sessions, history, passwords or passkeys,
extensions or their data, permissions, certificates, cache, downloads, service
workers, session-restore state, or policy. Two spaces on the same Profile share
those things completely; their separation is spatial routing and Window
containment, not an identity or isolation boundary. Browser-owned chrome must
render every named space with its backing Profile in text, and no UI may imply
that separate spaces have separate signed-in states or extension sets.

A **General browsing space** is the persistent, Profile-backed Browser Context
for ordinary browsing under a Profile, with `projectId: null`. This preserves
an intentional no-Project state without silently putting ordinary browsing
inside a Project. Disposable, restricted, and off-the-record contexts are not
named browsing spaces, re-entry targets, defaults, or archive-restore targets.

A browsing space is 1:1 with Browser Context, and 1:N with Windows and Views.
A persistent Context's Profile and Project association are immutable for its
lifetime. Creating a Project's first space, correcting a wrong Profile, or
moving work to another Project creates a new Context; it never changes the
identity of a live Context or Window.

If a Project has no Project browsing spaces, its first browser action must ask
the person to select a Profile and create a named space before navigation. The
person may instead explicitly choose ordinary browsing in a named General
space, but Dunton must not inherit the active Profile into an unbound Project.

> Every browser action originates from a named browsing space.

That rule includes browser actions requested by a Steward or Worker. A Worker
may execute in a restricted leased context, but the request must name its
originating browsing space and target lease; a restricted context is never an
ambient substitute for a named human space.

> Every Browser Window is bound to exactly one Browser Context for its
> lifetime. A human Browser Window is bound to exactly one named browsing
> space for its lifetime.

Every tab, pane, split, and Inline Glance in that Window has the Window's exact
Browser Context. Browser Core never rebinds a Window to another context. Thus a
horizontal tab strip cannot mix spaces, even when two spaces happen to use the
same Profile. A split is within one space only. Cross-space comparison opens
two identity-stable Windows; cross-space tab, pane, or Glance movement becomes
an explicit fresh open in a destination Window and never reparents a live page
or claims to transfer its session, form, scroll, or renderer state.

Entering another Profile therefore focuses or opens another named-space Window;
it never changes the current Window's identity beneath its tabs.

A Run inspection Window is the narrow exception to the human-Window wording:
it has one immutable, visibly named restricted or disposable execution Context
and cannot host human Views. This preserves the no-mixed-identity rule without
pretending that a restricted Worker Context is a human browsing space.

#### Space lifecycle and resume

- If a Profile becomes temporarily unavailable, each affected named space
  (Project and General) becomes an **unavailable tombstone**. Browser Core
  freezes or closes its live renderers and offers explicit repair; it never
  silently re-points that space to another Profile.
- Profile deletion is total. Its deletion preflight names all affected spaces,
  Windows, Glance archives, bindings, and `ResourceSpaceOrigin` sidecars. On
  confirmation, Browser Core destroys those Profile-derived local records and
  renderer state; it retains no orphaned Context or Profile-linked capture
  origin after deletion. The durable Project and its ordinary Resources remain,
  but have no retained route back to the deleted Profile.
- If a space was created under the wrong Profile, the repair is to create a
  correctly bound space, explicitly open fresh copies of selected work there,
  and retire the incorrect space. There is no Profile mutation, context merge,
  or live-page move.
- Project resume selects one last-active usable named space, or an explicit
  user-visible default when there is no usable last-active space. It focuses or
  opens that space's Windows. Other spaces remain intact but are neither merged
  into the chosen Window nor implicitly resumed under another Profile.
- Profile/session resume restores only that Profile's own spaces. It cannot
  override the Project-resume selection or revive a deleted space.

#### Profile selection is space selection

The old Profile switcher is retired as an ambient "switch Profile" operation.
Page 11 is renamed **Browsing spaces and Profile management** and becomes a
secondary named-space launcher:

- it groups named spaces, including each Profile's General space, beneath their
  backing Profiles;
- selecting a named space focuses or opens that space's Window and never
  mutates the current Window;
- selecting a bare Profile is a management action only: create, import,
  inspect, delete, or begin explicit space creation; and
- Profile creation, deletion, storage inspection, and binding repair remain
  Profile-management actions rather than routes for new Views.

This keeps the Profile concept available and inspectable without teaching an
ambient identity switch that the Window model no longer permits.

#### Typed Browser Context and Window contract

The existing browser-contract seam already exposes `persistent`, but the
illustrative Browser Context type in the browser sitemap does not. The
normative contract must make the distinction explicit rather than relying on
an unstated predicate. The following discriminated shape replaces the loose
shape wherever Browser Context eligibility is decided:

```ts
type BrowserContextSummary =
  | {
      id: string;
      kind: "profile-backed";
      profileId: string;
      projectId: string | null;
      leaseId: null;
      persistent: true;
    }
  | {
      id: string;
      kind: "profile-backed"; // off-the-record / private
      profileId: string;
      projectId: string | null;
      leaseId: null;
      persistent: false;
    }
  | {
      id: string;
      kind: "disposable";
      profileId: null;
      projectId: string | null;
      leaseId: null;
      persistent: false;
    }
  | {
      id: string;
      kind: "restricted";
      profileId: string;
      projectId: string | null;
      leaseId: string;
      persistent: false;
    };

type ProjectBrowsingSpace = Extract<
  BrowserContextSummary,
  { kind: "profile-backed"; persistent: true }
> & { projectId: string };

function isProjectBrowsingSpace(
  context: BrowserContextSummary,
): context is ProjectBrowsingSpace {
  return (
    context.kind === "profile-backed" &&
    context.persistent === true &&
    context.projectId !== null
  );
}
```

`leaseId === null` is intentionally not part of the predicate: the
discriminated contract establishes it. The `persistent: false` branch is the
normative off-the-record/private distinction; its inline comment is merely an
example label. A Profile-derived context can never qualify as a Project
browsing space unless `persistent` is true.

The public BrowserHost contract must change with this decision. Describing the
derivations in prose is not enough while the existing types retain conflicting
fields:

```ts
interface BrowserWindowSummary {
  id: string;
  contextId: string; // immutable for this Window's lifetime
  presentation: "normal" | "window-glance";
  activeTabId: string | null;
}

interface BrowserTabSummary {
  id: string;
  windowId: string;
  contextId: string; // must equal its parent Window's contextId
  kind: BrowserViewKind;
  resourceId: string | null;
  url: string;
  title: string;
  // No projectId: it is derived from contextId.
}

interface BrowserRouteIntent {
  projectId?: string; // an intent, never a destination identity
  targetContextId?: string; // an explicit named-space target
  placement?: BrowserPlacement;
  // No profileId.
}

interface BrowserResolvedRoutePlan {
  id: string;
  contextId: string;
  placement: BrowserPlacement;
  resolutionTier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rationale: string;
  state: "resolved";
  authority: BrowserAuthority;
  // Profile and Project are derived from contextId, not duplicated here.
}

interface BrowserUnresolvedRoutePlan {
  id: string;
  contextId: null;
  placement: BrowserPlacement;
  resolutionTier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rationale: string;
  state: Exclude<BrowserRouteState, "resolved">;
  authority: BrowserAuthority;
}

type BrowserRoutePlan =
  | BrowserResolvedRoutePlan
  | BrowserUnresolvedRoutePlan;

interface BrowserState {
  activeWindowId: string | null;
  profiles: BrowserProfileSummary[]; // Browser-chrome data only.
  contexts: BrowserContextSummary[];
  windows: BrowserWindowSummary[];
  tabs: BrowserTabSummary[];
  routePlan: BrowserRoutePlan | null;
  // active Context, Profile, and Project are derived through activeWindowId.
}

type BrowserProjectActivationTarget =
  | { kind: "explicit-space"; contextId: string }
  | { kind: "resume-last-active-space" };

type BrowserCommand =
  | {
      type: "project.activate";
      projectId: string;
      target: BrowserProjectActivationTarget;
      sourceTabId?: string;
    }
  // existing command variants
```

The equivalent Window/Context invariant applies to any non-tab View
representation. `activeWindowId` is the sole active browser-location source of
truth; Browser Core may derive its Context, Profile, and Project locally for
browser-owned chrome, while shared Project UI receives only sanitized space
metadata.

A resolved human RoutePlan must have a non-null destination `contextId`.
`profileId` is neither a public route input nor a second authoritative route
field. Only `BrowserResolvedRoutePlan` is executable by `navigation.open`.
`project.activate` can now express an exact space or an intentional
last-active-space resume. If `resume-last-active-space` has no usable Project
space, Browser Core returns a non-executable plan and invokes the required
visible space-creation choice rather than inheriting an active Profile.

#### Routing and announcement discipline

Routing remains necessary; it is relocated from ambient Profile selection to a
named destination space. Local origin-specific bindings remain local browser
policy, but target a space/Browser Context rather than broadly naming a
Profile. Profile identity is derived from the target space. Binding records
remain opaque local references and never contain credentials, session state, or
portable Project data.

Every executable navigation follows a resolved RoutePlan with a destination
`contextId`, placement, and rationale. The RoutePlan may focus an existing
Window in that context or create one; it must not place the destination in an
arbitrary Window.

- A person who deliberately selects a control labelled with the exact target
  space, such as `Open in Client — Contoso`, receives no identity
  announcement. The named control has already communicated the choice.
- A Project resume surface is silent only when it visibly says which named
  space it will resume, for example `Resume in Client — Contoso`. If a
  control hides the selected space, it must reveal/ask or use the resolved-route
  announcement.
- An inbound link, OS/protocol handoff, saved rule, or other resolver-selected
  route is announced when it makes an identity-relevant destination choice the
  person did not make. The announcement names the destination and rationale
  and offers the existing recovery/undo affordance.
- An unruled external navigation resolves to the current or last-active
  Profile's General space, never to an inferred Project. If there is no usable
  default, Dunton asks before navigation.
- An extension-initiated `tabs.create`, `windows.create`, popup, or equivalent
  host action inherits the initiating Window's Context when it supplies one.
  When the host supplies only a Profile, Browser Core resolves the action to
  that Profile's named General space or asks; it never chooses an arbitrary
  same-Profile Project space.

This preserves the normal silent path for deliberate work while retaining the
identity announcement for the case it was designed to address: a resolver
choosing on the person's behalf. It also accepts a first-week onboarding cost:
until a person creates an origin-to-space rule, external links open in a
Profile's General space rather than being inferred into a Project. **Page 22's
external-handoff surface** must explain this once, non-blockingly, and offer
`Open once in…`, `Always open links from this origin in…`, and `Keep using
General`; it must not infer a Project from page content, history, login state,
Profile name, or classifier output.

#### Extension, history, and Steward boundaries

Each named browsing space uses its backing Profile's extension set, session
set, password store, certificate set, and policy. Spaces on the same Profile
share that set; entering a space on another Profile uses another Window. Those
things never change beneath tabs in the current Window. Extension installation,
permissions, storage, and inventory remain Profile-local and never enter
Project or DPPS state.

This decision makes cross-Profile history fragmentation legible; it does not
aggregate or repair it. Browser history remains Profile-scoped. No surface
aggregates cookies, sessions, credentials, storage, or browser history across
Profiles. A Project activity record, if later adopted, is a separate explicit
capture policy and not browser history.

A Steward is Project-scoped, not a cross-space browser observer. It may read
Project data and Browser-Core-provided, browser-local space metadata such as an
opaque handle and lifecycle/availability state. It may not read or aggregate
page content, DOM, URL/title history, cookies, sessions, passwords, downloads,
permissions, extension inventory, extension data, or other Profile storage
across spaces. Browser-owned chrome may render Profile-derived labels to the
person; shared Project UI and the Steward receive only opaque, sanitized space
metadata. Those identifiers do not become portable Project data or automatic
model context.

A Steward may propose a route or named-space choice but cannot create a
binding. A Worker needing to inspect or act on a page receives one named target
space and its normal bounded lease; there is no "all spaces in this Project"
browser grant.

#### Glance

Every Glance resolves to one Browser Context before navigation; presentation
placement is not an identity container.

- An Inline Glance always inherits its source View's exact context. A rule that
  selects another space opens a Window Glance or ordinary destination Window,
  never an Inline Glance.
- A Window Glance is a compact Window bound to the RoutePlan's target space.
- Live promotion is same-space only. Choosing another space opens a fresh copy
  there and leaves the source live state untouched until the person closes it.
- Browser Core may store an opaque local context reference for a Glance
  archive. It restores to that exact space if available; otherwise it asks and
  never silently re-homes.
- Glance duplicate detection is `(canonical URL, target contextId)`, not
  `(canonical URL, Profile)`. The same URL in distinct spaces is not a
  duplicate.

#### Resource provenance and reopening

A portable DPPS Resource records semantic source and capture facts, not the
Chrome environment in which it was captured. It must not contain a browsing
space/Browser Context identifier, Profile identifier or display data, Window
identifier, or a reversible or derived equivalent. This prohibition includes
Resource provenance, extensions, Events, synced Views, exports, and
collaboration data.

After the Runtime returns a successful Resource receipt, Browser Core may keep
the following device-local sidecar:

```ts
type ResourceSpaceOrigin = {
  projectId: string;
  resourceId: string;
  originSpaceId: string; // opaque Browser-Core-only context reference
  capturedAt: string;
};
```

`ResourceSpaceOrigin` is not a DPPS field, Runtime input, model context,
export, sync item, routing rule, or Project record. It has the lifetime of its
origin Context. On permanent space removal or `profile-deleted`, Browser Core
deletes every matching sidecar atomically with the affected local browser
state. It never becomes a tombstone or orphan and is never re-pointed.

The Profile-deletion preflight names the count of deleted local capture-space
opening hints. That deletion does not delete the Resource or alter its portable
DPPS provenance; it only removes the device-local convenience for reopening it
in its former space. During a temporary `profile-unavailable` state, the
sidecar remains suspended and is not offered as an opening destination. It may
be used again only if that exact Profile returns.

Opening a Resource from a View inherits that View's space. Project resume and
Working Set restore choose one destination space before opening selected
Resources. The local sidecar may offer an explicit `Open in capture space`
action; without it, including on another device, Dunton uses the chosen/default
destination space or asks. Capture origin is never a resolver tier and never
silently routes across Profiles.

#### Required BrowserHost proofs

This amendment increases the unproven host surface. The existing
`BrowserContextKind` and RoutePlan proof dependency now also requires real-host
proof of the following, rather than mocked type tests alone:

1. **Persistent-context fidelity.** The host accurately distinguishes regular
   persistent Profile contexts from Profile-derived off-the-record contexts,
   and only the former can become named spaces, defaults, re-entry targets, or
   archive restores.
2. **Immutable Window–Context containment.** Horizontal tabs, keyboard
   new-tab, pop-ups, drag/drop, splits, Glance promotion, external handoff, and
   crash/session restore never produce a Window with more than one context.
   Cross-space operations create destination Windows and Views rather than
   adopting live renderers. This proof includes extension-initiated
   `tabs.create`, `windows.create`, popups, and equivalent host APIs. When an
   extension supplies an initiating Window or tab, the result inherits that
   Window's Context. When the host supplies only a Profile, Browser Core must
   resolve the result to that Profile's named General space or ask; it must
   never choose an arbitrary Project space that shares the Profile.
3. **Profile-loss quiescence.** When a Profile disappears, affected contexts
   become unavailable before their Windows, tabs, panes, or Glances can
   navigate, submit, download, upload, invoke extensions, or use cached
   authority. Browser Core must safely freeze or close live renderers, preserve
   only recovery metadata during temporary unavailability, and never reassign a
   context, Window, or rule to another Profile. Permanent deletion must instead
   destroy all Profile-derived local records named in the deletion preflight.
4. **Glance and restore closure.** Every Glance has one resolved context;
   Inline inheritance is exact; unavailable archive/source spaces prompt rather
   than silently falling back.
5. **Actual extension isolation.** Host tests prove that extension availability
   and data remain Profile-local, including against shared Project UI, Steward,
   and Worker access.

The Profile-loss transition must be exposed through a typed BrowserHost event,
including the affected `contextId`, a reason such as `profile-deleted` or
`profile-unavailable`, and a quiescing/closed phase.

### Amendment (2026-08-19): Protected Profiles

This amendment accepts the durable boundary of
[RFC-0004](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md).
It changes no Decision item, adds no primitive, and schedules no work; it
states where lock and hide may live.

- Protection is a state of a **Profile**. A named browsing space and a Project
  never carry lock, hide, unlock, or key state, because same-Profile spaces
  share storage completely and a space-level lock would gate UI while leaving
  the data readable through siblings. RFC-0004 Option B — a PIN overlay on an
  ordinary space — is rejected as a privacy feature.
- A Protected Profile is **Locked** or **Hidden and locked**; there is no
  hidden-but-unlocked state. Lock state is Profile-wide: every Window of the
  Profile locks together and unlocking one space unlocks all of them.
- Protected/hidden status, unlock state, lock configuration, and key material
  are Browser-Core-local and device-local. They are never DPPS fields, Project
  metadata, Runtime inputs, model context, exports, or automatic sync state,
  and a portable Project references no hidden Profile or authentication state.
- A Profile's lock state grants no authority: external links never silently
  unlock or route into a Protected Profile, and Steward, Worker, Runtime,
  extension, MCP, and local-integration rules are unchanged. Explicit capture
  from a protected space into a Project Thread
  ([ADR-0024](ADR-0024-central-project-threads.md)) yields ordinary Project
  content; only its browser-side provenance is redacted while locked.
- The product contract, surfaces, and delivery gates live in
  [Browser contexts, browsing spaces, and routing § Protected Profiles](../product/09-browser-contexts-and-routing.md#protected-profiles).
  The required BrowserHost proofs extend to lock/re-lock lifecycle and
  surface redaction before any Protected Profile feature is chartered.

### Amendment (2026-08-20): Ephemeral human windows and guest-first link preview

This amendment accepts the boundaries of
[RFC-0007](../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md) and
[RFC-0008](../rfcs/RFC-0008-guest-first-safe-link-preview.md). It adds no
primitive and schedules no work; it extends the human-window rule, fixes
ephemeral context lifecycle, and orders link-safety policy around the
existing resolution ladder.

- The human-window rule gains a declared ephemeral alternative: a human
  Browser Window is bound for its lifetime to exactly one named browsing
  space **or** one declared ephemeral context — **Private**
  (`profile-backed`, `persistent: false`; one off-the-record context per
  backing Profile, shared by that Profile's Private windows and destroyed
  at last close) or **Guest** (`disposable`, `profileId: null`; fresh per
  launcher action, with RFC-0008 preview-session coalescing as the one
  scoped exception). Ephemeral contexts remain never named spaces,
  defaults, resume targets, or archive-restore targets; session restore
  never revives one, and orphaned ephemeral storage is destroyed on next
  start.
- An ephemeral context may carry `projectId` as an organizational
  association only; the device-handoff Guest is unassociated and offers no
  capture. Explicit capture from a Project-associated ephemeral window
  yields ordinary Project content whose receipt names the context kind; no
  persistent Bookmark or sidecar arises from ephemeral activity
  ([ADR-0025](ADR-0025-profile-bookmarks-and-library.md)).
- The typed-contract change is required at the seam, not in prose: the
  discriminated `BrowserContextSummary` this ADR already mandates must
  land together with an explicit human-ephemeral eligibility predicate,
  and `BrowserRoutePlan` gains a typed verdict-and-evidence extension
  (signal family, matched rule or heuristic, stage) plus preview state
  before any charter.
- Link safety is two-stage. Stage 0 navigation hazards (unsafe schemes,
  embedded credentials, engine safety verdicts) run before priorities 1–3
  for every navigation source and are never suppressed by a rule,
  selection, or inheritance; there is no hazard allowlist. Stage 1
  advisory verdicts evaluate only at the unruled tail, fail open, and
  divert to a restricted guest preview governed by the escape contract
  (one-action stateless escape; off-switch at the level that fired). One
  scoped exception to priority-3 inheritance exists: a cross-origin
  navigation leaving a configured source-class origin proceeds to tail
  evaluation; priorities 1–2 still win.
- Protected Profiles compose: Private from a protected space requires
  unlock, and every re-lock quiesces Private windows with the Profile;
  Guest needs no unlock; a saved rule targeting a locked space may offer
  guest preview as its neutral fallback. Ephemeral and verdict state are
  Browser-Core-local — never DPPS fields, Project metadata, Runtime
  inputs, model context, exports, or sync state — and grant no Steward,
  Worker, Runtime, extension, or integration authority. The product
  contracts and delivery gates live in
  [product/09 § Ephemeral browsing](../product/09-browser-contexts-and-routing.md#ephemeral-browsing-private-and-guest-windows)
  and [§ Guest-first link preview](../product/09-browser-contexts-and-routing.md#guest-first-link-preview),
  with host proofs in RFC-0007 and RFC-0008.

### Amendment (2026-08-20): Profile-local Personas

This amendment accepts the boundaries of
[RFC-0009](../rfcs/RFC-0009-profile-local-personas.md). It adds no
primitive and schedules no work; it introduces a Profile-owned,
subordinate web-session selector beneath the existing named-space model.

- A **Persona** is a persistent, Profile-owned site-session identity:
  isolated cookies and origin-bound site storage (DOM storage, IndexedDB,
  Cache Storage, service workers) inside one Profile. Everything else —
  history, bookmarks, passwords and passkeys, extensions and their data,
  settings, certificates, policy, downloads, network identity, and
  fingerprint — remains Profile-shared, and the product says so. The
  Profile's ordinary store is the **Default session** (`personaId: null`),
  presented as **Default — {Profile name}**.
- The ownership rule is: **Profiles own Personas; spaces consume them;
  tabs carry them.** A web tab gains a `personaId | null` selector; a
  tab's Persona must belong to the Window's backing Profile. Mixed-Persona
  tabs and splits are legal inside one Window because the Window's named
  space and immutable `contextId` are unchanged. A Persona is never a
  Browser Context, a named space, a Project, or a Run identity, and a
  space stores non-owning presentation preferences only.
- Persona identity changes only through explicit "as" actions as fresh
  opens; an open page is never silently rebound. RoutePlan resolution is
  unchanged and wins first: the resolved plan gains a subordinate
  `BrowserSessionSelection` — explicit choice, else source-tab inheritance
  (unconditional for continuation flows, including redirects,
  authentication pop-ups, and every child tab), else a site preference for
  newly initiated navigations only, else the space default, else the
  Default session. A site-to-persona preference never selects a space or
  Profile, and an ineligible space/Persona pair is non-executable rather
  than silently substituted.
- Sessions never cross Profiles: no cookie, token, storage, credential, or
  login-state copy, including the later metadata-only Promote to Profile.
  The Persona registry and stores are Browser-Core-local — never DPPS
  fields, Project metadata, Runtime inputs, model context, exports, or
  sync state — and grant no Steward, Worker, Runtime, extension, or
  integration authority; agent use of a Persona would require a later
  exact-target lease contract. Profile deletion, lock, and quiescence
  subsume every Persona; none is independently protected.
- The claim is **separate website sessions** — no tracking-protection,
  anonymity, or anti-fingerprinting claim before RFC-0009's staged proof
  publishes. The product contract and delivery gates live in
  [product/09 § Profile-local Personas](../product/09-browser-contexts-and-routing.md#profile-local-personas-several-accounts-in-one-space),
  with host proofs in RFC-0009; Dunton for Chrome implements none of this.

### Amendment (2026-08-20): Direct-search bang resolution before RoutePlan

This amendment locates the resolution stage accepted in
[ADR-0026](ADR-0026-browser-local-direct-search-bangs.md) and
[RFC-0006](../rfcs/RFC-0006-dunton-bangs.md). It adds no primitive, changes no
RoutePlan field, and schedules no work.

- Browser Core owns one **bang-resolution stage before RoutePlan
  computation**. It converts omnibox text into a validated destination URL, or
  falls back to ordinary default search, and then hands that URL to unchanged
  route resolution. URL-shaped input wins before bang parsing.
- The resolver's authority is the destination URL and nothing else. It never
  selects, infers, creates, or unlocks a Project, Profile, identity, named
  browsing space, View, Run, agent action, or capture, and an unknown or
  ambiguous bang never resolves to a near match. The one carve-out is `!as`,
  which feeds the subordinate `BrowserSessionSelection` of the Personas
  amendment above *after* space and Profile routing have resolved.
- Explanation stays per stage: the resolver names the destination URL it
  built; the existing resolver-rationale and undo rules continue to own why a
  space was chosen. RoutePlan rationale is minimised so placement can be
  explained without retaining query text, and resolving a bang creates no
  durable browser record beyond ordinary navigation policy.
- Core routes are a pinned, checksum-verified, HTTPS-only, validated browser
  artefact; favourites, custom routes, and disabled routes are Profile-local
  browser data with tested cross-Profile isolation. The resolver makes no
  network call of its own, and Dunton for Chrome implements none of this.

### Amendment (2026-08-20): Platform adapters nest inside URL resolution

This amendment locates the adapter layer accepted in
[ADR-0028](ADR-0028-platform-navigation-adapters.md) and
[RFC-0010](../rfcs/RFC-0010-major-platform-navigation-adapters.md). It adds no
primitive, changes no RoutePlan field, and schedules no work.

- A platform navigation adapter is an expansion step **inside** the
  bang-resolution stage above, not a stage beside it. The stage boundary does
  not move: resolution still emits one validated HTTPS URL, and RoutePlan still
  owns space and placement.
- The adapter inherits the resolver's authority ceiling exactly. It cannot
  choose a Profile, Browser Context, named browsing space, origin-to-space
  rule, Persona, account, Window, placement, Glance, Run, Thread, Grant,
  Bookmark, capture, Resource, or Knowledge record.
- A **Route Set** is transient View state holding at most five candidate cards.
  It opens nothing automatically: each navigation is a separate person action
  producing **one fresh RoutePlan**, and the set expires with the View without a
  durable or history-like write.
- Explanation stays per stage and per source: the adapter names the URL it
  built and distinguishes encoded from advisory controls; RoutePlan continues to
  own why a space was chosen. Dunton for Chrome implements none of this.

### Amendment (2026-08-20): The Attention Gate runs after RoutePlan

This amendment locates the gate accepted in
[ADR-0030](ADR-0030-attention-controls-and-quiet-browsing.md) and
[RFC-0012](../rfcs/RFC-0012-attention-controls-and-quiet-browsing.md). It adds
no primitive, changes no RoutePlan field, and schedules no work.

- Browser Core evaluates the destination Profile's Attention Controls **after
  the RoutePlan is final** and before native navigation, returning allow, hold,
  or bounded-allow.
- **The gate never routes.** It cannot choose a Profile, named browsing space,
  Persona, Project, Guest diversion, or alternative destination, and a hold page
  opens in the already-selected context. Stage 1 advisory diversion remains part
  of RoutePlan resolution; if it selects Guest, no Profile-local rule applies,
  and the gate can neither force a destination out of Guest nor suppress the
  preview escape contract.
- Safety stays prior: **Continue once** revalidates current Stage 0 hazards and
  the RoutePlan before navigating and never caches a bypass. Evaluation failure
  fails open with a visible unavailable-control notice.
- Ordering is therefore fixed at four stages — Stage 0 hazards, URL resolution
  (bang, then adapter), RoutePlan with Stage 1 diversion, then the Attention
  Gate. The resolver and the gate sit on opposite sides of routing and cannot
  see or influence each other. Dunton for Chrome implements none of this.

## Consequences

### Positive

- The browser gets a user-friendly default without collapsing identity into
  work context: a person works in a named, identity-stable Window rather than
  auditing individual tabs.
- A Project can span Profiles while each Window remains in one stable,
  Profile-labelled environment. Spaces on the same Profile intentionally share
  that environment.
- Profile changes are inspectable and recoverable, reducing accidental
  cross-account activity without over-announcing deliberate named-space work.
- The system remains compatible with local-first Project portability,
  Profile-scoped history, and least-authority agent Runs.
- Browser-only capabilities are sharply distinguished from extension
  approximations.

### Negative

- A Project/space binding model, Window containment, and route resolver add
  Browser-Core state and UI complexity.
- Cross-Profile browser history, sessions, and extension state remain
  intentionally fragmented; the model makes that legible but does not merge
  them.
- Cross-space comparison uses separate Windows, which is a deliberate spatial
  constraint rather than a mixed tab-strip convenience.
- New installs are deliberately less magical: until a person creates an
  origin-to-space rule, external links open in a Profile's General space rather
  than being inferred into a Project. This is an accepted onboarding cost for
  avoiding accidental Project and identity routing.
- Profile migration, safe Run leases, persistent-context distinction, Glance
  containment, and Profile-loss quiescence require platform-specific
  engineering and security validation.
- The drafted BrowserHost contract still needs proof against real browser
  lifecycle, routing, Window containment, and isolation behavior.

## Revisit when

- user research shows that General-space external fallback or first-space
  creation causes unacceptable onboarding friction or wrong-identity incidents;
- user research shows named spaces or separate identity-stable Windows obscure
  rather than clarify ordinary multi-Profile work;
- Chromium’s profile/context APIs cannot prove persistent-context fidelity,
  immutable Window containment, or safe Profile-loss quiescence; or
- collaboration needs a portable logical identity-policy model without ever
  exporting browser credentials.
