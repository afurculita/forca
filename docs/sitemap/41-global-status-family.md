---
page: 41-global-status-family
section: errors
traces-to: skill-mandated global error/status family, translated to extension-native equivalents; F-09, F-12; architecture §8
covers: (family mandate — no S-NN; complements S-33…S-36)
status: draft
---

# 41 — Global Status Family

## Purpose

The mandatory error/status family, translated from web-route codes into
this extension's real dependency failures. These are ambient, system-level
states (vs page 40's in-flow failures): they can greet the user on HUD
open. Each is a designed first-class surface with its own art — never a
generic fallback.

| Canonical | Dunton equivalent | Reality |
| --- | --- | --- |
| `offline` | Network down / native-messaging host lost | Companion process or machine offline |
| `500` | Companion crashed / malformed response | Local helper failed mid-operation |
| `403` | Notion token revoked or permission lost | Keychain credential no longer accepted |
| `404` | Brief/Project/Source record missing | Record deleted or moved in Notion |
| `429` | Notion or provider rate-limited | Backoff required; next safe time shown |
| `503` | Notion API / provider outage | Dependency down; Dunton fine, world isn't |

## Wireframe — shared anatomy (example: 403 token revoked)

```text
┌──────────────────────────────────────────┐
│ ◪ DUNTON                            ✕   │
├──────────────────────────────────────────┤
│        ▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨                  │
│        ▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨ ← I1: per-state │
│                                          │
│  Notion no longer accepts the token      │
│  Reading and writing are paused.         │
│  Everything captured so far is safe.     │
│                                          │
│ ╔══════════════════════════════════════╗ │
│ ║ $ dunton-companion setup notion  ⧉  ║ │
│ ╚══════════════════════════════════════╝ │
│  ▸ Connection details in Settings        │
│                                          │
│  429 variant: "Notion asks us to slow    │
│  down · retry safe at 16:20" + countdown │
│  offline variant: "Working offline —     │
│  captures queue locally" + queued count  │
└──────────────────────────────────────────┘
```

## Content (shared anatomy)

- Illustration zone I1 (per-state variants of one family)
- Fact headline naming the exact dependency + what is paused
- Preservation line (always second)
- One recovery action fitted to the state: relink command (403), retry
  (500/offline), countdown + auto-safe-retry-on-open (429), status note
  (503), locate-or-repick record (404)
- Settings link for detail (page 51 is the diagnostic home)

## States

- **offline** — HUD remains usable for tray review; captures queue locally
  with visible count; never silently sends on reconnect (user confirms).
- **500 companion** — retry + "report detail" (local log path); repeated
  crash suggests reinstall command.
- **403** — relink flow via terminal command (credentials never enter the
  HUD); writes/reads paused, not broken.
- **404 record missing** — names the missing record ("Kitchen Flooring
  Brief not found"); offers re-pick Brief or open Notion trash.
- **429** — countdown to safe retry; queued work waits; no hammering.
- **503** — dependency status note; distinguishes Notion-down from
  provider-down; tray/local features stay alive.
- Each × (docked / floating / drawer) × (light / dark) × reduced-motion.

## UX laws

- **Aesthetic-Usability** — these are the moments users screenshot; craft
  here disproportionately builds trust.
- **Jakob's Law** — recovery patterns mirror macOS system-status
  conventions, not web 404 tropes.
- **Peak-End (protective)** — a session that ends in 503 should still end
  with "your work is safe", not a dead end.

## Do not

- No blame, no panic, no "Oops!". No apologizing twice.
- Never a shared generic illustration — each state gets its own art from
  one family.
- 429 must never offer a manual "retry now" that violates the backoff.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Design a six-member family of ambient system-status surfaces
> (offline, 500, 403, 404, 429, 503 — extension-native equivalents) that
> read as one calm system: fact, preservation, one recovery action.
>
> **Layout.** Full-body sidebar state per wireframe (these can be the
> first thing seen on HUD open); floating-HUD and drawer compressions;
> shared anatomy across all six with per-state illustration + copy.
>
> **Content.** Real copy per the states list above — e.g. 403 `Notion no
> longer accepts the token / Everything captured so far is safe` + relink
> command; 429 countdown `retry safe at 16:20`; offline queued-capture
> count.
>
> **Audience.** User arriving with intent, meeting a wall. Recovery action
> keyboard-first; countdowns announced politely; reduced-motion variants
> for any animated art.
>
> **States to design.** All six, each with 2–3 copy/illustration
> directions, × both themes × three layouts × reduced-motion.
>
> **Variations to explore.** 3–5+ family-level takes: (A) illustration-led
> as drawn, (B) instrument-panel-led (status meters, small art), (C)
> text-led typographic statements (no art, type as the design). The chosen
> direction must scale across all six without becoming a template rubber
> stamp.
>
> **UX-law anchors.** Aesthetic-Usability (trust via craft at the worst
> moment); Jakob (system-status, not web-error, conventions).
>
> **Do not.** No "Oops"; no generic shared art; no backoff-violating
> retry.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../architecture.md` §8;
> page 40 for the in-flow siblings.

## Illustration prompts

> **Read `./_design-context.md` → "Imagery & illustration direction" first.**
>
> **Illustration I1 — per-state family (six related pieces)**
>
> - **Role.** Give each system state a distinct, instantly readable visual
>   while proving they belong to one calm family.
> - **Subject.** One instrument-world metaphor per state: offline = signal
>   instrument at rest; 500 = a tool laid down for repair; 403 = a key and
>   a changed lock; 404 = an empty catalog slot, card in hand; 429 = a
>   metronome/pressure-valve pacing itself; 503 = weather over
>   infrastructure, shelter intact.
> - **Mood.** Composed; mild dry wit allowed; "your work is safe"
>   throughout.
> - **Style anchors.** Inherit from `_design-context.md`.
> - **Explore boldly.** 4–6+ family concepts (not per-state one-offs) —
>   different metaphor systems entirely; surprise us; avoid literal broken-
>   plug clichés unless reinvented.
> - **Constraints (few, hard).** Square-ish ~4:3; legible at 200px in a
>   360px sidebar; light + dark variants; six pieces must share a system;
>   no text.
> - **Do not.** No crying mascots, no skulls, no gradient mush, no robots.
> - **Deliver.** Contact sheet per family concept (all six states shown).

## Cross-references

- Architecture §8; spec §4 F-09/F-12
- Related pages: 40-errors-resilience, 51-settings-health, 00-first-run-connection
