---
title: Dunton — Extension HUD — architecture
type: architecture
app: dunton
feature: extension-hud
status: draft
date: 2026-08-20
surface: extension
---

# Architecture — Extension HUD

Specifies the presentation seam for
[ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
in the extension host, over the Thread model of
[ADR-0024](../../decisions/ADR-0024-central-project-threads.md).

## 1. Host-neutral Project-surface seam

```text
HUD (extension)  ─┐
side panel       ─┼──► typed Project-surface operations ──► Runtime
New Tab          ─┤
native workbench ─┘   (Browser, later — same operations, mounted natively)
```

HUD and side panel invoke **identical** typed operations. Chrome APIs never
enter shared UI, which is what lets the Browser mount the same operations
natively rather than running the MV3 HUD.

## 2. Lifecycle

Summoned only by explicit toolbar or hotkey action. Contained to the current
page. Close, Escape, and navigation remove page UI **and listeners** — no
cross-navigation persistence, no ambient presence.

No HUD or injection occurs before an explicit invocation. There is no static
`<all_urls>` permission.

## 3. What the HUD may show

| Shown | Never shown |
| --- | --- |
| Runtime-confirmed durable Project facts | Page body text |
| Objective, Resource and Working Set summaries | Browsing history, bookmarks, cookies |
| Re-entry facts, local capture/restore receipt | Form values, account data |
| Binding state | Inferred or ambient context |

A current page's identity appears **only** inside the explicit capture
confirmation — never as implicitly captured page context.

## 4. The command surface

Per ADR-0021, the command box names its mode, Project, and scope before it
reads, writes, or runs. The HUD presents it; it adds no authority of its own.
Reserved command namespaces do not exist —
[bangs](../dunton-bangs/README.md) are navigation and stay out of this surface.

## 5. Thread presentation

The HUD centres the active Project Thread — history, source chips, composer, and
the remembered-consent indicator — per
[project-threads](../project-threads/README.md). **The HUD presents the Thread;
it adds no conversation authority.** Tier gates belong to the Thread model, and
HUD acceptance does not by itself enable a provider, model, or Run.

## 6. Empty and failure states

Empty, stale, and unavailable states say what is absent or preserved. They never
invent a Project summary, recent browsing, or a suggested model task. Narrow
layouts remain usable without losing a pending selection.
