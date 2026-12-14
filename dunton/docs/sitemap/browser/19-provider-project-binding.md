---
page: 19-provider-project-binding
section: project-and-profile-context
status: proposed
phase: 5
prerequisites: phase-4 provider binding, BrowserHost proof gate
---

# 19 — Provider Project binding

## Purpose

Turn a selected provider Project — for example, a ChatGPT Project — into a
clear part of Dunton without treating the provider as the owner of the work.
A person can create a new Dunton Project from that selected external Project or
connect it to an existing Dunton Project, then open its selected conversations
as native Thread tabs. The resulting provider Project Binding is a portable
reference/projection; the user can inspect, pause, repair, or remove it.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person explicitly chooses **Connect provider Project**, supplies a provider Project URL/export, or selects an item returned through an authorized, supported provider adapter. Account discovery, browser history, and open tabs never create a Binding. |
| Visible content | The external provider Project name/reference; the proposed Dunton destination; provider/adapter capabilities; direction (`manual`, `inbound`, `outbound`, or supported `bidirectional`); selected Threads; Project metadata, instructions, and files as separate scope; clear source/provenance and health state. |
| Allowed actions | Create a new Dunton Project from the selected source; bind it to an existing Project; select conversation references or Project-level material to add; inspect scope; run an explicit preview/refresh through a granted adapter; pause, repair, unlink, or archive the Binding; open a selected Thread. |
| Identity and route | A provider Project Binding is unrelated to a local origin-to-space rule. A Connection may be available in a Profile but is not authorization to import or continue a chat. Any provider web route resolves through the normal named-space/Browser Context RoutePlan. |
| Preserved data | Dunton Project state, Binding metadata, Thread references, and explicit imports are portable through the Runtime. Connection secrets remain Profile-local; provider cookies, sessions, browser history, and unselected message content are never copied into the Project. |
| Durable owner | Runtime validates and writes Project, Binding, and Resource records; browser core owns the View and external navigation. Any adapter discovery, import, or refresh uses a disclosed capability through Connection → Binding → time-bounded Run Grant; manual URL/export is the no-Connection path. |
| Recovery / next state | `choose source → preview → create/bind → receipt`; `explicit refresh → preview changes → accept selected additions`; `adapter unavailable → manual URL/export path`; `connection lost → disconnected reference, no deletion`; `duplicate source → focus existing Binding`; `unsupported continuation → Thread becomes reference-only`. |
| Focus / accessibility | Source and destination are announced as separate facts; create-vs-bind choice is keyboard-operable and reversible before the Runtime write; mixed import results name each Thread without auto-selecting a destructive remedy. |

## Required states

- **No Binding** — explain the distinction between a Dunton Project and a
  provider Project; offer an explicit URL/export or supported adapter path.
- **Source selected, destination undecided** — show the external Project and
  ask whether to create a Dunton Project or bind an existing one. Selection is
  not a write and does not import conversations.
- **Preview and consent** — state exact direction, capabilities, selected- or
  all-current-Thread reference scope, message/file import scope, and separate
  provider-Project metadata, instructions, and files. Each Project-level item
  is link-only, imported as a provenance-bearing Resource, or proposed as a
  reviewed `DUNTON.md` change; it never overwrites Dunton's constitution. No UI
  calls this "live sync" unless the adapter has a stable, officially supported
  contract for it.
- **Bound / imported** — return a Runtime receipt, show the new or chosen
  Dunton Project, list Thread Resources, and let the person open one as a tab.
  A bulk import adds durable resources; it does not bulk-open tabs.
  Explicitly imported source material may be indexed in Project Knowledge;
  imported or adapter-generated findings remain provenance-bearing proposals
  until a person reviews them.
- **Existing Binding** — one active source identity (provider, resolved
  Connection, and external Project ID) has one canonical Dunton target by
  default. Resolve and focus it rather than creating duplicate Projects or
  conversation Resources on retry. A second target requires an explicit clone
  or independent-import choice with its own preview.
