---
title: Attention Controls and Quiet Browsing
type: rfc
surface: browser
status: accepted-as-adr-0030
date: 2026-08-20
review: closed
series: RFC-0012
---

# RFC-0012: Attention Controls and Quiet Browsing

## Disposition

**Accepted as
[ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md).**
This RFC is retained as review history. Acceptance does not place the feature
in the delivery queue or change the current Chrome extension's permissions,
Profile schema, DPPS, RoutePlan, Site Lens authority, or Project model.

Acceptance requires an ADR and amendments to the owning Browser Context,
routing, privacy, protected-Profile, settings, and sitemap contracts. Durable
usage budgets additionally require a reviewed measurement and retention
contract.

The product exploration is preserved in
[Attention controls and quiet browsing](../brainstorming/18-attention-controls-and-quiet-browsing.md).
The market and intervention evidence is preserved in
[Browser attention controls and digital wellbeing](../research/2026-08-20-browser-attention-controls-and-digital-wellbeing.md).

## Executive proposal

Add a Profile-local **Attention Gate** to the future first-party Dunton
Browser. After Browser Core resolves the destination context and before native
navigation, the gate evaluates deterministic rules explicitly created by the
person.

The gate can:

- allow the unchanged destination;
- pause on a local hold page;
- permit a bounded exception;
- enforce a schedule or active Quiet Mode; or
- stop a foreground visit when its visible allowance ends.

The first useful shape is deliberately narrow:

- explicit origins and user-created groups;
- schedules;
- pause-before-opening;
- a foreground visit timer;
- a visible, time-bounded Quiet Mode;
- **Go back**, **Continue for 5 minutes**, and **Allow today** actions;
- no cloud sync, remote classification, content inspection, or health claims;
- no persistent page modification; and
- no expansion of the current MV3 extension permission posture.

## Why this belongs in Dunton

Third-party blocking extensions validate demand but often require standing
access to navigation, page content, or usage history. Browser Core can provide
a better boundary: evaluate a rule locally at the navigation authority, retain
only the aggregate explicitly needed by the chosen feature, and keep identity,
routing, Project state, and page content out of the decision.

The browser also has the correct moment for an intentional pause: after it
knows the actual destination and context, but before the page begins competing
for attention.

This is not a claim that entertainment or social browsing is harmful. The
person names the destination and desired boundary. Dunton helps execute that
choice.

## Governing constraints

1. **One platform, two hosts.** Attention Controls are future Dunton Browser
   work. The current extension does not gain history, broad host, or page
   access for this proposal.
2. **Profiles isolate; spaces organize.** Durable rules and aggregates are
   Profile-local. Every named space backed by that Profile shares them in v1.
3. **Route before attention evaluation.** Browser Core resolves one RoutePlan
   before applying the destination Profile's Attention Gate.
4. **The gate never routes.** It cannot choose a Profile, space, Persona,
   Project, Guest diversion, or alternative destination.
5. **Safety remains prior.** Engine security and Stage 0 navigation-hazard
   checks cannot be suppressed or bypassed by an attention exception.
6. **No ambient page authority.** The first version does not inspect, hide, or
   rewrite loaded page content.
7. **Projects do not own browsing policy.** Project membership neither creates
   an exception nor isolates a rule.
8. **Sensitive aggregates are optional.** A daily allowance is not merely a
   setting; it requires local history-like measurement and a separate opt-in.

## Definitions

### Attention Control

An **Attention Control** is a browser-local, Profile-local rule explicitly
created or enabled by the person. It contains:

- a visible target such as an exact origin, stable URL surface, or
  person-created group;
- a deterministic condition such as a schedule or Quiet Mode;
- an intervention such as pause, timed allow, or block;
- explicit exception behavior; and
- creation/update metadata needed to explain and manage the rule.

It is not a DPPS fact, Project record, Resource, Binding, Connection,
Automation, agent instruction, or cloud policy.

### Attention Gate

The **Attention Gate** is a Browser Core decision point for an already-resolved
navigation. It receives the normalized destination and resolved target context
and may return:

- `allow`;
- `hold(ruleId, reason, allowedActions)`; or
- `allowBounded(ruleId, expiresAt)`.

These are illustrative decision semantics, not a committed wire schema.

### Quiet Mode

**Quiet Mode** is a visible, time-bounded, Profile-local browser session that
activates a selected set of Attention Controls until a declared end time.

It is transient host state, not a fifth core object, Project state, View, Run,
Automation, or security boundary. It must survive ordinary tab/window changes
within its declared duration, show its active scope, and have an explicit end
action.

