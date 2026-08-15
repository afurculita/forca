---
page: 61-project-aware-downloads
section: project-aware-data
status: proposed
phase: 6
---

# 61 — Project-aware downloads

## Purpose

Attribute downloads to the Project and Profile they happened in, and offer —
never impose — attaching a downloaded file to a Project. Local files are
first-class peers of web resources in Dunton's model, so a download is the most
natural bridge between browsing and durable work.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A download starts or completes; the person opens the downloads surface; a Run downloads under a lease. |
| Visible content | Each download's file name, origin, size, status, **Profile**, and Project attribution where one was active. A Run-initiated download names its Run. |
| Allowed actions | Open; reveal in the file manager; retry; cancel; attach to a Project as a Resource explicitly; delete. |
| Identity and route | Downloads are Profile-scoped storage. A download initiated under a lease is attributed to its Run and Profile and is never silently attached to a Project. |
| Preserved data | The file is on disk under the Profile's download policy. It becomes a Project Resource only through explicit attachment, which is a Runtime-owned write with provenance. |
| Durable owner | Browser core owns the download; the Runtime owns any Resource created from it. |
| Recovery / next state | `downloading → complete → optionally attach`; `failed → reason → retry`; `cancelled → partial file handled explicitly`; `Run download → attributed → reviewable in 52`. |
| Focus / accessibility | Conventional downloads surface; progress and completion announced once; attach is a labelled explicit action, never an auto-applied suggestion. |

## Required states

- **In progress** — visible, cancellable, and a close safeguard for any Glance
  it belongs to ([33](33-glance-close-safeguards.md)).
- **Complete, unattached** — the default. A downloaded file is not
  automatically Project data.
- **Attached** — an explicit action creating a Resource with provenance
  recording origin, Profile, and Project.
- **Run-initiated** — attributed to the Run and its lease, visible in the lease
  action log ([52](52-lease-audit-and-revocation.md)), and never auto-attached.
- **Failed / cancelled** — the reason is named and any partial file is handled
  explicitly rather than left as debris.
- **Dangerous file warning** — ordinary browser safety behavior, unchanged by
  any Dunton attribution.
- **Profile-scoped list** — downloads never aggregate across Profiles.

## Boundaries

No download is captured, classified, opened, indexed, or sent to a model
because it completed. Attachment is always a person's explicit act. A Run may
download under a lease but can never attach the result to a Project itself —
that remains a reviewed local write.

## UX laws

- **Jakob's Law** — downloads have a universal grammar. Attribution rides
  along; it does not restructure the surface.
- **Von Restorff Effect** — a Run-initiated download must stand out from a
  person-initiated one. This is the clearest place where provenance matters
  visually.
- **Goal-Gradient Effect** — progress indication on a large download is what
  keeps the person from closing the window it belongs to.

## Open challenges

- **B13 — settings density**: download attribution and location settings.
- **B10 — lease visibility**: a Run's download is a leased action and inherits
  that vocabulary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Connect downloads to the work they belong to, while keeping a
> downloaded file a file until the person says otherwise.
>
> **Layout.** A conventional downloads surface, Profile-scoped, with Project
> attribution and an explicit — never automatic — attach action.
>
> **Content.** A download in progress; a completed **unattached** download (the
> default and most common state); an attached one showing its provenance; a
> **Run-initiated** download attributed to its Run and lease; a failure with a
> reason; a cancelled download with its partial file handled explicitly; and an
> ordinary dangerous-file warning unchanged by any Dunton attribution.
>
> **Audience.** Someone who downloads a contract for one client and must never
> find it filed under another.
>
> **Variations.** Three attach affordances — inline per row, a drop target on
> the Project rail, and a post-download prompt. The prompt variation must be
> judged specifically against "does this nag?"
>
> **Must hold.** Downloads never aggregate across Profiles. Nothing is
> captured, classified, opened, indexed, or sent to a model on completion. A Run
> may download under a lease but can **never** attach the result itself.

## Contract links

- [state contract](state-contract.md)
- [53 — Brokered browser actions](53-brokered-browser-actions.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [Local runtime](../../architecture/03-local-runtime.md)
