---
title: Protected Profiles and Hidden Browsing Spaces
type: rfc
surface: browser
status: accepted-through-amendments
date: 2026-08-19
review: claude-accepted-with-amendments-applied
series: RFC-0004
---

# RFC-0004: Protected Profiles and Hidden Browsing Spaces

> **Disposition:** Accepted through the 2026-08-19 amendments to
> [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md#protected-profiles)
> (new § Protected Profiles) and
> [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
> (Amendment 2026-08-19), with matching state additions to the
> [Per-Profile isolation](../sitemap/browser/43-per-profile-isolation.md) and
> [Browsing spaces and Profile management](../sitemap/browser/11-browsing-spaces-and-profile-management.md)
> sitemap pages, a [glossary](../GLOSSARY.md) entry, and a gated row in
> [STATUS](../STATUS.md). This RFC is retained as review history; the product
> contract and ADR control if they differ. No new ADR and no constitution
> change: Protected is a state of the existing Profile object, not a fifth
> primitive. This disposition adds no feature charter, queue membership,
> Runtime API, portable-schema change, or implementation commitment — the
> five delivery gates below must run before any charter exists.

> **Boundary:** A named browsing space organizes routing and Windows; it is not
> a security or storage boundary. Any meaningful lock or hiding feature must
> operate on a separately protected **Profile** (or an equivalently isolated,
> cryptographically protected Profile-backed context), never as a PIN overlay
> on ordinary same-Profile spaces.

## Executive proposal

Dunton Browser should explore a browser-local **Protected Profile** with two
composable states:

1. **Locked** — the Profile and its named spaces remain visible, but opening
   one requires authentication and reveals no protected browsing content before
   success.
2. **Hidden and locked** — the Profile and all of its dependent named spaces
   are absent from ordinary browser launchers. A fixed, neutral **Hidden
   spaces** entry authenticates before it reveals names, counts, icons, or
   content.

There is no hidden-but-unlocked state. The recommended first product test is
the visible **Locked** state; **Hidden and locked** should follow only after
Browser Core can prove that protected data is redacted across every
browser-owned surface.

This is an adaptation of iOS's distinction between a visible locked app and a
hidden app that is necessarily locked. It is intended to protect against
casual access when someone is using an otherwise unlocked device, not to claim
undetectability or protection from a device administrator, malware, forensic
access, network observers, or a person who can satisfy the selected
authentication method. See the related
[research note](../research/2026-08-19-ios-hidden-apps-and-protected-browser-profiles.md).

## Context

Dunton already has a precise browser model:

- A **Profile** owns browser identity, cookies, sessions, passwords/passkeys,
  extensions, history, downloads, permissions, and policy.
- A **Project** is portable durable work; it never owns browser credentials,
  local browser storage, or a PIN.
- A named browsing **space** is a local, persistent Profile-backed Browser
  Context that organizes routing and identity-stable Windows.
- Two spaces backed by the same Profile share all Profile storage completely.

That last point is decisive. Locking an ordinary Project space would leave its
history, autocomplete, cookies, password prompts, downloads, and extension
state visible through the backing Profile. It would be an interaction gate,
not a reliable privacy boundary. Existing Dunton policy expressly says:

> Profiles isolate; spaces organize.

The proposal therefore does not introduce a fifth core primitive or make a
Project portable security state. Instead, a person who needs a protected
Project browsing environment creates or selects a separate Protected Profile,
then binds a Project browsing space to it. One protected Profile may support
several protected spaces; if the person wants an independently protected
Project, it needs its own Profile or another future, equally strong isolation
mechanism.

## User-facing model

| State | Normal browser surfaces before authentication | Intended job |
| --- | --- | --- |
| Normal Profile | Profile and spaces are visible and open normally. | Everyday identity and work organization. |
| Locked Protected Profile | Profile/space labels are visible with a lock state; protected content is not. Opening a space authenticates. | Frequent private use on a shared or briefly borrowed device. |
| Hidden and locked Protected Profile | Neither the Profile nor its spaces appear in normal launchers, search, recents, previews, or routing suggestions. A neutral protected entry authenticates before disclosing metadata. | Reduce casual discovery when the existence of the browsing area is sensitive. |
| Off-the-record context | A disposable private browsing session. | Reduce retained local browsing history; not a durable protected Project or Profile. |

### Discoverable, but opaque, access

The access pattern should mirror the useful part of iOS's Hidden folder:
owners have one stable route back in, while casual observers learn nothing
about its contents.

- The space/Profile launcher ends with a generic **Hidden spaces** row. The
  row is present on every installation, whether or not any hidden Profile
  exists; a row that appeared only when there was something to hide would
  itself disclose that fact.
- Before authentication it exposes no hidden Profile name, space name, Project
  association, icon, count, recency, title, favicon, or thumbnail. When
  nothing is hidden, authentication still runs first and lands on an empty
  picker that offers to create a Protected Profile.
- Selecting it invokes platform authentication, then reveals the hidden
  Profile/space picker and opens the person-selected space.
- Desktop may offer an optional configurable shortcut such as **Unlock hidden
  spaces**. Mobile uses the normal Profile/space control. Both display a
  neutral unlock prompt, never a hidden-space name.
- **Lock protected spaces now** immediately quiesces every Window in a
  protected Profile and returns the person to a safe visible context.

The design must not depend on secret gestures, fake folders, disguised icons,
or an undocumented URL. Those patterns make recovery and accessibility worse
while promising more concealment than the browser can honestly provide.

### Locking behavior

Platform authentication (Touch ID, Windows Hello, equivalent local biometric,
or the OS credential) is the default because it is fast and familiar. On its
own it is only an interaction gate enforced by the browser process: any
process running as the same OS user can still read the Profile directory,
exactly as with a conventional Chrome profile today. To make Locked a
protection at rest rather than a gate, the Profile's encryption key should be
wrapped by the platform authenticator — a Secure Enclave / TPM-backed keychain
item whose access policy requires user presence or biometry — so that device
authentication releases a real key without inventing a separate secret. A
distinct PIN or passphrase is appropriate only when it derives an independent
local encryption key and is deliberately stronger than the device credential
for the relevant threat model. A cosmetic PIN dialog is not a security
feature.

Re-lock triggers are split into two tiers, because a durable desktop Profile
is not a foreground-exclusive iOS app: a person who keeps a protected client
Window open beside a normal Window must not be forced to re-authenticate on
every focus change.

Mandatory triggers (not configurable):

- browser restart;
- device lock, sleep, or lid close;
- an inactivity timeout (configurable, with a bounded maximum); and
- an explicit lock-now action.

Configurable triggers (offered with a short grace period; mobile defaults to
immediate re-lock like iOS, desktop defaults to the inactivity timeout):

- browser backgrounding or focus loss; and
- switching from a protected Window to a non-protected space.

Every Window, tab, pane, Glance, and restore record in a protected Profile
locks together, and unlocking any one space on a protected Profile unlocks
every space on that Profile: the unit of lock state is the Profile, never the
space. No protected page, title, tab count, or thumbnail may render before
successful authentication after restart, restore, or crash recovery.

## Scope and invariants

### Protected data boundary

Before this feature can make a privacy claim, Browser Core must prove that a
Protected Profile isolates and, while locked, redacts at least:

- tabs, panes, Glances, session restore, and recently closed tabs;
- history, tab search, address-bar suggestions, page titles, favicons, and
  browser-owned search;
- cookies, site data, sessions, cache, service workers, permissions,
  certificates, and Profile-specific extensions and extension data;
- password/autofill and account-identity prompts, unless a separately reviewed
  sharing policy deliberately exposes them;
- downloads, download names, share-sheet and recent-file affordances,
  notifications, and browser/task-switcher previews;
- origin-to-space rules, Project resume targets, Glance archives, and local
  capture-space hints;
- the browser-side provenance of Project Thread captures — the space, Window,
  and Profile a capture came from is not readable while locked, even though
  the captured content itself is ordinary Project content (see Project
  integration below); and
- cross-device tab/history/suggestion synchronization until the person
  explicitly enrolls another device and authenticates there.

Browser-owned diagnostics, crash reports, and support exports need a specific
redaction policy. An ordinary downloaded file can remain visible outside the
browser's storage; the feature must say so rather than implying that it has
been hidden.

### Locality and portability

- Protected/hidden status, unlock state, lock configuration, and key material
  are Browser-Core-local and device-local. They are never DPPS fields, Project
  metadata, Runtime inputs, model context, exports, or automatic sync state.
- A portable Project can reference no hidden Profile, authentication state,
  credential, PIN, or reversible local identity detail.
- Syncing the encrypted Profile data, if supported later, must require an
  explicit device-enrollment and recovery design. A new device must not reveal
  a Profile name or contents merely because its account sync is enabled.
- The existing policy for Profile loss and deletion still applies. A locked or
  hidden Profile becoming unavailable must quiesce its renderers; deleting it
  must run the existing total local teardown and never leave a visible
  protected-space residue.

### Project integration

This RFC deliberately does **not** define a hidden Project. A Project's
portable identity, files, resources, and other durable state remain governed
by the Project's normal visibility and access rules.

For a Project that has a protected browsing space:

- a visible Locked space can appear in the Project and space launchers with
  its Profile label and lock state;
- a Hidden and locked space cannot be shown as a normal resume target,
  recency item, search result, or route suggestion before authentication;
- a person who has explicitly selected a visible Project may invoke a neutral
  **Open protected browser space** affordance, which authenticates before it
  selects or names a hidden destination. The affordance is either present on
  every Project or absent everywhere (launcher route only); showing it only on
  Projects that have a hidden space would be a per-Project existence leak;
- hiding browser context must never be represented as hiding the Project
  itself, its Runtime records, or work in its Open Project Vault; and
- an explicit capture from a page in a protected space into a Project Thread
  ([ADR-0024: Central Project Threads and tiered conversation authority](../decisions/ADR-0024-central-project-threads.md))
  produces ordinary, visible Project content. The Thread, its receipts, and
  any Run Grant are not hidden and do not inherit the Profile's lock. The
  browser says so at capture time, and the receipt's space/Profile provenance
  is redacted to a neutral "protected space" label while the Profile is
  locked. Blocking capture from protected spaces is not proposed: it would
  fight the Project model instead of stating the boundary.

If research shows a need for whole-Project concealment, it needs a separate
threat model and product decision. It cannot be smuggled in through Profile
chrome.

### Routing and agent boundaries

- An unruled external link must continue to resolve to a General space or ask;
  it must never silently unlock or route into a Protected Profile.
- A saved origin-to-space rule targeting a locked or hidden space requires
  authentication before navigation. If unavailable, the browser gives the
  person a neutral prompt or safe General-space alternative; it never leaks
  the destination's identity.
- A Steward, Worker, Runtime, extension, MCP server, or local integration
  receives no new authority from a Profile's locked/unlocked state. Existing
  named-space and time-bounded lease rules continue to apply.
- Protected Profiles do not authorize anti-detection, identity masking,
  credential copying, proxy rotation, hidden telemetry, or remote browser
  control.

## Options considered

| Option | Assessment |
| --- | --- |
| **A — Protected Profile with visible Lock, then optional Hide and lock** | **Recommended.** Matches the actual browser isolation boundary, serves common shared-device needs first, and keeps hiding as a constrained second layer. |
| B — PIN-lock an ordinary same-Profile space | Reject as a privacy feature. It cannot prevent leakage through Profile-level storage and browser surfaces. At most it is a labelled convenience gate, not an isolation boundary. |
| C — Hide a Project directly | Out of scope. A Project is portable work, not browser identity/storage; whole-Project visibility needs a separate model. |
| D — Use only private/off-the-record browsing | Insufficient. It is ephemeral and reduces retained history; it is not a persistent protected Project/Profile. |
| E — Rely on a secret or disguised access path | Reject. It is inaccessible, hard to recover, and creates security-through-obscurity claims. |

## Delivery gates and validation

This RFC schedules no implementation. Before any feature charter is created,
the following must be established:

1. **Threat model and vocabulary.** Define whether the first release protects
   only against casual use of an unlocked device, and explain exactly who can
   authenticate. Do not use “invisible” or “secure against anyone.”
2. **Storage/key proof.** Demonstrate that the chosen browser host can keep
   protected Profile data separately encrypted at rest under a key wrapped by
   the platform authenticator (Secure Enclave / TPM keychain item with a
   user-presence or biometry access policy) or derived from an independent
   PIN/passphrase; document key derivation, rate limiting, lockout, and
   recovery behavior for the latter. If neither is achievable on the host,
   the product claim must be "locked" as an interaction gate, never
   "protected at rest", and the copy must say so.
3. **Surface-leak audit.** Test all browser-owned history, suggestions,
   windows, tab management, notifications, downloads, restores, routing,
   Project Thread capture receipts, extension, diagnostics, sync,
   accessibility, and enterprise-policy surfaces before offering Hide and
   lock.
4. **Host lifecycle proof.** Verify lock/relock behavior through sleep,
   external display, crash recovery, pop-ups, audio/video, browser restart,
   Profile unavailability, and multiple Windows.
5. **Comprehension research.** Test that people distinguish a Project, a
   Profile, a visible locked space, a hidden locked space, and private
   browsing—and do not believe a hidden space conceals Project files or
   network activity.

The first user-facing prototype should test **Locked** only. Add **Hidden and
locked** only if the audit proves no material browser-owned metadata leak and
research shows that reduced discoverability has material value beyond the
visible lock state.

**Explicit falsifier:** if device-level separate accounts/profiles meet the
identified need with less complexity, or the host cannot reliably suppress
protected Profile metadata across required surfaces, Dunton should not
introduce a hidden-space feature.

## Non-goals

- A portable hidden-Project flag, encrypted DPPS field, or Project-specific
  PIN.
- Anti-forensics, plausible deniability, anti-detection, account-evasion, or
  network anonymity.
- Concealing activity from the operating system, managed-device policy,
  enterprise auditing, websites, search providers, network operators, malware,
  local administrators, or a person who can satisfy the chosen authentication.
- Automatic creation of a protected Profile from a Project without an explicit
  Profile choice.
- Any change to Dunton for Chrome's current permission posture. This is
  Browser-only work.

## Review questions

1. Is a protected Profile the right bounded extension of Profile isolation, or
   should the first product rely entirely on OS accounts and browser private
   windows?
2. Recommended answer: device authentication releasing a platform-wrapped key
   is the only initial method and an independent PIN is deferred. Does the
   review agree, given the key-management, recovery, and coercion risks a PIN
   adds?
3. Which browser-owned surfaces can a future Chromium host genuinely redact,
   and which limitations must be disclosed in product copy?
4. Should an explicit device enrollment allow encrypted protected-profile sync,
   or should protected Profiles remain permanently device-local?
5. What enterprise and managed-device policy should govern creation, use,
   logging, and deletion of a Protected Profile?
6. Does a whole-Project privacy need exist independently of browser identity,
   requiring a later and separate proposal?

## Related contracts and evidence

- [Dunton Project Constitution](../DUNTON.md) — Profile / Project / View / Run
  boundaries and portable-state rules.
- [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md)
  — browser-specific context, routing, and safety contract.
- [ADR-0012: Profile-bound Browser Contexts and safe link handoff](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
  — accepted Profile isolation and space organization model.
- [ADR-0024: Central Project Threads and tiered conversation authority](../decisions/ADR-0024-central-project-threads.md)
  — explicit capture is the only page-to-Thread path; captured content is
  Project content, not protected browser state.
- [Per-Profile isolation](../sitemap/browser/43-per-profile-isolation.md) —
  current browser isolation scope.
- [iOS hidden-app research note](../research/2026-08-19-ios-hidden-apps-and-protected-browser-profiles.md)
  — source-backed research basis and revalidation notes.
