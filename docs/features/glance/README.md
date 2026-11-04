---
title: Dunton — Glance
type: charter
app: dunton
feature: glance
delivery_status: proposed
date: 2026-08-15
surface: browser
roadmap_phase: 5
depends_on: [helium-browser-foundation]
owns_adr: []
requires_adr: [ADR-0012]
tags: [charter, browser, routing, external-links, views, profiles, privacy]
---

<!-- markdownlint-disable MD025 -->
# Glance
<!-- markdownlint-enable MD025 -->

## Outcome

Once Dunton Browser owns normal tab, pop-up, Profile, and RoutePlan behavior,
a person can inspect a provisional link without losing their current work or
silently adding that link to durable Project state.

Dunton calls this behavior **Glance**. It is one browser-host-local temporary
View with two presentations:

- **Inline Glance** previews a link over the current browser View. It is for a
  deliberate, in-context check.
- **Window Glance** opens an external application or quick-lookup link in a
  compact, temporary browser window. It is for a short interruption that
  should not force the main Dunton window to the foreground.

Both presentations let a person dismiss the page, promote the same live page
**within its named browsing space**, or compare it in a same-space split. A
Window Glance may later archive locally. A request to use another space opens a
fresh destination Window instead of moving the live renderer. Nothing becomes a
durable Resource or Project record until the person uses the existing explicit
capture or Project-assignment controls.

## Naming

The user-facing name is **Glance**. A Glance opens the real, live destination
provisionally while keeping its source context; it is not a preview, summary,
screenshot, or ordinary View. Use **Open in Glance**, **Inline Glance**, and
**Window Glance** in product copy. Do not call this behavior Peek or Preview.

## Why and constraints

Most links are initially ambiguous: they may be a one-minute answer, a short
login or handoff, or a real addition to ongoing work. Opening every such link
as a normal tab interrupts the source context and makes the Working Set noisy.

Arc's Little Arc demonstrates a useful external-link intake pattern: temporary
windows can be inspected, promoted, or recovered without crowding a main
workspace. Zen Browser's Glance demonstrates a separate, complementary pattern:
an in-tab overlay can inspect a link without replacing its source. Dunton
adopts the underlying provisional-link model under the name **Glance**, while
retaining its own visual language, routing model, and implementation.

Glance must preserve the platform boundaries:

- It is a browser-host View and browser-core responsibility, not portable DPPS
  state and not a second Project type.
- Every Glance resolves to exactly one Browser Context before navigation. A
  Window Glance is a Window bound to that context for its lifetime; an Inline
  Glance inherits its source View's exact context. Placement is not identity.
- A named browsing space organizes Windows but inherits all storage from its
  backing Profile. It does not partition cookies, credentials, sessions,
  history, extensions, or their data from another space using that Profile. A
  Glance never copies any browser storage between Profiles.
- Routing still occurs before navigation. A Glance is not a way to bypass a
  Profile conflict or a user-facing explanation for a resolver-selected route.
  A direct control already labelled with the exact target space is silent.
- Opening a Glance grants neither a Steward nor a Worker access to its page,
  Profile storage, extension state, or raw Profile metadata. A Worker action
  still requires one named source space and its normal bounded lease.
- Web content remains untrusted. Glance and context-menu navigation use the
  same unprivileged URL validation, permission, download, and phishing
  safeguards as every other browser navigation.
- Dunton for Chrome cannot claim system-wide external-link capture,
  pre-navigation routing, Profile isolation, or native Window Glance behavior.

## In scope

- A browser-host-local **Glance View** lifecycle: create, foreground, close,
  promote, and—only for Window Glance—archive and restore.
- Before implementation, a BrowserHost proof that can express Glance placement,
  lifecycle, Window-to-Context containment, and promotion without exposing raw
  browser objects. The drafted contract models Browser Contexts and RoutePlan
  placement under ADR-0012; Glance lifecycle and promotion commands still need
  proof against a real host.
- RoutePlan placements for `inline-glance`, `window-glance`, normal View,
  split View, and Scratch, with a visible rationale for every non-default
  route.
- **Window Glance first:** external application, OS/protocol, and global
  quick-lookup links open as a compact, real browser Window when the resolved
  route has one target `contextId`. The Window is bound to that named space and
  contains clear origin/URL, navigation, close, and promotion controls.
- **Inline Glance second:** a user holds a link (or force-clicks it) or chooses **Open in
  Glance**, keeping the source View visibly present and inheriting its exact
  context. A rule for another space opens separately, never inline. In an
  approved Anchor context, Dunton may later offer opt-in automatic opening in
  Inline Glance for outbound links.
- Same-space promotion that moves the existing live browser page whenever the
  host can preserve its Profile/session, redirect state, history, scroll
  position, form input, and media state. A different-space choice is a fresh
  open; it never claims to transfer live state. If same-space handoff is
  impossible, the loss is explicit before meaningful state is lost.
- Close safeguards: a page with typed input, a pending download, an open
  permission request, active media, or another meaningful in-progress action
  is not silently discarded or auto-archived.
- A local, space-exact Glance Archive for closed or expired Window Glances,
  with clear retention controls. Archive records carry only an opaque
  Browser-Core-local source context reference; they are destroyed when the
  backing Profile is deleted and do not create a DPPS Resource or sync portable
  Project state.
