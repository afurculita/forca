---
surface: browser
contract_status: accepted
delivery_status: gated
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
| Inline Glance | A person holds a link (or force-clicks it) or chooses **Open in Glance** inside a View. | Inherits the source View's exact context. A rule for another space opens separately, never inline. |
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

### Protected Profiles

A Profile may be **Protected**. Protection is a device-local Browser Core
state of the Profile, never of a space or Project: because same-Profile
spaces share storage completely, a lock on one space would be an interaction
gate that leaves history, autocomplete, cookies, passwords, downloads, and
extension state readable through its siblings. A person who needs a protected
Project browsing environment binds that Project's space to a Protected
Profile; one Protected Profile may back several spaces, and independently
protected work needs its own Profile.

A Protected Profile has two composable states and no third:

- **Locked** — the Profile and its spaces stay visible with a lock state;
  opening any of them authenticates first and reveals no protected content
  before success.
- **Hidden and locked** — the Profile and all its spaces are absent from
  launchers, search, recents, previews, resume targets, and route
  suggestions. A neutral **Hidden spaces** row, present on every installation
  whether or not anything is hidden, authenticates before it discloses a
  name, count, icon, or Project association. There is no hidden-but-unlocked
  state, and no secret gesture, disguised control, or undocumented URL.

Lock state is Profile-wide: every Window, tab, pane, Glance, and restore
record of a Protected Profile locks together, and unlocking one space unlocks
every space on that Profile. Re-lock is mandatory on browser restart, device
lock or sleep, a bounded inactivity timeout, and an explicit **Lock protected
spaces now** action; re-lock on focus loss or on switching to a non-protected
space is configurable with a grace period, because a protected desktop Window
commonly sits beside ordinary Windows.

Authentication is the platform authenticator by default. To be more than a
browser-process gate, the Profile's encryption key is wrapped by that
authenticator (a Secure Enclave / TPM-backed keychain item requiring user
presence or biometry); an independent PIN exists only if it derives a
separate key. Where the host can provide neither, product copy says "locked",
not "protected at rest".

While locked, Browser Core redacts every browser-owned surface the Profile
touches: tabs and restore records, history and suggestions, titles and
favicons, downloads and notifications, Profile-scoped extensions,
origin-to-space rules and resume targets, Glance archives and capture-space
hints, the browser-side provenance of Project Thread captures, and
cross-device sync until another device is explicitly enrolled and
authenticated there. Protected and hidden status, unlock state, lock
configuration, and key material are never DPPS fields, Project metadata,
Runtime inputs, model context, exports, or automatic sync state. An explicit
capture from a protected space into a Project Thread produces ordinary,
visible Project content — the browser says so at capture time — and only the
capture's space/Profile provenance is redacted while locked. An unruled
external link never silently unlocks or routes into a Protected Profile, and
no Steward, Worker, Runtime, extension, or local integration gains authority
from a Profile's lock state. Hiding browser context is never represented as
hiding the Project, its Runtime records, or its Open Project Vault.

The threat model is casual access to an unlocked device or browser. A
Protected Profile does not protect against a person who can satisfy the
chosen authentication, the OS or device administrator, malware, forensic
extraction, enterprise monitoring, websites, or network observers, and the
product must not say "invisible" or "secure against anyone". Delivery is
gated: a visible Locked prototype first, Hidden and locked only after a
surface-leak audit proves no material metadata leak; the gates are recorded in
[RFC-0004](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md).

### Ephemeral browsing: Private and Guest windows

Every Project offers two kinds of ephemeral browsing over the existing
`persistent: false` Context branches — no new primitive. A **Private
window** derives from one named space's backing Profile with engine
off-the-record semantics (`profile-backed`, `persistent: false`): a fresh,
empty cookie jar that never starts signed in; saved passwords and autofill
offerable on explicit use; bookmarks readable but never created from
off-the-record activity (ADR-0025); extensions per the off-the-record
allow posture; nothing written to history or suggestions. A **Guest
window** (`disposable`, `profileId: null`) is a blank identity that shares
nothing with any Profile. Ephemeral contexts remain never named spaces,
defaults, resume targets, or archive-restore targets, and session restore
never revives one.

