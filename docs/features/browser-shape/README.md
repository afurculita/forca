---
title: Dunton — Browser Shape
type: charter
app: dunton
feature: browser-shape
delivery_status: proposed
date: 2026-09-11
surface: browser + Chrome extension + Runtime
depends_on: [runtime-policy-and-consent]
owns_adr: [ADR-0034]
requires_adr: [ADR-0004, ADR-0016, ADR-0024, ADR-0030, ADR-0033]
tags: [charter, browser, shape, minimal, ai-optional, settings]
---

# Browser Shape

## Outcome

A person chooses how Dunton looks (Minimal or Standard) and which AI features
exist, per Profile and per Project. An AI feature that is off leaves no trace
on screen and cannot run a model.

## Delivery boundary

The Runtime enforces AI Feature Switches at the one point where model calls
and provider egress are already checked
([runtime-policy-and-consent](../runtime-policy-and-consent/README.md)). The
Interface level is presentation only and is owned by each surface. This
charter owns the switch list, the scope rules, and the first-run offer. Each
AI feature's own charter owns its "off" state.

## AI Feature Switches (v1 list)

Two master switches. A feature is on only when its master and its own switch
are both on. "Projects and AI" at first run turns on **Answers** and leaves
**Acts** off.

### Master: Answers — a model replies when asked

| Switch | Feature charter | What "off" removes |
| --- | --- | --- |
| Project Threads | [project-threads](../project-threads/README.md) | Every Thread tier, including Tier 0 local-model answers; the Thread side panel and HUD entry |
| Lens AI | [site-lens-foundation](../site-lens-foundation/README.md) | Article questions, generated timelines, summaries. Lens reading stays. |
| Sweep | [sweep-wedge](../sweep-wedge/README.md) | Cited research synthesis Runs |
| Provider conversations | [provider-conversations](../provider-conversations/README.md) | Dunton's binding of AI chat tabs. The sites still open as ordinary pages. |

### Master: Acts — a model starts or continues work on its own

| Switch | Feature charter | What "off" removes |
| --- | --- | --- |
| Steward | [runtime-policy-and-consent](../runtime-policy-and-consent/README.md) (owns [ADR-0006](../../decisions/ADR-0006-steward-and-isolated-workers.md)) | The resident per-Project agent. DUNTON.md already says a Project "may have" one; off resolves that to "no". |
| Browser agent Runs | [browser-agent-runs](../browser-agent-runs/README.md) | Agent Runs that drive the browser |
| Scheduled Runs | [scheduled-runs](../scheduled-runs/README.md) | Runs that start on a schedule |
| Outside agents | [agent-control-surface](../agent-control-surface/README.md) | CLI and MCP clients starting Runs |

Rules for new rows: a new AI feature picks one group and adds its row before
it ships. It arrives off in every Profile
([ADR-0034](../../decisions/ADR-0034-browser-shape.md) item 10). A feature
that both answers and acts goes under **Acts**.

## Acceptance criteria

- A feature whose own switch is on but whose master is off behaves as off.
- With both masters off, a full walk of the browser and extension finds no AI
  button, menu item, hint, placeholder, or prompt, and no model process or
  provider connection starts.
- A model request for a feature whose switch is off is refused by the Runtime
  and leaves a receipt, even when the request comes from a CLI or MCP client.
- If the switches cannot be read, every AI feature behaves as off.
- A Project set to "off" stays off in a Profile set to "on". A Project can
  never turn on a feature its Profile has off.
- Turning a switch off stops that feature's running Runs before their next
  request.
- Only a gesture in Dunton's settings UI turns a switch on.
- Minimal still shows the space label, the Full access indicator, the
  remembered Tier 1 consent indicator, and browser security indicators.
- The first-run offer never blocks browsing. Until it is answered, the shape
  is Minimal with every switch off.

## Contract links

- [ADR-0034](../../decisions/ADR-0034-browser-shape.md)
- [Sitemap 08 — Browser Shape](../../sitemap/browser/08-browser-shape.md)
- [Sitemap 00 — First run and import](../../sitemap/browser/00-first-run-and-import.md)
- [Open questions](open-questions.md)
