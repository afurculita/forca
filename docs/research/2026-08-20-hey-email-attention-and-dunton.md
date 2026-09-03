---
title: HEY Email, Attention Design, and Dunton
type: strategic-research-note
app: dunton
status: design-input
completed: 2026-08-20
tags: [research, hey, attention, browser, agents, re-entry, consent]
---

# HEY Email, Attention Design, and Dunton

## Executive call

HEY is useful evidence for one narrow proposition: people do not need another
chronological stream of incoming things. They need control over **which things
may interrupt them, what relationship they have to each thing, and what should
happen next**.

The transferable loop is:

~~~text
permissioned source
  → intended-use lane
  → explicit action or return time
  → task-focused view
  → searchable, source-linked record
~~~

For Dunton, this strengthens existing direction rather than creating a new
product model. The closest Dunton-native ideas already exist:

- explicit capture and visible context boundaries;
- Project-local attention derived from named facts;
- a quiet-by-default Steward that proposes rather than decides;
- deterministic routing before probabilistic guesses;
- scoped context, Run Grants, review, provenance, and egress controls.

The result is not a proposal for an Imbox, Feed, or Paper Trail in Dunton.
It is a design lens for making re-entry, browser routing, Project Knowledge,
Threads, and reviewable Runs feel calmer and more intentional.

This note is research and product input. It does **not** amend
[DUNTON.md](../DUNTON.md), accepted ADRs, the DPPS, delivery order, or an
implementation contract. Existing attention *ownership* needs no new RFC: it is
already defined by the [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md)
and its review history in [RFC-0003](../rfcs/RFC-0003-project-attention-and-run-review.md).

> **Disposition (2026-08-21).** Four mechanisms this note surfaces turned out
> *not* to be covered by that existing ownership: source admission, deferral
> intents, multi-item review sessions, and personal projections over preserved
> sources. They are carried into
> [RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md),
> whose Phase 0 gate is this note's own five candidate questions — this note's
> evidence table is what keeps them out of an ADR until then. Two
> clarifications already implied by accepted ADRs landed directly:
> [product/04](../product/04-reentry-brief-and-attention-inbox.md) § Flow,
> recency, and recovery, and
> [product/12](../product/12-project-knowledge.md) § Personal shape, preserved
> source. Nothing else here has graduated.

## What HEY demonstrates

### 1. Permission before attention

HEY's Screener asks a person to admit or reject a first-time sender. This is
separate from spam filtering, is reversible, and can become a source-level
rule. The core insight is not blocking content; it is refusing to let a new
source take attention by default.