A Project-launched ephemeral window carries the Project's `projectId` as
an organizational association only — labelled **Private — Contoso (Work
Profile)** or **Guest — Contoso**, listed in the Project's window set
while open, gone with the context. Each kind has a distinct, consistent
visual identity beyond its label, and every entry point pairs the two
choices with a one-line capability hint; launchers present ephemeral
actions as one group inside the unified "Open in…" system. Entry points
are the per-space row (Private only — Guest derives nothing from a
space), the Project-level actions, in-Window **Reopen this tab in Private
/ in Guest**, the link context menu, and the routing ask. All open fresh
loads; nothing transfers from a live renderer.

Cardinality is defined, not implied: one off-the-record context per
backing Profile, shared by all its Private windows and destroyed when the
last closes — and the UI surfaces "one private session per Profile"
whenever Private windows from different Projects coexist, because a
Project label never implies per-Project isolation. A Guest action creates
a fresh disposable context destroyed with its last window (link previews
coalesce per § Guest-first link preview). Closing a multi-tab ephemeral
window confirms once; crash or restart destroys orphaned ephemeral
storage before any UI.

Handing the device to another person is a separate affordance, not a
Project window: **Hand this device to someone** opens an unassociated
Guest (`projectId: null`, plain **Guest** label, no capture affordance,
no Project surface reachable) over a neutral backdrop, with an explicit
**End guest session** that returns to a neutral surface and visibly
confirms that everything from the session was erased.

Explicit capture from a Project-associated ephemeral window into a
Project Thread (ADR-0024) produces ordinary, visible Project content; the
receipt names the context kind, and no persistent Bookmark or sidecar
arises from ephemeral activity. A Private window opened from a Protected
Profile requires unlock and quiesces on every re-lock; a Guest window
needs no unlock. Ephemeral existence, count, and content are
browser-local — never DPPS fields, Project metadata, Runtime inputs,
model context, exports, or sync state — and no agent or integration gains
authority from an ephemeral context. The honest scope is "no browser
session state is retained": downloads on disk, clipboard, printing,
external-application launches, server-side records, and extension
spanning storage outlive the context, and the product says so. Delivery
is gated on the host proofs recorded in
[RFC-0007](../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md).

### Guest-first link preview

Link safety is two-stage, and the stages have different authority.
**Stage 0 — navigation hazards** runs before routing resolution for every
navigation source and is never suppressed by any rule, selection, or
inheritance: externally delivered `javascript:` URLs are refused
outright, external top-level `data:` navigations are refused, and a
credential-bearing URL is refused with **Open without the embedded
password** as the primary recovery (an explicit per-navigation proceed
remains; nothing is remembered per-origin). The engine's Safe Browsing
interstitial stays authoritative and is never routed around. There is no
hazard allowlist: origin-to-space rules remain routing preferences, never
a security surface.

**Stage 1 — advisory diversion** applies only at the unruled tail of the
resolution ladder: when a deterministic, browser-local advisory signal
fires, the link opens in a **guest preview** — a Guest window with a
preview bar — instead of the General-space-or-ask tail. The unknown page
sees a stranger. The v1 signal families are platform safety verdicts,
URL-shape heuristics (lookalike origins, link-text/destination mismatch,
reviewed tracker-redirect patterns), source-class rules (a cross-origin
navigation leaving a configured webmail/chat origin skips priority-3
inheritance and proceeds to tail evaluation — saved rules still win, so
ruled destinations never preview), and opt-in first-seen origin, which
queries exactly one Profile and never a locked one. Signal-evaluation
failure produces no verdict; Stage 1 fails open to today's behavior, and
no model sits in the routing path.

