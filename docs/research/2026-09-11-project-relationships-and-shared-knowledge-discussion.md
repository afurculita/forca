---
surface: platform
status: proposed-ux
date: 2026-09-11
---

# Project relationships and shared knowledge — conversation proposal

The founder asked how Dunton should make dependencies and common knowledge friendly and understandable. This records the answer from the conversation; it does not change the glossary, schemas, sitemap, or accepted architecture.

## Relationships expressed as ordinary sentences

| User-facing relationship | Meaning | Example |
| --- | --- | --- |
| Uses | Reuses selected knowledge | Dunton uses Arki's brand guide. |
| Waiting for | Requires a specific outcome | Dunton launch is waiting for payment testing. |
| Related to | Navigation with no other effect | Dunton is related to browser research. |

A dependency does not expose the source Project's contents. Reusing a document does not block work. A simple relationship does not share data or authority.

## Common knowledge for an individual first

Offer recognizable homes such as Arki, My writing, or Personal for reusable company facts, guides, conventions, or research. A Project uses selected items from these sources. A team account should not be required for the founder's personal use.

The proposed action is **Use in another Project…**: choose an item, choose the destination, inspect what will be available, and add it. Show its source wherever it appears. Keep one clear authoritative owner and preserve versions and attribution in permitted snapshots.

An existing Area Project may supply enduring context, but the exact personal shared-knowledge and Library behavior remains a product decision. The Profile Library currently concerns browser bookmarks/Collections; this proposal does not silently turn it into a cross-Project knowledge store.

## Everyday presentation

A short relationship list on a Project could show:

- Uses: Arki brand guide, version 3; browser research, September 11 findings.
- Waiting for: payment testing, owned by the billing Project.
- New since your last visit: a brand-guide update is available to review.

Each entry leads to the exact relevant item or outcome. An optional map can help explore a larger collection, while ordinary use stays readable without understanding graph terminology.

## Dependencies name outcomes

Specify what is needed, its source, the readiness condition, and who or what confirmed it. A whole unfinished upstream Project should not make every downstream activity appear blocked.

When testing passes, show **Payment testing is ready — review and continue**. A source update is not by itself evidence that a dependency is satisfied. Readiness neither completes the launch nor authorizes publication. Missing or inaccessible evidence stays visibly unknown.

## Predictable knowledge updates

- **Keep this version:** preserve reproducible evidence for a decision or report.
- **Follow updates:** offer newly published versions for review.

Permit review and application to several eligible Projects together. Earlier decisions retain their original source version. Show **Used by 3 Projects** before a shared edit only where authorized relationship metadata exists. Offer **Make a Project-specific copy** for a local variation.

If a source becomes unavailable, say so. Existing permitted snapshots remain intact. Stopping future delivery cannot erase an accepted recipient copy. Sharing knowledge never copies login identities, credentials, or browser authority.

## Helpful agent suggestions

An agent may propose a shared reference because two Projects use the same customer research, or propose a dependency because a launch task names checkout approval. Name the evidence and proposed effect. The person confirms the connection; unrelated files, memory, and histories do not silently become agent context.

This extends the [continuity thesis](2026-09-11-project-continuity-10x-thesis.md): returning to a Project should reveal both its own state and verified changes elsewhere that matter to it.

## Contract fit and unresolved alternative

[Project composition](../architecture/09-project-composition.md), [ADR-0015](../decisions/ADR-0015-explicit-project-composition.md), and [ADR-0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) already support explicit transfers, attributed versions, and bounded access. Following updates is later-stage; this note does not claim it ships today.

The separate [connections UX note](2026-09-11-cross-project-connections-ux.md) proposes dependencies as Follow plus a Task marker, and an Area as the answer to solo shared knowledge. Those are possible implementations, not settled facts. This conversation leaves the outcome model, readiness evidence, personal knowledge ownership, and Task marker open. In particular, receiving an update must not automatically mark work unblocked. It also distinguishes relationships from the actions used to create or update them; the two vocabularies are different layers.

The usability test is whether someone can quickly explain what is shared, what they are waiting for, who owns it, what an update changes, and what the agent can access. No user test or implementation was performed here.
