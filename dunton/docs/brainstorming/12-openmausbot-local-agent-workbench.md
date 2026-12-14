# OpenMausBot: local harness, visible agents, and bounded Runs

> Research snapshot: 12 August 2026. This note reflects OpenMausBot commit
> `4356961d59b36018885e237089b69d149c69b46a`. The project is newly released
> and explicitly early; revalidate its behavior before using it as a production
> reference.

## What it is

[OpenMausBot](https://github.com/milind-soni/OpenMausBot) is an MIT-licensed
open-source take on Grok Bot. It is a macOS Electron chat roster backed by a
local Node harness on `127.0.0.1`. The UI sends typed HTTP commands and folds
one SSE event stream; the harness owns the agent processes.

At the reviewed commit, it adapts installed Claude, Codex, Grok, and Gemini
command-line agents, a direct Grok API driver, and a cloud-computer agent.
This is genuine provider agnosticism at the driver boundary, but it is not yet
a local-model runtime: no Ollama-style or other local-model driver ships in
the built-in driver list.

## The useful model

OpenMausBot makes a Bot a durable local record:

```text
Bot
├── role, personality, and conversation thread
├── selected provider/model and resume cursor
├── cloud computer, local Mac, or no computer
└── connected application access
```

The local harness normalizes provider-native protocols into a canonical event
stream while retaining raw native events alongside the normalized trace. This
lets one UI show consistent messages, tool activity, approvals, questions,
status, and screen updates across multiple agent engines.

## Each Bot's computer and screen

OpenMausBot differs materially from Grok Bot. In cloud mode, it creates or
finds a persistent Box cloud computer **per Bot**. Its disk can survive
pause/resume and the desktop is exposed as a live screen preview and optional
human take-over surface.

It can alternatively direct a Bot to the user's Mac. That is a shared local
desktop, not an isolated environment. The central lesson is the same in both
products: a visible screen is an observation surface, not automatically a
security boundary.

## Ideas Dunton should borrow

### A local Agent Gateway

Keep the UI transport-light. A local service should own agent process lifetime,
protocol adapters, permission mediation, event fan-out, diagnostics, and
reconnection to exact still-live Runs. A terminal Run retry remains a new
bounded proposal. Dunton's extension and Browser can then project the same Run
state without each surface learning every provider protocol.

### Canonical events with raw evidence

For a Run Dunton starts and governs, Dunton should retain provider-native
events with provenance and expose a smaller canonical event stream to product
surfaces:

```text
Provider-native event
        ↓ retained for diagnosis/audit
Dunton canonical Run event
        ↓ projected into
Run Room, Activity, Re-entry Brief, Browser diff, Attention Inbox
```

This pattern applies to governed Run adapters only. A future user-selected,
device-local, read-only observed external session (such as Herdr) contributes
only allow-listed status metadata to the attention projection. Its raw terminal
output, commands, paths, credentials, and arbitrary artifacts remain excluded
until a separately specified, person-initiated capture action follows the
ordinary provenance, consent, and review path.

### Durable roles, live Run surfaces, and visible handoffs

A roster of named agents with model, busy state, transcript, tool activity,
and a live screen is an approachable interaction model. Dunton can use it for
Project Stewards and recurring specialist Worker roles.

The screen remains an optional **Agent Screen**: a View-rendered, live surface
for a Run's browser, terminal, or application context. It must support
observation, pause, redirect, and safe human take-over.

OpenMausBot also exposes peer-agent requests and bounds recursive delegation.
Dunton should preserve that visibility, and record sender, recipient, selected
Resources, capability delegation, budget, outcome, and artifacts. Delegation
must never silently broaden authority.

## Where Dunton must go further

### Keep authority on a Run, not a Bot

OpenMausBot's durable Bot can carry model selection and choose its cloud
computer, the local Mac, or no computer. It is convenient, but it conflates
identity, conversation, execution environment, and authority.

Dunton's existing model should remain:

```text
Project        = durable purpose, Resources, policy, and portable state
Steward/Worker = durable role and instructions
Run            = model, selected context, budget, Runner, and capabilities
Agent Screen   = live View of the Run's execution surface
```

Profiles retain identities, cookies, extensions, and organizational policy.
Projects select the relevant work. A Run gets only explicitly granted browser
contexts, local roots, credentials, connectors, and cloud egress.

### Local-first is not a privacy claim by itself

OpenMausBot stores its control plane, transcripts, keys, and events locally,
but cloud models, a cloud Box, and external connectors still create egress. Its
connector configuration is application-wide rather than Project- or Run-scoped,
and local-Mac control can expose the shared desktop.

Dunton should show actual data flow before a consequential Run begins:

```text
Read: selected Project Resources and approved roots
Use: isolated browser context / Project Runner / local desktop
Send: local model only | selected excerpts to a named provider
Act: drafts only | explicit commit after approval
```

### Preserve the Project as an open, portable work graph

OpenMausBot persists Bot records, transcripts, events, and provider cursors in
per-user application storage. That is useful runtime state, but not a portable
Project containing evidence, decisions, artifacts, sources, local-root policy,
and review history.

DPPS remains Dunton's canonical durable object. Provider threads, resume
cursors, and Runner snapshots are bindings or caches with provenance—not the
only representation of the user's work.

### A browser computer is not yet a full browser product

Its cloud Box exposes Chrome and computer-use tools. However, the repository's
per-Bot embedded browser partitions, Chrome-extension bridge, and richer
browser-control tiers are planned work, not shipped behavior. Dunton still has
the opportunity to combine a full human browser with explicitly scoped agent
browser contexts, Profiles, extensions, DevTools, downloads, and localhost
workflows.

## Dunton takeaway

> Users want persistent teammates they can message and watch. Dunton should
> offer that familiar experience while ensuring that models, computers,
> browser identities, files, credentials, connectors, and external actions are
> attached to a reviewable Project Run—not silently inherited by a Bot.

## Primary sources

- [Repository and architecture](https://github.com/milind-soni/OpenMausBot/tree/4356961d59b36018885e237089b69d149c69b46a)
- [Canonical provider contracts](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/contracts.ts)
- [Built-in driver list](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/drivers/builtIn.ts)
- [Bot persistence model](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/store.ts)
- [Harness, event folding, and Run dispatch](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/index.ts)
- [Cloud Box lifecycle](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/box.ts)
- [Security policy](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/SECURITY.md)
- [Planned computer-use integration](https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/docs/computer-use-integration.md)