- **Explicit refresh** — a user-invoked, granted pull previews proposed
  additions and changes. An upstream removal, move, or deletion never silently
  removes, archives, or reassigns a local Thread or Project record.
- **Reference-only / manual** — preserve the provider Project and selected
  Thread links with provenance where no continuation/import capability exists.
- **Disconnected / error** — show the last confirmed state, exact limitation,
  safe retry or repair action, and no invented freshness. The Binding can be
  unlinked without deleting the Dunton Project or its explicitly imported work.
- **Externally deleted / inaccessible** — retain the Dunton Project and all
  local records. Mark the Binding unavailable and let the person decide whether
  to archive it or change its external reference.

## Boundaries

This page is not account-wide provider discovery, a cookie/session inspector,
or a consumer-provider synchronization promise. It cannot infer a Project from
an open provider tab, copy a provider Profile, or turn an available Connection
into ambient model authority. It never makes the provider Project canonical,
and it never treats a Thread's external history as portable Project data unless
the person explicitly imports it with provenance. Adapter discovery, import,
refresh, and Dunton-managed continuation use a scoped Run Grant; ordinary
user-authored messages in a provider page are not a route for Dunton context or
authority.

A provider Project Binding is also not a general document Destination Binding.
Use [25](25-project-export-and-sync-destinations.md) to export/mirror selected
Dunton records to Notion or another destination. A provider import follows this
page's source/continuation rules; an external destination import follows the
separate provenance, fidelity, drift, and receipt contract.

## UX laws

- **Tesler's Law** — mapping two Project systems has irreducible complexity.
  The preview absorbs it visibly rather than hiding a consequential merge.
- **Goal-Gradient Effect** — a multi-Thread import shows bounded progress and
  per-item outcomes without obscuring the create/bind decision at its start.
- **Peak–End Rule** — repair and disconnection states define trust more than a
  perfect first import. End with a clear durable result and one safe next step.

## Open challenges

- **B4 — switcher form factor**: determines whether the bind/create choice
  begins in Project Home, the rail, or the command surface.
- **B16 — conversation tab identity**: binding result must make it obvious
  which Threads will become native tabs without provider branding taking over.
- **B13 — settings density**: long-lived Binding health and repair must remain
  inspectable without creating a second hidden settings hierarchy.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make the connection between a ChatGPT-style Project and a Dunton
> Project feel useful and unsurprising: the person sees exactly what will map,
> what remains external, and how its conversations will become tab-capable.
>
> **Layout.** Show Project Home/rail context, a source-selection step, a
> create-or-bind destination step, a scope preview, and a post-import project
> state with the new Thread rail. Render the same flow for an official
> read-only adapter and a manual/reference-only path.
>
> **Content.** Use a source Project with 18 conversations, three selected for
> import, one unavailable, and one already linked elsewhere. Include Project
> instructions and files as distinct preview rows, plus a broken connection
> after a successful initial import and an explicit refresh that proposes (but
> does not apply) an upstream deletion.
>
> **Audience.** Someone who has accumulated valuable work in a provider Project
> but wants it organized with their browser, files, and other Project material.
>
> **Variations.** Try one variation for each **B4** entry surface and each
> **B16** thread-identity treatment. In every variation, put the external
> source, Dunton destination, direction, and import scope in a single readable
> hierarchy.
>
> **Must hold.** Provider Project Binding and local origin-to-space rules are visibly
> different. Nothing calls itself bidirectional sync without a supported,
> disclosed capability. Importing Threads never opens all of them as tabs, and
> a broken Binding never deletes the Dunton Project. One active external source
> never silently creates a second Dunton target, and provider instructions/files
> never overwrite Dunton's canonical Project guidance.

## Contract links

- [state contract](state-contract.md)
- [03 — New Tab Project Home](03-new-tab-project-home.md)
- [06 — LLM conversation tabs](06-llm-conversation-tabs.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [DPPS bindings and provider projections](../../specs/dpps-v0.1/09-bindings-and-provider-projections.md)
- [ADR-0017](../../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
