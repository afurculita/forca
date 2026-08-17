# ADR-0012: Profile-bound Browser Contexts and safe link handoff

**Status:** Proposed

**Date:** 2026-08-14

**Amended:** 2026-08-17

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
2. Define **Browser Context** as a local browser-host container. Persistent
   human contexts are Profile-backed; agent contexts are disposable or
   restricted. A Browser Context can associate with a Project but does not own
   canonical Project semantics.
3. Store Profile Bindings as local browser policy. A Project may select one
   default local Profile and explicit origin-specific Profile Bindings. Bindings
   contain opaque local references only; raw browser storage and credentials
   never enter DPPS.
4. Resolve every browser navigation into a visible RoutePlan containing the
   Project, Profile Binding, Browser Context, placement, and rationale. An
   existing, explicit user binding may route across Profiles; ambiguous or
   inferred routes must ask or use Glance/Scratch rather than silently changing
   identity.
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

- If a Profile becomes temporarily unavailable, each affected Project space
  becomes an **unavailable tombstone**. Browser Core freezes or closes its live
  renderers and offers explicit repair; it never silently re-points that space
  to another Profile.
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
Profile's General space rather than being inferred into a Project. The external
handoff surface must explain this once, non-blockingly, and offer `Open once
in…`, `Always open links from this origin in…`, and `Keep using General`; it
must not infer a Project from page content, history, login state, Profile name,
or classifier output.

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

- user research shows that default Profile inheritance is confusing or causes
  wrong-identity incidents;
- user research shows named spaces or separate identity-stable Windows obscure
  rather than clarify ordinary multi-Profile work;
- Chromium’s profile/context APIs cannot prove persistent-context fidelity,
  immutable Window containment, or safe Profile-loss quiescence; or
- collaboration needs a portable logical identity-policy model without ever
  exporting browser credentials.
