# ADR-0030: Attention Controls — a Profile-local, post-RoutePlan gate that never routes and never judges

- **Status:** Accepted, later-stage
- **Date:** 2026-08-20
- **Source:** [RFC-0012](../rfcs/RFC-0012-attention-controls-and-quiet-browsing.md),
  the [attention-controls brainstorm](../brainstorming/18-attention-controls-and-quiet-browsing.md),
  the [browser attention controls and digital wellbeing research note](../research/2026-08-20-browser-attention-controls-and-digital-wellbeing.md),
  and the [HEY email attention research note](../research/2026-08-20-hey-email-attention-and-dunton.md)

## Context

People want boundaries on their own browsing, and the existing answer is a
blocking extension that requires standing access to navigation, page content,
or usage history. That is a large permission grant for a small, personal rule
— and it puts a third party between a person and every page they open.

Browser Core is in a better position. It already knows the actual destination
and the resolved context, it holds the moment *after* routing and *before* the
page starts competing for attention, and it can evaluate a rule without reading
a page, calling a service, or retaining a history.

Two things make this dangerous to build carelessly. The first is authority: a
gate that can redirect, choose a Profile, or divert to Guest would quietly
become a second router competing with
[ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md)'s RoutePlan.
The second is tone: a feature that measures browsing and interprets it slides
easily into diagnosis, streaks, productivity scores, and moralising. Dunton has
no standing to tell anyone that their browsing is a problem.

This ADR accepts the feature by constraining both. The gate decides one thing —
whether an already-routed navigation proceeds — and the person, not Dunton,
names what they want bounded.

## Decision

### The gate evaluates after RoutePlan is final, and cannot route

```text
explicit navigation request
  -> Stage 0 navigation-hazard checks
  -> existing rules and advisory routing resolve one RoutePlan
  -> resolve destination context and backing Profile
  -> evaluate that Profile's Attention Gate
  -> native navigation to the unchanged URL, or a local hold page
```

The **Attention Gate** is a Browser Core decision point over an
already-resolved navigation. It returns `allow`, `hold(ruleId, reason,
allowedActions)`, or `allowBounded(ruleId, expiresAt)` — illustrative decision
semantics, not a committed wire schema.

It **cannot** choose a Profile, named browsing space, Persona, Project, Guest
diversion, or alternative destination. A hold page opens *in the
already-selected context*; it never reroutes to General, Guest, another
Profile, or another Persona. Attention Controls are not a second routing
hierarchy, and they may not be used to force a destination out of Guest or to
suppress the RFC-0008 preview escape contract.

Safety stays prior. Stage 0 hazard checks and engine security cannot be
suppressed or bypassed by an attention exception, and **Continue once**
revalidates current hazards and the RoutePlan before navigating — it never
caches a bypass.

**V1 fails open.** If policy evaluation fails, ordinary Attention Controls
allow the navigation and visibly report that the control was unavailable. This
is a personal intention aid, not a security control or a parental-control
facility, and the product must say so.

### Rules are Profile-local, deterministic, and person-created

An **Attention Control** is a browser-local, Profile-local rule the person
explicitly created: a visible target, a deterministic condition, an
intervention, explicit exception behaviour, and management metadata. It is not
a DPPS fact, Project record, Resource, Binding, Connection, Automation, agent
instruction, or cloud policy.

| Layer | V1 scope |
| --- | --- |
| Targets | Exact HTTPS origin; exact hostname with a visible include-subdomains choice; a locally evaluated URL-surface pattern with scheme and host fixed; person-created groups of those |
| Conditions | Selected days and local time ranges; active Quiet Mode preset; per-visit foreground duration; *(later)* daily foreground allowance; *(later)* visit count |
| Interventions | Remaining-time indicator → pause with a real **Go back** → bounded continuation → end-of-visit hold → scheduled block → strict Quiet Mode |

No selector may read page content, query a remote classification service, or
derive membership from Project data, Persona, account state, history, or a
model judgment. A curated **category catalogue is out of scope** and requires a
separate amendment covering provenance, signing, updates, false positives,
visibility, overrides, and offline evaluation. User-created groups ship first.

Strict Quiet Mode is an **interaction promise, not anti-tamper**. The product
must state plainly that another browser, Profile, device, or uninstall bypasses
it.

### The hold page explains; it does not moralise

The local hold page shows the destination origin and, when safe, the relevant
URL surface; the matching rule or group name; the current condition, remaining
allowance, or scheduled end; the exact consequence and duration of every
available action; a primary **Go back**; only the bounded exceptions the rule
permits; and a route to inspect or edit the rule after unlock where needed.

It must **not** shame, diagnose, celebrate streaks, or estimate addiction;
display the page title, query, referrer, or Project as justification; recommend
content from another platform; silently consume an exception; use a countdown
to pressure continued browsing; or imply the destination is malicious.

### Foreground time needs a semantic contract before any implementation

Implementation may not begin until one tested contract covers: tab visible and
window focused; concurrent tabs for one target not double-counting; background
tabs excluded; OS sleep and browser suspension excluded; crash recovery unable
to add unbounded time; explicit tested behaviour for picture-in-picture and
background audio; the hold page itself not counting; and clock or time-zone
changes unable to produce either silent unlimited access or punitive
over-counting.

The working hypothesis is foreground wall-clock time per Profile and target
group, capped at one concurrent counter. Media exceptions stay open pending
user research.

### Scope is Profile-wide, and nothing else owns browsing policy

Rules and allowances are **Profile-wide in v1**, and settings must say that
every named space backed by that Profile shares them. A space-specific selector
would create false isolation and is out of scope.

