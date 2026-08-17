---
surface: browser
status: proposed
date: 2026-08-14
amended: 2026-08-17
---

# Browser contexts, browsing spaces, and routing

## Decision in brief

Dunton Browser makes Project-aware browsing legible without confusing work
context with identity. A **Profile** remains the rare, long-lived identity and
security boundary. A **Project** remains the durable, portable work boundary.
A local **Browser Context** is the browser-host container in which a View runs.

A persistent, Profile-backed Browser Context is shown to the person as a
**named browsing space**. A Project browsing space has a Project association;
a Profile's **General** space has none and keeps ordinary browsing outside a
Project. Browsing spaces are local browser state, not a fifth durable Project
primitive or DPPS data.

> Profiles isolate; spaces organize.

A space inherits all of its backing Profile's cookies, sessions, passwords and
passkeys, history, extensions and extension data, permissions, certificates,
downloads, cache, service workers, and policy. Two spaces on the same Profile
share that state completely. A space organizes routing and Windows; it never
partitions or transfers Profile state. Every named-space label renders its
backing Profile in text, and no UI may imply that two same-Profile spaces use
separate signed-in identities or extension sets.

Every executable browser action has one named source space and every executable
RoutePlan has one destination contextId. A Browser Window is bound to exactly
one Browser Context for its lifetime; its tabs, panes, splits, and Inline
Glances all have that exact context. A Window never mixes spaces. This gives a
person a stable identity-bearing place to work instead of requiring them to
audit each tab.

## Why this is a browser feature

The extension can remember a Project for a Chrome window and can suggest a
route, but it cannot own pre-navigation routing, Browser Contexts, Profile
storage, immutable Window containment, or default-browser handoff. Dunton
Browser can. This remains a browser-scoped feature that builds on, rather than
changes, the extension wedge.

The model must remain legible:

| Object | User-facing purpose | Security/storage role |
| --- | --- | --- |
| Profile | “Which browser identity am I using?” | Long-lived browser cookies, sessions, passkeys, extensions, certificates, history, and policy. |
| Project | “What durable work am I doing?” | Portable work graph; never owns browser credentials or storage. |
| Browsing space | “Which named browser place am I working in?” | User-visible projection of one persistent Profile-backed Browser Context; organizes Windows and inherits, but never partitions, its Profile's state. |
| View | “Where am I looking now?” | Local tab/pane/split state inside one Browser Window and Context. |
| Browser Context | “Where can this action run?” | Host-local container: persistent Profile-backed for a named human space, disposable/restricted for a Run. |
| Run | “What bounded work is being done?” | Time-bounded execution with explicit capabilities, target, and review. |

Terms follow [ADR-0004](../decisions/ADR-0004-profile-project-view-run.md),
[ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md),
and the [browser-first architecture](../architecture/07-browser-first-platform.md).

## Product outcome

A person should be able to:

- resume a Project in a visibly named space, including one backed by a different
  Profile, without changing identity beneath an existing Window;
- recognize the space and backing Profile before a sign-in, permission prompt,
  credential use, or Run lease;
- work with several Projects under one Profile while understanding that their
  sessions, history, and extensions are shared by that Profile;
- use an external link in a safe General space until they deliberately create
  an origin-to-space rule; and
- use a temporary Glance or Scratch context when the destination is not yet
  safely determined.

## Primary experience

### Create a browsing space, not an ambient identity

Creating a Project does not create or copy a Profile. When a Project needs its
first browser action and has no usable Project space, Browser Core presents a
small, explicit choice of an existing Profile and creates a named space under
it. This can be a low-friction action such as **Use Personal Profile**, but it
is never silent inheritance of whichever Profile happened to be active.

The person may instead choose ordinary browsing in a named General space. A
General space is a persistent Profile-backed context with no Project
association; it is the safe, intentional destination for unruled external
links. Disposable, restricted, and off-the-record contexts are not named
spaces, defaults, resume targets, or archive-restore targets.

