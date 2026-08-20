---
title: Project-Scoped Ephemeral Browsing — Private and Guest windows
type: rfc
surface: browser
status: accepted-through-amendments
date: 2026-08-20
review: accepted 2026-08-20 — external review and UX pass applied; disposition through amendments
series: RFC-0007
---

# RFC-0007: Project-Scoped Ephemeral Browsing — Private and Guest windows

## Disposition

**Accepted through the 2026-08-20 amendments** to
[Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md#ephemeral-browsing-private-and-guest-windows)
(new § Ephemeral browsing: Private and Guest windows) and
[ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
(Amendment 2026-08-20: ephemeral human windows and guest-first link
preview), with matching state additions to the
[browser state contract](../sitemap/browser/state-contract.md),
[Browsing spaces and Profile management](../sitemap/browser/11-browsing-spaces-and-profile-management.md),
and [Per-Profile isolation](../sitemap/browser/43-per-profile-isolation.md)
sitemap pages, [glossary](../GLOSSARY.md) entries, a non-queue note in the
[features index](../features/README.md), and a gated row in
[STATUS](../STATUS.md). This RFC is retained as review history; the product
contract and ADR control if they differ. The accepted contract change is
the human-window rule extension; no new core primitive exists. The feature
is chartered as future browser work in
[features/ephemeral-browsing](../features/ephemeral-browsing/README.md) —
outside the delivery queue, with § Delivery gates as its first work; no
implementation is scheduled until those proofs pass.

**Revision 2026-08-20:** revised after external review. The "no type change"
claim is withdrawn as an over-round (finding 1); Private semantics are now a
capability matrix instead of a misleading summary (2); ephemeral context
cardinality and lifecycle are defined (3); the device-handoff job gets an
unassociated Guest variant instead of overpromising (4); per-space Guest
actions are removed as duplicate UI (5); the persistence invariant is scoped
to browser session state with external effects enumerated (6).

**UX pass 2026-08-20:** choice-point capability hints and per-kind visual
identity, shared-private-session disclosure, a defined handoff session
lifecycle with an erase-confirmation ending, close confirmation for
multi-tab ephemeral windows, link-context-menu entries, and launcher
grouping added from the cognitive-UX review.

## Executive proposal

Every Project should offer an easy, honest way to open two kinds of
**ephemeral** browsing:

1. **Private window** — derived from a named space's backing Profile with
   engine off-the-record semantics. Contract shape:
   `kind: "profile-backed", persistent: false`.
2. **Guest window** — a blank identity that shares nothing with any Profile
   and keeps no browser session state after close. Contract shape:
   `kind: "disposable", profileId: null`.

Project-launched ephemeral windows carry the Project's `projectId` as an
**organizational association only**. A separate, explicitly **unassociated**
Guest exists for handing the device to another person. The existing
exclusions remain word for word: ephemeral contexts are never named browsing
spaces, defaults, resume targets, or archive-restore targets.

## Context

The typed `BrowserContextSummary` contract in ADR-0012 already contains both
required shapes, and both branches already permit `projectId: string | null`.
What this proposal changes is the **human-window rule**: ADR-0012's "a human
Browser Window is bound to exactly one named browsing space for its lifetime"
gains a declared ephemeral alternative. The Window-to-Context binding itself
is unchanged — one immutable context per Window — only the requirement that a
human Window's context be a *named space* is extended. The disposition must
also land the discriminated typed contract ADR-0012 already mandates, with an
explicit predicate for human ephemeral eligibility, so eligibility decisions
are type-checked rather than prose conventions.

[RFC-0005](RFC-0005-chrome-compatible-bookmarks-and-profile-library.md) /
[ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) already
pre-wired one boundary: off-the-record activity creates no persistent
Bookmark or sidecar records.

## Jobs to be done

| Job | Window kind |
| --- | --- |
| See a page as a stranger — no cookies, sessions, or personalization (logged-out views, price/paywall checks, testing). | Guest (Project-associated) |
| Research a sensitive or noisy tangent *for the Project* without writing history, suggestions, or autofill into the backing Profile. | Private |
| Hand the device to another person safely. | **Handoff Guest (unassociated)** — see below |
| Give Stewards/Workers an easy "run this in a clean-room context for this Project" path. | Existing `disposable` / `restricted` contexts — affordance wording only, no new lease semantics. |

## User-facing model

| Kind | Contract shape | Label |
| --- | --- | --- |
| Private window | `profile-backed`, `persistent: false` | **Private — Contoso (Work Profile)** |
| Guest window (Project-launched) | `disposable`, `profileId: null`, `projectId` set | **Guest — Contoso** |
| Handoff Guest | `disposable`, `profileId: null`, `projectId: null` | **Guest** |

Naming decision: user-facing names are **Private** and **Guest** (the
Chromium-fork norm; "Incognito" is Google's brand word). The contract
vocabulary stays `off-the-record` / `disposable`.

### Private capability matrix

"The Profile's data is readable" is too coarse to be honest. Engine
off-the-record semantics differ per capability family, and the product copy
must track this matrix, not a summary sentence:

| Capability | Private window | Guest window |
| --- | --- | --- |
| Cookies and site data | Fresh, empty jar; discarded when the ephemeral context ends. **Signed-in sessions do not carry over** — Private never starts signed in. | Same: fresh and discarded. |
| Saved passwords / autofill | Offerable on explicit use where the engine allows; nothing new is saved back. | Unavailable — no Profile. |
| Bookmarks | Readable. Creation of persistent Bookmarks or sidecars is governed by ADR-0025: none from off-the-record activity. | Unavailable. |
| Extensions | Engine off-the-record posture: disabled unless the person explicitly allowed an extension in Private. | None — no Profile extension set. |
| Downloads | Files persist on disk outside the browser (see External effects); download *history* is not retained. | Same. |
| History, suggestions, autocomplete | Not written. | Not written. |

### Context cardinality and lifecycle

Ephemeral context lifetime is defined, not implied:

- **Private:** one off-the-record context **per backing Profile**, created on
  first Private action and shared by all of that Profile's Private windows
  regardless of Project, mirroring the engine's default and the existing
  rule that spaces on one Profile share its storage. The context is
  destroyed when its last Private window closes. Per-(Profile, Project)
  Private isolation is deliberately not claimed; whether the host can
  support multiple concurrent off-the-record contexts per Profile is a
  Delivery-gates question, and until proven, two Private windows on the same
  Profile share temporary state and the UI must not imply otherwise. The
  label system carries this disclosure: when Private windows associated
  with different Projects share a Profile, the UI surfaces that they are
  one private session (for example a "One private session — Work Profile"
  subtitle); a Project label never implies per-Project isolation.
- **Guest:** a **fresh disposable context per launcher action**. Pop-ups and
  links opened from within a Guest window inherit its context (ordinary
  priority-3 inheritance); the context is destroyed when its last window
  closes. RFC-0008 defines one scoped amendment: consecutive link previews
  from the same source coalesce into a shared preview-session context.
- **Close is destruction, and says so:** closing an ephemeral window with
  more than one open tab asks a single confirmation naming the stakes
  ("Closing erases this private session — 7 tabs"); single-tab closes are
  silent. There is no restore.
- **Crash, restart, forced shutdown:** ephemeral contexts are never
  restored. On next start, Browser Core destroys any orphaned ephemeral
  context storage before offering any UI.
- **Protected Profile re-lock:** every re-lock trigger quiesces the
  Profile's Private windows together with its named-space Windows
  (RFC-0004); no protected page, title, or thumbnail renders before
  re-authentication. Unlock resumes the same live context; lock does not
  destroy it.

### Association

A Project-launched ephemeral window carries that `projectId`: it is labeled
with the Project, appears in the Project's window set while open, and
explicit capture-to-Thread remains possible. The association confers no
storage, identity, or partition — exactly as `projectId` behaves on named
spaces — and it is browser-local, gone with the context.

### Device handoff is its own affordance

Handing the device to another person is **not** served by a
Project-associated window: the borrower would see the Project name, sit in
its window set, and hold a capture path into durable Project content.
Identity isolation is not Project safety. The handoff job therefore gets a
distinct, explicit affordance — **Hand this device to someone** — which
opens an **unassociated** Guest window: `projectId: null`, label plainly
**Guest**, no capture affordance, no Project surfaces reachable from it.
Returning to any Project surface from a handoff Guest is an owner action
through the ordinary launchers, subject to whatever locks apply
(RFC-0004 protected Profiles quiesce as usual).

The handoff is a session with a defined ending, not just a window: it opens
over a neutral backdrop with the owner's windows unreachable from it, shows
an explicit **End guest session** affordance, and on end (or close) returns
to a neutral surface — the lock surface where protected Profiles apply,
never the owner's last content — with a visible confirmation that
everything from the session was erased. The erased-confirmation moment is
the trust peak of the feature and is required, not optional polish.

### Capture

Explicit capture into a Project Thread
([ADR-0024](../decisions/ADR-0024-central-project-threads.md)) is allowed
from **Project-associated** ephemeral windows. Capture is a deliberate,
visible act; blocking it would fight the Project model the same way RFC-0004
declined to. The receipt's provenance names the context kind — "private
context" or "guest context" in the Project — and the browser says at capture
time that the captured content becomes ordinary, visible Project content.
The unassociated handoff Guest offers no capture affordance. Consistent with
ADR-0025, no persistent Bookmark or sidecar is created from ephemeral
contexts.

### Affordances

Behavior contract only; layout, grouping, and copy tone are decided in
Claude Design at disposition time. Two cross-cutting requirements bind
every entry point: wherever Private and Guest are offered together, each
entry carries a **one-line capability hint** ("Your saved logins offerable;
nothing kept" / "Blank identity; nothing shared") — the distinction lives
at the point of choice, because explainers are not read; and launchers
present ephemeral actions as **one group**, never scattered rows.

- **Per-space row action** — *New private window* only, deriving from that
  space's backing Profile. Guest is deliberately absent here: it inherits
  neither the space nor its Profile, so per-space Guest rows would be
  duplicate UI producing identical windows.
- **Project-level action** — Project Home and the Project switcher offer
  *New private window* (Profile resolved the way Project resume does: the
  last-active usable named space's Profile, or an explicit ask when
  ambiguous — never the ambient active Profile) and *New guest window*
  (Project-associated).
- **Hand this device to someone** — the unassociated handoff Guest, offered
  at the browser level (launcher and, where the platform allows, the lock
  surface), not inside Project chrome.
- **In-Window affordance** — from any open Project Window: *Reopen this tab
  in Private / in Guest*. The new window carries the same `projectId`; the
  page loads fresh in the new context. No renderer, session, form, or
  scroll state transfers — the existing no-adoption invariant applies.
- **Link context menu** — *Open link in Private window* and *Open link in
  Guest window* from any page, matching the engine convention Chrome
  switchers already carry. These entries join the unified "Open in…"
  system shared with Personas
  ([RFC-0009](RFC-0009-profile-local-personas.md)): one grouped
  submenu per surface, designed once at disposition.
- **Routing option** — the RoutePlan ask dialog includes *Open in Guest /
  Private for this Project* as a one-off destination choice.
  [RFC-0008](RFC-0008-guest-first-safe-link-preview.md) extends this path.

### Protected Profiles

Interaction with RFC-0004:

- A Private window derives from its Profile's storage, so opening one from a
  protected space **requires that Profile to be unlocked**, and every
  re-lock trigger quiesces Private windows together with the Profile's
  named-space Windows.
- A Guest window derives from nothing and requires no unlock. The handoff
  Guest is the natural hand-the-device-over escape hatch from any protected
  context: one action gives another person a safe blank surface while
  protected content quiesces behind the lock.

## Scope and invariants

- Ephemeral contexts are never named browsing spaces, defaults, resume
  targets, session-restore targets, or archive-restore targets. Session
  restore after crash or restart never revives an ephemeral context.
- **No browser session state is retained by an ephemeral context** after it
  ends: cookies, site data, cache, service workers, permissions granted in
  it, history, and form state are destroyed. This invariant is scoped to
  browser session state; § External effects lists what it cannot cover.
- Window labels are honest and always name the kind and, for Private, the
  backing Profile. No UI may imply that a Guest window carries any Profile's
  sign-ins, that a Private window starts signed in, or that a Private
  window persists anything. Each ephemeral kind also has a distinct,
  consistent visual identity (window frame treatment, decided in Claude
  Design) so kind recognition never depends on reading a label.
- Ephemeral-context existence, count, and content are browser-local. They
  are never DPPS fields, Project metadata, Runtime inputs, model context,
  exports, or sync state. A portable Project cannot reference an ephemeral
  context.
- History, suggestions, autocomplete, and Profile Library surfaces never
  ingest ephemeral-context activity.
- A Steward, Worker, Runtime, extension, MCP server, or local integration
  gains no new authority from ephemeral contexts. Existing named-space and
  time-bounded lease rules continue to apply; a clean-room Run uses the
  existing `disposable` or `restricted` contract.
- This RFC does not authorize anti-detection, identity masking, fingerprint
  spoofing, or anonymity claims. A Guest window presents a fresh local
  identity; it does not hide the device, network, or IP address, and product
  copy must not imply that it does.

### External effects

Some effects deliberately or necessarily outlive an ephemeral context, and
the feature must say so rather than imply total erasure:

- **Downloads** persist on disk outside the browser. Downloading from an
  ephemeral context states this at download time.
- **Clipboard writes, printing, and external-application launches** leave
  state in the OS and other applications.
- **Websites and servers** retain whatever the session sent them; ephemeral
  is a local property.
- **Extensions** allowed in Private may share persistent storage between
  normal and off-the-record processes depending on their incognito mode;
  the extension posture surface must disclose this when the person allows
  an extension in Private.
- **Explicit captures** (ADR-0024) are durable Project content by design.

## Options considered

| Option | Assessment |
| --- | --- |
| **A — Codify Private/Guest over the existing `persistent: false` branches, amending the human-window rule** | **Recommended (revised).** No new primitive; one acknowledged contract change plus the typed-contract tightening ADR-0012 already mandates. |
| B — New "ephemeral space" sub-primitive with names and re-entry | Reject. A resumable private context is an oxymoron; contradicts the ephemeral-context exclusions and drags session restore into territory RFC-0004 fenced off. |
| C — A plus a per-space "allow ephemeral browsing" policy gate | Defer. A policy bit earns its keep only for managed/enterprise contexts, which RFC-0004's review questions already park. Noted as a future hook, not v1 contract. |
| D — Claim device handoff via the Project-associated Guest | Reject (review finding). Identity isolation is not Project safety; handoff needs the unassociated variant with no capture path. |

## Delivery gates

Before any feature charter, host proof is required for:

1. multiple simultaneous Private and Guest windows, including whether the
   host supports more than one concurrent off-the-record context per Profile
   (this decides whether per-(Profile, Project) Private isolation can ever
   be offered);
2. Project-level Private launch when the Project has no usable named space
   (the ask flow, never ambient-Profile inheritance);
3. crash/restart orphan cleanup — ephemeral storage demonstrably destroyed
   before UI on next start;
4. protected-Profile re-lock during active Private browsing — quiesce,
   redaction, and resume behavior per RFC-0004;
5. downloads, extension off-the-record posture, permission grants, and
   external-protocol launches from ephemeral contexts, with the disclosure
   copy in § External effects;
6. Guest capture provenance and the handoff Guest's no-capture,
   no-Project-surface containment, including the end-of-session return
   path and erase confirmation; and
7. resource limits and teardown behavior for many live ephemeral contexts.

## Review questions

1. Should per-(Profile, Project) Private isolation be pursued if the host
   proves multiple off-the-record contexts per Profile, or is the
   per-Profile shared context the right permanent semantics?
2. Should a Project-level Private window ask for a Profile every time
   instead of defaulting to the resume-selected space's Profile?
3. Is capture from Project-associated Guest windows right as specified, or
   should it require an additional explicit confirmation given another
   person may be at the keyboard?
4. Is the off-the-record extension allowance per-Profile or global, and
   does its disclosure belong at allow time, use time, or both?
5. Does the Guest window need a first-run explainer distinguishing it from
   Private, given research on private-browsing misconceptions?

## Related contracts and evidence

- [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md)
  — routing ladder, General spaces, ephemeral-context exclusions.
- [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
  — human-window rule this RFC amends; typed contract this RFC tightens.
- Browser-contracts package (`apps/dunton/packages/browser-contracts`) —
  implemented loose `BrowserContextSummary` awaiting the discriminated
  tightening; the human-ephemeral eligibility predicate lands there.
- [ADR-0024](../decisions/ADR-0024-central-project-threads.md) — explicit
  capture is the only page-to-Thread path.
- [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) — no
  persistent Bookmarks/sidecars from off-the-record activity.
- [RFC-0004](RFC-0004-protected-profiles-and-hidden-browsing-spaces.md) —
  Protected Profiles; lock/quiesce semantics this RFC composes with.
- [RFC-0008](RFC-0008-guest-first-safe-link-preview.md) — builds the safe
  link-preview flow on this RFC's Guest window.
