---
surface: browser
status: proposed
date: 2026-08-14
---

# Browser contexts and profile-aware routing

## Decision in brief

Dunton Browser should make the correct **Project context** the ordinary way to
browse without confusing that context with an identity. A Project remains the
durable work boundary; a Profile remains the rare, long-lived identity and
security boundary. A local **Browser Context** is the concrete container that
opens a View under a resolved Profile and Project.

The first-party browser will resolve each navigation to a visible route target:
the Project, Profile, Browser Context, placement, and explanation. Normal,
unambiguous browsing continues in the active Project and Profile without a
picker. A route that would change identity asks unless the user has already
created a specific, inspectable binding for it.

This adopts the useful interaction pattern demonstrated by
[Donut Browser](https://donutbrowser.com/)—persistent local profiles,
clear link handoff, groups, and low-friction local integration—without
adopting anti-detection, fingerprint spoofing, or account-evasion features.

## Why this is a browser feature

The extension can remember a Project for a Chrome window and can suggest a
route, but it cannot reliably own pre-navigation routing, storage isolation,
or a browser Profile. Dunton Browser can. This is therefore a browser-scoped
feature that builds on, rather than changes, the extension wedge.

The model must remain legible:

| Object | User-facing purpose | Security/storage role |
| --- | --- | --- |
| Profile | “Which identity am I using?” | Long-lived browser cookies, sessions, passkeys, extensions, certificates, and policy. |
| Project | “What am I working on?” | Durable, portable work graph; never owns browser credentials or storage. |
| View | “Where am I looking right now?” | Local tab/window/split state. |
| Browser Context | “Where will this navigation run?” | Host-local browsing container, Profile-backed for people and disposable/restricted for Runs. |
| Run | “What bounded work is being done?” | Time-bounded execution with explicit capabilities and review. |

Terms follow [ADR-0004](../decisions/ADR-0004-profile-project-view-run.md)
and the [browser-first architecture](../architecture/07-browser-first-platform.md).

## Product outcome

A person should be able to:

- start a Project with their normal Profile and browse immediately;
- open a second account, client, or organization in a separate Profile only
  when needed;
- recognize both the active Project and Profile before they sign in, grant a
  permission, or hand a tab to an agent;
- let an external link land in the correct Project/Profile when they have
  already made that choice; and
- use a temporary Glance or Scratch context when Dunton cannot safely infer the
  right destination.

## Primary experience

### Start with a safe default

The first Dunton Browser Project uses the active default Profile. Creating a
Project does not ask the person to create a Profile or copy any browser data.
This preserves the fast, zero-picker path for ordinary work.

When a Project has no explicit Profile Binding, it inherits the active Profile
for that View. Dunton shows the Project and Profile together in browser chrome
using a name and icon, not color alone.

### Create a separate identity at the moment it matters

When a person is about to sign in to a different account, opens a Project whose
saved binding names another Profile, or chooses **Open in another Profile**,
Dunton offers a short choice:

1. use the current Profile;
2. choose an existing Profile; or
3. create a Profile with a name and optional group.

The new Profile is persistent and empty by default. It does not copy cookies,
passwords, extensions, permissions, or network settings from another Profile.
A Profile can serve many Projects; Dunton must not create one Profile per
Project merely to imitate a workspace feature.

### Activate a Project without surprise

Selecting a Project restores its eligible local View or creates one in its
resolved Profile. If the Project would activate a different Profile, Dunton
names both destinations before opening it unless a user-created binding already
authorizes the switch. An authorized switch is still visibly announced and has
an immediate undo.

The Project switcher prioritizes recent and favorite Projects. The Profile
switcher is secondary, exposes groups and search, and makes its identity scope
clear. Project switching must feel instant without making a hidden identity
switch.

### Hand off links predictably

For every external or newly opened link, Dunton produces a local `RoutePlan`:

```text
Project + Profile Binding + Browser Context + placement + rationale
```

It resolves in this order:

| Priority | Signal | Behavior |
| --- | --- | --- |
| 1 | Explicit user selection or Run target | Open exactly there. |
| 2 | Saved Project/Profile or identity rule | Use the named target and show the route. |
| 3 | Saved domain/path rule | Use its Project and compatible Profile Binding. |
| 4 | Link-origin inheritance | Keep the source tab’s Project and Profile. |
| 5 | Active View fallback | Use the active Project and current Profile; do not introduce a Profile change. |
| 6 | Semantic Project classifier | Offer a suggestion; never use it to change Profile. |
| 7 | Ambiguity or policy conflict | Ask, or open in a temporary Glance/Scratch context. |

If a saved rule and a Project binding disagree, the route is a conflict, not a
tie-breaker. The prompt offers **Open once**, **Always open this site in…**,
**Open in Glance**, and **Cancel**. It shows the target Project and Profile,
whether the Profile already has a session for the origin, and exactly what
would be remembered. The person can inspect, pause, edit, or remove every
saved route.

### Treat provisional links as Glances

**Glance** is the browser-only, host-local replacement for the early planning
term **Peek**. It opens the real, live destination as a temporary View, not a
preview, Scratch Project, Resource, or portable record. A RoutePlan may choose
a Glance placement when the link is likely transient, arrives from another
application, or cannot safely be added to a normal View yet.

The browser supports two forms that share the same live-page lifecycle:

| Form | Entry | Intended result |
| --- | --- | --- |
| Inline Glance | A person modifier-clicks a link or chooses **Open in Glance** in an existing View. | Inspect the live destination without replacing the source View; close, promote, or compare in split. |
| Window Glance | An external app, OS/protocol event, or global quick lookup opens a link. | Inspect without foregrounding the main Dunton workspace; close, promote, or later restore from a local archive. |

For an external link, the default safe fallback is a Window Glance in the
current Profile. A saved, explicit compatible rule may choose a different
Project/Profile and placement, but an inferred route may not silently change
identity. The Glance chrome shows the target origin, resolved Project/Profile,
route rationale, and a one-time versus remembered choice where relevant.

Promotion moves the existing browser page to a normal View or split whenever
the host can preserve its session, redirect state, history, scroll position,
and unsaved input. If it cannot, Dunton says so before losing meaningful state.
Closing or archiving a Glance does not capture a Resource, classify a page, or
write portable Project state. The Window Glance Archive is a browser-local,
user-retained recovery surface only.

See the [Glance charter](../features/glance/README.md) for scope, lifecycle,
security requirements, and the BrowserHost proof gate.

### Be a user-chosen default browser

Dunton Browser may offer to become the operating system’s default browser only
after the user has experienced its routing model. The setting is explicit and
reversible. Once enabled, OS and protocol links use the same RoutePlan rules;
they never silently open in an arbitrary signed-in Profile.

## Profile Binding policy

Profile Bindings are device-local browser state. They associate a Project, or
an origin rule within a Project, with a local Profile identifier. They are
portable only as relinkable, opaque policy references if DPPS later needs them;
they never contain a profile directory, session, cookie, passkey, credential,
fingerprint, proxy, or browser-storage export.

Requirements:

- A Project may have one default Profile Binding and optional explicit
  origin-specific bindings.
- A binding may be created only by direct user action or an accepted routing
  correction; a Steward can propose one but cannot create it silently.
- An unbound Project inherits the active Profile only for the current View; it
  does not acquire a permanent binding as a side effect.
- Changing or deleting a binding does not move data, merge Profiles, or log a
  user out. It only affects future route resolution.
- Browser migration/import is a separate, browser-only onboarding flow. It is
  explicitly invoked, previews the data types involved, reports each result,
  and never runs during Dunton Desktop discovery or extension pairing.

## Agent and integration boundary

A Worker Run does not obtain ambient access to a human Profile. Its default
browser target is a disposable or restricted Browser Context. A user may grant
a revocable, time-bounded lease to a selected tab or group when that is needed;
the browser shows the Project, Profile, Run, capability scope, duration, and
actions in its audit view.

The shared BrowserHost and Runtime contracts may expose profile-aware routing
only through scoped, typed commands. Dunton will not provide a general API or
MCP tool that enumerates raw browser storage, exports a user session, or gives
an agent an unbounded logged-in Profile. A local integration is opt-in,
loopback-only by default, capability-scoped, and revocable.

## Privacy and safety boundary

This feature is intentional context separation, not anti-detection. Dunton
will not build or market:

- fingerprint spoofing, rotation, or identity masking;
- CAPTCHA, anti-bot, anti-fraud, or account-enforcement bypass;
- account-ban avoidance, mass multi-account operation, or proxy rotation;
- automatic copying of authenticated sessions, passwords, or credentials
  between Profiles; or
- hidden browser telemetry, remote control, or cloud synchronization of
  browsing data.

Per-Profile network settings, if ever introduced, must be explicitly
user-supplied, visibly active, and reviewed separately. They are not part of
this feature’s MVP.

## Browser-only requirements

- Storage, permissions, extensions, downloads, history, cache, service
  workers, and session restore state must remain isolated by Profile.
- Browser chrome must identify the active Project and Profile before a
  sign-in, permission prompt, credential use, or Run lease.
- Route resolution occurs before navigation when Dunton Browser controls the
  navigation. A popup, protocol link, and OS-open event use the same policy.
- Every automatic cross-Profile route has an activity entry, a visible
  rationale, and an undo for the current navigation.
- Browser Profile import is explicit and least-sensitive by default. Importing
  sessions, cookies, passwords, or extensions requires a separate confirmation
  and a result screen; failures must not abort the full batch.
- Profile groups, favorites, search, and one-click resume are supported once
  there is more than one Profile.

## Dunton for Chrome boundary

Dunton for Chrome may remember a Project per window, display a proposed route,
and open a user-selected target where Chrome permits. It must not claim native
pre-navigation routing, Profile/container isolation, default-browser handling,
or Profile import. Those capabilities remain Dunton Browser-only.

## Acceptance criteria

- A new user opens a Project and reaches a page without a Profile setup flow.
- Before changing identity, the user sees the old and new Profile names and
  the target Project; a saved user rule is the only non-modal cross-Profile
  handoff.
- A link opened from a tab always inherits its source Project and Profile
  unless an explicit higher-priority rule applies.
- A semantic suggestion never changes Profile and never creates a persistent
  rule without user acceptance.
- A routing conflict can be resolved with a one-time choice without changing
  future routing, or with a clearly scoped remembered choice.
- An external link can open in a Window Glance without foregrounding the main
  workspace; the person can safely close, promote, or restore it without
  creating a durable Resource as a side effect.
- Project export/import and DPPS records contain no raw Profile data or
  credentials.
- A Run cannot access a human Profile without a fresh, visible browser lease.
- The extension’s feature list and UI do not imply browser-only isolation or
  default-browser control.

## Delivery sequence

1. **Context activation:** default Profile inheritance, visible Project/Profile
   chrome, Browser Context lifecycle, and Profile Binding data model.
2. **Safe routing:** pre-navigation RoutePlan, external-link handoff, Window
   Glance, conflict prompt, route explanation, and local activity/undo.
3. **Identity management:** Profile groups, explicit migration assistant,
   binding manager, and optional default-browser onboarding.
4. **Scoped automation:** disposable Run contexts, leases, capability-scoped
   local integration, and audit/revocation controls.

## Sources

- [Donut Browser product overview](https://donutbrowser.com/) — local
  persistent profiles, groups, per-profile storage, link routing, and privacy
  positioning.
- [Donut profile import documentation](https://donutbrowser.com/docs/profile-import/) —
  explicit migration, preview/configuration, per-item progress, and results.
- [Donut MCP documentation](https://donutbrowser.com/docs/mcp/) — low-friction
  local integration as a pattern, adapted here with Dunton’s stricter
  capability model.