The escape contract governs Stage 1: every diversion is escapable in one
action, explains itself (naming the signal that fired, with a consistent
per-family icon), and can be turned off at the level that fired — origin,
signal family, or the whole feature; single-navigation escape is
stateless. Reading requires no decision: the page is loaded and readable,
and the bar shows at most two visible actions — **Open in [destination]**
(single click, fresh load through the ordinary tail, destination and
reload named inline) — with rule creation ("Always open [origin] in
[space]", space only), target choice, and settings in an overflow. **Keep
browsing as guest** converts the window to an ordinary Guest window and
lifts the preview restrictions (downloads, permission prompts, and
external-protocol launches are blocked while in preview state).
Consecutive previews from one source coalesce as tabs in one disclosed
preview-session window. A saved rule targeting a locked space may offer
guest preview as its neutral fallback. Durable residue is exactly rules
the person created plus URL-free aggregate counters; there is no preview
history, per-URL suppression store, or verdict log. Delivery is gated on
the host spike and typed RoutePlan verdict extension recorded in
[RFC-0008](../rfcs/RFC-0008-guest-first-safe-link-preview.md).

### Profile-local Personas: several accounts in one space

A **Persona** is a persistent, Profile-owned site-session identity: a
separate store for cookies and origin-bound site storage inside one
Profile, with a human name, icon, and color. Personas answer the job of
being several signed-in accounts on one site at once — administer a tenant
while seeing the customer view, compare owner/editor/viewer states,
operate several client organizations — without the weight of a Profile or
a false promise from a space.

> Profiles own Personas; spaces consume them; tabs carry them.

A Persona isolates website sessions only. History, bookmarks and the
Profile Library, passwords and passkeys, extensions and their data,
settings, certificates, policy, downloads, network identity, and browser
fingerprint remain Profile-shared, and the product says exactly that:
**separate website sessions** — never "anonymous," "unlinked," or a
tracking-protection claim before RFC-0009's staged proof publishes. The
Profile's ordinary store is the **Default session**, presented as
**Default — {Profile name}**; people who never create a Persona see no new
chrome.

Tabs carry the selector. Every web tab has its Window's immutable
`contextId` and an additional `personaId | null`; panes of one split may
differ only at the Persona layer. Named spaces, Window containment, and
routing are unchanged: the RoutePlan resolves one destination space first,
then a subordinate session selection resolves within that space's backing
Profile — explicit choice, else source-tab inheritance (unconditional for
continuation flows: redirects, authentication pop-ups, every child tab),
else a site preference for newly initiated navigations only, else the
space default, else the Default session. An explicit "as" action always
wins; an open page is never silently rebound — every Persona change is a
fresh open. An ineligible space/Persona pair is non-executable and asks;
nothing substitutes, copies, or reparents a session.

The action grammar is **as**: New tab as…, Open link as…, Duplicate as…
(a fresh navigation with its consequence stated), Reopen as…, and Compare
as…. A **Cast** is a Profile-owned launcher recipe — an ordered Persona
group that opens one launch-time URL in each member as a comparison
layout; it stores no web state, and a role label such as "Admin" is the
person's name for it, never a verified authorization fact. Persona
identity stays legible at the point of action: persistent text-and-icon
badges (never color alone), focus-follows-identity in splits, notification
attribution that activates in the originating Persona, and an optional
group-tabs-by-Persona lens whose membership is computed from `personaId`,
never stored. A space holds presentation preferences only — pin, order,
hide, default, ask-every-time — which never own a Persona or override
resolution.

Sessions never cross Profiles: no cookie, token, storage, credential, or
login-state copy, including the later metadata-only Promote to Profile.
The registry and stores are Browser-Core-local — never DPPS, Project
metadata, Runtime input, model context, export, or sync state — and grant
no agent authority. Guest has no Profile and therefore no Personas; v1
mounts no Persona into Private windows. Dunton ships no pre-created
Personas: creation templates suggest job-shaped names (Admin, Client A),
and the Firefox/Zen activity set (Personal, Work, Banking, Shopping) maps
to Profiles and the Default session instead. Wrong-account use is the
product risk, so a sensitive-origin confirmation (a small static local
origin-category list, enabled by default and user-editable) fires when the
active Persona differs from the preferred one. Delivery is gated on the
eight proofs recorded in
[RFC-0009](../rfcs/RFC-0009-profile-local-personas.md) — Chromium
storage-isolation conformance first — and none of this exists in Dunton
for Chrome.

### The navigation pipeline

Four browser-local stages run between a person's input and a loaded page. They
were accepted separately and are stated here once, because their order is the
contract:

```text
omnibox or link input
  -> Stage 0  navigation-hazard checks                      (safety, never bypassable)
  -> URL resolution: bang -> platform adapter               (chooses the URL only)
  -> RoutePlan computation + Stage 1 advisory diversion     (chooses space and placement)
  -> Attention Gate                                          (allow, hold, or bound)
  -> native navigation
```

| Stage | Owns | Cannot do |
| --- | --- | --- |
| Stage 0 hazards | Blocking known-hazardous navigation | Be suppressed by any later stage or exception |
| URL resolution ([ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md), [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md)) | Producing one validated HTTPS URL plus an explanation | Choose a Profile, space, Persona, Project, View, Run, or capture |
| RoutePlan ([ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)) | One destination contextId, placement, Stage 1 diversion | See or be influenced by the resolver's internals |
| Attention Gate ([ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)) | Allowing, holding, or bounding an already-routed navigation | Route — no Profile, space, Persona, Project, Guest diversion, or alternative destination |

The resolver and the gate never see each other. Each explains itself on its own
attributed line, so a person can always tell which stage produced which effect.

### Direct-search bangs resolve before routing

A **Dunton Bang** is an explicit local alias that expands omnibox input into a
validated direct-search URL — `!wiki octopus` reaches Wikipedia's search
directly instead of costing a general-search hop first.

> The bang picks the URL; routing still picks the space.

Resolution happens in Browser Core *before* RoutePlan computation, and its only
authority is the destination URL. A bang never selects, infers, creates, or
unlocks a Project, Profile, identity, named browsing space, View, Run, agent
action, or capture. URL-shaped input wins before bang parsing, `!!` escapes to
a literal bang search, and an unknown, malformed, or ambiguous bang falls back
to ordinary default search rather than a near match or a substituted service.
The single carve-out is the reserved session modifier `!as`, which selects a
Persona after space and Profile routing have already resolved.

Core routes ship as a pinned, checksum-verified, HTTPS-only, validated browser
artefact rather than a live feed; a route that cannot be validated is not
shipped. Favourites, custom routes, and disabled routes are Profile-local
browser data on the same terms as bookmarks — never Project state, Steward or
Run context, or shared across a team — and they surface as a small **My Bangs**
shelf. Ranking may use explicit favourites and recency inside one Profile, and
never browsing history, page content, or agent memory.

Before navigating, omnibox completion shows a compact **Route Card** naming the
service and external host, the unaltered query, and the route's source (core,
favourite, or custom), with one-step actions to pin, disable, or search
normally instead. The resolver makes no network request of its own: there is no
Dunton proxy, redirect service, or query log, and resolving a bang creates no
durable Project, Run, capture, or bang-specific history record.