- User controls to open a link normally, open once in a selected target, or
  create/edit a narrowly scoped remembered route after seeing its effect.
- Duplicate URL handling keyed by canonical URL and target context, foregrounding
  an existing Window Glance only in the same named space. Early releases may
  cap concurrent windows per space with a clear overflow behavior.

## Explicit non-goals

- Extension implementation, background interception, persistent host
  permissions, browser-history collection, or ambient logged-in-tab access.
- A new browser identity, Project- or space-specific cookie container,
  automatic Profile creation, credential/session migration, or cross-Profile
  storage transfer.
- Automatic capture, Resource classification, Project writes, Model/Run
  context, cloud egress, or agent access merely because a Glance is open.
- A generic system-wide pop-up manager, unbounded simultaneous Glance windows,
  cross-device live-state sync, or persistent portable archive format.
- AI summaries, automatic link classification, or automatic promotion.
- Fingerprint spoofing, account-evasion, anti-detection, proxy rotation, or
  account automation.

## Interaction contract

| Situation | Default presentation | Safe result |
| --- | --- | --- |
| User opens a link in Glance inside a normal Dunton View | Inline Glance after holding a link (or a force click) or an explicit **Open in Glance** action | Inherit the source View's exact named space; dismiss, promote, or split only in that space. |
| User follows an external app, OS, or protocol link | Window Glance when RoutePlan resolves one destination context | Keep the source application in context; close, same-space promote, or archive. |
| Saved explicit route names a target space | Normal View or Window Glance as the saved route says | The labelled choice is silent; a resolver-selected route names space/Profile/rationale and offers undo. |
| No usable rule or policy conflict | Route prompt or Window Glance in a Profile's General space | Never infer a Project or silently change identity. |
| User decides the page matters | Same-space promotion or explicit fresh open elsewhere | Keep live state only where it remains in the same space; durable capture stays explicit. |

## Acceptance criteria

- A Window Glance opened from another application does not foreground or
  contaminate the user's main Dunton Working Set by default.
- An Inline Glance inherits its source View's exact `contextId`; a rule for
  another space opens a Window Glance or ordinary separate Window instead.
- Every Window Glance has one target `contextId`, and its Window never mixes
  tabs, panes, or Glances from another space. The named space always renders
  its backing Profile, without claiming that same-Profile spaces are isolated.
- Before a resolver-selected Glance uses another Profile, the person sees the
  destination space/Profile, route rationale, and one-time versus remembered
  choice. A direct control already naming the target is silent; a Glance never
  makes an unchosen identity switch silently.
- Every Glance visibly identifies its origin and uses ordinary browser
  navigation security; no Glance, split, or context-menu path receives a
  stronger principal or looser target validation.
- Closing an untouched Glance returns to the originating context immediately.
  Closing an interactive Glance preserves state through promotion or asks
  before discarding it.
- Promotion retains the same browser page state when technically possible
  **within the same space**. A different-space choice opens a fresh copy. A
  fallback reload is visible and cannot silently discard typed input or a login
  flow.
- A Window Glance archive is local, inspectable, user-retained for a configured
  period, and separate from Project Resources, browsing history policy, and
  DPPS export. Its opaque source-space reference is never Runtime or model
  context and is destroyed with the Profile that owns it.
- The extension UI and its permissions never imply that this browser-only
  capability already exists in Chrome.

## Verification and handoff

Validate this as part of the BrowserHost proof gate, not as an early extension
feature. Use automated browser-host tests plus manual cross-application checks
for:

1. a link from mail/chat into Window Glance and immediate return to source;
2. an Inline Glance from a Project-bound tab, then same-space split and
   promotion;
3. an explicit cross-Profile route, a resolver-selected route with undo, and a
   Profile General-space fallback;
4. login, redirect, scroll, and typed-form state during same-space promotion;
5. close and archive behavior with form data, downloads, permissions, media,
   duplicate URLs, and a restart; and
6. hostile or unusual link schemes, context-menu paths, pop-ups,
   extension-initiated tabs, CSP-heavy sites, keyboard-only flow, and narrow
   displays, proving that no Window mixes contexts.

Measure successful rapid dismissals, Glance-to-promotion rate, time to return
to the source context, archive restores, unsafe-close warnings, and the rate
at which people choose normal opening instead. Do not use those measurements
to collect page bodies, cookies, form values, or browsing history beyond the
user's declared local-history policy.

## Contract links

- [Browser contexts, browsing spaces, and routing](../../product/09-browser-contexts-and-routing.md)
- [Smart Routing](../../product/03-smart-routing.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
- [ADR-0012: Profile-bound Browser Contexts and safe link handoff](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [BrowserHost proof gate](../../roadmap/00-implementation-sequence.md)
- [Dunton Browser host boundary](../../../apps/browser/README.md)

## Research references

- [Arc: Little Arc — Quick Lookups & Instant Triaging](https://resources.arc.net/hc/en-us/articles/19235387524503-Little-Arc-Quick-Lookups-Instant-Triaging)
- [Arc: Air Traffic Control](https://resources.arc.net/hc/en-us/articles/22932014625431-Air-Traffic-Control-Automate-Your-Link-Routing)
- [Zen Browser: Glance](https://docs.zen-browser.app/user-manual/glance)
- [Zen Browser: Glance security advisory](https://github.com/zen-browser/desktop/security/advisories/GHSA-vpvg-hp3v-rm5q)