- **Project.** A Project may offer an explicit action to start a Quiet Mode
  only when the confirmation names the backing Profile, that all its spaces are
  affected, the preset, and the end time. The Project stores no browser rule and
  receives no usage aggregate. A captured Resource or Project-opened link never
  automatically bypasses a rule; any task exception is explicit,
  target-specific, and bounded.
- **Persona.** Personas get no separate Attention Controls in v1, and a Persona
  selection cannot bypass, relax, or duplicate the backing Profile's rule or
  budget.
- **Guest** has no Profile and skips Profile Attention Controls entirely.
- **Private** may evaluate static rules from its backing Profile but writes no
  durable usage aggregate or recents.
- **Protected Profiles** require ordinary unlock, quiesce on re-lock, and keep
  rule names, targets, exceptions, and aggregates redacted while locked.

### Usage aggregates are a separate opt-in, not a setting

A **usage aggregate** holds the minimum needed for a person-enabled allowance —
target group, local time bucket, foreground duration, and optionally a defined
visit count. It excludes raw URLs, paths, queries, titles, referrers, page
content, screenshots, and identity.

Durable allowances require their own explicit opt-in and must provide exact
collected fields, a short default retention window, local-only computation and
storage, deletion/reset/export, no telemetry containing targets or rule names,
no conversion into Project Knowledge, model context, suggestions, recents, or
segmentation, and encryption/lock/redaction behaviour matching the backing
Profile.

Schedules and pause rules may ship **before** aggregates exist. An
implementation must never approximate an allowance by retaining raw navigation
logs.

### Static rules stay local; observability carries no identifiers

Static rules are browser-local Profile settings and are **local-only in v1**.
Sync requires a separate threat, conflict, deletion, and Protected Profile
review. Any observability emitted by this feature contains no destination and
no rule identifier.

### No ambient page authority — that is Site Lens territory

Hiding feeds, Shorts, Reels, comments, trends, or autoplay requires loaded-page
access and persistent adaptation to changing DOMs. This ADR grants none of it.
[ADR-0016](ADR-0016-site-lenses.md) governs that surface, and persistent
ambient surface removal needs its own RFC or ADR amendment covering adapter
ownership, exact supported surfaces, activation and persistence, permission
disclosure, breakage and fail-open behaviour, accessibility review, and a clear
distinction from navigation blocking.

An exact URL-surface rule evaluated *before* navigation is permitted here
precisely because it neither reads nor rewrites the loaded page.

## Consequences

- This is an accepted later-stage model. It creates no delivery-queue item, no
  DPPS field, no Runtime API, and **no expansion of the current MV3 extension's
  permissions** — the extension gains no history, broad host, or page access
  for this feature.
- Browser Core gains a normative gate stage after RoutePlan resolution,
  recorded in
  [product/09](../product/09-browser-contexts-and-routing.md) and
  [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md). This is
  the third stage to be added below RoutePlan, after ADR-0026's bang resolver
  (which runs *before* RoutePlan) — the ordering is now explicitly:
  resolve URL → RoutePlan → attention gate → navigate.
- RFC-0012's five phases plus the separate later quiet-page-surfaces track
  become the feature charter's gate sequence. Phase 0 — foreground-time
  semantics and the user research behind them — is the precondition for any
  implementation.
- Protected Profile storage, unlock, redaction, Private, and deletion rules
  extend to attention rules and aggregates under RFC-0004's boundary.
- The falsifiers stand and are deliberately harsh. Park or redesign if people
  read the feature as Dunton judging them; if a useful pause requires raw
  navigation history; if Profile-wide scope cannot be communicated inside named
  spaces; if timers are materially inaccurate across normal browser and media
  behaviour; if most people override the pause without reflection; if
  destination breakage makes URL-surface rules unsafe to maintain; if
  accessibility cannot be preserved on the hold page; or if meaningful value
  requires ambient page inspection.
- Open for the feature charter: the media/PiP counting rules, the hold-page
  visual and copy contract, the Quiet Mode preset set, and whether the browser
  settings surface needs its own sitemap page.

## What this does not change

- [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md): RoutePlan
  remains the sole router. The gate consumes a final RoutePlan and can only
  allow, hold, or bound it.
- [ADR-0016](ADR-0016-site-lenses.md): no ambient page inspection,
  modification, or persistent feed removal is granted here.
- [ADR-0025](ADR-0025-profile-bookmarks-and-library.md): Profile-local browser
  data — now including attention rules and aggregates — stays outside Project
  and Steward context.
- [ADR-0026](ADR-0026-browser-local-direct-search-bangs.md) and
  [ADR-0028](ADR-0028-platform-navigation-adapters.md): bang and adapter
  resolution still precede RoutePlan; the attention gate follows it. Neither
  stage can see or influence the other.
- [ADR-0004](ADR-0004-profile-project-view-run.md): four core objects. Quiet
  Mode is transient host state, not a fifth.
- DPPS v0.1, the delivery queue, and the Dunton for Chrome MVP permission
  posture.

## Explicitly out of scope

Parental control, adult-content filtering, enterprise enforcement, diagnosis or
treatment claims, default classification of entertainment or social media as
harmful, remote real-time URL classification, cloud sync in the first release,
raw browsing-history analytics, model-generated productivity scores, Project-,
space-, or Persona-specific isolation, automatic "work" exceptions, closing or
modifying tabs without a visible contract, ambient DOM injection, persistent
feed removal, and notification, OS-application, or cross-device blocking.
