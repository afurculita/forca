---
surface: browser
status: exploratory
provenance: Claude Code conversation
created: 2026-08-20
---

# Personas and multi-account identity — Claude brainstorm

> **Created with Claude (Anthropic) on 20 August 2026.**
>
> This is a preserved product-ideation note, not an accepted Dunton decision.
> It records the review-and-brainstorm conversation that turned the first
> draft of RFC-0009 ("Profile-local Account Containers") into its revised
> form, [RFC-0009: Profile-local Personas](../rfcs/RFC-0009-profile-local-personas.md).
> The RFC is canonical for every decision; this note preserves the reasoning,
> the rejected branches, and the debates that the RFC deliberately omits.

## Origin

The founder asked for a review of the RFC-0009 draft with three explicit
asks: improvements to the concept, new names, and UX improvements. The
review verdict was to accept the direction — the ownership rule, the honest
capability matrix, the falsifiers, and the Chromium caution were sound — and
to change the name, merge duplicated concepts, and design the wrong-account
defenses around the moment of commitment.

## Naming exploration

### Why "Account Container" lost

- **Internal collision.** The Dunton glossary already uses "container"
  twice: a Browser Context is a "concrete, host-local browsing container,"
  and DPPS prose has "Profile storage container." A third capitalized
  meaning invites drift. This internal collision was judged a stronger
  argument than the Docker association.
- **Mechanism vs job.** "Container" names the isolated store; the job is
  being a different signed-in account. Users think "I want to be Admin over
  here," not "I want a separate cookie store."
- **Boundary inflation.** A "Container" sounds like a peer isolation
  boundary and invites Profile-grade expectations the capability matrix
  explicitly disclaims. A subordinate session selector deserves a
  lightweight name.

### Candidates considered

| Candidate | Verdict | Reason |
| --- | --- | --- |
| **Persona** | **Chosen** | Job-shaped; no glossary collision; fits the "as" grammar; Firefox users map it instantly. Faint anonymity connotation, countered by capability-matrix copy |
| Account | Rejected | Implies Dunton verifies the account (it does not); collides with future cloud accounts and with "account" usage in Connections |
| Container | Rejected | The collisions above; Firefox/Zen precedent was its only strength |
| Seat | Rejected | Native SaaS vocabulary for the demo/QA audience, but opaque to everyone else |
| Identity | Rejected | The glossary's word for the Profile boundary itself |
| Session | Rejected | Technically accurate but hopelessly overloaded |
| Hat, Mask, Guise, Sleeve | Rejected | Too cute or too obscure |

### Companion decisions

- **Cast** for a saved, ordered group of Personas — merging the draft's
  "Container set" and "role matrix," which were one object with and without
  a bound URL. Persona + Cast is a coherent pair; the theater metaphor
  deliberately stops there (no "stage," no "script").
- **The "as" grammar**: one preposition across every action — New tab as…,
  Open link as…, Duplicate as…, Reopen as…, Compare as…. "As" is identity
  language; the draft's own best action name (Compare as…) already used it.
- **The null state** became "Default session," presented as
  `Default — {Profile name}` in pickers. Alternatives "No Container" (a
  negative label for the 99% path), "Base," "Main," and "Profile session"
  (introduces "session" as user vocabulary) lost. The contract keeps
  `personaId: null`.

### The awkwardness-as-teacher argument

The Zen default set (Personal, Work, Banking, Shopping) was used as a
naming stress test. "Banking Container" sounds fine — which is the trap,
because it invites the activity-based mental model. "Banking Persona"
sounds slightly off, and that friction does useful work: it nudges people
to name these things after *who they are on the site* rather than *what
activity they are doing*. A name that makes wrong usage feel awkward and
right usage feel natural teaches the model for free.

## The Zen defaults question

Asked directly: how would Personas work for Zen's default containers? The
answer became the RFC's "Default set and migration posture" section: they
mostly *would not* become Personas, because they are activity containers,
and Dunton routes those jobs to other primitives — Personal and Work to
Profiles, Banking to the Default session plus the sensitive-origin
confirmation, Shopping usually to nothing. Consequences adopted: ship zero
pre-created Personas, offer only job-shaped creation templates
(Admin/Editor/Viewer, Client A/B), and add a one-paragraph explainer for
Firefox/Zen switchers. Default sets are the strongest mental-model teacher
a feature has; Firefox's set taught a decade of users the activity model
that Gate 4 now has to screen out.

## The tracking-limitation debate

The founder pushed back on the RFC refusing the "limit cross-site
tracking" promise: *why not try harder and make that a possibility? why
limit it from the start?* The resolution rested on three arguments:

