---
surface: platform
---

# Context and capability layers

## Purpose

Dunton should feel as immediate as asking for help in a browser, while making
the boundary of that help legible. It adopts outcome-led interaction, not an
ambient claim that every connected account and browsing trace is automatically
available to every agent.

The governing promise is:

> The right context, with visible boundaries.

Profile, Project, and Run are the three core durable scopes. They answer
different questions and must not be collapsed into a single memory or tools
switch. Later Organization/Team Knowledge Domains are collaboration ownership
boundaries, not a fourth place for Profiles, Projects, Views, and Runs to blur
together.

| Scope | Holds | May not silently become |
| --- | --- | --- |
| **Profile** | Account Connections, credential references, optional personal preferences, local quick actions, browser identity | Portable Project state or ambient agent authority |
| **Project** | Purpose, selected Resources, source-backed memory, Decisions, Tasks, Artifacts, Bindings, enabled Crafts and Project Skills | A copy of a Profile's credentials or broad browsing history |
| **Run** | Selected context, temporary observations, tool results, time-bounded Grants, proposed changes | Accepted durable Project memory or a lasting permission |

There may be zero, one, or several relevant Profiles for a Project over time.
In Dunton Browser, a Project reaches one through a named browsing space, not
through an ambient default Profile. A space inherits its backing Profile's
storage and security state and is not an additional isolation boundary. Neither
a space nor its Profile is a blanket authorization.

## Connections, Bindings, and Grants

Use **Connections** for the settings experience around an account or app.
Keep **Binding** as the existing portable Project reference to a selected
external object. A **Grant** is the temporary permission a particular Run has
to use a Connection through a Binding.

```text
Connect account in a Profile
        ↓ select allowed objects and uses
Project Binding
        ↓ select action and duration
Run Grant
```

- A Connection is Profile-local and holds no portable secret. Credentials stay
  in the OS keychain or an approved secret broker.
- A Project Binding is portable metadata and selected-object policy. On import
  it can remain unresolved until the person reconnects an eligible account.
- A Run Grant is narrow, time-bounded, auditable, and expires with the Run or
  its stated duration.
- A Skill or Craft may request a Connection. It never owns one, activates one,
  creates a Binding, or turns availability into permission.

A future observed external session is deliberately outside the
`Connection → Binding → Run Grant` path. It is a person-selected,
device-local, read-only observation, not a portable Binding or a source of
Connection, Grant, Run, browser, filesystem, credential, or egress authority.

### Destination Bindings

A **Destination Binding** is a particular external Binding used to export,
mirror, or import selected Project content. It adds a destination target,
adapter/mapping profile, allowed source selector, direction, and delivery
policy; it never adds a credential or broad background authority. Its execution
uses the same `Connection → Binding → Run Grant` path, with a visible
interchange/fidelity plan and receipt. A document destination is normally an
outbound projection; only a proven DPPS-aware peer may claim bidirectional
sync. See [portable interchange](13-portable-interchange-and-destination-projections.md).

An account that a host happens to recognize can be shown as **available in this
Profile**. It must not be described as auto-authorized for Dunton or agents.

### Open Project Vault files

The canonical Project folder is local durable storage, not a Connection or
Binding. An editor's operating-system ability to modify a file is outside
Dunton; the Runtime observes it only through an explicitly attached `read`/
`watch` root and uses its own `write` policy only for accepted/revert/merge
operations. The edit cannot widen the Project's selected Knowledge, make a
model call, activate an automation, alter a Binding/Grant, or publish a shared
item. A clean file-owned revision may receive a local receipt; an accepted
semantic or protected change becomes a typed Change Set/review.

## Memory without a global pool

### Project memory

Project Memory is a source-backed, reviewed durable statement about the work:
facts, constraints, terminology, procedures, status, and project-specific
preferences. It follows `proposed → accepted → superseded | expired |
rejected`. An agent can propose it; it cannot silently accept it.

### Project Knowledge

**Project Knowledge** is the always-available library and search surface over
the Project's Resources, Memory, Decisions, Tasks, Artifacts, cited Run
outputs, and Relationships. It is not a new global memory store: the records
remain canonical, while full-text, semantic, graph, duplicate, and freshness
indexes are rebuildable local views. A person can explicitly keep a source,
note, or finding with one action; the Runtime then normalizes, indexes, and
links it automatically. Inferred or Run-produced claims enter a visible
Knowledge Inbox as source-backed proposals, not accepted truth.

Local retrieval may prepare candidate Knowledge for a person, but a model or
Run receives only the visible selected set through the normal Run Grant. Search
terms, live tabs, browser history, and connected accounts never become Project
Knowledge by implication.

### Knowledge-aware command surface

The Browser command box can make this Library available at the moment a person
is working. It routes explicit Project intent into three visible outcomes:

```text
Find locally → cited results, no egress
Change         → exact direct-save preview or reviewed Change Set
Ask Dunton     → selected context → Run Grant/egress → visible Thread + Run
```

The command box always names Project and scope. Local lookup candidates do not
become model context merely because they appear. A typed change draft names its
target/version, sources, intended result, and review path before the Runtime
writes. A model-backed answer creates or resumes a first-class Thread; it does
not leave a hidden command-chat transcript. Team/Organization results remain
read-only references through Knowledge Links, and an export request opens a
Destination Binding plan rather than writing to an external service.

### Organization and Team Knowledge Domains

