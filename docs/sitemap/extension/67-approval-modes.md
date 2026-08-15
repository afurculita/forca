---
page: 67-approval-modes
section: decision-memory
traces-to: F-29 (Graduated Approval Modes, FQ-4 T3); spec §5.9 S-54, S-55
covers: S-54, S-55
status: deferred
lifecycle: deferred
successor: ../architecture/05-permissions-security-and-egress.md
phase: post-3 (policy evolution)
---

> **Deferred historical concept — not an implementation contract.** The
> current platform uses per-capability, time-bounded grants and explicit
> review. Any simplification into modes must be re-derived after those
> Runtime-enforced controls exist.

# 67 — Graduated Approval Modes

## Purpose

Manual / Confirm / Auto approval levels with revocable per-site
permissions, extending the fixed two-tier v1 policy. Two surfaces: the
settings section inside page 51's panel (S-54) and the always-honest mode
indicator on action/confirmation states (S-55). The companion enforces
modes server-side; the UI's job is legibility of *which* mode acted.

## Wireframe — settings section (S-54) + mode indicator (S-55)

```text
┌──────────────────────────────────────────┐
│ APPROVAL MODES        (in Settings, §51) │
│ Default per action                       │
│  sweep_window    ○ manual ● confirm ○ auto│
│  add_to_brief    ○ manual ○ confirm ● auto│
│  ask_page        ● manual ○ confirm ○ auto│
│  compare_tabs    ○ manual ● confirm ○ auto│
│ Per-site overrides                   2   │
│ ┌ floorco.com    add_to_brief → auto  ✕ ┐│
│ │ forum.diy      sweep → confirm     ✕ ││
│ └──────────────────────────────────────┘ │
│ + add site override                      │
│ Every action is logged with its mode.    │
├──────────────────────────────────────────┤
│ S-55 — indicator on action states:       │
│ ╔══════════════════════════════════════╗ │
│ ║ ◐ Sweeping 12 sources    [confirm]   ║ │
│ ╚══════════════════════════════════════╝ │
│ ✓ Saved to Kitchen Flooring   [auto]     │
│   auto-saved under your floorco.com rule │
└──────────────────────────────────────────┘
```

## Content

- **S-54:** per-action-type default mode (radio triplet per action id);
  per-site override list with revoke ✕; add-override flow; audit
  reassurance line
- **S-55:** compact mode tag on job cards, confirms, and receipts; auto
  receipts name the rule that authorized them ("under your floorco.com
  rule")

## States

- **S-54 defaults** — v1-equivalent starting state (exact appends auto,
  generated confirm) shown as the pre-set baseline, labeled as such.
- **Override add** — site + action + mode picker; takes effect next
  action.
- **Revoke** — immediate; revocation logged.
- **S-55 per mode** — manual (explicit dispatch required), confirm
  (default), auto (receipt names the rule); indicator present on S-21,
  S-23, S-24, S-26 surfaces.
- **Mode conflict clarity** — when a site override differs from the
  default, the action state shows the winning rule.

## UX laws

- **Tesler's Law** — three modes × four actions × site overrides is real
  complexity; the matrix form absorbs it; the indicator keeps runtime
  simple.
- **Feedback loops (P1)** — auto only stays trustworthy because every
  auto act names its authorizing rule.
- **Hick's Law** — exactly three modes; no custom policies.

## Do not

- Never let Auto mode skip the receipt — auto skips *confirmation*, never
  *visibility* (F-29 + F-11).
- Delete/move/share stay outside all modes (spec §6) — no mode unlocks
  them.
- No burying the mode indicator in a tooltip — S-55 is chrome-level
  honest.

## Open challenges

- C9: approval-mode visibility — always-on vs on-deviation vs
  receipt-only.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let the user set Manual/Confirm/Auto per action type with
> revocable per-site overrides — and make every action state honestly
> display which mode (and which rule) is acting.
>
> **Layout.** S-54 as a section of page 51's settings panel (matrix +
> override list per wireframe); S-55 as a compact tag applied to page
> 30/32 surfaces. Design the tag as a system component.
>
> **Content.** Mode matrix for the four action ids; overrides
> `floorco.com add_to_brief → auto`, `forum.diy sweep → confirm`; auto
> receipt copy "auto-saved under your floorco.com rule"; baseline label
> "v1 policy defaults".
>
> **Audience.** Power user graduating from confirm-everything to
> selective trust. Matrix keyboard-navigable; revoke undoable briefly;
> VoiceOver reads mode tags with action states.
>
> **States to design.** S-54 baseline/customized, override add/revoke,
> S-55 across manual/confirm/auto on job + receipt surfaces, winning-rule
> clarity, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) settings matrix as
> drawn, (B) per-action cards with a mode slider, (C) rules-list register
> ("when on floorco.com, auto-save adds"). Materialize C9 for S-55:
> always-visible tag vs deviation-only vs receipt-line. 
>
> **UX-law anchors.** Tesler (matrix absorbs policy complexity); Hick
> (three modes only).
>
> **Do not.** No receipt-free auto; no mode for forbidden verbs; no
> tooltip-buried indicators.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-29;
> `./_challenges.md` C9; pages 30/32/51.

## Cross-references

- Spec §4 F-29, §5.9; decisions.md FQ-4
- Related pages: 51-settings-health, 30-sweep-flow, 32-confirm-save, 50-activity-history
