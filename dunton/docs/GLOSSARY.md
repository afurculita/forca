# Glossary

## Area

An ongoing Project mode without a finite definition of done, such as Work, Personal, or Health. An Area is also the home for a person's reusable knowledge — company facts, a brand guide, conventions — that other Projects use through a Project Share or Project Link. It is not a separate container type.

## Artifact

A managed output produced by a person or Run, with media type, revision, sources, and provenance.

## Attention Inbox

Project-local derived read model over named Project, Run, Change Set, policy,
recovery, or explicitly bound external-session facts. It shows only results,
decisions, failures, changes, and external actions that genuinely require a
person's attention, with the source, last verified time, evidence, and one
safe next action. It is not a portable task/agent record or authority source.

## Attention Control

A browser-local, Profile-local rule the person explicitly created: a visible
target, a deterministic condition, an intervention, explicit exception
behaviour, and management metadata. It is not a DPPS fact, Project record,
Resource, Binding, Connection, Automation, agent instruction, or cloud policy
([ADR-0030](decisions/ADR-0030-attention-controls-and-quiet-browsing.md)).

Distinct from the [Attention Inbox](#attention-inbox), which surfaces Project
work needing a person. An Attention Control bounds browsing; the Attention
Inbox reports Project state.

## Attention Gate

The Browser Core decision point that evaluates a destination Profile's
Attention Controls **after** RoutePlan resolution and **before** navigation. It
returns allow, hold, or bounded-allow. It never routes: it cannot choose a
Profile, browsing space, Persona, Project, Guest diversion, or alternative
destination.

## Quiet Mode

A visible, time-bounded, Profile-local browser session that activates a
selected set of Attention Controls until a declared end time. Transient host
state — not a core object, Project state, View, Run, Automation, or security
boundary.

## Usage aggregate

The minimum Profile-local record supporting a person-enabled allowance: target
group, local time bucket, foreground duration, and optionally a defined visit
count. It excludes raw URLs, paths, queries, titles, referrers, page content,
screenshots, and identity, and requires its own explicit opt-in.

## Observed external session

A future, person-selected, device-local, read-only attachment to an external
process, initially contemplated for Herdr. It is evidence with source,
freshness, and a typed safe action—not a Project, View, Run, or Binding—and it
never gains authority, exports with a Project, controls the process, imports
raw output by default, or retroactively becomes a Dunton Run.

## Binding

Portable reference connecting a Dunton Project to an external Project, conversation, repository, identity, service object, MCP server, sync peer, or executor.

It may select external objects and policy relevant to a Project but never
contains a credential. A Binding can use a Profile-local Connection only
through an explicit Run Grant.

An observed external session is not a Binding. Its endpoint, session identity,
and observation stay device-local and are omitted from DPPS packages.

A portable repository target is either a logical Root reference or a
`repository` Binding reference. A repository Binding's canonical identity is a
named public provider plus that provider's transport-neutral, provider-scoped
repository ID, never a clone URL. A policy-permitted public browse URL is
display metadata only: normalized HTTPS with no userinfo, password, query,
fragment, or non-default port. Clone/remotes (including SSH and scp-like
forms), private endpoint/host data, transport options, and credential
references are Runtime-local attachment data. When no safe provider-scoped
identity exists, portable state retains a Root reference and optional content
fingerprint; reconnecting it requires explicit local repair. A repository
Binding cannot carry `secret_ref`, and a generic Binding URL cannot substitute
for this typed repository identity.

## Destination Binding

User-facing name for an explicit Binding that connects selected Project (or,
later, authorized Knowledge Domain publication) content to an external export,
mirror, or import target. It names the adapter, target, mapping/profile,
direction, allowed scope, policy, status, and receipts, but never holds a
credential. A Notion page/database is normally a `service_object` projection;
a DPPS-aware replication target is a `sync_remote` peer.

## Browser diff

Review surface showing Resources, files, memory, tasks, decisions, View state, and external actions proposed by a Run.

## Browser Context

Concrete, host-local browsing container. A persistent, Profile-backed human
Browser Context is surfaced as a named browsing space: a **Project browsing
space** when it has a Project association, or that Profile's **General** space
when it does not. A named space inherits, and never partitions, its backing
Profile's storage and security state. Its Profile and Project association are
immutable for its lifetime; it never becomes portable Project state. Agent
Browser Contexts are disposable or restricted by default and are not human
browsing spaces.

## Browsing space

The user-visible name for one persistent, Profile-backed Browser Context. A
Project browsing space belongs to one Project; a General browsing space is
ordinary no-Project browsing under one Profile. A space organizes Windows and
routes; it is not an identity or isolation boundary. Every human Browser
Window is bound to exactly one space for its lifetime, and a space label always
includes its backing Profile. Two spaces that use the same Profile therefore
share that Profile's cookies, sessions, history, passwords, extensions, and
other browser state.

## Browser Shape

What a browsing space has and whether it uses AI. What a space has is set per
space in **Set up this space…**, usually from a **Kit**. AI is set by the
Profile's two masters, **Answers** and **Agent Runs**; a Project or a space can
only be stricter. Every space rests on the same calm frame; something that is
on appears when the moment needs it. There is no global Projects switch: a
space becomes a Project when it remembers. The old Interface level (Minimal or
Standard) is retired. The 2026-11-03 presets (*Just a browser*, *Browser and
Projects*) were rejected on 2026-11-04. See
[ADR-0034](decisions/ADR-0034-browser-shape.md).

## Set up this space

The space-label menu item, **Set up this space…**, also in ⌘K. It opens the
setup panel for one space. The person picks a **Kit** by a small picture of
the window it gives. The panel then shows only what is on, each with live
status, and **+ Add to this space** searches for more. Security folds into one
row. A sub-space can follow its parent ("Same as <parent>"); changing one item
stops only that item following. A new space can copy another space's setup
once. The items are never called "tools" on screen, because "tools" also names
what a model calls. Founder decision, 2026-11-04.

## Kit

A named starting set for a space, picked in **Set up this space…**. The
built-in kits are Browse, Research, Build and Banking. "Save as a kit…" saves
a space's setup as the person's own kit. A kit may carry template content,
such as note headings and starting tasks, and may name suggested Skills. It
never carries saved pages or notes, never carries a Connection, and never
turns Agent Runs on. Banking sets up a space in its own Profile, because
spaces in one Profile share cookies, passwords and extensions. Founder
decision, 2026-11-04.

## AI Feature Switch

One on/off control per Dunton feature that runs a model or integrates an AI
provider, grouped under two master switches: **Answers** (a model replies
when asked) and **Agent Runs** (a model works on its own). A feature is on only
when its master and its own switch are both on. The Profile sets the limit; a
Project can only turn a switch off. **AI in this space** can turn AI off for
one space.
The Runtime refuses model requests for a feature that is off and fails closed.
Off means no UI trace and no model started (see **Off means gone**).

## Agent Runs

The master switch for every AI feature where a model works on its own: Runs,
Scheduled Runs, and outside agents. It was called **Acts**; "Acts" no longer
appears on any screen. It is set per Profile, and a Project can only turn it
off. It is turned on in Settings only.

## AI in this space

A space's own AI switch: **Allowed here** (the default) or **Off here**. Off
overrides the Project, so a space for bank work stays free of AI even inside a
Project that allows it. Founder decision, 2026-10-30. Setting `ai.space` in
`.work/browser-redesign/one/core/settings.js`.

## All Profiles

The scope of a setting that applies to every Profile in the browser. It
replaces the old label "Everywhere". The narrower scopes are one Profile, this
space, this Project, and one site. Founder decision, 2026-10-30.

## Browser Runner

Separate browser process or context used for isolated agent browsing, especially when Dunton is running as a Chrome extension.

## Change Set

A reviewable proposal entering a target Project from a Run, Outpost, Craft
revision, or Project Share. It records origin, expected base state, selected
items, decisions, conflicts, and a merge receipt.

## Command box

The Browser's familiar navigation/command surface. Its explicit Project
Knowledge route can find local knowledge, prepare a typed change, or launch a
scoped conversational Thread. It always names Project and scope; it is not an
ambient chatbot, global memory pool, credential, or authority grant.

## Code Environment

Named, typed Project record for one intended code target: its purpose, logical
working Root or external Binding reference, allowed execution kinds, and default
review policy. It organizes code work but is not a fifth core object, security
boundary, Profile, Root, worktree, editor configuration, agent session, or
sandbox. A local-like code-changing Environment declares exactly one writable
working Git Root in v1; any purpose-labelled auxiliary Roots are read-only. A
VS Code or Agent Host session is not an Environment or attachment by virtue of
sharing a checkout.

## Code Environment attachment

Runtime-local realization of a Code Environment, such as a resolved checkout,
worktree, container, VM, SSH/cloud target, current observed revision, or local
credential/executor-discovery handle. It never exports its path, host/endpoint,
credential reference, browser identity, or local attachment identifier. A Run
may use it locally, but durable Run state records the Environment, logical
target, and frozen base revision instead.

## Coding Run

An ordinary bounded Run whose purpose is code work. It names a Code
Environment, logical working target, frozen base revision, isolation mode,
executor, capabilities, validation plan, and integration/review path. It is
not a new core object or a long-lived editor session. An external Agent Host
session or changeset is evidence only until the Runtime validates it through
the ordinary Run and Change Set path.

## Development Session

Transient, browser-local presentation and observability state attached to a
live tab whose origin Browser Core classified as a development origin. It is
not a core object, Profile, Project, View, Run, browsing space, Browser
Context, Code Environment, attachment, portable record, extension
installation, durable log, or evidence that a page is safe
([ADR-0029](decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)).

The contract term is *Development Session*. Product chrome shows the
origin-class label — `Local`, `Remote preview`, or `Development` — and Dunton
ships no surface named "Dev Mode".

## Development origin

An origin for which Development Session presentation is enabled, either by an
exact Browser Core classification (`confirmed-loopback` only, automatically) or
by an explicit person-created browser-local setting. Ports are part of an
origin.

## Technology inventory

A transient, local, confidence-scored list of runtime, framework, builder,
state/data, API, and optional backend evidence for one Development Session.
Diagnostic browser state — never Project Knowledge, model context, telemetry, a
lockfile replacement, or authority to install or execute anything.

## Feature Verification Run

A bounded Run that decides whether a selected feature satisfies **frozen**
acceptance criteria under named conditions. Each criterion resolves to Passed,
Failed, Inconclusive, or Not run, and the Run cannot be Passed while any
required criterion is not Passed. The agent may propose clarifications before
execution but cannot weaken, broaden, or reinterpret criteria during the Run.

It is not a Coding Run and confers no repository write authority. **Fix and
verify** composes a separate reviewed Coding Run with a fresh verification
against the original criteria.

## Knowledge Change Draft

An ephemeral, typed interpretation of a person's command before the Runtime
commits or proposes a durable change. It names the Project, target, expected
base revision, source references, intended effect, and required review. It is
View-local until it becomes an existing Project record, Change Set, or receipt.

## Connection

A Profile-local authorization for an account or app. It has two kinds
([ADR-0036](decisions/ADR-0036-signed-in-site-connections-sensitive-guards-and-skill-making.md)):

- **Via your sign-in** — no key. A Run reads the site through the browser,
  using a [Browser Lease](#browser-lease) on one tab for a limited time. It is
  read-only, granted per Run, and exists only after the person picks the site.
  The password never reaches a model.
- **Via a key** — an API token or an MCP server, held by the credential broker
  as device-local credential references.

Account authorizations belong to the Profile; a Project keeps only the
[Bindings](#binding) it uses. A Connection being available does not give a
Project, Craft, Skill, or agent permission to use it. It is one of a Project's
four parts and the word on screen. "Connectors" is not used
([ADR-0035](decisions/ADR-0035-instructions-are-memory-and-project-parts.md)).

## Commission

A person's plain-language request in Forgehouse for a new or changed Craft.

## Constitution

Human-readable Project guidance, normally `DUNTON.md`: objective, definition of done, constraints, terminology, and policy. Dunton renders it from the Project's accepted Instruction Memories on export. It is not the hand-edited canonical store; an edit made outside Dunton comes back as proposed Memories ([ADR-0035](decisions/ADR-0035-instructions-are-memory-and-project-parts.md)).

## Instructions

The section at the top of a Project's Knowledge, above **Kept**: the Project's standing rules, such as "use UK spelling". Each rule is an accepted **Memory** of the constraint or procedure kind. A rule proposed by a model, an imported `DUNTON.md`, `CLAUDE.md` or `AGENTS.md`, or a kit arrives as a proposal with its source and needs Adopt. Keeping a page never makes its text a rule. It is not a fifth Project part ([ADR-0035](decisions/ADR-0035-instructions-are-memory-and-project-parts.md)).

## Craft

A versioned, declarative Dunton capability made in Forgehouse. A Craft can be
added independently to more than one Project. It may receive a separate
Profile adapter grant when it genuinely needs a browser identity, Connection,
or Profile-local setting; it is not executable plugin code and receives no
data or authority merely because it exists. A Craft holds and shows; Runs do the
work, so page data reaches a Craft only through a Run. On screen the verb is
**Make**; the noun "Craft" appears only where a noun is needed (Library "Made"
filter, review card).

## Deck

A presentation Artifact derived from selected Project material. A Deck retains
provenance and references the Brief or Report it came from; it is not a
separate opaque presentation silo.

## Egress

Project data leaving the local device or trusted environment for a provider, remote executor, or connected service.

## Export

One-time creation of a portable package or file output from durable,
policy-permitted Project content. Every selected item is accounted for as
exact, transformed, reference-only, redacted, or omitted with a reason.

## External edit

A local filesystem change to a declared human-facing file in an Open Project
Vault, made by another program or delivered through local file transport. It is
reconciled by the Runtime as a file revision, discovery candidate, Change Set,
or recovery state; it is not a cloud import, destination drift, or authority
grant.

An external source-code edit is not covered by the low-risk Open Project Vault
file path merely because it occurs under a Root. Native direct code editing
requires the separate Code Root write/reconciliation contract before it ships.

## Forgehouse

The internal name for commissioning, reviewing, and distributing Crafts. It is
not an on-screen word for now: people see the verb **Make**, inside the
Project, and a Craft holds and shows while Runs do the work. It
uses a browser-extension-like reuse model while preserving separate Profile,
Project, and Run authority.

## Glance

A temporary, browser-host-local View for a provisional link. **Inline Glance**
opens the live destination over its source View; **Window Glance** receives an
external application or quick-lookup link in a compact temporary window. A
Glance may be closed, promoted to a normal View, or (for Window Glance)
recovered from a local archive. It is not a preview, Scratch Project, Resource,
portable DPPS record, or Profile storage container.

## Grant

The family name for a narrow, time-bounded, auditable permission record. A
Grant is never referenced bare in a contract: name the exact member.

Per [ADR-0031](decisions/ADR-0031-dunton-protocol-architecture.md) P5, the
members are hierarchical and their authority is **conjunctive** — an action
proceeds only when every applicable member permits it.

| Member | Scope | Relationship |
| --- | --- | --- |
| [Run Grant](#run-grant) | The top-level per-Run authority envelope | Parent |
| [Binding Use Grant](#binding-use-grant) | Permission to use a named Connection through a Project Binding | Subordinate to a Run Grant |
| [Browser Lease](#browser-lease) | Exact, revocable authority over one browser target | Distinct and conjunctive — never implied by either above |
| [Profile adapter grant](#profile-adapter-grant) | Profile-scoped adapter permission | Separate; Profile-local, not Run-scoped |

## Run Grant

The top-level authority envelope for one Run: the objective, the capabilities
and effects permitted, the allowed origin and route scope, expiry, and audit
identity. It is a Runtime-owned record.

A Run Grant is created before execution and cannot be silently broadened,
extended, or reinterpreted while the Run is in flight. It does not by itself
authorise a Connection (that needs a Binding Use Grant) or a browser target
(that needs a Browser Lease).

## Binding Use Grant

A narrow, time-bounded, auditable permission to use a named Connection through
a Project Binding for a selected action and duration. It is subordinate to the
Run Grant that contains it and confers no browser or filesystem authority.

*(Before ADR-0031 this concept was recorded under the bare name "Grant". The
narrow reading is preserved here; the bare name now denotes the family.)*

## Browser Lease

Exact, revocable authority over one identified browser target, held for a
bounded period by a named Run. It names the originating browsing space, the
target, the immutable Browser Context, allowed origins, capability and effect,
expiry, and audit identity.

A Browser Lease is conjunctive with the Run Grant and Runtime policy: all three
must permit an action. It never returns a raw CDP endpoint, Profile directory,
cookie jar, credential, or unrestricted evaluate handle
([ADR-0029](decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)).

## DPPS

Dunton Portable Project Specification: the provider-neutral folder/package representation of durable Project state.

## Dunton Protocol

The stable product contract between Dunton's components. Helium, OpenCode, the
UI, and future cloud services are replaceable implementations behind it
([ADR-0031](decisions/ADR-0031-dunton-protocol-architecture.md)).

Transport is not protocol: SSE, Mojo, Native Messaging, local pipes,
WebSocket, and HTTP are bindings, and Dunton semantics do not depend on any one
of them.

## Protocol port

A separate semantic compatibility domain within Dunton Protocol, independently
versioned where two implementations genuinely ship on uncoordinated cycles.
The proposed set is `dunton.client-project`, `dunton.project-runtime`,
`dunton.browser-host`, `dunton.normalized-run`, `dunton.browser-capability`,
and a future `dunton.sync`.

`dunton.client-project` freezes first. The port count itself is deferred to
Work package A and may **reduce**; ADR-0031 creates no umbrella v1.

## Normalized Run

An executor's work after the Agent Gateway has translated it into Dunton's own
Run vocabulary. An executor event is *input to an adapter* — it is not a Dunton
event until normalized, redacted, validated, and recorded. Adapter types stop
at the adapter: SDK objects, Chromium pointers, CDP ids, provider credentials,
and absolute paths never enter the canonical protocol.

## Live Resource

A Resource associated with changing external state and optional monitoring, such as a pull request, document, email thread, price page, or CI build.

## Lens Page Projection

Temporary, origin-tainted, source-anchored View state created by a
user-invoked first-party Site Lens for one document epoch. It is not a Resource,
Memory, Artifact, browsing-history record, or model input unless a person
separately captures material or starts a reviewed Run.

## Knowledge Domain

A later governed, collaboration-owned collection of Organization or Team
knowledge. It is distinct from a Profile, Project, View, and Run. A Project
uses a Domain only through an explicit read-only Knowledge Link and its
entitlement; the Domain never becomes ambient model context.

## Knowledge Link

A read-only association from a Project to an entitled Organization or Team
Knowledge Domain. It allows labelled discovery/read under domain policy and may
support pinned publication versions or reviewed update proposals. It is not a
credential, named browsing space, origin-to-space rule, Connection,
source-Project handle, or Run Grant.

## Knowledge Publication

A one-way, reviewed, immutable release of selected knowledge from a Project to
a Team, or from a Team to an Organization. It retains source revisions/hashes,
provenance, classification, audience, retention, curator receipt, and
supersession/withdrawal state. It creates a new shared-domain version rather
than changing the source Project record in place.

## Mirror

An outbound materialized projection of selected Dunton state in an external
destination. It is not automatically an import path or a bidirectional sync.
Remote edits create visible drift until a person chooses an explicit action.

## Open Project Vault

The canonical local Project folder used directly with ordinary programs such as
Obsidian, VS Code, Git, or a file manager. It contains human files and portable
records, while the Runtime reconciles declared external file edits. It is not
an exported copy, a Destination Binding, or a DPPS sync peer.

## Protected Profile

A Profile whose Browser Core state is **Locked** (visible with a lock state;
opening authenticates first) or **Hidden and locked** (absent from ordinary
launchers; reachable only through the always-present, neutral **Hidden
spaces** entry after authentication). There is no hidden-but-unlocked state.
Protection belongs to the Profile, never to a browsing space or Project: every
Window of the Profile locks and unlocks together, and lock status, unlock
state, and key material are device-local, never portable Project state.
Captures from a protected space into a Project Thread are ordinary Project
content. Accepted through RFC-0004; delivery is gated and unscheduled.

## Private window

A human Browser Window bound to a Profile-derived off-the-record Context
(`profile-backed`, `persistent: false`): a fresh cookie jar that never
starts signed in, saved passwords offerable on explicit use, nothing
written back to history or bookmarks. One private session exists per
Profile, shared by its Private windows and destroyed at last close. It may
carry a Project association as labeling only; it is never a named space or
resume target. Accepted through RFC-0007; delivery is gated and
unscheduled.

## Guest window

A human Browser Window bound to a disposable Context with no Profile
(`profileId: null`): a blank identity that shares nothing and keeps no
browser session state after close. Project-launched Guests carry
`projectId` as association only; the device-handoff Guest is unassociated,
offers no capture, and ends with a visible erasure confirmation. Accepted
through RFC-0007; delivery is gated and unscheduled.

## Guest preview

A restricted Guest window opened by a deterministic advisory verdict at
the unruled routing tail. The page reads normally with no Profile
identity; downloads, permission prompts, and external-protocol launches
are blocked until **Keep browsing as guest** converts it to an ordinary
Guest window. Escapable in one stateless action; it leaves no residue
beyond explicitly created rules and URL-free counters. Accepted through
RFC-0008; delivery is gated and unscheduled.

## Persona

A persistent, Profile-owned site-session identity inside one Profile:
isolated cookies and origin-bound site storage with a human name, icon,
and color, while history, bookmarks, passwords, extensions, settings,
network identity, and fingerprint stay Profile-shared. Tabs carry
`personaId | null`; `null` is the **Default session**, presented as
**Default — {Profile name}**. A Persona is a subordinate session selector
that changes only through explicit "as" actions as fresh opens — never a
Browser Context, space, Project, or anonymity promise. Accepted through
RFC-0009; delivery is gated and unscheduled. **UI name: Sign-in** (list:
Sign-ins); "Persona" is the internal term only (founder, 2026-10-28).

## Cast

A Profile-owned, ordered group of Personas used as a launcher: given a URL
at launch time, it opens fresh views in each member Persona as a
comparison layout. A Cast stores no cookies, URLs, credentials, or Project
content, and its role labels are the person's names, never verified
authorization facts. Accepted through RFC-0009; delivery is gated and
unscheduled.

## Dunton Bang

Explicit local alias that expands omnibox input into a validated direct-search
URL — `!wiki octopus` — in Browser Core, before a RoutePlan is computed. Its
only authority is the destination URL: never a Project, Profile, identity,
browsing space, View, Run, or capture, and an unknown or ambiguous bang falls
back to ordinary search rather than a near match. Core routes are a pinned,
HTTPS-only, validated browser artefact; favourites, custom routes, and disabled
routes are Profile-local browser data. A **Route Card** discloses the service,
external host, unaltered query, and route source before navigation. The
reserved modifier `!as` selects a Persona after routing and is the only session
carve-out. Accepted as ADR-0026; delivery is gated and unscheduled.

## Platform navigation adapter

A reviewed, first-party, browser-local descriptor plus deterministic expansion
logic for one platform. Given explicit input it returns one validated HTTPS URL
plus a visible explanation, or a typed failure — and nothing else
([ADR-0028](decisions/ADR-0028-platform-navigation-adapters.md)).

It is not a Site Lens, extension, provider Connection, Destination Binding,
search API client, content extractor, agent, or remote service. Each claimed
capability carries a support class: `documented`, `verified`, `advisory`, or
`unsupported`.

## Route Intent

Transient View state holding the person's explicit platform, action, query,
modifier choices, generated destination, and explanation. Not a Project record,
browser-history replacement, permission, or portable object.

## Route Set

An ordered, bounded collection of candidate Route Intents sharing one unaltered
base query, capped at five cards. Temporary View state — not a Mission,
Project, Collection, Working Set, Resource set, Run, or automation. Each
navigation requires a separate person action and a fresh RoutePlan.

## Site Lens

First-party, user-invoked, host-local presentation adapter that can make a
supported public page easier to read or navigate. It has no authority of its
own, is reversible, and is distinct from a Project, Run, Craft, or plugin.

## Source Anchor

A resolvable link from a Lens presentation element back to the original source
section, comment, post, citation, or video timestamp in the active document.

## Outcome

A named, evidence-backed result a Project publishes, such as "Payment testing
passed" with its Artifact. It travels as a one-item Project Share. A Project
that is **waiting for** an Outcome subscribes to that named Outcome and nothing
else; a source update alone is never readiness evidence. An unpublished or
inaccessible Outcome stays visibly unknown.

## Outpost

A derived Scratch Project for trying a different direction. It has a new
Project ID, a frozen parent base revision, and lineage, but no inherited
credentials, browser identity, or authority.

## Project Brief

A durable, versioned Artifact describing the current shared understanding of
one Project: objective, status, selected decisions and constraints, open items,
and supporting material. It is the default payload for a Project Share.

## Project Link

A later opt-in, one-way follow relationship through which a source Project can
offer a newly published Project Share version to a target Project for review.
It is not live synchronization or cross-Project agent access.

## Project Share

A one-way, reviewed, attributed snapshot sent from one Project to another. It
copies selected durable knowledge and provenance; it never grants access back
to the source Project or transfers credentials, cookies, or authority.

## Quick action

A Profile- or Project-scoped phrase, prompt template, or shortcut. It starts a
normal scoped request and has no authority of its own.

## Profile

Identity and security boundary containing cookies, logins, autofill, extensions, certificates, organizational policy, and Profile-local browser data such as bookmarks and direct-search bang routes.

## Profile Library

Profile-scoped view over a Profile's native bookmarks and their `BookmarkRecord`
sidecars: Folders (portable), Collections (Dunton), Project captures, and
search. Profile-local browser data; never Project or model context absent
explicit capture (ADR-0025).
On screen it is **Library**: the one place to find what you chose to keep,
make or add, in one Profile, across all its spaces. It holds bookmarks, kept
pages, notes, accepted Decisions, attached files, saved Threads and adopted
Run outputs; Skills and Workshop/Craft items behind a filter; accepted
Instructions in search. It leaves out browsing history, open tabs, Working
Sets, raw Run logs, pending proposals, expired Glances, and downloads never
kept or attached. It finds a thing when you forgot its home. Listing an item
gives no Project or model access to it (ADR-0025 amendment, founder
2026-11-04).

## Bookmark

A normal native Chromium bookmark in one folder: URL, user title, order.
Profile-local and portable through `bookmarks.html`. Linked to a sidecar
`BookmarkRecord` holding why it was saved, Collections, reading state, and
safe annotations; the sidecar never rewrites native fields.

## Collection

A Profile-local, many-to-many topic or effort view over bookmark records.
Never projected as a native folder and never portable through `bookmarks.html`.

## Library assist

Profile-local, suggest-only assistance over the Profile Library: drafted “why”
notes, suggested existing folders or Collections, duplicate and dead-link
hygiene, opt-in semantic recall. Writes only to the sidecar on acceptance;
page-content features require the Profile-level indexing opt-in; never the
Steward and never Project context.

## Profile adapter grant

A separate Profile-level approval for a Craft that needs an identity,
Connection, or Profile-local setting. It owns that Profile's configuration and
grants; it never shares cookies, credentials, settings, or data automatically
with another Profile.

## Origin-to-space rule

Device-local, opaque browser-routing policy association from an origin or
path to a named browsing space/Browser Context. The Profile is derived from
that target space. It informs future route resolution but does not export
cookies, sessions, credentials, a Profile directory, or a browser-space
reference as portable Project data.

## Profile Binding

Historical term for the former policy that directly associated a Project or
origin rule with a Profile. It is superseded by an **Origin-to-space rule**;
the retained term may describe migration compatibility only, not new routing
or UI.

## Project

Durable work boundary containing purpose, Resources, files, decisions, memory, tasks, artifacts, automations, and Runs. On screen a Project keeps four parts: Knowledge, Skills, Connections and Runs ([ADR-0035](decisions/ADR-0035-instructions-are-memory-and-project-parts.md)). A space becomes a Project when it remembers; Projects are a place, never a mode ([ADR-0034](decisions/ADR-0034-browser-shape.md)).

## Project graph

Resources and Project entities connected by typed relationships and provenance.

## Project Knowledge

What one Project knows, searchable: Resources, accepted and proposed
Memory, Decisions, Tasks, Artifacts, cited Run outputs, and their provenance.
Its indexes are rebuildable derived state; it is not a second canonical store,
a Profile preference, or a global AI memory pool.
On screen it is **Knowledge**, one of a Project's four parts, with
**Instructions** on top. "Memory" names one record, never the whole
(founder, 2026-11-04).

## Team

An Organization group with membership and, later, its own governed Team
Knowledge Domain. Team membership controls entitlement subject to policy; it
does not give a Project/Run access to every Team Project, credential, or
knowledge item by implication.

## Project Family Map

An optional View that shows Project lineage, Shares, Crafts, and pending
reviews. It is an orientation aid, not an authority-bearing global context
graph.

## Project Runtime

The system that stores Project state, observes events, applies rules, coordinates the Steward, and starts Runs.

## Memory

A source-backed, reviewed durable Project statement, such as a fact,
constraint, terminology, procedure, preference, or status. Agent-generated or
inferred Memory begins as a proposal; a direct, user-authored instruction may
accept the exact source-linked statement with a receipt. It is distinct from a
Profile Preference and temporary Run Context. Accepted constraint and procedure
Memories are the Project's **Instructions**.

## Native Project-file inspection

A Runtime-mediated, person-facing local read of an attached Project file or
directory. Every request and result names the Project, Root, normalized
relative path, and approved read capability; it returns typed bounded data and
state rather than an absolute path or raw filesystem handle. Inspection is not
an observed external edit, model context, Run Grant, agent filesystem grant,
egress authorization, or write authority.

## Organization

A later collaboration control-plane tenant that supplies identity membership,
baseline policy, and an Organization Knowledge Domain. It is not a browser
Profile or a portable Project package.

## Merge receipt

The durable outcome of a completed Change Set review: source and target,
actor, time, target revisions before/after, per-item decisions, conflicts, and
resolutions. It makes a selective merge attributable and idempotent.

## Profile Preference

An optional, local, inspectable preference such as writing style or preferred
meeting format. It has retention/reset controls and does not export with a
Project.

## Projection

The generic adapter-managed representation of selected canonical Dunton state
in an external system. It records scope, mapping version, fidelity/disposition,
baseline, external object references, and receipts. A Projection does not make
the target canonical.

## Projection receipt

Durable audit outcome of a projection execution: source revision, destination,
mapping version, item dispositions and external IDs, redactions, errors,
approval/actor, timestamps, and recovery state.

## Re-entry Brief

Compact summary shown after interruption: objective, last state, changes, blockers, completed Runs, decisions, and best next action.

The user-facing label may be **Resume**. It is a materialized continuity view,
not the durable Project Brief Artifact.

## Report

A time- and audience-specific synthesis or update stored as a versioned
Artifact with sources and provenance.

## Resource

Durable item in a Project: webpage, file, repository, external object, conversation, note, dataset, or artifact.

## Sync peer

A DPPS-aware external host that can preserve IDs, revisions, tombstones,
conflicts, and deletion behavior. Only such a peer may offer a declared
bidirectional synchronization mode; a normal document or database destination
is a Projection instead.

## Root

Portable alias for a local folder or repository attached to a Project, with
independent capabilities and egress policy. A Code Environment refers to it by
this logical alias, not by a raw Git remote or clone endpoint.

## Run

Bounded execution branch with objective, selected context, capabilities,
isolation, runtime, events, output, and reviewable changes. A Coding Run is an
ordinary Run with a named Code Environment, logical target, and frozen code
revision; an automated code-changing filesystem action additionally needs its
Runtime-local attachment and bounded Run Grant. A saved or scheduled Run is
what people mean by "an agent"; Dunton has no Agents object
([ADR-0035](decisions/ADR-0035-instructions-are-memory-and-project-parts.md)).

## Run Context

Temporary selected material, scratch observations, and tool results supplied to
one Run. It expires or archives with the Run unless separately saved through a
reviewed Project record.

## Scratch

Temporary Project mode for short comparisons or investigations; may be promoted or archived automatically.

## Skill

Reusable declared procedure with applicability, inputs, outputs, steps,
validation, and requested capabilities. A Skill requests authority when it
runs; it does not grant authority. Initial Skills are declarative, not
arbitrary executable plugins.

A Skill is made in two ways
([ADR-0036](decisions/ADR-0036-signed-in-site-connections-sensitive-guards-and-skill-making.md)):
**Save as a Skill** on a Run's receipt, where the Run's specific values become
inputs and "Try on this tab" tests it before saving; or **Teach a Skill**,
where the person shows the job once, on purpose. Ordinary browsing is never
recorded. A new Skill starts as an untested draft. An imported `SKILL.md`
grants no authority. A Run pins the Skill version it uses.

## Smart Routing

Deterministic and semantic system that directs new resources to the appropriate Project, state, Profile, or Glance.

## Thread

An LLM conversation represented by a `conversation` Resource. A Thread may be
Dunton-managed or reference a provider conversation through an explicit
Binding. When opened in Dunton Browser, it has a first-class tab instance in a
local View alongside web tabs; closing that tab instance removes it from the
View, never the Thread or Project.

## Steward

Resident Project agent responsible for continuity, organization, monitoring,
deriving attention presentations from named facts, and coordinating Worker
Runs. It does not make attention presentation a durable authority record.

## View

Device/window-specific spatial representation of a Project: open tabs, selection, splits, sidebar, and geometry.

## Worker

Agent or deterministic executor created for one bounded Run.

## Working Set

Small set of resources currently open or needed for active work, selected from a much larger durable Project.

## Heft

How heavy, or bloated, a Dunton screen is, from 0 to 100. Lower is calmer. A
machine measures it from the page (`scripts/ux/heft-core.js`), per surface.
Green and amber limits: frame 12/20, page 25/40, overlay 20/30, dialog 22/32,
side panel 22/35, band 20/30, window 32/45. Above amber is red. The person's
own content is never counted. Definition:
[product/16](product/16-heft-and-reach.md).

## Reach

How easily a person finds a setting from the screen where they need it, from 0
to 100. Higher is better. It is scored for one setting at one moment of need
(`scripts/ux/reach-core.js`); `scripts/ux/reach.cjs` replays every moment. A
primary moment needs 80, any other 60.

## Felt score

A reviewer's sense of how heavy a screen is, from 1 (calm) to 5 (bloated),
after five seconds. Two reviewers who did not build it each score it. Only each
reviewer's latest score counts. A mean of 4 or more, or any 5, is red.
Recorded with `scripts/ux/ledger.cjs felt`, never by hand.

## Cold find

A reviewer who did not build a screen tries to find a setting from a person's
words alone, playing one of four people: Chrome newcomer, Keyboard only, Arc
user, or 65 years old at 1024. It passes with at most one extra step, no wrong
turn, confidence 4 or 5, and the right scope. Recorded with
`scripts/ux/ledger.cjs cold`, never by hand.

## Off means gone

With an AI feature off, no screen shows it or names it, and nothing outside
Settings and the separate Answers choice (first run, Create Profile) offers to
turn it on.
`scripts/ux/gone.cjs` checks this on every screen.