### Usage aggregate

A **usage aggregate** is the minimum Profile-local record required for a
person-enabled allowance: target group, local time bucket, foreground duration,
and optionally a defined visit count. It excludes raw URLs, paths, queries,
titles, referrers, page content, screenshots, and identity.

## Navigation ordering

The normative ordering proposed for Browser Core is:

~~~text
explicit navigation request
  → Stage 0 navigation-hazard checks
  → existing rules and advisory routing resolve one RoutePlan
  → resolve destination context and backing Profile
  → evaluate that Profile's Attention Gate
  → native navigation to the unchanged URL, or local hold page
~~~

### Required behavior

1. The gate evaluates only after the RoutePlan is final.
2. A hold page opens in the already-selected context. It does not reroute the
   page to General, Guest, another Profile, or another Persona.
3. Guest has no Profile and skips Profile Attention Controls.
4. Private may evaluate static rules from its backing Profile but writes no
   durable usage aggregates or recents.
5. A Private window from a Protected Profile requires the ordinary unlock and
   quiesces on re-lock.
6. A Protected Profile's rule names, targets, exceptions, and aggregates are
   redacted while locked.
7. **Continue once** or another exception revalidates current Stage 0 hazards
   and the RoutePlan before navigating. It never caches a safety bypass.
8. If policy evaluation fails, the v1 posture is fail open for ordinary
   Attention Controls and visibly report that the control was unavailable.
   This is not a security or parental-control facility.

Stage 1 guest-first advisory diversion remains part of RoutePlan resolution.
If it selects Guest, no Profile-local attention rule applies. Attention
Controls cannot be used to force a destination out of Guest or suppress the
preview escape contract.

## Rule model

### Supported target selectors

V1 candidates:

- exact HTTPS origin;
- exact hostname with a visible include-subdomains choice;
- stable, locally evaluated URL surface pattern with scheme and host fixed;
- person-created group of those targets.

No selector may read page content, query a remote classification service, or
derive membership from Project data, Persona, account state, history, or a
model judgment.

A later curated category catalogue requires a separate amendment covering
list provenance, signing, updates, false positives, visibility, overrides, and
offline evaluation. User-created groups ship first.

### Supported conditions

- selected days and local time ranges;
- active Quiet Mode preset;
- per-visit foreground duration;
- optional daily foreground allowance after the aggregate contract exists;
- optional visit count after “visit” is defined and tested.

### Supported interventions

The intended escalation ladder is:

1. informational remaining-time indicator;
2. pause with a real **Go back** choice;
3. bounded continuation;
4. end-of-visit hold;
5. scheduled block;
6. strict Quiet Mode with only the exceptions declared at session start.

Strict is an interaction promise, not an anti-tamper or parental-control
guarantee. The product must explain that another browser, Profile, device, or
uninstall path can bypass it.

## AI assistance contract

AI is an optional proposal and interpretation layer. It has no authority in
ordinary navigation, rule matching, timing, exception validation, or
enforcement.

### Permitted assistance

Through a visible knowledge-aware command surface, a bounded model invocation
may:

- convert a person-stated intention into an editable rule draft;
- explain the scope and trade-offs of pause, timer, allowance, schedule, and
  Quiet Mode;
- propose a user-defined group from an origin list supplied for that purpose;
- draft a bounded exception from an explicit request made before navigation;
- interpret a minimal usage aggregate the person explicitly selects and
  previews; and
- propose a reversible experiment or rule revision.

The output is always a proposal. Before storage, Browser Core validates and the
person approves the exact target, condition, intervention, exception, Profile
scope, and duration.

### Invocation and data boundary

An AI operation requires:

- an explicit person action;
- a visible Thread/Run or equivalent reviewed command surface;
- named inputs and a preview of any usage aggregate;
- applicable model-egress review;
- a bounded Run Grant where required;
- editable output; and
- a separate confirmation before a rule or exception is stored.

No ambient Profile data, raw history, uncaptured tab, Project context, Persona,
account state, page content, query, title, referrer, Private activity, or
Protected Profile detail is implicit model context.

### Prohibited authority

A model cannot:

- execute on the navigation or hold-page critical path;
- decide whether a rule matches, an allowance remains, or an exception is
  valid;
- create, change, suspend, or delete a rule without field-level confirmation;
- select or change RoutePlan, Profile, space, Persona, Project, or identity;
- classify an ambient destination as productive, distracting, addictive, or
  healthy;
