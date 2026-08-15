---
page: 05-extension-compatibility
section: shell-foundation
status: proposed
phase: 5
---

# 05 — Extension compatibility and management

## Purpose

In Dunton for Chrome, extension compatibility is the host browser's problem. In
Dunton Browser it becomes **Dunton's product responsibility**
([product/06](../../product/06-extension-vs-browser-capabilities.md)). This page
covers installing, managing, and scoping third-party extensions per Profile,
and the migration question that proof gate D calls an adoption risk.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Installing an extension, opening extension management, switching Profile, or migrating extensions during import. |
| Visible content | Installed extensions for the **active Profile**, their permissions in plain language, their enabled state, and which Profiles each is installed in. |
| Allowed actions | Install; enable or disable; remove; inspect permissions; restrict an extension's site access; install into another Profile explicitly. |
| Identity and route | Extensions are Profile-scoped. Installing in one Profile never installs in another. A Profile switch changes the active extension set, and that change is legible. |
| Preserved data | Extension data belongs to its Profile's storage. It is never copied between Profiles, never read by Dunton, and never enters a Project or DPPS. |
| Durable owner | Browser core owns extension lifecycle, permissions, and storage. |
| Recovery / next state | A failed install names the reason. An incompatible extension is disabled with an explanation rather than silently broken. Removal is confirmed and reversible only by reinstalling. |
| Focus / accessibility | Management is a conventional settings surface: keyboard-operable rows, announced state changes, and no colour-only enabled state. |

## Required states

- **None installed** — a plain empty state; extensions are optional.
- **Installed list** — grouped by Profile scope, with permissions summarized
  honestly rather than as raw manifest strings.
- **Install pending / installed / rejected** — the requested permissions are
  shown before installation, in the named Profile.
- **Per-site access restricted** — a person can narrow an extension's host
  access; the narrowed state is visible on the extension row.
- **Disabled by compatibility** — Dunton disabled it; the reason and any
  recourse are stated. Compatibility-disable information is signed,
  non-executable, and carries no page data.
- **Migrated during import** — extensions imported from another browser are an
  opt-in, separately confirmed data type
  ([00](00-first-run-and-import.md)), reported per item.
- **Dunton's own components** — first-party privileged components are listed
  distinctly and cannot be confused with third-party extensions.

## Boundaries

Dunton never reads another extension's data, storage, or traffic, and never
uses the installed-extension inventory for discovery, recommendation, or
telemetry — a rule inherited from ADR-0011's discovery constraints. An
extension is not a Craft and not a Lens: neither Forgehouse nor the first-party
Lens registry loads third-party executable code through this surface.

## UX laws

- **Miller's Law** — permission lists overwhelm quickly. Summarize honestly in
  chunks rather than dumping raw manifest strings.
- **Jakob's Law** — extension management is a solved surface. Match the
  conventions people already know; the only new concept is Profile scope.
- **Tesler's Law** — per-Profile extension scoping is genuinely more complex
  than a single global list. Absorb that complexity in clear scope labelling,
  not by pretending the list is global.

## Open challenges

- **B13 — settings and isolation density** (shared with 41, 43): single
  settings tree with a Profile scope selector vs per-Profile settings surface
  vs inline-in-context.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Manage third-party extensions per Profile without making Profile
> scope feel like an obstacle, and without ever implying a cross-Profile view.
>
> **Layout.** A conventional extension-management surface, rendered inside the
> winning settings register from **B13**.
>
> **Content.** A Profile with 8 extensions and a Profile with none. Include one
> extension installed in two Profiles, one with restricted site access, one
> disabled by compatibility with its reason, and Dunton's own first-party
> privileged components listed distinctly.
>
> **Audience.** Someone who relies on three specific extensions and will not
> switch browsers if they cannot tell whether those extensions work.
>
> **Variations.** One variation per **B13** option, each showing how a person
> understands *which Profile they are looking at*.
>
> **Must hold.** Profile scope stated in text, not by icon alone. No
> cross-Profile aggregate list. First-party components never look like
> third-party extensions. Permissions summarized in plain language.

## Contract links

- [state contract](state-contract.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [Extension versus browser capabilities](../../product/06-extension-vs-browser-capabilities.md)
- [Site Lenses](../../architecture/11-site-lenses.md)
