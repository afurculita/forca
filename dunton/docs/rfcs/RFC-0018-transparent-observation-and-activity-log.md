---
title: Transparent Observation and the Activity Log
type: rfc
surface: platform
status: proposed
date: 2026-09-11
review: open
series: RFC-0018
---

# RFC-0018: Transparent Observation and the Activity Log

## Status

**Proposed. Open for review.** This RFC changes no product truth on its own.

It carries a founder decision made on 2026-09-11 and recorded as an amendment
to [F-02](../soul/02-strategic-forks.md#f-02--how-projects-form-explicit-inferred-or-deferred):
Dunton may observe browsing and infer from it, when the person has turned that
on and can see everything it did. Until this RFC is dispositioned, the
contracts listed under
[Required contract work](#required-contract-work-if-accepted) still forbid
it, and they remain normative.

## Executive proposal

Today Dunton refuses to learn anything from browsing. The Steward never
receives URLs, titles, history, or page content
([DUNTON.md](../DUNTON.md) § Resident agent model). External links never land
in an inferred Project
([product/09](../product/09-browser-contexts-and-routing.md) § The
deliberately less-magical first week). Quiet Mode selectors may not read page
content ([ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)).
The extension MVP forbids project inference
([product/08](../product/08-dunton-for-chrome-mvp.md)).

That rule protects people by keeping Dunton blind. This RFC proposes
protecting them by keeping Dunton **visible** instead:

> Dunton may watch, but never in secret, and watching never grants the power
> to act.

Concretely:

1. **Two AI Feature Switches** — Activity detection and Browsing journal, on
   the per-feature switch model of
   [ADR-0034](../decisions/ADR-0034-browser-shape.md). Activity detection
   starts on in a new Profile when AI is enabled for it; the journal starts
   off until chosen.
2. **Named Detectors** — Shopping, Social feed, Video, Account or checkout,
   Work document. Each says what it reads, where it runs, and what it may do.
   Each can be turned off.
3. **Suggest by default, act only by rule** — a detection shows a badge or
   suggests a move ("Shopping detected — open in Personal · Shopping?"). One
   click turns the suggestion into an ordinary saved routing rule.
4. **The Activity Log** — every background read and every resulting
   suggestion or action writes a plain-file entry the person can browse,
   filter, search, export, and delete. Every suggestion links to the entry
   that explains it.
5. **Journal-backed Steward proposals** — with the journal on, the Steward may
   propose Projects and filing from browsing, not only from captures. Every
   proposal cites log entries. It may also offer "Teach a Skill?" for a repeated pattern
   (ADR-0036 item 13): an offer only; no Skill steps are taken from the journal.

The privacy contract becomes: *everything Dunton does in the background is
logged, readable, and reversible; nothing leaves the device unless the person
turned that on; and observation informs, it never authorizes.*

## Why change

- The blind rule blocks the features people most want. "You're shopping in
  the Work Profile." "This is the fourth day on standing desks — make a
  Project?" "Social feed detected — start Quiet Mode?" None of these can exist
  if Dunton may not look.
- F-02 called inference "surveillance-shaped." Surveillance is watching the
  person cannot see or stop. A log the person owns, in plain files inside
  their own Profile, is closer to a diary.
- The market has moved. Aside ships an append-only episodic memory of
  observed activity, with view, edit, and delete
  ([Aside analysis](../research/2026-09-11-aside-analysis-and-dunton-implications.md)).
  Dunton's edge is not to observe less. It is to observe more legibly: open
  files, per-Profile walls, and a receipt for every act.
- F-02's other objection — "a misfile is a security event, because grants are
  per-Project" — is answered by Decision 3 and the authority constraint below,
  not by blindness.

## Governing constraints

These stay. They are what make observation safe to allow.

- **Page text is data, never instruction**
  ([DUNTON.md](../DUNTON.md) § Resident agent model). A Detector returns a
  label from a closed list, a confidence, and a pointer to its evidence. Its
  output cannot carry a command, so a hostile page can at worst mislabel
  itself; it cannot talk its way into an action.
- **Observation grants no authority.** Nothing observed can create a Run
  Grant, start a Worker with write or egress capability, post, send, buy, or
  sign in. Run Grants are unchanged
  ([ADR-0018](../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)).
- **AI Feature Switches**
  ([ADR-0034](../decisions/ADR-0034-browser-shape.md)). Observation is
  governed by that ADR's switches, not by a level ladder of its own: off means
  gone, the Runtime fails closed, only Dunton's settings UI turns a switch on,
  a Project can only turn one off, and an update never turns one on.
- **Profiles isolate.** Each Profile has its own switch values, Detectors,
  and Activity Log. One Profile's journal never feeds another
  Profile's Steward or Runs. A Detector may still *suggest* moving the current
  page to another Profile, because that needs only the current page's label.
- **Protected and ephemeral browsing stays unseen.** Protected Profiles and
  hidden spaces
  ([RFC-0004](RFC-0004-protected-profiles-and-hidden-browsing-spaces.md)),
  Private and Guest windows
  ([RFC-0007](RFC-0007-project-scoped-ephemeral-browsing.md)), and guest link
  previews ([RFC-0008](RFC-0008-guest-first-safe-link-preview.md)) are never
  observed and never logged. Logging them would undo their purpose.
- **Four core objects**
  ([ADR-0004](../decisions/ADR-0004-profile-project-view-run.md)). The
  Activity Log is Profile-local browser data, like history and bookmarks
  ([ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md)). It is
  not a fifth object, not DPPS state, and not portable Project state unless a
  person captures from it.
- **Rules before guesses** (product principle 4). Deterministic Detectors come
  first. A model-backed Detector is a later phase and says so in every log
  entry it writes.

## Definitions

- **Activity detection** — the AI Feature Switch that lets Detectors read the
  current page and show badges and suggestions.
- **Browsing journal switch** — the AI Feature Switch that keeps detection
  entries as a Browsing Journal for Steward proposals.
- **Detector** — a named, first-party, Profile-local component that reads a
  declared input from the current page and returns an Activity Label.
- **Activity Label** — a value from a closed, versioned list (`shopping`,
  `social-feed`, `video`, `news`, `account-or-checkout`, `work-document`,
  `search`, …) plus a confidence and an evidence pointer.
- **Detection Response** — what follows a label: `badge`, `suggest`, or
  `auto` (applies a saved rule, with undo).
- **Activity Log** — the Profile-local, append-only record of every background
  read, detection, suggestion, action, model call, and access to the log
  itself.
- **Browsing Journal** — the subset of Activity Log entries kept, while the
  Browsing journal switch is on, for Steward proposals.

## Decision 1 — Observation uses two AI Feature Switches

The founder chose per-feature switches over Off / Local / Cloud levels on
2026-09-11 ([ADR-0034](../decisions/ADR-0034-browser-shape.md)). Observation
follows that choice and adds two switches to the list kept by the
[Browser Shape charter](../features/browser-shape/README.md):

| Switch | What it allows | ADR-0034 family |
| --- | --- | --- |
| **Activity detection** | Detectors read the current page on the device and show badges and suggestions. Only Log entries are kept. | Answers; does not act |
| **Browsing journal** | Detection entries are kept as a Browsing Journal the Steward may propose from (Decision 5). It works only while the Steward switch is also on. | Acts on its own |

- Both are AI Feature Switches even while every Detector is rule-based,
  because observation is treated as part of Dunton's AI. ADR-0034 therefore
  applies in full. When Activity detection is off there is no badge, no
  prompt, and no Log entry from a Detector.
- **Starting values (founder disposition, Q1).** A new Profile starts with
  Activity detection **on** when AI is enabled for it — the Profile's
  Answers choice accepted, or a new Profile created with its AI switches on.
  Otherwise it starts off. Browsing journal starts off everywhere until
  chosen, like the other features that act on their own.
- **Profiles that already exist** when this ships get both switches off,
  because an update never turns AI on (ADR-0034 item 10). Settings offers
  them once, without blocking.
- While Activity detection is on, a small indicator sits next to the
  Window's Profile label. Every shape keeps it at rest, as it keeps the other
  identity and safety indicators (ADR-0034 item 15).
- Turning a switch off stops observation before the next page and offers to
  delete what that switch kept.
- A model-backed Detector that uses a cloud provider follows the existing
  Tier 1 egress consent
  ([ADR-0024](../decisions/ADR-0024-central-project-threads.md)). Each call is
  logged with what was sent. There is no separate cloud level.

## Decision 2 — Detectors are named, declared, and switchable

Each Detector publishes a card:

- **Reads:** URL and origin only / page metadata (title, schema.org type,
  Open Graph) / visible text. Most need only the first two.
- **Runs:** rules on the device / a local model on the device / a chosen
  provider under Tier 1 consent.
- **Returns:** its labels.
- **May:** badge / suggest / auto.

The first set is chosen because each one's evidence is mostly deterministic:

| Detector | Deterministic evidence | Typical response |
| --- | --- | --- |
| Shopping | curated retailer origins; schema.org `Product`/`Offer`; cart and checkout paths | suggest a shopping space or Persona |
| Social feed | curated feed origins and feed paths — not profiles, not single posts | offer Quiet Mode ([ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)) or a social space |
| Video | known video origins; `VideoObject` metadata | suggest a space |
| Account or checkout | payment and sign-in forms; account-settings paths | warn when the Window's Persona or Profile looks wrong for this origin |
| Work document | known document-app origins in a Profile the person marked personal | suggest the Work Profile |

Curated lists are versioned, shipped as updatable browser components, and
readable by the person. A person can edit a list per Profile, exclude sites,
or turn any Detector off. Model-backed Detectors wait for Phase 3.

## Decision 3 — Detection suggests; a person or a person's rule acts

- **badge** — a small label in the address bar ("Shopping"). Clicking it
  shows the Detector card and the log entry.
- **suggest** — a non-blocking prompt: "Shopping detected. Open in
  Personal · Shopping?" with **Move**, **Always for this site**,
  **Not here**, and **Why?**
- **auto** — only after the person saved a rule, from **Always…** or in
  settings. It applies with an undo prompt and a log entry.

**Interruption budget.** Detection does not act, but it interrupts, and an
interruption people did not ask for is the fastest way to get a feature
turned off. So the budget is fixed, not tuned per Detector:

- the badge is the default response and may appear on every matching page;
- a **suggest** prompt appears **once per origin per Profile**, then never
  again for that origin until the person clicks the badge or changes a rule;
- **Not here** and dismissing a prompt count the same: no further prompts for
  that origin;
- Quiet Mode
  ([ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md))
  suppresses prompts entirely; badges stay;
- a prompt never appears on a checkout, sign-in, or payment page. The
  Account or checkout Detector uses the badge only, because the wrong moment
  for a prompt is exactly the moment it fires.

The count of prompts shown, dismissed, and accepted per origin is itself in
the Log, so the budget can be checked.

Two limits:

1. A Detector's **auto** may move a page between spaces of the same Profile.
   Moving to another Profile or Persona needs a click each time, or an
   explicit origin-to-space rule, because the wrong identity can buy, post,
   or sign in (the wrong-account safety research in
   [RFC-0009](RFC-0009-profile-local-personas.md)).
2. RoutePlan order is unchanged. Detector suggestions are a named source for
   Tier 6 ("offer a named-space suggestion only"). An **Always** click writes
   an ordinary Tier 2 or Tier 3 rule that the person can inspect, edit, and
   delete in the existing rule surface.

**Not here** never teaches a Detector silently. It writes a Profile-local
exclusion that the person can see and remove.

## Decision 4 — The Activity Log is the privacy contract

Each of these writes an entry: a Detector read; a label; a suggestion shown;
a suggestion accepted, dismissed, or excluded; an **auto** action and its
undo; a journal write; a Steward read of the journal; a model call, with
provider, model, what was sent, and token count; a change to switches,
Detectors, lists, or retention; and a deletion.

Each entry names: time; Profile and space; the **full URL** (founder
disposition, Q4); Detector and version; the input kind read; where it ran;
the output; the response; and an undo link when one exists.

One narrow exception keeps the full URL safe to store. Known secret-bearing
query values — OAuth `code` and `access_token`, password-reset tokens, and
magic-link tokens — are replaced with `[masked]`, and the parameter name is
kept. The log is plain text that CLI and MCP clients can read, and secrets
stay in the OS credential broker, never shown to a model
([DUNTON.md](../DUNTON.md) § Security principles). The masked parameter list
is versioned and visible in the Log settings.

**Storage.** Plain files in the Profile's data folder: one NDJSON file per
day for tools, one Markdown summary per day for people. Indexes are caches
([DUNTON.md](../DUNTON.md) § Storage and portability). A person can open the
files in any editor.

**Navigate.** A Log surface in the browser. It opens on **what Dunton did**:
suggestions shown, actions applied and undone, rules written, Steward
proposals, and model calls. **What Dunton read** — one entry per page a
Detector looked at — is one filter away, never the first screen. A log that
opens on every page read is a second browser history, and nobody reads a
second browser history. The surface offers a timeline filtered by Detector,
label, site, space, response, and "left this device"; full-text search; and a
day view. Every badge, suggestion, and Steward proposal has a **Why?** link
that opens its entry.

**Consume.** A person can read the Log through Dunton's CLI and export it as
NDJSON or Markdown. An agent, skill, or MCP client reads it only through an
explicit, visible grant scoped to one Profile and a time window, on the same
terms as any other Profile-local data
([ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md)); the
Log is never ambient context for a Run. Every read names its reader and is
written to the same Log, so "who read my browsing" is a filter, not a
question.

**Retention (founder disposition, Q3).** The person sets how long the Log
is kept, per Profile: 7 days, 30 days, 90 days, 1 year, Forever, or a custom
number of days. The starting value is 90 days. The Browsing Journal is part
of the Log and follows the same timespan. Shortening the timespan deletes
older entries at once, after one confirmation that says how many will go.

**Deletion.** A person can delete an entry, a site, a day, or everything.
Deleting a journal entry withdraws any open Steward proposal that cited it;
an accepted proposal keeps its Project records and marks the citation as
deleted.

**The log comes first.** No Detector ships before the Log surface that shows
its entries.

## Decision 5 — The Steward may propose from the journal

While the Browsing journal and Steward switches are both on, the F-02 filing
pass may read the Browsing Journal for the spaces in scope:

- a Project's Steward reads journal entries from that Project's own spaces;
- the General-inbox filing pass reads entries from the Profile's General
  space.

It may propose: file these pages; start a Scratch ("four days, 14 pages on
standing desks"); route this origin to this space from now on. Every proposal
cites its entries and surfaces in the
[Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md).
Accepting a proposal files captured references; it never grants a Run
authority. The Steward still receives no cookies, sessions, credentials,
downloads, permissions, or extension data.

F-02's second objection — a misfile is a security event, because grants are
per-Project — is answered here by review discipline, not by blindness. Journal
proposals go through the bounded review session of
[RFC-0014](RFC-0014-attention-admission-and-deferral-intents.md) Decision 3:
one proposal at a time, never approved in bulk. A batch "accept all" on
filing proposals would be the click-through F-02 feared, and this RFC does
not offer one.

## Non-goals

- Observing Protected, hidden, Private, Guest, or preview browsing.
- Remote real-time URL classification services. Curated lists ship as
  components; lookups stay on the device.
- Letting observation start Runs, write outside Dunton, or change a Profile
  or Persona without a person.
- Cross-Profile journals, or a global "all my browsing" model context.
- Changing bangs or platform navigation adapters
  ([ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md),
  [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md)). They
  still infer nothing; Detectors are a separate layer.
- Syncing, sharing, or selling logs. Log sync is out of scope.

## Delivery sequence

- **Phase 0 — log before looking.** Activity Log format, storage, Log
  surface, CLI read. Its first producers are events Dunton already owns —
  RoutePlan rule applications and route choices — so the surface is proven on
  existing data.
- **Phase 1 — deterministic Activity detection.** Shopping, Social feed,
  Account or checkout; badge and suggest; **Always** writes RoutePlan rules.
- **Phase 2 — Browsing journal.** The journal and Steward proposals from it.
- **Phase 3 — local-model Detectors.** On the device only; labels still come
  from the closed list.
- **Phase 4 — provider-backed Detectors.** Chosen-provider calls per
  Detector under Tier 1 consent, each logged with what was sent.

Each phase ships behind its own gate. This RFC schedules none of them.

## Success measures

- Profiles with Activity detection on still have it on after 30 days (the
  target is set in Phase 1 research).
- **Why?** is opened often on early suggestions, then less as trust builds,
  with no rise in Detectors being turned off right after **Why?**.
- Suggestion acceptance, and the share of accepted suggestions promoted to
  **Always** rules.
- A log-completeness audit finds a matching entry for every background read
  in a test corpus.

## Falsifiers

- People turn observation off after reading their own log. Transparency then
  raises discomfort instead of trust, and F-02's original position should
  return.
- Deterministic Detectors are too wrong to be useful, which pushes every
  useful Detector into Phase 3 or 4.
- Log volume makes the Log surface unusable even when it opens on actions.
  People stop checking it, and "transparent" becomes nominal.
- Profiles with detection on turn it off within the first week, and the log
  shows they did so right after a prompt. The interruption budget is then too
  loose, and the default should move to badge-only.
- A red-team page causes an action, not only a label, through a Detector.

## Required contract work if accepted

| Owner | Change |
| --- | --- |
| [DUNTON.md](../DUNTON.md) § Resident agent model | The Steward may receive Browsing Journal entries for spaces in scope while the Browsing journal switch is on; cookies, sessions, credentials, and cross-Profile data stay excluded. |
| [ADR-0034](../decisions/ADR-0034-browser-shape.md) item 12 and the [Browser Shape charter](../features/browser-shape/README.md) switch list | Add Activity detection (on in "Projects and AI") and Browsing journal (acts family; off until chosen). |
| [ADR-0034](../decisions/ADR-0034-browser-shape.md) item 12 (feature families) | Name a third family beside *answers* and *acts*: features that **interrupt**. Their cost is attention, not authority or egress. Activity detection is the first; the interruption budget in Decision 3 is the rule such features share. |
| [DUNTON.md](../DUNTON.md) § Security principles | Add the transparent-observation principle and the log-first rule. |
| [soul/02 F-02](../soul/02-strategic-forks.md#f-02--how-projects-form-explicit-inferred-or-deferred) | Amended 2026-09-11 — done; points here. |
| [product/08](../product/08-dunton-for-chrome-mvp.md) (non-goals list) | "No project inference" becomes "no project inference unless the Activity detection or Browsing journal switch allows it"; extension scope is Q2. |
| [product/09](../product/09-browser-contexts-and-routing.md) § The deliberately less-magical first week | Detector output may produce a suggestion, never a route without a person or a saved rule. |
| [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) | Define Detector labels as a Tier 6 input; Tier 6 authority unchanged. |
| [sitemap/browser/20](../sitemap/browser/20-routeplan-resolution.md) Tier 6 row | Name Detectors as a Tier 6 source. |
| [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md) (selector rule) | A Quiet Mode selector may use a Detector label; remote classification stays excluded. |
| [RFC-0014](RFC-0014-attention-admission-and-deferral-intents.md) § Non-goals | Align its "inferring Project membership from browsing" exclusion with Decision 5 (that RFC is still open). |
| [GLOSSARY.md](../GLOSSARY.md) | Add Activity detection, Detector, Activity Label, Activity Log, Browsing Journal. |
| New feature charter under [`features/`](../features/README.md) | Carries the phase gates. |

## Review questions

| # | Question | Disposition |
| --- | --- | --- |
| Q1 | Default for a new Profile: off, or on? | **Founder, 2026-09-11:** Activity detection starts on when AI is enabled for the Profile (Decision 1). |
| Q2 | Does Dunton for Chrome get Activity detection, given its host-permission cost, or is observation Dunton Browser only? | Open. Recommendation: yes. Curated-origin Detectors need host permission only on their listed origins, which is a small and honest ask. |
| Q3 | Retention for log entries and for the journal. | **Founder, 2026-09-11:** a timespan the person configures per Profile; starting value 90 days (Decision 4). |
| Q4 | Log full URLs, or origin only? | **Founder, 2026-09-11:** full URLs, with known secret-bearing query values masked (Decision 4). |
| Q5 | May a Project's Steward read journal entries from its spaces in more than one Profile? | Open. Recommendation: no. Cross-Profile reads are the line that keeps Profiles meaning something. |
| Q6 | May Detector lists accept community submissions, given [ADR-0016](../decisions/ADR-0016-site-lenses.md)'s deferral of community ecosystems? | Open. Recommendation: not yet, for ADR-0016's reasons. |

## Related

- [F-02](../soul/02-strategic-forks.md#f-02--how-projects-form-explicit-inferred-or-deferred)
  (amended 2026-09-11); W-05 and W-06 in
  [soul/01](../soul/01-future-of-the-desktop-web.md)
- [Aside analysis](../research/2026-09-11-aside-analysis-and-dunton-implications.md)
- [RFC-0004](RFC-0004-protected-profiles-and-hidden-browsing-spaces.md),
  [RFC-0007](RFC-0007-project-scoped-ephemeral-browsing.md),
  [RFC-0008](RFC-0008-guest-first-safe-link-preview.md),
  [RFC-0009](RFC-0009-profile-local-personas.md)
- [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md),
  [ADR-0018](../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md),
  [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md),
  [ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md),
  [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md),
  [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