The accepted contract is
[ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md); delivery
stays gated and unscheduled.

### Platform adapters add controls inside URL resolution

A **platform navigation adapter** is a reviewed, first-party, browser-local
descriptor for one platform — Google, YouTube, X, and Amazon at launch. It
takes explicit input and returns one validated HTTPS URL plus a visible
explanation, or a typed failure.

> The adapter enriches the URL; it never widens the bang's authority.

Every claimed capability carries a support class. `documented` and `verified`
controls may be encoded into the URL; `advisory` controls are explained but
never implied to have changed it; `unsupported` controls are hidden or stated
unavailable. An adapter never silently downgrades an encoded control — when
health validation fails, the Route Card names the fallback and drops the claim.
Facebook, Instagram, and TikTok ship plain routes with advisory controls only
until they pass the same evidence gates.

The Route Card shows the final hostname, the action, the unaltered query or
recognised identifier, locale or marketplace, encoded controls, advisory
controls distinguished, and route source with fallback state. **First use of a
platform adapter always shows the Route Card**, including for a recognised
identifier such as an ASIN.

**Explore elsewhere** may propose a Route Set: an ordered, transient set of at
most five candidate cards sharing one unaltered query. It opens nothing
automatically — each navigation is a separate person action with a fresh
RoutePlan — and it expires with the View, writing no Project, history-like
record, or causal graph.

