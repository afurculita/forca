---
surface: browser
status: proposed-contract
---

# Browser sitemap state contract

Every Dunton Browser window, chrome element, panel, prompt, Glance, and
recoverable error state uses this contract. It exists so the UI is an honest
view of browser-core and Runtime state rather than a set of independent
screens, and so the revised `BrowserHost` contract has a concrete list of
states it must be able to express.

This contract is **not** a superset of the
[extension contract](../extension/state-contract.md). It adds identity and
routing concerns the extension cannot own, and it moves the decision point to
before navigation.

## Required state fields

| Field | Semantics |
| --- | --- |
| `availability` | Whether the privileged Project UI can reach a compatible Runtime. In this host the Runtime is embedded rather than paired, so `unpaired` is not a valid value; `unavailable`, `incompatible`, and `recovering` are. |
| `profile` | The active browser identity, always shown by name **and** icon — never by color alone. A Profile is long-lived storage and identity; it is never a Project. |
| `project` | `none`, `selected`, `missing`, or `archived`. The portable Project record is canonical and never holds browser credentials or storage. |
| `browser_context` | The concrete container this View runs in: `profile-backed` (a person), `disposable`, or `restricted` (a Run). The drafted `BrowserContextKind` predates ADR-0012 and must be revised to this shape before implementation. |
| `view` | The device-local tab, split, window, or Glance presenting the context. Never canonical work state and never portable. |
| `route_plan` | Project + Profile Binding + Browser Context + placement + rationale, plus the resolution tier (1–7) that produced it. Every non-default route shows its rationale. |
| `placement` | `normal`, `split`, `inline-glance`, `window-glance`, or `scratch`. |
| `binding` | `none`, `default`, or `origin-specific`, with provenance: `user-created` or `accepted-correction`. A Steward may propose a binding; it can never create one. |
| `resource_or_set` | The selected Resource(s) or Working Set, count and safe summary only. A live tab is not durable data. |
| `operation` | `idle`, `resolving_route`, `requesting_permission`, `validating`, `pending_runtime`, `succeeded`, `rejected`, `failed`, or `canceled`. |
| `policy` | `allowed`, `ask`, `denied`, or `not-applicable`, with the specific capability, origin, and reason. |
| `authority` | Which validator cleared this step: `browser-core`, `runtime`, or `both`. ADR-0010 requires the two to validate independently, so a bare "allowed" is an incomplete state. |
| `lease` | `none`, `requested`, `active` with expiry, `revoked`, or `expired`, naming Project, Profile, Run, capability scope, and target. |
| `durability` | `not-written`, `pending`, `confirmed`, or `recovery-required`. Only a Runtime receipt produces `confirmed`. |
| `recovery` | The precise next action: undo this route, open once elsewhere, edit or remove a saved rule, revoke a lease, repair the Runtime, or return to the source context. |
| `a11y` | Initial-focus target, keyboard sequence, shortcut/Escape semantics, live announcement, and focus-restoration target. |

## Storage tiers

Three tiers, and a page must never move data up a tier as a side effect.

| Tier | Contents | Rule |
| --- | --- | --- |
| Portable Project (DPPS) | Objectives, Resources, artifacts, decisions, provenance | Written only through the Runtime, only after an explicit user action. Contains no profile directory, session, cookie, passkey, credential, fingerprint, or proxy setting. |
| Browser-local policy | Profile Bindings, saved route rules, Glance Archive, reader preferences | Device-local. Portable later only as relinkable opaque references, never as browser storage. |
| View state | Tab/split/window geometry, open popovers, in-flight progress | Presentation only; discarded freely. |

## Transition rule

```text
explicit user action OR incoming link / OS / protocol event
  → RoutePlan resolution (pre-navigation)
  → browser-core validation (identity, permissions, navigation security)
  → Runtime validation (Project policy)          ← independent, not delegated
  → navigation or operation
  → receipt or exact failure
  → stable next state
```

- Route resolution happens **before** navigation whenever Dunton Browser
  controls the navigation. Pop-ups, protocol links, and OS-open events use the
  same policy as a click.
- A local optimistic row may say **Saving**, never **Saved**.
- An inferred route may never change Profile. Only an explicit user selection,
  a Run target, or a saved user-created binding may cross Profiles, and the
  crossing is announced with an immediate undo.
- A routing conflict is a conflict, not a tie-breaker: it prompts rather than
  silently picking a winner.
- Selecting a Project never creates a Profile, copies a session, or exposes
  cookies, credentials, or storage to another Project.
- A retry repeats only the same bounded request. It never widens the target,
  the payload, the permission, or the egress.
- Restart reloads Runtime-backed Project state and browser-local policy
  separately; neither reconstructs authority from cached UI.

## Shared state families

| Family | States and required behavior |
| --- | --- |
| Identity | Active Project and Profile are legible in browser chrome before any sign-in, permission prompt, credential use, or Run lease. A Profile change is named with old and new destination, has an activity entry, and has an undo for the current navigation. |
| Route | `resolving`, `resolved` with a visible rationale, `conflict`, `asked`, `remembered`, and `undone`. The prompt shows the target Project and Profile, whether that Profile already has a session for the origin, and exactly what would be remembered. Every saved rule is inspectable, pausable, editable, and removable. |
| Provisional | A Glance is created, foregrounded, promoted, closed, or — for Window Glance only — archived and restored. Closing an untouched Glance returns to the source immediately; closing an interactive one preserves state or asks first. Nothing becomes a Resource because a Glance opened. |
| Lease | `requested` names Project, Profile, Run, capability scope, target, and duration. `active` is visible and revocable at any moment. Expiry and revocation are indistinguishable in their safety result. Cookies, profile storage, raw credentials, and a DevTools endpoint are never in scope. |
| Isolation | Storage, permissions, extensions, downloads, history, cache, service workers, and session-restore state stay separated by Profile in every surface that displays them. |
| Accessibility | Semantic controls and visible labels; never status by color alone. Move focus into a newly opened surface, trap focus only for a modal identity or recovery decision, announce meaningful completion or failure once, support Escape and cancel consistently, and return focus to the invoking control. Respect zoom, narrow displays, and reduced motion. |

## Explicitly out of contract

No page may specify fingerprint spoofing, identity masking, CAPTCHA or
anti-bot bypass, account-ban avoidance, proxy rotation, automatic credential or
session migration between Profiles, hidden telemetry, or cloud synchronization
of browsing data ([product/09](../../product/09-browser-contexts-and-routing.md)).
