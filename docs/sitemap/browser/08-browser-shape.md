---
page: 08-browser-shape
section: shell-foundation
status: proposed
phase: 5
---

# 08 — Browser Shape

## Purpose

Let a person decide how busy Dunton looks and which AI features exist, for a
whole Profile or for one Project. Many people choose a browser to get away
from clutter and AI. For them, "off" has to mean gone, not greyed out. Owned
by [ADR-0034](../../decisions/ADR-0034-browser-shape.md).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Profile settings → Shape; Project settings → Shape; the first-run offer ([00](00-first-run-and-import.md)). |
| Visible content | Interface level (Minimal / Standard). Two master switches, **Answers** and **Acts**, each with one plain sentence. Under each master, a collapsed list of its per-feature switches with a one-line description of what each does and where it runs. In Project settings, each row shows the Profile's value and offers only "inherit" or "off". |
| Allowed actions | Pick Minimal or Standard. Turn a master or any feature switch on or off (Profile). Set a master or feature switch to off (Project). Expand or collapse the detail under a master. |
| Identity and route | Changes apply to the current Profile or Project only. Every open window of that browsing space updates at once. No navigation or routing change. |
| Preserved data | Profile values are Profile-local. Project values live with the Project. Whether the Project's AI setting travels on export is an [open question](../../features/browser-shape/open-questions.md). |
| Durable owner | Browser core owns the Interface level. The Runtime owns switch values and enforces them. |
| Recovery / next state | `on → off` takes effect before that feature's next request; its running Runs stop. `off → on` makes the feature appear. It still asks for Tier 1 consent and Run Grants as usual. |
| Focus / accessibility | Each switch is a real toggle with its state announced. A master shows a mixed state when its features disagree. Turning anything off asks for no confirmation, because it only makes things safer. |

## Required states

- **Minimal browser** — tabs, address bar, and ordinary browser controls. One
  Project button opens the Project UI. The space label, Full access
  indicator, remembered-consent indicator, and security indicators stay.
- **Standard browser** — the full chrome from
  [02](02-browser-chrome-anatomy.md), minus UI for any AI feature that is off.
- **Profile Shape settings, all AI off** — the calm default for a person who
  picked "Just a browser".
- **Profile Shape settings, Answers on / Acts off** — the result of picking
  "Projects and AI" at first run. Both detail lists collapsed.
- **Profile Shape settings, mixed** — a master expanded, some of its
  features on and some off, the master showing a mixed state.
- **Project Shape settings under an AI-on Profile** — this Project turns
  Threads off. The row shows "Profile: on · This Project: off".
- **Project row locked by the Profile** — the Profile has a switch off. The
  Project row shows it as off and explains that the Profile sets the limit.
- **Refused request receipt** — an outside agent asked for a model while its
  switch was off. The receipt names the feature, the caller, and the time.

## Boundaries

The Shape never changes routing, Profiles, or Run permission modes
([ADR-0033](../../decisions/ADR-0033-run-permission-modes.md)). Minimal never
hides identity or safety indicators. Nothing outside Dunton's settings UI can
turn a switch on. An update never turns a switch on.

## UX laws

- **Hick's Law** — the first-run offer has three choices, and Settings shows
  two masters. The per-feature list stays collapsed for people who want it.
- **Jakob's Law** — Minimal must feel like the plain browsers people already
  use, not a stripped-down Dunton.
- **Aesthetic–Usability Effect** — an AI-off browser must look complete, not
  like a browser with holes where features were removed.

## Claude Design prompt

> **Goal.** A person sets how Dunton looks and which AI features exist, for a
> Profile or one Project, and trusts that "off" means gone.
>
> **Layout.** Show four frames: (1) Minimal browser chrome with a real page
> open; (2) Standard browser chrome with every AI feature off, so no empty
> slots show; (3) Profile Shape settings with the Interface choice and two
> master switches, **Answers** (on, collapsed) and **Acts** (off, expanded to
> show its four features); (4) Project Shape settings under an AI-on Profile,
> with one feature row locked off by the Profile.
>
> **Content.** Master names: *Answers — a model replies when you ask* and
> *Acts — a model works on its own*. Feature names under Answers: Project
> Threads, Lens AI, Sweep, Provider conversations. Under Acts: Steward,
> Browser agent Runs, Scheduled Runs, Outside agents. Each feature has one
> plain sentence. The two masters must read as different in kind, not just in
> label.
>
> **Audience.** Someone who left their last browser because it kept pushing
> AI at them.
>
> **Variations.** Two variations of the Minimal chrome: the Project button in
> the toolbar, or the Project button inside the space label.
>
> **Must hold.** The space label and security indicators stay visible in
> Minimal. An off feature leaves no greyed-out button, badge, or hint. The
> Project settings never offer "on" for a feature the Profile has off.

## Contract links

- [ADR-0034](../../decisions/ADR-0034-browser-shape.md)
- [Browser Shape charter](../../features/browser-shape/README.md)
- [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [state contract](state-contract.md)