An Organization Knowledge Domain contains organization-approved reusable
knowledge; a Team Knowledge Domain contains team-curated practices and released
Project learning. They are owned shared domains, not Memory scopes in a Project
package and not a global pool. A Project may have a primary Team affiliation
for defaults plus explicit read-only **Knowledge Links** to entitled domains.

```text
membership / domain entitlement
  → Project Knowledge Link
  → labelled search result or pinned publication version
  → visible selected references for a Run
  → ordinary Run Grant and egress review
```

Discovery is not injection. A person can search an available domain, pin an
immutable version, or explicitly capture it into Project Knowledge with
provenance. A model/Run receives no Team or Organization material unless the
person selects exact versions in its context review. Team/Organization content
can contradict Project evidence, so it is presented as a cited source or
conflict—not as an automatic overwrite of Project Memory, a Decision, or a
constitution.

When Project work is released, Dunton may prepare a Knowledge Publication
candidate automatically from stable, linked records and policy checks. A
publisher/curator reviews semantic selection, sensitivity, redaction, expiry,
and audience before an immutable Team-owned version exists. Team-to-
Organization publication repeats that one-way review. The original Project
record remains Project-owned; publication never carries credentials or a live
handle back into the Project.

### Profile preferences

Profile Preferences are optional, inspectable, local settings such as writing
style or a preferred meeting format. They have visible retention and reset
controls and do not export with a Project. They are not evidence about a
Project and should not be called Project Memory.

### Run context and activity history

Run Context is temporary selected material, scratch observations, and tool
results. It ends or is archived with the Run. Browser activity history, if
offered at all, is a separate privacy-controlled log. Dunton must not capture
all browsing forever, silently send it to a cloud, or promote it to memory
without an explicit source-backed review.

## Quick actions, Skills, and Crafts

These terms address three different levels of reuse:

```text
Quick action = how I ask
Skill        = how Dunton performs a bounded procedure
Craft        = a reusable capability Dunton adds to itself
```

| Concept | Scope | What it contains | Authority rule |
| --- | --- | --- | --- |
| **Quick action** | Profile or Project | A phrase, prompt template, or shortcut | Starts an ordinary scoped request; grants no capabilities. |
| **Skill** | Project, Profile, or Craft | Declared inputs, outputs, steps, validation, and requested capabilities | Requests capabilities at Run time; it does not grant them. |
| **Craft** | Forgehouse catalog, then selected Projects | Versioned declarative capability, optional native surface/data model, and possibly Skills | Never arbitrary executable plugin code; authority remains separately reviewed. |

When a successful interaction is worth keeping, Dunton should offer **Make
this repeatable** and propose the smallest suitable form. A saved phrase is a
Quick action; a bounded repeatable transformation is a Skill; a lasting native
surface, data model, connector behavior, or later automation is a Craft.

The initial capability formats are declarative. They do not gain arbitrary
shell access, generated JavaScript, hidden browser automation, schedules, or
connector authority. See [Forgehouse](08-workshop.md) for the Craft contract.

## Work products are typed Artifacts

**Project Brief**, **Report**, and **Deck** are user-facing output roles over
one generic Artifact model. They share provenance, source references, author,
revision history, status, and Draft → Preview → Commit publication rules. They
are not separate storage systems.

- A **Project Brief** is a durable, versioned current understanding of one
  Project. It is the default payload for a Project Share.
- A **Report** is a time- and audience-specific synthesis or update.
- A **Deck** is a presentation derived from selected Project material and
  references the Brief or Report it came from.

The small "what changed since you were here" presentation remains a
**Re-entry Brief** (or simply **Resume** in the UI). It is a materialized view
of the Project's state, not a second canonical Brief system.

## Run preparation and audit

Before a consequential Run begins, the product should make the selected
Project, selected sources, requested Connection/Binding, requested actions,
and egress policy visible. The capability broker remains the enforcement point
for the existing [permissions model](05-permissions-security-and-egress.md).
Every permitted connection use records the Project, Run, Binding, Connection
identity reference, action, duration, origin/root, result, and confirmation
where required.

## First delivery sequence

1. Typed Artifacts for Project Briefs, Reports, and Decks; selected-source
   draft/review/save flows, with no broad connections.
2. Project Knowledge Library: source-backed Project Memory, explicit low-friction
   intake, local indexes, and authority-free Quick actions.
3. Read-only Connections with explicit Project Bindings and per-Run Grants.
4. Declarative Skills for common outcomes.
5. Later: external writes, schedules, live monitoring, Project Shares,
   Outposts, and generalized Change Sets under the same review model.
6. Collaboration much later: Organization/Team Knowledge Domains, Knowledge
   Links, publication/revocation, entitlement, and a versioned shared-format
   model—not a silent expansion of Project Memory.

### Very late: Forgehouse and Crafts

Forgehouse's cataloged Crafts, conditional Profile adapter grants, and revision
lifecycle come only after the layers above—and after the mature capability
broker, review/audit model, portable format evolution, and Project-composition
flows. A Craft is not needed to deliver the early outcome-led experience.

## Related

- [Domain model](01-domain-model.md)
- [Permissions, security, and egress](05-permissions-security-and-egress.md)
- [Forgehouse](08-workshop.md)
- [Project composition](09-project-composition.md)
- [Knowledge domains and publication](12-knowledge-domains-and-publication.md)
- [Outcome-led Project Home](../product/10-outcome-led-project-home.md)
