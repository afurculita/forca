---
page: 14-working-set-restore
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
---

# 14 — Working Set restore

## Purpose

Reopen the Resources a person chooses when re-entering a Project. The contract
is identical to the extension's ([extension/05](../extension/05-working-set-restore.md))
with one browser-native difference: restoration targets a resolved Browser
Context under a resolved Profile, so a restore can put a page back into the
identity it was captured under instead of approximating with tab groups. A
selected conversation Resource restores as a new Thread tab instance in a
local View under the same rules; it never silently restores provider session
state.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Project re-entry, an explicit **Restore Working Set**, or session restore after a restart or crash. |
| Visible content | The Working Set with per-Resource title and safe summary; the destination Project, Profile, and placement; a per-item selection. |
| Allowed actions | Choose which Resources to restore; choose the destination placement (current window, new window, split); cancel mid-restore; retry a failed item alone. |
| Identity and route | Restoration creates new Views in the resolved Browser Context. If the destination Profile differs from the active one, it is named before restoring. A restore never authenticates, and a restored page may legitimately be signed out. |
| Preserved data | Restoration **creates new browser tabs from durable Resource records**, including selected conversation Resources. It does not resurrect old tab processes, browser session state, credentials, provider messages, or form input. Nothing is written to the Project by restoring. |
| Durable owner | Runtime owns the Resource records; browser core owns the Views created. |
| Recovery / next state | `selection → restoring → complete`; `partial → name each failure → retry individually`; `blocked → explain → choose another target`; `canceled → keep what opened`. |
| Focus / accessibility | Focus moves to the first restored View or stays in the chooser on partial failure. Progress and completion are announced once, not per item. |

## Required states

- **Re-entry ready** — the Working Set is available and the destination is
  legible before anything opens.
- **No Working Set** — explain that Resources are captured explicitly and offer
  Project Home.
- **Selection** — restoration is always a deliberate choice; there is no
  restore-everything default that surprises.
- **Target choice** — current window, new window, or split
  ([15](15-splits-and-layout.md)).
- **Restoring** — visible progress, cancellable, with already-opened Views kept.
- **Complete / partial / blocked / failed** — a partial restore names exactly
  which items did not open and why; a blocked item explains the policy or
  identity reason.
- **Cross-Profile destination** — named before restoring, with the option to
  restore into the current Profile instead.
- **Thread reference-only / unavailable** — keep the durable conversation
  Resource, report why live continuation could not open, and offer its external
  reference or a retry without widening permissions.

## Boundaries

A captured Resource is not a live tab, and restoring is not capturing: no
Resource is created, updated, or classified by a restore. No credential is
replayed and no session is reconstructed. Restoration never silently changes
Profile to make a page look logged in.

## UX laws

- **Miller's Law** — a Working Set of 20 Resources exceeds what anyone can
  evaluate as a flat list. Group it, or the selection step becomes a scroll.
- **Peak–End Rule** — a partial restore is the memorable case. Whether Dunton
  feels trustworthy is decided by how the three failures are reported, not by
  how the seventeen successes look.
- **Goal-Gradient Effect** — visible restore progress sustains attention
  through a slow multi-tab reopen.

## Open challenges

- **B4 — switcher form factor**: the selection surface inherits the switcher's
  list grammar.
- **B11 — split controls**: restoring into a split is a placement choice.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Reopen exactly the Resources a person chooses, into the right
> identity, and report partial failure so precisely that they trust it.
>
> **Layout.** Selection first, then progress, then result. The destination
> Project, Profile, and placement are visible **before** anything opens.
>
> **Content.** Working Sets of 4 and 20 Resources. Render a complete restore, a
> partial restore naming three distinct failure reasons, and a blocked item
> explaining an identity or policy reason. Include a cross-Profile destination
> case.
>
> **Audience.** Someone returning to a Project after two weeks who needs their
> reading context back but does not want 20 tabs they did not ask for.
>
> **Variations.** Three selection grammars — a checklist, a grouped compact
> summary, and a full Project view — matching the density trade-off the
> extension explored, but with the browser's native placement options.
>
> **Must hold.** A restored Resource is a **new tab from a durable record**, not
> a resurrected session. No credential replay, no session reconstruction.
> Restoring writes nothing to the Project. A cross-Profile destination is named
> before restoring.

## Contract links

- [state contract](state-contract.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [17 — Central Project workbench](17-project-workbench-copilot.md)
- [15 — Splits and layout](15-splits-and-layout.md)
- [extension/05 — Working Set restore](../extension/05-working-set-restore.md)
