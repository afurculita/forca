---
surface: platform
status: proposed-ux
date: 2026-09-11
---

# Project relationships and shared knowledge — conversation proposal

The founder asked how Dunton should make dependencies and common knowledge friendly and understandable. This records the answer from the conversation; it does not change the glossary, schemas, sitemap, or accepted architecture.

## Founder clarification: knowledge and actions, naturally

After reviewing the Connections proposal, the founder clarified:

> I don't want Dunton to transform into a full fledged project management tool, it should feel natural. It should be like a knowledge and actions management

This supersedes the reviewer's recommendation to make dependency management a central visible surface. Cross-Project awareness remains useful, but Dunton should surface relevant knowledge and help the person act without requiring them to maintain a planning system. The relationship vocabulary below is an optional explanation of behavior, not a required setup workflow or permanent dashboard.

The proposed everyday loop is: save useful knowledge, use it to do something, keep the result, and return with the relevant context intact. A Project gives that work a home. An action can be a quick request, a draft to review, or a next step; it need not require an assigned Task, status, deadline, or board.

For example: while drafting a homepage, choose the existing positioning notes as context. If a permitted update later becomes available, Dunton can offer: **Positioning has an update. Review it against this draft?** The person can review and apply it. The update does not automatically resolve a dependency or rewrite the draft.

Use **Waiting for…** only when the person actually needs to remember a prerequisite. Connections should appear beside the relevant knowledge or action and remain inspectable on demand. Do not require a dependency map, project health score, milestone hierarchy, or relationship administration to get everyday value. This does not authorize silent discovery, sharing, or execution across Projects.

Design test: can the person save something useful, act with the right context, and resume later without first organizing tasks and relationships? These interaction examples remain proposals; the founder's product boundary is explicit.

## Founder clarification: substantial AI assistance with direct manual control

The founder added:

> we should leverage AI a lot on this - but if people want to do some things manually they should be able to do that.

AI should be a primary way to work with knowledge and actions: extract useful information, suggest organization and relevant connections, summarize changes, prepare next steps, and execute requested work within the person's grants. Useful suggestions should appear in context; people should not need to formulate a chat prompt for every operation.

Direct capture, editing, organization, linking, and action controls must remain available. Basic knowledge management should remain usable without a live model. These are two ways to work on the same durable items, not separate AI and manual stores or a required global mode switch. The person can ask AI to start, edit the result directly, and ask AI to continue from that current version.

Manual corrections persist. AI must not silently revert a person's title, link, decision, or draft because an earlier generated version differs. Show what AI changed and support correction or undo for reversible local edits; consequential actions continue to follow the existing authority rules. Avoid making ordinary work a sequence of approval dialogs.

Proposed acceptance example: AI captures and summarizes a source; the person renames it, corrects the summary, and links it to a Project; AI then drafts from the corrected knowledge. The edits and attribution remain intact, and the draft reflects the current version. This is a proposed test, not an implementation or verification claim.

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

When relevant to the current work, a contextual summary could show:

- Uses: Arki brand guide, version 3; browser research, September 11 findings.
- Waiting for: payment testing, owned by the billing Project.
- New since your last visit: a brand-guide update is available to review.

Each entry leads to the exact relevant item or outcome. These are optional contextual explanations, not three mandatory lists on every Project. A relationship map is not required for the first experience.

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

## Merged reviewer proposals (second pass, same day)

A separate connections-UX note was written earlier the same day and merged here. What it proposed, and what survived the founder clarifications above:

**Dropped.** A "Connections" panel on Project Home with permanent "Uses / Used by" lists. That is a planning dashboard. Connections appear beside the affected knowledge or action and stay inspectable on demand, as stated above. Also dropped: "an update arriving unblocks the task." An update is not evidence of readiness.

**Kept: the Run visibility line.** Every Run states, in one sentence, what it can see: *"This run sees: this project + 2 items you picked. Nothing else from other Projects."* This makes ADR-0019's "availability is not injection" checkable at a glance and answers the person's real question — did the AI read my other Project?

**Kept: words that carry the rule.** "Send a copy" already says the copy cannot be recalled, which ADR-0015 requires product language to respect. "Share" suggests the opposite. Prefer verbs whose plain meaning matches the constraint.

**Proposed: a dependency is a subscription to a published outcome.** "Waiting for" needs someone to say the outcome is ready. A person marking it ready is a task status, which is the planning tool the founder rejects. An agent inferring it from the source Project's Runs is ambient cross-Project reading, which ADR-0015 forbids. The remaining option: the source Project **publishes a named outcome** — for example *Payment testing passed* — with an Artifact as evidence. That is a Project Share containing one item. The waiting Project subscribes to that one named outcome and nothing else. This reuses ADR-0015 as written; the only addition is "outcome" as a shareable item kind. Unpublished or inaccessible outcomes stay visibly unknown.

**Proposed: cut "Related to."** A relationship with no effect is rarely used once built. Ordinary links already give navigation. Two relationship words are enough: **Uses** (with a version stance: keep this version, or follow updates) and **Waiting for** (a named outcome).

**Proposed: personal shared-knowledge homes are Area Projects.** Arki, My writing, or Personal need not be a new container type. An Area Project that other Projects use covers it without a fourth thing beside Profile, Project, and Knowledge Domain. The Profile Library stays a bookmarks/Collections surface.

**Proposed answer to knowledge-domains Q7.** A Project Link and a Knowledge Link are one user gesture — follow updates — with a badge naming the source type (Project or Team library). The two objects stay distinct underneath with separate authority rules.

## Contract fit and unresolved alternative

[Project composition](../architecture/09-project-composition.md), [ADR-0015](../decisions/ADR-0015-explicit-project-composition.md), and [ADR-0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) already support explicit transfers, attributed versions, and bounded access. Following updates is later-stage; this note does not claim it ships today.

The outcome-subscription model, the Run visibility line, cutting "Related to", Area-as-personal-home, and the Q7 answer were **accepted by the founder on 2026-09-11** and recorded in [project-composition decisions](../features/project-composition/decisions.md), [knowledge-domains decisions](../features/knowledge-domains/decisions.md), and the [GLOSSARY](../GLOSSARY.md) (§ Area, § Outcome). Receiving an update must not automatically mark work unblocked. Relationships and the actions used to create or update them are different vocabulary layers.

The usability test is whether someone can quickly explain what is shared, what they are waiting for, who owns it, what an update changes, and what the agent can access. No user test or implementation was performed here.
