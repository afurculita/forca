---
page: 61-project-aware-downloads
section: project-aware-data
status: proposed
phase: 6
---

# 61 — Project-aware downloads

## Purpose

Keep downloads Profile-scoped while offering — never imposing — attachment of a
downloaded file to a Project. Browser Core may show the local space in which a
download began, but that is explanatory Browser-local state: spaces on the same
Profile share the download policy and list, and no Profile/space data becomes
portable Project provenance.

Local files are first-class peers of web resources in Dunton's model, so a
download is a natural bridge between browsing and durable work. It remains a
file until the person explicitly attaches it.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A download starts or completes; the person opens one Profile's downloads surface, directly or through **Search Downloads** in Library; a Run downloads under a lease. |
| Visible content | Each download's file name, origin, size, status, Profile, and local source-space/Project attribution when known. A Run-initiated download names its Run and bounded lease. |
| Allowed actions | Open; reveal in file manager; retry; cancel; attach to a Project as a Resource explicitly; delete; after successful attachment, optionally **Open in capture space** when a local hint remains available. |
| Identity and route | Downloads are Profile-scoped storage. Space attribution does not partition them. A download initiated under a lease is attributed to its Run and Profile; it is never silently attached or routed into a Project. |
| Preserved data | The file remains on disk under the Profile's download policy. Explicit attachment creates a Resource through the Runtime. Its DPPS provenance records semantic source/capture facts, never Profile, space/Context, or Window identity. |
| Durable owner | Browser Core owns the download record and local reopening hint; the Runtime owns any attached Resource. |
| Recovery / next state | `downloading → complete → optionally attach`; `attach → Runtime receipt → optional local capture-space hint`; `failed → reason → retry`; `Run download → attributed → reviewable in 52`; `Profile deleted → Profile-local records/hints destroyed`. |
| Focus / accessibility | Conventional downloads surface; progress/completion announced once; attach and the optional capture-space action are labelled explicit actions, never auto-applied suggestions. |

## Required states

- **In progress** — visible, cancellable, and a close safeguard for any Glance
  it belongs to ([33](33-glance-close-safeguards.md)).
- **Complete, unattached** — the default. A downloaded file is not Project
  data, and its local source space does not change that. It also stays out of
  Library ([62](62-profile-library-and-bookmarks.md)): a download joins
  Library only when the person keeps it or attaches it.
- **Search from Library** — Library always shows a **Search Downloads** line
  beside its results. Choosing it opens this surface with the Library query
  already filled in. This page stays the one place that lists every download.
- **Profile-scoped list** — downloads never aggregate across Profiles. Multiple
  spaces on one Profile share the same list and download policy; a local space
  label explains origin but does not form a separate list or storage partition.
- **Attached** — an explicit Runtime-owned Resource write. The durable Resource
  contains semantic source provenance and Project association only; it contains
  no Profile ID/name, Browser Context/space ID, Window ID, or derived
  equivalent.
- **Local capture-space hint** — only after a successful Runtime Resource
  receipt, Browser Core may keep this device-local sidecar:

  ```ts
  type ResourceSpaceOrigin = {
    projectId: string;
    resourceId: string;
    originSpaceId: string; // opaque Browser-Core-only Context reference
    capturedAt: string;
  };
  ```

  It is not a DPPS field, Resource extension, Event, Runtime input, model
  context, export, sync item, collaboration datum, or routing rule. It permits
  an explicit **Open in capture space** affordance only; it is never a resolver
  tier or an automatic cross-Profile route.
- **Capture-space reopening** — opening a Resource from a View inherits that
  View's space. Working Set/Project resume chooses one destination space before
  opening Resources. A local hint may offer an explicit named capture space;
  without it, including on another device, choose/default a destination or ask.
- **Capture space unavailable** — during temporary Profile unavailability the
  hint is suspended and not offered. It becomes usable only if the exact Profile
  returns; Browser Core never re-points it.
- **Profile deletion** — the deletion preflight names local
  `ResourceSpaceOrigin` hints and Profile-local download records that will be
  destroyed. Confirmation destroys them atomically; attached portable Resources
  survive without an orphaned capture-space assertion. Downloaded user files
  follow the deletion choice stated in [43](43-per-profile-isolation.md).
- **Run-initiated** — attributed to its Run and lease, visible in the lease
  action log ([52](52-lease-audit-and-revocation.md)), and never auto-attached.
- **Failed / cancelled** — name the reason and handle any partial file
  explicitly rather than leaving debris.
- **Dangerous file warning** — ordinary browser safety behavior, unchanged by
  Dunton attribution.

## Boundaries

No download is captured, classified, opened, indexed, or sent to a model
because it completed. Attachment is always an explicit person action. A Run may
download under a lease but can never attach the result to a Project itself —
that remains a reviewed local write.

`ResourceSpaceOrigin` is an opaque Browser-Core convenience, not a
Profile-linked Project record. It never crosses the Browser/Runtime boundary.
A person may use its visible named-space affordance to choose a destination
through normal RoutePlan resolution, but the sidecar itself is not passed on.
It is deleted with its permanently deleted origin Profile and never survives as
a tombstone or repair candidate.

## UX laws

- **Jakob's Law** — downloads have a universal grammar. Attribution rides
  along; it does not restructure the surface.
- **Von Restorff Effect** — a Run-initiated download must stand out from a
  person-initiated one. It is the clearest place where lease provenance matters.
- **Goal-Gradient Effect** — progress indication on a large download keeps the
  person from closing the Window it belongs to.

## Open challenges

- **B13 — settings density**: download attribution, retention, and deletion
  scope.
- **B10 — lease visibility**: a Run's download is a leased action and inherits
  that vocabulary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Connect a download to its work without turning the file into
> Project data or leaking the Chrome environment into portable provenance.
>
> **Layout.** A conventional downloads surface scoped to `Work Profile`, with
> a local source-space column explained as shared-Profile context, an explicit
> attach action, and no cross-Profile list.
>
> **Content.** Include download in progress; complete unattached; attached with
> semantic Resource provenance; a local `Open in capture space` option after a
> successful receipt; a Run-initiated download; failure/cancellation; temporary
> Profile loss; and Profile deletion naming destroyed local hints but preserving
> the portable Resource.
>
> **Audience.** Someone who downloads a client contract and must not find it
> filed under another client — or assume two spaces on the same Profile isolate
> the underlying download.
>
> **Variations.** Compare inline attach, Project-rail drop target, and
> post-download prompt. Judge the prompt specifically against “does this nag?”
>
> **Must hold.** Downloads never aggregate across Profiles. Nothing is
> captured, classified, opened, indexed, or sent to a model on completion. A
> Run cannot attach. Resource provenance never contains Profile/space/Window
> identity; the local capture-space hint never routes automatically.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [60 — Project-aware history](60-project-aware-history.md)
- [62 — Profile Library and bookmarks](62-profile-library-and-bookmarks.md)
- [53 — Brokered browser actions](53-brokered-browser-actions.md)
- [Local runtime](../../architecture/03-local-runtime.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