A Profile can serve many Project and General spaces. Choosing a new Profile is
therefore always part of creating or selecting a named space, not a way to
retarget the current Window. The **Browsing spaces and Profile management**
surface groups spaces under their backing Profiles. Selecting a space focuses
or opens its Window; selecting a bare Profile is management only—inspect,
create, import, delete, or begin explicit space creation.

### Work in identity-stable Windows

Each Browser Window is created with one contextId, immutable for the Window's
lifetime. Every normal tab, native conversation tab, pane, split, and Inline
Glance in it must have that exact context.

- A horizontal tab strip can never mix Work and Client spaces.
- A split is always within one space.
- Project/space switching focuses or opens a target-space Window; it never
  changes the identity, storage, or extension set beneath tabs in the current
  Window.
- Cross-space comparison means two Windows, each stable and fully labelled.
- Dragging, promotion, pop-ups, extension-created tabs, restore, or other host
  actions that would cross a context create a new target Window or ask; they
  never adopt a live renderer into another Window.

This spatial rule does not make spaces isolation containers: two different
Windows on spaces backed by the same Profile still use the same Profile's
storage and extensions.

### Resume a Project without surprise

Project resume selects one last-active usable named space, or an explicit
user-visible default when there is no usable last-active space. The resume
control is silent only when it names the exact destination, for example
**Resume in Client — Contoso (Work Profile)**. A control that hides its target
must reveal it, ask, or use the resolver-selected route announcement.

The chosen space's Windows are focused or opened. Other spaces remain intact;
they are not merged into the chosen Window or resumed under another Profile.
Profile/session resume restores only that Profile's own spaces and cannot
override Project-resume selection.

### Hand off links predictably

For every navigation, Browser Core creates a local RoutePlan. A resolved plan
has one destination contextId, placement, and rationale; Profile and Project
are derived from that context rather than duplicated as independently editable
route fields.

    named source space + target Browser Context + placement + rationale

Resolution follows this order:

| Priority | Signal | Behaviour |
| --- | --- | --- |
| 1 | Direct person selection of a labelled named space or explicit Run target | Open exactly in that target context. |
| 2 | Saved explicit origin-to-space rule | Use the named target context. |
| 3 | Link-origin inheritance | Keep the exact source View context. |
| 4 | Explicit Project resume/default choice | Use the visibly named Project space. |
| 5 | Unruled external navigation | Use the current or last-active Profile's General space; never infer a Project. |
| 6 | Semantic signal | Offer a named-space suggestion only; it never decides identity or creates a rule. |
| 7 | Ambiguity, unavailable target, or policy conflict | Ask, or use an explicitly selected temporary placement. |

The normal direct path is quiet. Selecting **Open in Client — Contoso (Work
Profile)** has already communicated the choice. An inbound link, OS/protocol
handoff, saved rule, or other resolver-selected identity-relevant route instead
names its target space and backing Profile, explains the rationale, and offers
undo. The announcement exists for a decision the resolver made on the person's
behalf, not for ordinary deliberate navigation.

If an origin rule and requested target disagree, the route is a conflict, not a
tie-breaker. The prompt offers **Open once in…**, **Always open links from this
origin in…**, **Keep using General**, **Open in Glance**, and **Cancel**. It
shows the target named space and backing Profile, whether the rule is one-time
or remembered, and exactly what will be remembered. It does not inspect or
surface session state for the origin as routing evidence.

#### The deliberately less-magical first week

Until a person makes an origin-to-space rule, external links land in a
Profile's General space rather than an inferred Project. This is an accepted
onboarding cost, not breakage: Dunton refuses to infer a Project from page
content, history, login state, Profile name, or classifier output. The external
handoff surface explains the choice once, non-blockingly, and makes the three
safe next actions easy: **Open once in…**, **Always open links from this origin
in…**, or **Keep using General**.

### Treat provisional links as Glances

**Glance** is a browser-only, host-local temporary View, not a Resource,
Scratch Project, or portable record. Every Glance resolves to one Browser
Context before navigation.

