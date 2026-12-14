---
page: 43-per-profile-isolation
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 43 — Per-Profile isolation

## Purpose

Make the actual isolation boundary visible. Storage, permissions, extensions,
downloads, history, cache, service workers, and session-restore state remain
isolated by **Profile** ([product/09](../../product/09-browser-contexts-and-routing.md)
§ Browser-only requirements). A browsing space organizes Windows and routing;
it does not partition any of those things.

> Profiles isolate; spaces organize.

Two spaces on the same Profile share that Profile's cookies, sessions,
passwords/passkeys, history, extensions and extension data, permissions,
certificates, downloads, cache, service workers, session restore, and policy
completely. Every named-space label renders its backing Profile in text. No
surface may imply that two spaces are separate identities merely because their
Project labels differ.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Opening Profile settings, a storage/privacy surface, Browsing spaces and Profile management, or any list that could plausibly span Profiles. |
| Visible content | The Profile every listed item belongs to; what is isolated; same-Profile space-sharing explanation; storage usage per Profile; and explicit statement that no listed surface aggregates across Profiles. |
| Allowed actions | Inspect per-Profile storage; clear one Profile's data; manage that Profile's permissions/extensions; manage spaces that inherit it; make the Profile Protected (Locked, or Hidden and locked) and lock it now; temporarily disconnect/recover; delete the Profile. |
| Identity and route | Every isolation surface is scoped to exactly one Profile. Switching scope is explicit; selecting another space focuses/opens its Context-bound Window and cannot make a Profile-wide list look partitioned by Project. |
| Preserved data | Browser storage and the local identity topology are Profile-local Browser-Core state. None is Project data and none enters DPPS. |
| Durable owner | Browser Core owns every listed isolation boundary and loss transition. |
| Recovery / next state | `inspect → clear one type → confirmed`; `profile unavailable → quiesce affected renderers`; `exact Profile returns → recover`; `delete Profile → named total local teardown`. |
| Focus / accessibility | Conventional settings surfaces; Profile scope is stated at the top of every list, not implied by an icon. Deletion lists its exact consequences before confirmation. |

## Required states

- **Scoped list** — every storage, history, download, permission, extension,
  cache, and session list names its Profile. There is no “all Profiles” view.
- **Same-Profile spaces** — when a surface shows space labels, state that all
  listed spaces inherit the same Profile state. There is no per-space cookie,
  history, password, extension, or permission partition.
- **Storage usage** — per Profile and type, understandable without a
  developer's vocabulary.
- **Clear data** — scoped to one Profile and type, confirmed with consequences
  such as signing out. Clearing it affects every space that inherits that
  Profile; it is not a Project-scoped clear.
- **Permissions** — site permissions are per Profile; the same site may have
  different grants in different Profiles. That is correct, not a conflict to
  reconcile.
- **Extensions** — installed, permissioned, and stored per Profile
  ([05](05-extension-compatibility.md)). Every same-Profile space uses the same
  extension set; changing spaces does not change it beneath a Window.
- **History and downloads** — each remains Profile-scoped first. A local
  Project/space attribution may be shown only inside its Profile scope; it is
  never a cross-Profile aggregate ([60](60-project-aware-history.md),
  [61](61-project-aware-downloads.md)).
- **Session restore** — restores only into the originating Profile's Contexts
  and Windows; it never cross-assigns or mutates a Window's Context.
- **Ephemeral contexts (later, gated)** — one off-the-record Private context
  exists per Profile, shared by all that Profile's Private windows and
  destroyed at last close; Guest contexts belong to no Profile. Neither is
  restored, listed in history or suggestions, or ingested by the Profile
  Library; orphaned ephemeral storage is destroyed on next start. A locked
  Protected Profile quiesces its Private windows with every re-lock
  ([RFC-0007](../../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md)).
- **Personas (later, gated)** — inside one Profile, a Persona isolates
  website sessions only: cookies and origin-bound site storage. History,
  bookmarks, passwords, extensions, permissions posture, downloads,
  network identity, and fingerprint stay Profile-shared, and this surface
  says so. **Sign out everywhere (this Persona)** clears one Persona's
  store without touching siblings or the Default session; Persona deletion
  destroys its isolated store after a preflight; Profile deletion and
  re-lock subsume every Persona
  ([RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md)).
- **Protected Profile (later, gated)** — a Profile may be **Locked** or
  **Hidden and locked**, never hidden-but-unlocked. The setting is made here,
  on the Profile, and the surface states plainly that it protects against
  casual use of an unlocked device — not against anyone who can authenticate,
  the OS, malware, websites, or the network — and that downloaded files remain
  ordinary user files.
