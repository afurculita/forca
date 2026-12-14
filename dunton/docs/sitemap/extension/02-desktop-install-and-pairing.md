---
page: 02-desktop-install-and-pairing
section: onboarding
status: current-design
phase: 2
---

# 02 — Dunton Desktop install and pairing

## Purpose

Connect Dunton for Chrome to the local Runtime without pretending that the
extension can install native software or itself. Dunton Desktop owns install,
update, repair, removal, selected-browser registration, and the browser-approved
extension-install handoff; ADR-0011 is authoritative.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person opens Dunton Desktop, a health check finds no compatible Runtime, or the extension opens an explicit **Repair connection** route. |
| Visible content | Current state, selected recognized browser(s), exact next confirmation, and one privacy line: browser applications are detected, not profile contents. The extension shows only `Not connected`, `Checking`, `Connected to Dunton Desktop`, or a precise incompatibility/recovery fact. |
| Allowed actions | In Desktop: install/update/repair Runtime, select browser registrations, open the browser-approved extension flow, retry health check, remove a selected registration. In the extension: retry health or open Desktop/repair instructions. |
| Preserved data | Existing local Projects remain untouched. No profile data, cookies, history, credentials, or extension storage is inspected or copied. |
| Durable owner | Dunton Desktop owns host manifests and Runtime lifecycle. The Runtime owns the exact extension-origin allow-list and every later request check. |
| Recovery / next state | `unpaired → Desktop setup → browser-approved extension install → checking → paired`; failed/incompatible states keep a repair/update route and return to the prior Project UI without data loss. |
| Focus / accessibility | Desktop focuses the next required confirmation. The extension health surface announces one result and returns focus to its opener; it never presents terminal commands as the only consumer path. |

## Required states

- **Desktop not installed** — extension says privileged local features need
  Dunton Desktop and offers the official install/repair route; Project UI
  remains available only to the extent its Runtime-backed data is reachable.
- **Desktop installing/updating** — Desktop shows bounded progress and cancel
  semantics; no host registration is claimed until complete.
- **Choose browser targets** — only recognized installed browser applications
  are listed; each selection creates a per-user registration for that target,
  not a profile scan or a wildcard authorization.
- **Awaiting browser extension confirmation** — Desktop explains that the
  browser owns installation confirmation and opens the approved flow.
- **Checking / paired** — extension makes a versioned health request and shows
  paired status plus Runtime version, never a generic green dot.
- **Unavailable / incompatible / registration failure** — name the local
  failure, preserve Projects, offer retry or Desktop repair, and never retry
  registration silently.

## Boundaries

Exact extension origins only; no wildcard native host, silent sideload,
arbitrary Chromium-fork guessing, unauthenticated loopback replacement, or
ambient desktop authority. Dunton Browser does not use this flow: it is a
later host with typed local IPC.

## Contract links

- [state contract](state-contract.md)
- [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)
- [Chrome MVP installation flow](../../product/08-dunton-for-chrome-mvp.md)
