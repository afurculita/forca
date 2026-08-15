# Glossary

## Area

An ongoing Project mode without a finite definition of done, such as Work, Personal, or Health.

## Artifact

A managed output produced by a person or Run, with media type, revision, sources, and provenance.

## Attention Inbox

Project-oriented list of results, decisions, failures, changes, and external actions that genuinely require user attention.

## Binding

Portable reference connecting a Dunton Project to an external Project, conversation, repository, identity, service object, MCP server, sync peer, or executor.

It may select external objects and policy relevant to a Project but never
contains a credential. A Binding can use a Profile-local Connection only
through an explicit Run Grant.

## Browser diff

Review surface showing Resources, files, memory, tasks, decisions, View state, and external actions proposed by a Run.

## Browser Context

Concrete, host-local browsing container. A persistent human Browser Context is
Profile-backed; an agent Browser Context is disposable or restricted by default.
It may be associated with a Project but never becomes portable Project state.

## Browser Runner

Separate browser process or context used for isolated agent browsing, especially when Dunton is running as a Chrome extension.

## Change Set

A reviewable proposal entering a target Project from a Run, Outpost, Craft
revision, or Project Share. It records origin, expected base state, selected
items, decisions, conflicts, and a merge receipt.

## Connection

A Profile-local authorization for an account or app, represented by
device-local credential references. A Connection being available does not give
a Project, Craft, Skill, or agent permission to use it.

## Commission

A person's plain-language request in Forgehouse for a new or changed Craft.

## Constitution

Human-readable canonical Project guidance, normally `DUNTON.md`: objective, definition of done, constraints, terminology, and policy.

## Craft

A versioned, declarative Dunton capability made in Forgehouse. A Craft can be
added independently to more than one Project. It may receive a separate
Profile adapter grant when it genuinely needs a browser identity, Connection,
or Profile-local setting; it is not executable plugin code and receives no
data or authority merely because it exists.

## Deck

A presentation Artifact derived from selected Project material. A Deck retains
provenance and references the Brief or Report it came from; it is not a
separate opaque presentation silo.

## Egress

Project data leaving the local device or trusted environment for a provider, remote executor, or connected service.

## Forgehouse

The person-facing Dunton surface for commissioning, reviewing, and distributing
Crafts. Its everyday action is **Make a helper** or **Add to Projects**. It
uses a browser-extension-like reuse model while preserving separate Profile,
Project, and Run authority.

## Glance

A temporary, browser-host-local View for a provisional link. **Inline Glance**
previews a link over its source View; **Window Glance** receives an external
application or quick-lookup link in a compact temporary window. A Glance may
be closed, promoted to a normal View, or (for Window Glance) recovered from a
local archive. It is not a Scratch Project, Resource, portable DPPS record, or
Profile storage container.

## Grant

A narrow, time-bounded, auditable Run permission to use a named Connection
through a Project Binding for a selected action and duration.

## DPPS

Dunton Portable Project Specification: the provider-neutral folder/package representation of durable Project state.

## Live Resource

A Resource associated with changing external state and optional monitoring, such as a pull request, document, email thread, price page, or CI build.

## Lens Page Projection

Temporary, origin-tainted, source-anchored View state created by a
user-invoked first-party Site Lens for one document epoch. It is not a Resource,
Memory, Artifact, browsing-history record, or model input unless a person
separately captures material or starts a reviewed Run.

## Site Lens

First-party, user-invoked, host-local presentation adapter that can make a
supported public page easier to read or navigate. It has no authority of its
own, is reversible, and is distinct from a Project, Run, Craft, or plugin.

## Source Anchor

A resolvable link from a Lens presentation element back to the original source
section, comment, post, citation, or video timestamp in the active document.

## Outpost

A derived Scratch Project for trying a different direction. It has a new
Project ID, a frozen parent base revision, and lineage, but no inherited
credentials, browser identity, or authority.

## Project Brief

A durable, versioned Artifact describing the current shared understanding of
one Project: objective, status, selected decisions and constraints, open items,
and supporting material. It is the default payload for a Project Share.

## Project Link

A later opt-in, one-way follow relationship through which a source Project can
offer a newly published Project Share version to a target Project for review.
It is not live synchronization or cross-Project agent access.

## Project Share

A one-way, reviewed, attributed snapshot sent from one Project to another. It
copies selected durable knowledge and provenance; it never grants access back
to the source Project or transfers credentials, cookies, or authority.

## Quick action

A Profile- or Project-scoped phrase, prompt template, or shortcut. It starts a
normal scoped request and has no authority of its own.

## Profile

Identity and security boundary containing cookies, logins, autofill, extensions, certificates, and organizational policy.

## Profile adapter grant

A separate Profile-level approval for a Craft that needs an identity,
Connection, or Profile-local setting. It owns that Profile's configuration and
grants; it never shares cookies, credentials, settings, or data automatically
with another Profile.

## Profile Binding

Device-local, opaque policy association from a Project or origin rule to a
Profile. It informs routing but does not contain or export cookies, sessions,
credentials, or a Profile directory.

## Project

Durable work boundary containing purpose, Resources, files, decisions, memory, tasks, artifacts, automations, and Runs.

## Project graph

Resources and Project entities connected by typed relationships and provenance.

## Project Family Map

An optional View that shows Project lineage, Shares, Crafts, and pending
reviews. It is an orientation aid, not an authority-bearing global context
graph.

## Project Runtime

The system that stores Project state, observes events, applies rules, coordinates the Steward, and starts Runs.

## Memory

A source-backed, reviewed durable Project statement, such as a fact,
constraint, terminology, procedure, preference, or status. It is distinct from
a Profile Preference and temporary Run Context.

## Merge receipt

The durable outcome of a completed Change Set review: source and target,
actor, time, target revisions before/after, per-item decisions, conflicts, and
resolutions. It makes a selective merge attributable and idempotent.

## Profile Preference

An optional, local, inspectable preference such as writing style or preferred
meeting format. It has retention/reset controls and does not export with a
Project.

## Re-entry Brief

Compact summary shown after interruption: objective, last state, changes, blockers, completed Runs, decisions, and best next action.

The user-facing label may be **Resume**. It is a materialized continuity view,
not the durable Project Brief Artifact.

## Report

A time- and audience-specific synthesis or update stored as a versioned
Artifact with sources and provenance.

## Resource

Durable item in a Project: webpage, file, repository, external object, conversation, note, dataset, or artifact.

## Root

Portable alias for a local folder or repository attached to a Project, with independent capabilities and egress policy.

## Run

Bounded execution branch with objective, selected context, capabilities, isolation, runtime, events, output, and reviewable changes.

## Run Context

Temporary selected material, scratch observations, and tool results supplied to
one Run. It expires or archives with the Run unless separately saved through a
reviewed Project record.

## Scratch

Temporary Project mode for short comparisons or investigations; may be promoted or archived automatically.

## Skill

Reusable declared procedure with applicability, inputs, outputs, steps,
validation, and requested capabilities. A Skill requests authority when it
runs; it does not grant authority. Initial Skills are declarative, not
arbitrary executable plugins.

## Smart Routing

Deterministic and semantic system that directs new resources to the appropriate Project, state, Profile, or Glance.

## Steward

Resident Project agent responsible for continuity, organization, monitoring, attention, and coordination of Worker Runs.

## View

Device/window-specific spatial representation of a Project: open tabs, selection, splits, sidebar, and geometry.

## Worker

Agent or deterministic executor created for one bounded Run.

## Working Set

Small set of resources currently open or needed for active work, selected from a much larger durable Project.
