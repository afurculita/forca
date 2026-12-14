---
title: Dunton — Desktop companion — architecture
type: architecture
app: dunton
feature: desktop-companion
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Desktop companion

Specifies the installation and pairing seam accepted in
[ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md),
against [Local Runtime](../../architecture/03-local-runtime.md).

## 1. Flow

```text
Install Dunton Desktop            (signed, notarized)
        │
        ▼
Detect recognized installed Chromium browser applications
        │  ── applications only; never profile contents or guessed paths
        ▼
Person selects which targets receive a per-user host registration   ◄── confirmation 1
        │
        ▼
Install / update Runtime + write exact-origin host manifests
        │
        ▼
Open the browser-approved extension install flow                    ◄── confirmation 2
        │
        ▼
Extension sends a versioned health request → "Connected to Dunton Desktop"
```

Two confirmations, deliberately. Collapsing them would mean a person authorised
a browser registration they never saw.

## 2. What detection may and may not touch

| May | May not |
| --- | --- |
| Recognized installed browser **applications** | Browser **profile** directories or their contents |
| Documented per-user native-messaging manifest locations | Arbitrary or guessed profile paths |
| Presence and version of a recognized target | Cookies, history, bookmarks, extension inventory |
| Experimental locations, **shown as experimental** | Unrecognized Chromium forks under `auto` |

## 3. Pairing identity

Each host manifest carries an exact `allowed_origins` list. Wildcards never
ship. The unpacked development extension has a pinned public key, so its
development ID is stable across supported Chromium browsers; the current pinned
value is asserted by `scripts/check.mjs`.

Store-release IDs differ per store and are added explicitly. A migration window
may retain an earlier exact ID alongside the new one — it may never admit an
unknown extension.

## 4. State the extension can report

| State | Meaning | Repair |
| --- | --- | --- |
| `connected` | Health request succeeded, versions compatible | — |
| `unpaired` | No registration for this extension ID | Open Desktop's target selection |
| `runtime-missing` | Manifest present, Runtime absent or unlaunchable | Reinstall or repair Runtime |
| `version-skew` | Paired, but protocol majors are incompatible | Update the older side; name which |
| `revoked` | Registration removed externally | Re-register with confirmation |

`version-skew` must name **which** side is behind. A generic "please update"
sends people to the wrong place.

## 5. Failure atomicity

A partial install must never leave a target the extension would report as
`connected`. Registration writes are per-target and independently verified; a
target that fails verification is rolled back to unregistered, and Desktop
reports which targets succeeded and which did not.

## 6. Boundary

Desktop installs and pairs. It is not a Project surface, holds no Project
state, brokers no capability, and never becomes a second place where Project
data lives. Everything durable stays in the portable Project folder the Runtime
owns.