Sources: [The Screener](https://help.hey.com/article/722-the-screener) and
[How HEY works](https://www.hey.com/how-it-works/).

**Transferable lesson:** consent should be specific to the claim being made on
attention. A notification, background monitor, external source, or agent
cannot become an ongoing interruption merely because it was once useful.

### 2. Classification by future use, not by sender format

HEY routes important, immediate correspondence to the Imbox; casual reading to
the Feed; and receipts/confirmations to the Paper Trail. A person can later
change the route. These are not technical categories; they describe the
receiver's intended relationship with the information.

Source: [How HEY works](https://www.hey.com/how-it-works/).

**Transferable lesson:** use a small number of human-purpose views—act now,
browse when ready, retain as a record—rather than asking people to maintain an
unbounded folder taxonomy or trust opaque classification.

### 3. A distinct intent deserves a distinct state

HEY gives different meanings to Reply Later, Set Aside, and Bubble Up rather
than asking one overloaded unread/star/archive convention to mean every form
of deferral. Focus & Reply then recomposes the reply queue into one
distraction-reduced work surface.

Sources: [Reply Later](https://help.hey.com/article/774-reply-later),
[Set Aside](https://help.hey.com/article/777-set-aside),
[Bubble Up](https://help.hey.com/article/766-bubble-up), and
[Focus & Reply](https://help.hey.com/article/764-focus-and-reply).

**Transferable lesson:** make the next human intention explicit: review,
decide, retain, defer to a date/condition, or dismiss. A focused batch view
should help complete one job, not become another permanent dashboard.

### 4. Let low-risk information flow

HEY removes the obligation to archive or delete routine mail after reading it.
Recent material stays accessible; older items simply recede. This reduces the
maintenance work created by treating every low-risk item as an unfinished task.

Source: [Just let it flow](https://www.hey.com/flow/).

**Transferable lesson:** seen does not always mean resolved, and unresolved
does not always mean urgent. A good system distinguishes a durable decision or
obligation from ambient history, then leaves a reliable recovery path.

### 5. Preserve the source while letting people create their own meaning

HEY lets people rename subjects, merge related threads, collect and clip
material, and surface files independently of the message that carried them.
The original source remains recoverable.

Sources: [Rename the subject](https://help.hey.com/article/783-rename-the-subject),
[Merge threads](https://help.hey.com/article/780-merge-threads),
[Clips](https://help.hey.com/article/771-clips), and
[All Files](https://help.hey.com/article/785-all-files).

**Transferable lesson:** personal organization is valuable when it is a
source-linked projection, not a destructive rewrite of the underlying record.

### 6. Quiet and privacy are product choices

HEY defaults push notifications off, makes them selective, and says it strips
or proxies common email trackers. Its explicit “HI not AI” position is too
strong to copy literally, but it carries a useful product rule: software may
prepare and suggest; the human retains authority over what matters and what
happens next.

Sources: [Notifications](https://help.hey.com/article/772-notifications),
[Spy trackers](https://www.hey.com/spy-trackers/), and
[The HEY Way](https://www.hey.com/the-hey-way/).

**Transferable lesson:** attention, data access, and external effects should
be granular, legible, and reversible—not a hidden convenience trade.

## Dunton fit

| HEY pattern | Dunton-native application | Governing Dunton boundary |
| --- | --- | --- |
| Permission before attention | A new monitor, Connection, provider source, or agent proposal explains why it wants to surface work; it does not become ambient Project context or a default alert. | [Context and capability layers](../architecture/10-context-and-capability-layers.md) and [permissions, security, and egress](../architecture/05-permissions-security-and-egress.md) |
| Intent-based destination | Render existing facts through a small number of appropriate views: Resume/attention, timeline, Project Knowledge, and review. Do not create a second canonical inbox. | [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md) |
| Explicit deferral | A person can ask for a concrete return condition or keep a source as reference; a later design must map this to existing typed Project facts, Tasks, Automations, or a visible proposal—not invent a hidden attention object. | [Dunton constitution](../DUNTON.md) and [Project Knowledge](../product/12-project-knowledge.md) |
| Focused batch mode | Review selected Knowledge proposals, Run outputs, Change Sets, or decision requests together when that lowers context switching. The batch is a temporary View over named records. | [Runs, review, and merge](../product/05-runs-review-and-merge.md) and [Project workbench](../product/11-project-workbench.md) |
| Local organization with provenance | Let a person collect, annotate, and surface captured Resources, snippets, citations, Artifacts, and Threads while retaining the source and capture receipt. | [Project Knowledge](../product/12-project-knowledge.md) |
| Screening/routing in a browser | Apply the principle to disruptive browser claims—notification permission, background monitoring, connection, automation, and source-to-space rules—not to ordinary page visits. Unruled navigation stays General; semantic signals only suggest. | [Browser contexts and routing](../product/09-browser-contexts-and-routing.md) |

## Webpage lesson: sell a model, demonstrate a move

HEY's public site does more than enumerate features. It repeatedly names a
familiar pain, introduces one concrete user move, demonstrates the result, and
answers the obvious questions nearby. The design team described its
feature-page pattern as a problem, a sub-20-second interaction demonstration,
and a few FAQs rather than one generic, endlessly scrolling product tour.

Source: [Manos: The Hands of HEY](https://37signals.com/podcast/manos-hands-of-hey/).

For Dunton's public pages and product surfaces:

- lead with one durable human problem—lost orientation after interruption,
  unclear context, or unsafe hidden automation—rather than a generic
  “AI-powered browser” claim;
- show a single concrete before/after interaction, including the current
  Project, selected context, evidence, and safe next action;
- name only repeatable user moves, and keep creative language subordinate to
  clarity at permission, review, error, and recovery moments; and
- put the limit and reversal path near the promise: what Dunton will not
  capture, what it will ask before doing, and how the person changes their
  mind.

This is compatible with the [Brand North Star](../BRAND.md): bright,
expressive moments can make discovery and re-entry inviting, while the working
surface stays calm and precise.

### AI chats and Runs

HEY's strongest AI implication is **human authority over automation**:

- A Steward or model may propose a route, label, summary, reminder, or bundle,
  but states its reason and preserves source evidence.
- A first-time external source, recurring monitor, or action capability needs
  a visible decision; the user's own prompt does not.
- A Run result can be *ready for review* only when it meets the existing
  evidence floor. An agent's self-reported completion remains a claim.
- A Thread, artifact, citation, or proposed memory can be surfaced directly,
  but never becomes hidden global context merely because it is nearby.

This is already consonant with Dunton's Project / View / Run separation and
the five-state attention vocabulary. The opportunity is interaction clarity,
not a new autonomous classification system.

### Browser experience

The useful browser translation is a **receiver-controlled attention policy**:

- A page visit is ordinary navigation, not a request to file the page or expose
  its content to an agent.
- A source that requests notifications, creates a background monitor, asks for
  a connection, triggers an external action, or conflicts with a routing rule
  makes a distinct and legible claim.
- A browser can offer explicit, local ways to retain a page as reference,
  revisit it later, or open a focused reading/review packet without treating a
  tab pile as the durable work.
- Origin, context, capability scope, and provenance matter more than a
  simplistic “trusted sender” metaphor.

This aligns especially well with the existing General-space fallback and
RoutePlan ordering: **unruled links must not infer a Project, identity, or
permission**.

## What not to copy

1. **Do not add HEY's three buckets as durable Dunton primitives.** A Project,
   Run, View, and Profile already have precise roles. A page, Thread, or
   source can also have more than one future use.
2. **Do not let material simply “flow away” when its status is consequential.**
   Decisions, permissions, safety issues, deadlines, blocked work, and
   reviewable results need the existing evidence, freshness, recovery, and
   escalation rules.
3. **Do not infer Project membership or authority from browsing.** HEY's
   sender rule is a poor equivalent for web identity; browser trust includes
   origin, embedded parties, redirects, Profile, Browser Context, and
   capability scope.
4. **Do not let an agent silently learn permanent routing rules.** A rule may
   be proposed, but a person decides whether it applies once, to a named
   source, or not at all.
5. **Do not turn batch review into a generic agent/task dashboard.** Preserve
   quiet ordinary browsing and use a temporary, named-purpose View.
6. **Do not replace clear vocabulary with personality.** HEY's names work
   because they explain an action; Dunton's warm, inventive expression must
   remain calm and precise around permission, review, failure, and recovery.

## Candidate research and prototype questions

These are discovery questions, not feature commitments:

1. **Re-entry comprehension:** Can a returning user explain why each
   attention item is present, its source, freshness, and one safe next action
   without opening a transcript?
2. **Intentful deferral:** Do people distinguish “keep as reference,”
   “review later,” and “return when <condition>” better than a generic save or
   snooze? Which existing typed Project record should each create or propose?
3. **Batch review:** For which jobs does a temporary review packet reduce
   context switching without hiding uncertainty or encouraging bulk approval?
4. **First-time source policy:** Does the General-space / explicit
   origin-to-space-rule flow make browser routing more understandable than
   inferred organization? When does a low-friction suggestion help?
5. **Quiet attention:** Does suppressing routine activity improve time to
   first meaningful action on re-entry without raising missed-decision or
   stale-attention rates?

Useful measures are already close to Dunton's attention quality measures:
time to first meaningful action, accepted versus dismissed interventions,
stale items, false-positive source changes, time from result ready to human
decision, decision reversals, and focus-interruption complaints.

## Evidence confidence and revalidation

| Evidence | Confidence | Limit |
| --- | --- | --- |
| HEY first-party product and help pages | High for described product behavior and stated philosophy. | Vendor material; it does not prove adoption, productivity, or suitability for Dunton. |
| HEY/37signals design discussion | Useful for the team's intended marketing and interaction rationale. | Historical and self-reported; not a usability study. |
| Dunton mappings in this note | Product hypotheses constrained by current contracts. | Require prototype and behavioral validation before an ADR, contract amendment, or implementation commitment. |

Before any implementation decision, revalidate HEY's behavior, privacy claims,
pricing/availability, and current design language, then follow the broader
[research revalidation policy](REVALIDATION.md).

## Sources

- [HEY — How HEY works](https://www.hey.com/how-it-works/)
- [HEY — The HEY Way](https://www.hey.com/the-hey-way/)
- [HEY — Just let it flow](https://www.hey.com/flow/)
- [HEY Help — The Screener](https://help.hey.com/article/722-the-screener)
- [HEY Help — Focus & Reply](https://help.hey.com/article/764-focus-and-reply)
- [HEY — Our stance on spy trackers](https://www.hey.com/spy-trackers/)
- [37signals — Manos: The Hands of HEY](https://37signals.com/podcast/manos-hands-of-hey/)