1. **The claim and the feature need different engineering.** Session
   isolation is what the RFC builds; an honest tracking claim additionally
   requires fingerprinting resistance (a decade-scale arms race — Brave,
   Tor) and network-identity separation (per-Persona proxies). Cookie
   isolation without those is approximately no protection against a
   motivated tracker, so there is no cheap middle claim that is not
   misleading.
2. **The platform absorbed the honest bulk of it.** Chromium storage
   partitioning and CHIPS, Firefox Total Cookie Protection, and Safari ITP
   already deliver most of what activity containers promised in 2016 —
   inherited for free. The durable gap no platform roadmap addresses is
   multiple simultaneous first-party sessions on one origin. That is where
   the engineering goes.
3. **A partial privacy promise is a harm vector, and the full one is a
   market Dunton refuses.** Users who rely on a tracking claim and get
   linked by fingerprint or IP are harmed in ways a wrong-account mishap is
   not. And per-identity IP plus fingerprint spoofing is the anti-detect
   browser category (Multilogin, GoLogin), whose paying demand is
   substantially service-policy evasion — excluded by the non-goals.

The synthesis — the founder's instinct was right that a flat refusal was
wrong — became the RFC's "Tracking posture and claim staging" section:
claims are staged behind published proof (v1 "separate website sessions";
after Gate 2's conformance matrix, "reduces some tracking that relies on
shared site data"; per-Persona proxy research only in Phase 4+ under an
abuse-model review), with a posture falsifier if platform partitioning
regresses.

A strategy heuristic surfaced here worth keeping: when the platform is
actively absorbing a benefit, building it yourself is renting
differentiation that depreciates with every Chromium release; when the
platform is structurally unable to absorb a benefit, building it is buying
differentiation that appreciates. RFC-0009 picks the second kind.

## UX ideas adopted into the RFC

- **Focus follows identity**: the focused pane's border weight increases
  and the address bar shows that pane's Persona chip; unfocused badges dim.
  Identity readable in peripheral vision at the point of typing.
- **Inline creation**: every "as" picker ends with New Persona… —
  one-step create-and-open, no settings detour. Firefox's biggest container
  friction is creation living away from the moment of need.
- **Badge-hover source explanation** ("why this Persona?") pulled forward
  from Phase 3 to Phase 1 — the wrong-account risk exists from day one.
- **Sign out everywhere (this Persona)** as the outcome-language name for
  clearing one Persona's store.
- **Curated sensitive-origin starter list** (banking, government, payment
  processors; static, local, origin-matching only) so the wrong-account
  confirmation protects people who never configure anything.
- **Add a role… / Swap panes** on running comparisons — pure
  View-composition verbs, cheap to specify now, awkward to retrofit.
- **Reopen as next Persona** cycling shortcut for demo flows.
- **`!as` bang** composing with RFC-0006: session selection as spelling
  for the same resolver, never a routing bypass.
- **Notification attribution**: Persona chip or `[Admin]` title prefix;
  activation opens in the originating Persona.
- **Hidden affects menus only, never resolution** — a presentation
  preference must never become a silent routing override.
- **Promote to Profile** as a metadata-only bridge, recorded now so it is
  never requested later as a session migration.
- **One-time mental-model nudge** when one origin is open in two
  same-Profile spaces ("Spaces share logins…"), using URL-level metadata
  only.

## Parked or rejected along the way

- `@persona` omnibox prefix as an alternative to the `!as` bang — parked;
  one grammar is enough to research first.
- Per-Persona content-area theming beyond badges (colored pane washes) —
  parked; badges plus focus-follows identity first, evidence later.
- Inferring origin sensitivity from page content (payment forms, admin
  routes) — rejected; crosses the no-content-inspection boundary that the
  RFC holds everywhere else.
- Synchronized cross-pane clicking/writing — rejected outright; only safe
  GET navigation/scroll sync may ever be researched, opt-in and visible.
- "Base" / "Main" / "Profile session" as the null-state label — lost to
  `Default — {Profile name}`.
- Extending the theater metaphor past Persona + Cast — rejected as forced.

## Outcome

All of the above was applied to
[RFC-0009: Profile-local Personas](../rfcs/RFC-0009-profile-local-personas.md)
on 2026-08-20 (file renamed from
`RFC-0009-profile-local-account-containers.md`; cross-references updated in
RFC-0007, RFC-0008, both feature READMEs, and the RFC index), and RFC-0006
was amended the same day to reserve the `!as` session-selection modifier.
The RFC remains proposed and review-gated; nothing here is an
implementation commitment.
