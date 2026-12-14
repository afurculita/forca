---
title: Dunton — Platform navigation adapters — architecture
type: architecture
app: dunton
feature: platform-navigation-adapters
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Platform navigation adapters

Specifies the seams accepted in
[ADR-0028](../../decisions/ADR-0028-platform-navigation-adapters.md).

## 1. Where the adapter sits

```text
Stage 0 hazards
   │
   ▼
URL resolution ─────────────────────────────┐
   bang resolver                            │  ◄── the adapter is a step
     └─► platform adapter expansion         │      INSIDE this stage
   │                                        │
   ▼                                        │
one validated HTTPS URL + explanation ──────┘
   │
   ▼
RoutePlan (+ Stage 1 diversion)   ◄── owns space and placement
   │
   ▼
Attention Gate  ──►  navigation
```

**The stage boundary does not move.** Resolution still emits a URL; RoutePlan
still owns placement. The adapter inherits ADR-0026's prohibition list unchanged.

## 2. Support classes

| Class | Encoded into the URL? | Requires |
| --- | --- | --- |
| `documented` | Yes | First-party docs defining the behaviour or an API-independent URL contract, plus fixtures |
| `verified` | Yes | A dated fixture across supported host and locale states, health checks, and a plain-route fallback |
| `advisory` | **No** | Explained only, visually and textually distinguished |
| `unsupported` | No | Hidden or stated unavailable |

**Automatic degradation:** a `verified` capability whose fixture has not been
revalidated within one release window becomes `advisory`. It does not keep
claiming an encoding it can no longer prove.

## 3. Launch scope

| Platform | v1 |
| --- | --- |
| Google, YouTube, X, Amazon | Encoded controls |
| Facebook, Instagram, TikTok | Plain route + advisory controls only |

Promotion requires passing the same evidence and fallback gates. Breadth is
never the argument.

## 4. Route Sets

Transient View state: an ordered set of at most **five** candidate Route Intents
sharing one unaltered base query. Templates are static and local — never model
judgments. Each navigation is one person action with a fresh RoutePlan. State
expires with the View, writing no Project, history-like record, or causal graph.

RFC-0010's *Find a person or brand* template listed six destinations; it is
trimmed to five, because the cap is a contract rather than a default.

## 5. State ownership

| State | Owner | Lifetime |
| --- | --- | --- |
| Descriptors and core aliases | Versioned browser artefact | Release/update lifecycle |
| Marketplace, locale, favourites, disabled adapters | Active Profile browser settings | Until edited, reset, or Profile deletion |
| Route Intent and Route Set | View | Until navigation, close, or expiry |
| Durable result | Existing Bookmark or Capture to Project | Its owning contract |

Raw queries, Route Intents, and Route Sets are never DPPS, Runtime, Steward,
model, sync, export, or telemetry inputs. Recency stores route **choices**, not
query text.

## 6. Disclosure order

First use of a platform adapter shows the Route Card, per platform per Profile —
including for a recognised ASIN. This extends ADR-0026's unfamiliar-route
disclosure rather than creating a parallel rule.

Two attributed explanation lines, from two stages: the adapter names the URL it
built and distinguishes encoded from advisory; RoutePlan independently names the
space it chose. One merged sentence is not acceptable evidence.
