---
title: Dunton — Development Sessions — architecture
type: architecture
app: dunton
feature: development-sessions
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Development Sessions

Specifies the seams accepted in
[ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md).

## 1. Origin classification

| Class | Examples | Default |
| --- | --- | --- |
| `confirmed-loopback` | `localhost` + subdomains, 127/8, IPv6 loopback | Auto-enable |
| `declared-development` | `*.test`, hosts-file names, `host.docker.internal` | Explicit only |
| `local-network` | `.local`, RFC 1918, link-local, unique-local | **Never** automatic |
| `remote-preview` | staging, previews, tunnels | Explicit; labelled `Remote preview` |
| `public` | ordinary origin | Manual enable available |

Browser Core classifies — never a renderer, page, or model. **Ports are part of
an origin.** A hostname containing "local" is insufficient; a public host
resolving to loopback once is insufficient; `.local` may be a printer.

## 2. What a Development Session is not

Not a core object, Profile, Project, View, Run, browsing space, Browser Context,
Code Environment, attachment, portable record, extension installation, durable
log, or evidence a page is safe. The View owns the tab; Browser Core owns
context, origin, navigation, permissions, and lifecycle.

## 3. Capability tiers

| Tier | Examples | Default |
| --- | --- | --- |
| Read | session summary, technology read, a11y snapshot, console/network read, screenshot, quality run, failure packet, perf trace | With the Run Grant |
| Interaction | navigate, click, type, select, reload, viewport/emulation, flow record/replay | Separately granted |
| Mutating | storage clear, `page.evaluate`, DOM/CSS override, network override, mutating replay, tool install request | **Default-denied** |

Every call names originating space, exact leased target, immutable Browser
Context, Project and Code Environment where relevant, bounded Run Grant, allowed
origins, capability and effect, expiry, and audit identity. **Nothing returns a
raw CDP handle, Profile directory, cookie jar, credential, extension inventory,
or unrestricted evaluate handle.**

Arbitrary shell execution is not a browser capability.

## 4. Feature Verification Run

```text
select feature + evidence
  → draft proposal
  → review criteria, conditions, identity, side effects, grants
  → FREEZE                       ◄── criteria immutable from here
  → clean leased target
  → prepare allowed test state
  → execute and observe
  → evaluate each frozen criterion
  → verdict + evidence + coverage gaps + replay flow
  → (optional) separate Coding Run
  → verify the reviewed fix against the ORIGINAL criteria
```

| Criterion result | Meaning |
| --- | --- |
| `Passed` | Required observable result occurred under named conditions with sufficient evidence |
| `Failed` | Observed behaviour contradicted the criterion |
| `Inconclusive` | Ambiguous, unobservable, blocked, or beyond the Run's authority or budget |
| `Not run` | A prerequisite failure prevented execution |

**The Run cannot be `Passed` while any required criterion is not `Passed`.**
Exploratory findings are reported separately; source correlation is labelled as
inference.

## 5. Side-effect policy

Default-allowed: navigation, reading, screenshots, focus, scrolling, typing into
non-sensitive fields, reversible interaction inside declared development
origins.

Default-blocked: durable-state form submission, mutation requests,
account/sign-in/credential/MFA actions, purchases, payments, invitations,
messages, publishing, deletion, file upload or download, clipboard, camera,
microphone, geolocation, notification and local-network permission use,
out-of-scope navigation, and any non-read-only staging or production
interaction.

A test fixture may hold a narrowly declared recurring mutation grant naming
setup, cleanup, data namespace, method, route, and expiry. **The page never
declares itself eligible.**

## 6. State boundary

`DevelopmentSessionSummary` — tab, context, origin, origin class, enablement,
label, technologies, health — is Browser Core local host state. It is not
automatically exposed to shared Project UI, Runtime, DPPS, Steward, Worker,
telemetry, or sync. Any shared-UI read model is narrower and purpose-specific;
any agent result additionally passes Run Grant, redaction, retention, and
origin-taint rules.