| Form | Entry | Context rule |
| --- | --- | --- |
| Inline Glance | A person modifier-clicks a link or chooses **Open in Glance** inside a View. | Inherits the source View's exact context. A rule for another space opens separately, never inline. |
| Window Glance | An external app, OS/protocol event, or global quick lookup opens a link. | A compact Window bound to the RoutePlan target context for its lifetime. |

Window Glance uses the same General-space fallback as other unruled external
links. Its route explanation follows the direct-versus-resolver-selected rule.
Live promotion and split comparison remain in the Glance's exact space. A
different-space choice opens a fresh page there and leaves live session, form,
scroll, media, and renderer state untouched until the person closes the source.

Closing or archiving a Glance does not capture a Resource, classify a page, or
write portable Project state. The Window Glance Archive is browser-local: it
keeps URL, title, origin, timestamps, and an opaque Browser-Core-local source
context reference. It restores only to that exact available space; temporary
Profile unavailability suspends it, and Profile deletion destroys it. It never
becomes Runtime, Steward, model, DPPS, sync, or routing data.

Duplicate detection is canonical URL plus target contextId, rather than URL and
Profile. The same URL in two spaces is not a duplicate, including when those
spaces share a Profile, because foregrounding the other Window would break the
spatial identity promise. See the [Glance charter](../features/glance/README.md)
for lifecycle and BrowserHost proof requirements.

### Space bindings, lifecycle, and local provenance

Origin-to-space rules and Project defaults are device-local Browser-Core policy.
They target opaque local Browser Context references, not raw Profile data. A
Steward may propose one but cannot create it silently. Changing a rule affects
future routing only; it never moves data, merges Profiles, logs a person out,
or changes a live Window's identity.

If a Profile is temporarily unavailable, its spaces become unavailable and
Browser Core freezes or closes their renderers. It never silently re-points a
space, Window, rule, archive entry, or Resource opening hint to another Profile.
If a Profile is deleted, deletion is total: preflight names affected spaces,
Windows, rules, Glance archive entries, and local capture-space opening hints;
confirmation destroys them. The durable Project and its Resources remain, but
have no retained route back to the deleted Profile.

A portable DPPS Resource never records its capture space, Browser Context,
Profile, Window, or a reversible equivalent. After successful Resource receipt,
Browser Core may keep a device-local ResourceSpaceOrigin sidecar with an opaque
source context reference. It is not a DPPS field, Runtime input, model context,
export, sync item, or resolver tier. Opening from a View inherits that View's
space; Working Set and Project restore choose one destination space before
opening selected Resources; the sidecar can offer an explicit **Open in capture
space** action only. The sidecar is suspended on temporary unavailability and
destroyed on Profile deletion.

## Agent and integration boundary

A Steward is Project-scoped, not a cross-space browser observer. It may read
durable Project data and Browser-Core-provided, sanitized local space metadata
such as an opaque handle and lifecycle state. It may not read or aggregate page
content, DOM, URL/title/history, cookies, sessions, passwords, downloads,
permissions, extension inventory/data, or Profile storage across spaces.
Browser-owned chrome may show a person a Profile-derived label; shared Project
UI, Runtime, and Steward receive no raw Profile identifier or display data as
Project context.

Every browser action proposed by a Steward originates from a named space. A
Worker Run receives one named source space plus an explicit leased target when
human Profile access is needed. Its default Browser Context is disposable or
restricted; it cannot reach the active Window, an arbitrary same-Profile space,
or an all-spaces-in-this-Project grant by proximity. Browser Core validates the
resolved target, while Runtime validates Project policy and records the receipt.

The shared BrowserHost and Runtime contracts expose these actions only through
scoped typed commands. Dunton does not provide a general API or MCP tool that
enumerates raw browser storage, exports a session, obtains Profile inventory,
or gives an agent an unbounded logged-in Profile. A local integration is
opt-in, loopback-only by default, capability-scoped, and revocable.

## Privacy and safety boundary

This feature is intentional context organization and identity isolation, not
anti-detection. Dunton will not build or market:

