---
slug: browser-action-hud
status: historical-provenance
date: 2026-08-07
relocated: 2026-08-20
---

> **Historical provenance — not an implementation contract.**
>
> This is the original discovery document for the product, written under the
> working name *Browser Action HUD*. Its "Sweep Space → Notion" wedge became
> [sweep-wedge](../../sweep-wedge/README.md); its broader direction was
> re-derived into the current platform by
> [wedge-rederivation](../README.md).
>
> Three of its conclusions were later **reversed** and must not be read as
> current truth:
>
> | Then | Now |
> | --- | --- |
> | "Notion stays" as the source of truth | Dunton owns the canonical Project; providers are Bindings or projections ([ADR-0003](../../../decisions/ADR-0003-dunton-owns-canonical-project.md), [ADR-0005](../../../decisions/ADR-0005-local-first-portable-folder.md)) |
> | The founder's local Claude Code / Codex CLI *is* the brain | Executors are replaceable adapters behind the Agent Gateway ([ADR-0008](../../../decisions/ADR-0008-integrate-agent-harnesses.md), [ADR-0031](../../../decisions/ADR-0031-dunton-protocol-architecture.md)) |
> | Personal tool economics, no multi-user auth | One platform, two surfaces, with a real permission and consent model ([ADR-0002](../../../decisions/ADR-0002-one-brand-two-surfaces.md), [ADR-0007](../../../decisions/ADR-0007-native-runtime-and-capability-broker.md)) |
>
> Its companion-process constraint, recorded below as undecided, was settled as
> the Native Messaging host plus Dunton Desktop pairing
> ([ADR-0011](../../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)).
>
> Relocated here on 2026-08-20 from an otherwise-empty
> `features/browser-action-hud/` folder that had no charter, index entry, or
> owning decision.

# Dunton — Browser Action HUD (working name)

Browser extension providing a Vauly-style HUD/sidebar that runs configurable AI
actions against the current browsing context (tabs, Space, page, selection) using
the founder's **local** Claude Code or Codex CLI as the brain, and writes durable
findings to a portable source of truth (Notion).

## Demand reality

Founder-personal, recurring daily. Three concrete recurring moments (all
confirmed 2026-08-07):

1. Tab-hoarding in an Arc Space → manual copy-paste of findings into Notion.
2. ChatGPT/Claude produce good research, but bridging it into Notion is manual.
3. On phone, desktop research context is trapped in open tabs — unreachable
   from ChatGPT/Claude mobile.

## Status quo

- **Open tabs ARE the database.** The Space's tab set is the state; when Arc
  archives tabs, the state is lost. Nothing browsed by hand survives into Notion.
- The AI-research leg partially works today: founder asks Claude/ChatGPT
  (Notion connectors) to save *their own* research findings organized into
  Notion. The gap is everything the founder browsed personally.

## Desperate user

The founder — but critically, **no single Space is the acute one**. The killer
feature is per-context awareness itself: the HUD knowing "you're in House mode
now" and acting accordingly. The pain is uniform across house research,
interview prep, and product research; the switching cost is the product.

## Narrowest wedge

**One action: "Sweep Space → Notion."** HUD button + hotkey: collect the current
window's tabs, hand them to the local agent (Claude Code / Codex CLI) with a
per-Space prompt, agent reads/analyzes the pages and writes organized findings
into the correct Notion workspace page. No chat, no action library — one verb
done well, daily-usable from day one.

## Observation evidence

Revealed frequency: the "end of session, tabs full, findings unsaved" moment
occurs **daily or near-daily (5+ times/week)**, across multiple Spaces. This is
not a burst pattern tied to one project.

## Future fit

Founder direction (2026-08-07): **think bigger than a personal one-off.**
Target shape:

- **All browsers**, not Arc-only (Chromium family first; Arc = Chromium so the
  wedge already runs there; Firefox later if ever needed).
- **Action platform**: many actions, including personalized, user-configurable
  ones — actions-as-data (name, trigger, context collector, prompt, destination),
  same philosophy as Vauly's menus-as-data HUD platform.
- Personal tool economics for now (like Vauly: no launch pressure, no
  multi-user auth), but architected so the action model and the local-agent
  bridge don't need a rewrite if it ever ships publicly.
- Possible ecosystem dividend: the extension ↔ local-agent bridge is reusable
  (avocabo/extension is the in-repo MV3 + backend-auth reference).

## Source of truth decision

**Notion stays.** Both ChatGPT and Claude have first-party Notion connectors on
phone + desktop — exactly the "readable everywhere by both AIs" requirement. No
alternative store matches that without custom MCP hosting per device. The
extension's local agent writes via Notion API/MCP.

## Key technical constraints (captured for the next layer)

- MV3 cannot spawn processes → local-agent access requires a **companion
  process**: native messaging host, localhost daemon (HTTP/WS), or Claude Agent
  SDK server. This choice shapes everything; undecided.
- Arc does not expose Spaces to extensions directly (`chrome.tabs` sees
  windows/tab groups, not Spaces) → per-context detection is a design problem
  (window-based heuristics, manual context picker, or profile mapping), not a
  given.
- In-repo prior art: `apps/avocabo/extension` (shipped MV3 scaffold,
  Read-this-for-me, bearer-token auth to backend, 2026-06-29).

## Verdict

**validated** — daily-frequency founder pain, wedge is one well-defined verb,
technical seams identified, store decision made.

## Next step

Brainstorm/design round on the action-platform architecture (agent bridge
choice, context detection, actions-as-data schema), then `/to-prd` for the
sweep-action wedge. Market research layer skipped deliberately — the user is
the founder; competitive scan optional later if it goes public.