- infer emotion, mental-health state, or user intent from browsing behavior;
- cloud-classify every visited URL;
- turn Project membership into an exception;
- weaken Stage 0 safety or Protected Profile behavior; or
- produce a score used for enforcement, ranking, marketing, or health claims.

The execution boundary is:

~~~text
person states intention or selects an aggregate
  → bounded AI invocation proposes an editable change
  → person approves exact fields
  → Browser Core validates and stores deterministic state
  → Attention Gate evaluates without a model
~~~

Model failure, refusal, latency, unavailability, or prompt injection cannot
prevent an approved rule from running and cannot relax it. No AI-generated
interpretation is stored as Project Knowledge or a durable Profile fact unless
the person separately performs the owning explicit action.

## Hold-page contract

The local hold page must show:

- destination origin and, when safe, the relevant URL surface;
- the matching rule or group name;
- the current condition, remaining allowance, or scheduled end;
- the exact consequence and duration of each available action;
- a primary **Go back** action;
- only the bounded exceptions permitted by the rule; and
- a route to inspect or edit the rule after authentication/unlock when needed.

The page must not:

- shame, diagnose, celebrate streaks, or estimate addiction;
- display the page title, query, referrer, or Project as justification;
- recommend content from another platform;
- silently consume an exception;
- use a countdown to pressure continued browsing; or
- imply that the destination is malicious.

The hold page performs no model invocation. Any explanatory text is derived
deterministically from the matching rule and approved exception contract.

## Foreground-time semantics

Implementation must not begin until one semantic contract covers at least:

- the tab is visible and its browser window is focused;
- concurrent tabs for the same target do not double-count wall-clock time;
- background tabs do not count;
- OS sleep and browser suspension do not count;
- crash recovery cannot add unbounded time;
- picture-in-picture and background audio have explicit, tested behavior;
- the hold page itself does not count; and
- clock/time-zone changes cannot create silent unlimited access or punitive
  over-counting.

The default research hypothesis is foreground wall-clock time per Profile and
target group, capped at one concurrent counter. Media exceptions remain open
until user research determines the expected behavior.

## Profile, space, Project, and Persona behavior

### Profile and named spaces

Rules are Profile-wide in v1. Settings must say that all named browsing spaces
backed by the Profile share the rule and allowance. A space-specific selector
would create false isolation and is out of scope.

### Project

A Project may offer an explicit action to start a Quiet Mode only if the
confirmation names:

- the backing Profile;
- that all its spaces are affected;
- the selected preset; and
- the end time.

The Project stores no permanent browser rule and receives no usage aggregate.
A captured Resource or Project-opened link does not automatically bypass a
rule. Any task exception is explicit, target-specific, and bounded.

### Persona

Personas do not receive separate Attention Controls in v1. A Persona selection
cannot bypass, relax, or duplicate the backing Profile's rule or budget.

## Site Lens boundary

Products such as Unhook and News Feed Eradicator validate demand for hiding
recommendations, feeds, Shorts, Reels, comments, trends, and autoplay. That
requires access to the loaded page and persistent adaptation to changing DOMs.

This RFC does not grant that authority. [ADR-0016](../decisions/ADR-0016-site-lenses.md)
defines Site Lenses as explicit, source-anchored, host-local presentation
adapters. Persistent ambient surface removal would require a separate RFC or
ADR amendment with:

- first-party adapter ownership and maintenance;
- exact supported surfaces;
- activation and persistence semantics;
- permissions and page-access disclosure;
- breakage/fail-open behavior;
- accessibility review; and
- a clear distinction from navigation blocking.

An exact URL-surface rule evaluated before navigation may be explored under
this RFC because it neither reads nor rewrites the loaded page.

## Privacy, storage, and protection

### Static rules

Static rules are browser-local Profile settings. They may sync only after a
separate threat, conflict, deletion, and Protected Profile review. V1 is local
only.

### Usage aggregates

Durable allowances require a separate explicit opt-in and must provide:

- the exact fields collected;
- a short default retention window;
- local-only computation and storage;
- deletion, reset, and export;
- no telemetry containing targets or rule names;
- no conversion into Project Knowledge, model context, suggestions, recents,
  or marketing segmentation; and
- encryption, lock, redaction, and deletion behavior appropriate to the
  backing Profile.

An implementation may ship schedules and pause rules before durable aggregates
exist. It must not approximate an allowance by retaining raw navigation logs.

## Non-goals