An adapter reads no page, DOM, selection, history, cookie, login state, Profile
inventory, or destination result, and having one neither enables nor
prioritises a later Site Lens on the same platform. The accepted contract is
[ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md); delivery
stays gated and unscheduled.

### Attention Controls hold a routed navigation, and never reroute it

An **Attention Control** is a Profile-local rule the person explicitly created
over an origin, hostname, URL surface, or a group of those. The **Attention
Gate** evaluates the destination Profile's rules *after* the RoutePlan is
final, and returns allow, hold, or bounded-allow.

> The gate can stop a navigation. It can never send it somewhere else.

A hold page opens in the already-selected context. Guest has no Profile and
skips Profile rules entirely; Private may evaluate static rules but writes no
durable aggregate; a Protected Profile redacts rule names, targets, exceptions,
and aggregates while locked. **Continue once** revalidates Stage 0 hazards and
the RoutePlan before navigating and never caches a bypass. If evaluation fails,
v1 fails open and says the control was unavailable — this is a personal
intention aid, not a security or parental control.

Rules are Profile-wide: every named space backed by that Profile shares them,
and settings must say so. A Project may start a Quiet Mode only through a
confirmation naming the Profile, the affected spaces, the preset, and the end
time; it stores no rule and receives no aggregate. Personas get no separate
rules and cannot bypass the backing Profile's. Durable allowances need their
own opt-in and a usage aggregate that excludes URLs, paths, queries, titles,
referrers, content, screenshots, and identity.

No page is inspected, hidden, or rewritten — persistent surface removal is
Site Lens territory under
[ADR-0016](../decisions/ADR-0016-site-lenses.md). The accepted contract is
[ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md);
delivery stays gated and unscheduled.

### Development origins are classified, not routed

Browser Core classifies a destination origin as `confirmed-loopback`,
`declared-development`, `local-network`, `remote-preview`, or `public`. Only
`confirmed-loopback` enables a Development Session automatically, and only
after one installation-wide first-run explanation.

**Origin-to-space routing rules and Development Session enablement are separate
decisions, and neither silently creates the other.** A Development Session is
transient presentation state attached to a tab; it grants no routing authority,
relaxes no security policy, and is not evidence that a page is safe. The
accepted contract is
[ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md);
delivery stays gated and unscheduled.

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

