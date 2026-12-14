---
adr: ADR-0024-note
status: accepted
amends: ADR-0024 — central Project Threads
date: 2026-08-18
accepted: 2026-08-20
---

# ADR-0024 note — provisional page Threads

## Context

ADR-0024 makes the Thread the central conversation surface and scopes every
Thread to a Project from birth. A person on a web page who wants to ask about
that page therefore has to choose a Project before they can ask anything, and
06's `No binding` state disables the composer with a stated reason.

That is correct for durable work and wrong for the most common moment: the
question arrives before the filing decision. The deferred
`33 — Ask this page` brief answered this as a separate feature, which would
create a second conversation object with its own history, memory and consent —
exactly what ADR-0024 exists to prevent.

## Decision

A Thread may exist in a **provisional** state: page-local, View-owned, with no
Project, no receipt and no durable record. It is the same object as a Project
Thread, in a state that precedes filing.

1. **One object.** `provisional` is a Thread state, not a new type. Promotion is
   a state change. In the interface it is called a *page chat* until it lands.
2. **Nothing durable.** A provisional Thread has no Project id, produces no
   receipt, is absent from Knowledge, activity and audit, and does not survive
   the session.
3. **Deferred capture.** Capture stays explicit and capture-first, but the page
   excerpt is held View-local as a `pending capture` chip. The Runtime writes
   the Resource only as part of promotion.

   **Excerpt timing (resolved at acceptance, 2026-08-20).** The excerpt is
   taken **when the person sends their first message** — never when the page
   chat opens. This preserves ADR-0024's promise that opening a Thread reads no
   page body, which the
   [extension-hud](../features/extension-hud/README.md) and
   [project-threads](../features/project-threads/README.md) charters both cite
   as an acceptance criterion. It also keeps provenance stable: excerpt and
   message are captured in one moment, so the `pending capture` chip can never
   describe a page state the message was not written against.

   Before the first send, the chip names the page it *would* capture from
   already-available tab metadata — title and canonical-safe URL — and reads no
   document body.
4. **Promotion is one receipted operation** that captures the page, creates a new
   Thread in the Project titled from the page, and files the first message. It is
   atomic: a failure writes nothing and keeps the draft.

   Atomicity is the Runtime's, not the UI's. Promotion is one command carrying
   an idempotency key under
   [ADR-0031](ADR-0031-dunton-protocol-architecture.md)'s commit boundary, so a
   transport retry cannot produce a second Thread, a duplicate Resource, or a
   repeated first message.
5. **Trigger.** Automatic on the first send when the window (extension) or the
   Window's named space (Browser) is already bound to a Project; explicit
   otherwise, via a labelled keep action.
6. **No remembered consent while provisional.** A remembered provider consent is
   scoped to Project + provider, so it cannot exist before a Project does. Tier-1
   confirmation applies per send until promotion.
7. **Mount is not authority.** Sidebar, floating, drawer and tab are presentations
   of the same Thread. Opening a provisional Thread in a tab requires promotion
   first and states that.

## Consequences

- `06b — Page chat and promotion` becomes the contract page; `33 — Ask this page`
  stays deferred and is marked superseded by it.
- 06's state table gains `provisional`, `promoting`, `held`, and
  `promotion failed`; the `No binding` row still governs a Project Thread opened
  with no binding — that case is unchanged.
- DPPS is unaffected: a provisional Thread never reaches the portable format. The
  Runtime protocol gains one promotion request that carries the excerpt, the
  target Project and the first message, and returns both ids in one receipt.
- The Browser expresses the same state as a page sidecar that becomes a Thread
  tab on promotion; `06 — LLM conversation tabs` keeps its provider-tab contract
  untouched, since a provider page is not a Dunton Thread.

## Alternatives rejected

- **A separate page-chat object.** Two conversation types with two histories,
  two memory paths and two consent models. Rejected: it is the thing ADR-0024
  removed.
- **Bind before asking.** Truthful, but it puts a filing decision in front of a
  question and makes the most common entry the most expensive one.
- **Quiet capture into Scratch.** A durable write nobody asked for, receipted
  after the fact. Rejected against "nothing silent".
- **Live page read while provisional.** Would relax `untrusted_web_content` and
  make the excerpt's provenance unstable at the moment of promotion.

## Acceptance (2026-08-20)

Accepted as an amendment to [ADR-0024](ADR-0024-central-project-threads.md),
with excerpt timing resolved to **first send** (clause 3) and promotion
atomicity bound to ADR-0031's commit boundary (clause 4).

Delivery is gated on the [Project Threads](../features/project-threads/README.md)
charter shipping the accepted ADR-0024 model first. A provisional Thread is a
state of that object; it cannot be built before the object exists.