- **Locked Profile** — its label and lock state are visible; no protected
  page, title, tab count, thumbnail, suggestion, history, download name, or
  capture provenance renders before authentication. Every Window, tab, pane,
  Glance, and restore record of the Profile locks together and unlocks
  together. Re-lock on restart, device lock/sleep, timeout, and **Lock
  protected spaces now** is mandatory; re-lock on focus loss or space switch
  is configurable with a grace period.
- **Hidden and locked Profile** — absent from every list on this page and
  from launchers, search, recents, previews, resume targets, and route
  suggestions. It is reachable only through the always-present neutral
  **Hidden spaces** entry ([11](11-browsing-spaces-and-profile-management.md)), which authenticates
  before disclosing a name, count, icon, or Project association. Offered only
  after the RFC-0004 surface-leak audit passes.
- **Temporarily unavailable Profile** — affected Contexts become unavailable;
  Browser Core freezes or closes live Windows, tabs, panes, and Glances before
  they can navigate, submit, download, upload, invoke extensions, or use
  cached authority. Dependent rules and local capture-space hints are suspended
  until the exact Profile returns; nothing is silently re-pointed.
- **Profile deletion preflight** — names Profile storage, Profile-backed
  Contexts/spaces, Windows/renderers, Glance archives, saved route rules/local
  bindings, local route-decision records, and `ResourceSpaceOrigin` sidecars
  that will be destroyed. It separately states the treatment of downloaded
  files, which remain ordinary user files unless the person explicitly includes
  them in deletion.
- **Profile deleted** — on confirmation, Browser Core atomically destroys every
  Profile-derived local record named above. Durable Projects and ordinary DPPS
  Resources remain, but no orphaned Context, route, archive, or capture-space
  hint asserts a route back to the deleted Profile.

## Boundaries

No surface aggregates cookies, sessions, credentials, passwords/passkeys,
storage, extensions, permissions, history, downloads, cache, service workers,
or session-restore state across Profiles — not for the person, a Run, a local
integration, or an MCP tool. Dunton provides no general API to enumerate raw
browser storage or export a user session.

Per-Profile network settings are out of MVP scope. If ever introduced, they
must be explicitly user-supplied, visibly active, and separately reviewed;
they cannot be inferred from a Project or space.

Protected Profile state — lock, hide, unlock, configuration, and key material
— is Browser-Core-local and device-local. It is never DPPS data, Project
metadata, Runtime input, or automatic sync state, and it grants no authority
to a Run, extension, or integration. A capture from a protected space into a
Project Thread is ordinary visible Project content; only its browser-side
provenance is redacted while locked.

## UX laws

- **Law of Common Region** — isolation is containment. Use bounded Profile
  regions literally, and do not use Project cards to imply storage containment.
- **Jakob's Law** — privacy and storage settings have strong conventions.
  Deviating here reads as hiding something.
- **Aesthetic–Usability Effect, inverted** — a beautiful surface that obscures
  Profile scope is worse than a plain one that states it. Clarity outranks
  polish.

## Open challenges

- **B13 — settings and isolation density** (primary): global tree with a scope
  selector vs per-Profile surface vs inline-in-context.
- **B2 — identity indicator**: lists and space labels must state their backing
  Profile in text.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make isolation visible, including the equally important truth that
> two spaces on one Profile are *not* isolated from one another.
>
> **Layout.** Every list states Profile scope in text at the top. Render a
> Work Profile containing two Project spaces and its General space, then a
> separate Personal Profile. Show why no “all Profiles” option exists.
>
> **Content.** Include storage usage, permissions where the same site has
> different grants in two Profiles, extensions, history/download scope, clear
> data consequences across same-Profile spaces, temporary Profile loss, and a
> deletion confirmation naming every local record destroyed and the separate
> treatment of ordinary downloaded files.
>
> **Audience.** A privacy-conscious person who looks for aggregate views and
> wants to know whether two client spaces are actually separate logins.
>
> **Variations.** One variation per **B13** option. For each, answer visually:
> which Profile am I looking at, and what would clearing or deleting it affect?
>
> **Must hold.** No cross-Profile aggregate for a person, Run, local
> integration, or MCP tool. Same-Profile spaces share storage. Different grants
> per Profile are correct. Profile deletion leaves no Profile-linked local
> routing/capture residue.
>
> **Later layer (do not design yet).** Protected Profiles — Locked, and Hidden
> and locked — are accepted but gated. If a variation shows one, a locked
> Profile renders only its label and lock state, and nothing on the page names
> a hidden Profile before authentication.

## Contract links

- [state contract](state-contract.md)
- [05 — Extension compatibility](05-extension-compatibility.md)
- [40 — Browsing-space binding manager](40-profile-binding-manager.md)
- [41 — Profile groups and space resume](41-profile-groups-and-resume.md)
- [53 — Brokered browser actions](53-brokered-browser-actions.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
