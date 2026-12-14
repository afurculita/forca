---
page: 70-native-lens-views
section: site-lenses
status: proposed
phase: 3A rendered in browser; delivered after Phase 5
---

# 70 — Native Lens Views

## Purpose

Render Site Lenses with the browser's native layout capability — richer reader,
split, transcript workspace, or conversation view — through the **same** Lens
contract the extension uses. The contract does not loosen because the host is
privileged: browser core still owns navigation, Profiles, permissions, and
Browser Contexts ([architecture/11](../../architecture/11-site-lenses.md) §
Dunton Browser).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person invokes **Read with Dunton** on a supported active document. |
| Visible content | The rendered Lens View, the source origin, and a persistent **Return to original**. Source anchors are visible on every generated item. |
| Allowed actions | Read; navigate by anchor; adjust reader density and theme; open in split; return to original; explicitly capture material into a Project. |
| Identity and route | The Lens renders inside the existing Window's Browser Context and named space under its backing Profile. A Lens can never use visual adaptation to bypass a navigation, permission, or Profile decision. |
| Preserved data | The `LensPageProjection` is ephemeral, host-local, tagged `untrusted_web_content`, and discarded on navigation or close. Reader density, theme, and default-use settings are host-local preferences set per Profile, per space or per site; the most specific wins ([ADR-0016 amendment 2026-11-04](../../decisions/ADR-0016-site-lenses.md)). Never portable Project state. |
| Durable owner | The Runtime authorizes `browser.read_visible` for one exact document and records the receipt; browser core owns the View. `authority` is `both`. |
| Recovery / next state | `invoke → authorized → projection → rendered`; `navigate or close → projection discarded`; `denied → explain the route sensitivity`; `extractor mismatch → fall back to the original, never to a partial render`. |
| Focus / accessibility | Focus enters the Lens View; Escape and **Return to original** are always available; anchors are keyboard-traversable; reduced motion is respected. A Lens must improve accessibility over the source page, never degrade it. |

## Required states

- **Not available** — the route is unsupported, sensitive, or blocked by the
  classifier. Say which, and offer nothing further.
- **Authorized and rendering** — one document, one epoch, with an audit
  receipt recording origin, route sensitivity, duration, and actor.
- **Rendered, reversible** — **Return to original** is always one action away.
- **Split Lens** — the browser's native advantage: source and Lens side by
  side ([15](15-splits-and-layout.md)) in the same Window/context, both
  labelled with their named space and backing Profile.
- **Anchored** — every generated item that summarizes or rearranges source
  material retains an anchor resolving back to the original section, comment,
  citation, or timestamp.
- **Navigated away** — the projection is discarded; nothing persists.
- **Captured** — an explicit, separate action creating a Resource with
  provenance. Reading and saving are independent: a person may read without
  saving and save without opening a Lens.

## Boundaries

No background scanning, persistent site adaptation, page-to-model transfer,
adapter network access, account action, or Project write occurs because a Lens
opened. Lenses have no arbitrary network access; a provider or model request
uses `network.send` under a Run Grant. Renderer modules are Dunton-owned and
allow-listed; the registry never loads remote executable code or arbitrary CSS.
An AI Lens feature is a presentation of a normal selected-source Run, not a new
adapter privilege. Community Lens authoring is not in scope.

## UX laws

- **Aesthetic–Usability Effect** — a Lens is explicitly a promise of "a
  beautiful, source-anchored way to read". This is the one page in the folder
  where visual craft *is* the feature.
- **Law of Prägnanz** — a reader's job is to reduce a page to its clearest
  possible form without losing its structure.
- **Jakob's Law, at the boundary** — **Return to original** must always be one
  obvious action away; a reader that traps you has broken the web's contract.
- **Von Restorff Effect** — generated or rearranged material must be
  distinguishable from source material at a glance, and not by an edge stripe.

## Open challenges

- **B12 — lens reading register** (primary): full replacement vs split
  source/Lens vs overlay reader.
- **B11 — split controls**: the split register is shared.
- **B15 — theme and density**: reader density and theme are Profile-local
  preferences and belong in the Tweaks panel.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** The most beautiful reading surface in the product — and the most
> disciplined about staying anchored to its source.
>
> **Layout.** Render the browser's native advantage: a **split** with the source
> page and the Lens View side by side, both labelled with their identity, as
> well as the full-replacement and overlay registers.
>
> **Content.** A long Wikipedia article: typography, hierarchy, table of
> contents, infobox and citation navigation, visible source anchors, and a
> persistent **Return to original**. Then a Hacker News discussion: readable
> comment hierarchy, branch controls, orientation, permalinks. Also render the
> unavailable state for a sensitive route, and the extractor-mismatch fallback
> to the original.
>
> **Audience.** A reader who currently uses a third-party reader extension and
> would switch browsers for a better one.
>
> **Variations.** One variation per **B12** option, each shown with both content
> types. Include reader density and theme as live Tweaks-panel axes.
>
> **Must hold.** Every generated item retains a resolvable source anchor. The
> projection is ephemeral, `untrusted_web_content`, discarded on navigation or
> close. Reader preferences are Profile-local, never portable Project state.
> The Lens must **improve** accessibility over the source page. No background
> scanning, no page-to-model transfer, no network access, no Project write
> because a Lens opened. Reading and saving stay independent.

## Contract links

- [state contract](state-contract.md)
- [15 — Splits and layout](15-splits-and-layout.md)
- [Site Lenses](../../architecture/11-site-lenses.md)
- [ADR-0016](../../decisions/ADR-0016-site-lenses.md)
- [Site Lens foundation charter](../../features/site-lens-foundation/README.md)