- parental control, adult-content filtering, or enterprise enforcement;
- diagnosis, treatment, or a mental-health outcome claim;
- default classification of entertainment or social media as harmful;
- remote real-time URL classification;
- cloud sync in the first release;
- raw browsing-history analytics;
- model-generated productivity scores;
- AI-based ambient classification, persuasion, or enforcement;
- Project-, space-, or Persona-specific browser-data isolation;
- automatic exceptions for “work” or Project links;
- closing or modifying tabs without a visible contract;
- ambient DOM injection or persistent feed removal;
- notification, operating-system application, or cross-device blocking; and
- current Chrome extension permission expansion.

## Delivery sequence

### Phase 0 — semantics and research

- Test pause, schedule, bounded continuation, and no-intervention variants.
- Define foreground time, visit count, exception, time-zone, and crash
  semantics.
- Validate Profile-wide scope comprehension across named spaces.
- Complete privacy, accessibility, protected-Profile, and bypass threat models.
- Test whether AI rule drafting improves comprehension without increasing
  accidental scope, and whether people understand the exact inputs to an
  aggregate reflection.

### Phase 1 — stateless gate

- Explicit origin/group rules.
- Schedule evaluation.
- Local hold page with **Go back**, **Continue once**, and rule inspection.
- No durable usage aggregates.

### Phase 2 — Quiet Mode and visit timer

- Visible Profile-local session with fixed end.
- Foreground timer using the approved ephemeral semantics.
- Bounded continuation actions.

### Phase 3 — optional allowances

- Separate consent for local durable aggregates.
- Daily allowance and minimal usage review.
- Reset, export, retention, lock, and deletion controls.

### Phase 4 — URL surfaces

- Fixture-verified stable URL patterns for a small number of destinations.
- Visible fallback when a platform route changes.
- No DOM access.

### Separate later track — quiet page surfaces

- Site Lens research for recommendations, feeds, Shorts/Reels, comments,
  trends, and autoplay.
- No delivery without the required ADR amendment.

## Success measures

Primary measures should describe whether Dunton executes the person's stated
choice:

- intentional exit rate from a hold page;
- bounded continuation completion versus repeated extension;
- schedule and Quiet Mode completion;
- rule retention, editing, disabling, and deletion;
- false-match and “needed this for a task” reports;
- timer correctness incidents; and
- user-reported sense of control.

Guardrails:

- navigation latency;
- loss of useful work or media state;
- lock/redaction failures;
- aggregate deletion/export failures;
- accessibility failures;
- habituated immediate overrides;
- abandonment caused by unclear Profile-wide scope; and
- support requests suggesting users mistook the feature for parental control
  or security enforcement.

Reduced time is not automatically success, and increased time is not
automatically failure. No wellbeing or health conclusion may be derived from
these product metrics.

## Acceptance criteria

This RFC may advance only when review confirms that:

1. Attention evaluation follows, and cannot mutate, RoutePlan resolution.
2. Stage 0 safety and Guest-preview contracts remain intact.
3. Profile, Private, Guest, Protected Profile, and named-space behavior is
   specified and tested.
4. The hold page has accessible, non-coercive, recoverable interaction.
5. Rules work without page content, remote classification, or raw history.
6. Foreground-time semantics cover concurrency, media, sleep, crashes, and
   clock changes.
7. Durable aggregates are independently consented, minimal, local, deletable,
   exportable, and protected.
8. Project and Persona affordances cannot create a silent policy bypass.
9. The current extension permission posture remains unchanged.
10. DOM-level quieting remains outside this authority boundary.
11. AI remains explicitly invoked, input-bounded, reviewable, and outside the
    navigation, timing, hold-page, and enforcement paths.

## Falsifiers

Park or redesign the proposal if:

- users understand it as Dunton judging or diagnosing them;
- a useful pause requires retaining raw navigation history;
- Profile-wide scope cannot be communicated reliably in named spaces;
- timers are materially inaccurate across normal browser/media behavior;
- most users habitually override the pause without reflection;
- destination breakage makes URL-surface rules unsafe to maintain;
- accessibility cannot be preserved on the local hold page; or
- meaningful value requires ambient page inspection before Site Lens review.
- useful AI assistance requires raw history, invisible context, or authority to
  change rules without field-level confirmation.

## Required contract work if accepted

- an ADR for Profile-local Attention Controls and the Browser Core gate;
- amendments to
  [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md);
- Protected Profile storage, unlock, redaction, Private, and deletion rules;
- Browser settings and local hold-page sitemap contracts;
- a foreground-time and visit semantic contract;
- a separate usage-aggregate privacy/retention contract before allowances;
- observability that contains no destination or rule identifiers; and
- an explicit Site Lens amendment before any persistent page-surface quieting.
- an AI input, egress, review, and rule-confirmation contract before any model
  assistance ships.