[Protected Profiles](#protected-profiles) do not relax this boundary. They
protect against casual access to an unlocked device; they do not authorize
anti-detection, identity masking, credential copying, proxy rotation, hidden
telemetry, remote control, or any claim of concealment from the operating
system, managed-device policy, websites, or the network.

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
- Protected Profile lock, hide, unlock, and re-lock are Browser-Core-local,
  Profile-scoped, and device-local; a locked Profile renders no protected
  page, title, tab count, thumbnail, suggestion, or capture provenance on any
  browser-owned surface, and the host proof covers sleep, external displays,
  crash recovery, pop-ups, media, restart, Profile unavailability, and
  multiple Windows.
- Device authentication wraps a real per-Profile key where the host allows;
  otherwise the lock is labelled an interaction gate, not protection at rest.
- Bang resolution runs in Browser Core before RoutePlan computation, produces a
  validated HTTPS URL or ordinary search, makes no resolver network call, and
  reserves no Dunton command namespace.

## Dunton for Chrome boundary

Dunton for Chrome may remember a Project per Chrome window, display a proposed
route, and open a person-selected target where Chrome permits. It must not claim
native named-space containment, pre-navigation routing, direct-search bang
resolution, Profile/container
isolation, Protected Profile lock or hide, default-browser handoff, Profile
import, or Window Glance behavior. Those capabilities remain Dunton
Browser-only.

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
- A locked Protected Profile shows its label and lock state but no protected
  content before authentication; a hidden Protected Profile is discoverable
  only through the always-present Hidden spaces row, which discloses nothing
  until authentication succeeds.
- Every Window of a Protected Profile locks and unlocks together; a capture
  from a protected space into a Project Thread is visibly ordinary Project
  content with redacted browser provenance.
- A resolved bang explains itself in two lines from two stages — the destination
  URL it built, and the existing routing rationale for the space chosen — and a
  bang can never change which Profile, space, or Project a navigation lands in.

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
5. **Protected Profiles (gated, unscheduled):** visible Locked first; Hidden
   and locked only after the RFC-0004 threat model, key proof, surface-leak
   audit, host lifecycle proof, and comprehension research have run.
6. **Direct-search bangs (gated, unscheduled):** a reviewed core catalogue,
   Profile-local routes, and Route Card disclosure only after the RFC-0006
   product, routing/state, and catalogue/privacy gates have run.
7. **Platform navigation adapters (gated, unscheduled):** Google, YouTube, X,
   and Amazon encoded controls, then recognition and the route picker, then
   capped Route Sets — each only after the RFC-0010 Phase 0 contract, fixture,
   and adversarial-input proof has run. Depends on item 6.
8. **Attention Controls (gated, unscheduled):** the stateless gate first, then
   Quiet Mode and the visit timer, then optional allowances behind a separate
   aggregate opt-in — none of it before the foreground-time semantic contract
   and its user research exist.
9. **Development Sessions (gated, unscheduled):** origin classification and the
   native strip only after the BrowserHost proof, the classifier spike, and the
   technology/tool spike; the agent surface and Feature Verification Runs only
   after the browser-lease and verification-contract gates.

## Sources

- [Donut Browser product overview](https://donutbrowser.com/) — local
  persistent profiles, groups, per-profile storage, link routing, and privacy
  positioning.
- [Donut profile import documentation](https://donutbrowser.com/docs/profile-import/) —
  explicit migration, preview/configuration, per-item progress, and results.
- [Donut MCP documentation](https://donutbrowser.com/docs/mcp/) — low-friction
  local integration as a pattern, adapted here with Dunton's stricter
  capability model.
- [RFC-0004: Protected Profiles and Hidden Browsing Spaces](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md)
  and its [research note](../research/2026-08-19-ios-hidden-apps-and-protected-browser-profiles.md)
  — iOS lock/hide model, Safari Locked Private Browsing, Safari and Chrome
  Profile behavior, and the Protected Profile boundary accepted 2026-08-19.
- [RFC-0006: Dunton Bangs](../rfcs/RFC-0006-dunton-bangs.md), its
  [research note](../research/2026-08-20-helium-duckduckgo-and-dunton-bangs.md),
  and [ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md) —
  local direct-search resolution before RoutePlan, accepted 2026-08-20.
- [RFC-0010: Major Platform Navigation Adapters](../rfcs/RFC-0010-major-platform-navigation-adapters.md)
  and [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md) —
  evidence-classed platform controls inside URL resolution, accepted 2026-08-20.
- [RFC-0011: Local Development Sessions and Developer Tools](../rfcs/RFC-0011-local-development-sessions-and-developer-tools.md)
  and [ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)
  — classified development origins and frozen-criteria verification, accepted
  2026-08-20.
- [RFC-0012: Attention Controls and Quiet Browsing](../rfcs/RFC-0012-attention-controls-and-quiet-browsing.md),
  its [research note](../research/2026-08-20-browser-attention-controls-and-digital-wellbeing.md),
  and [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
  — the post-RoutePlan attention gate, accepted 2026-08-20.