- fingerprint spoofing, rotation, or identity masking;
- CAPTCHA, anti-bot, anti-fraud, or account-enforcement bypass;
- account-ban avoidance, mass multi-account operation, or proxy rotation;
- automatic copying of authenticated sessions, passwords, credentials, or
  extensions between Profiles; or
- hidden browser telemetry, remote control, or cloud synchronization of
  browsing data.

Per-Profile network settings, if ever introduced, must be explicitly
user-supplied, visibly active, and reviewed separately. They are not part of
this feature's MVP.

## Browser-only requirements

- Storage, permissions, extensions, downloads, history, cache, service workers,
  and session restore state remain isolated by Profile, not by Project or space.
- Every named-space label displays its backing Profile; every Window contains
  exactly one Browser Context.
- Route resolution occurs before navigation. A resolved human RoutePlan has one
  non-null destination contextId; popup, protocol, OS-open, extension-initiated
  tab/window, Glance, and restore paths obey the same containment rule.
- Extension-created tabs/windows inherit their initiating Window's context. If
  the host supplies only a Profile, Browser Core resolves that Profile's General
  space or asks; it never picks an arbitrary same-Profile Project space.
- Resolver-selected cross-Profile routes have a visible rationale and undo.
  Deliberate controls labelled with their exact target space are silent.
- Browser Profile import is explicit and least-sensitive by default. Importing
  sessions, cookies, passwords, or extensions requires separate confirmation
  and a result screen; failures must not abort the full batch.
- BrowserHost proof against a real host is required for persistent-context
  fidelity, immutable Window containment, Profile-loss quiescence, Glance
  closure, and actual extension isolation.

## Dunton for Chrome boundary

Dunton for Chrome may remember a Project per Chrome window, display a proposed
route, and open a person-selected target where Chrome permits. It must not claim
native named-space containment, pre-navigation routing, Profile/container
isolation, default-browser handoff, Profile import, or Window Glance behavior.
Those capabilities remain Dunton Browser-only.

## Acceptance criteria

- A Project with no named browsing space asks for an explicit Profile/space
  choice before its first browser action; it never silently inherits an active
  Profile.
- A person can resume a Project in a visibly named last-active/default space
  without mutating the current Window.
- Browser chrome makes the current named space and backing Profile legible,
  without claiming storage isolation between spaces on one Profile.
- Tabs, splits, Glances, pop-ups, restores, and extension-created tabs cannot
  leave a Window with mixed contexts.
- A direct named-space selection is silent. A resolver-selected identity route
  names its destination/rationale and offers undo.
- An unruled external link opens in a Profile's General space and clearly offers
  the safe one-time and remembered routing choices.
- A Resource's portable provenance contains no Profile, space, or Window data;
  local capture-space hints cannot survive Profile deletion.
- A Steward/Worker cannot read cross-space browser content or storage, or use a
  same-Profile space without an explicit target and normal lease.
- The extension's feature list and UI do not imply browser-only isolation or
  default-browser control.

## Delivery sequence

1. **Space and Window foundation:** persistent Context eligibility, explicit
   space creation, Profile-labelled chrome, General spaces, and immutable
   Window containment.
2. **Safe routing:** destination-context RoutePlan, origin-to-space rules,
   external-handoff onboarding, resolver explanation/undo, and Window Glance.
3. **Lifecycle and recovery:** Project/space resume, Profile-loss quiescence,
   Glance archive, local Resource opening hints, Profile management, and
   migration/import.
4. **Scoped automation:** disposable Run contexts, named source/leased target,
   capability-scoped local integration, and audit/revocation controls.

## Sources

- [Donut Browser product overview](https://donutbrowser.com/) — local
  persistent profiles, groups, per-profile storage, link routing, and privacy
  positioning.
- [Donut profile import documentation](https://donutbrowser.com/docs/profile-import/) —
  explicit migration, preview/configuration, per-item progress, and results.
- [Donut MCP documentation](https://donutbrowser.com/docs/mcp/) — low-friction
  local integration as a pattern, adapted here with Dunton's stricter
  capability model.
