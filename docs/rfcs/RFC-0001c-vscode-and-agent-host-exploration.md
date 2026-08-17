---
title: VS Code and Agent Host Exploration
type: rfc
surface: platform
status: parked
date: 2026-08-17
review: claude-parked-pending-threat-model-and-protocol-stability
series: RFC-0001
---

# RFC-0001c: VS Code and Agent Host Exploration

> **Status:** Parked. This is a research record, not a product commitment,
> integration plan, queue entry, or implementation authorization. Reopen only
> after the Phase 0 threat-model spike succeeds and the upstream Agent Host
> Protocol (AHP) has demonstrated sufficient stability.

## Why this is parked

VS Code's preview Agents window and Agent Host suggest a promising future:
one live agent session can be represented by multiple clients, while a Project
system renders its own files, diffs, review, and re-entry. AHP exposes relevant
concepts such as sessions, chat, terminals, changesets, and resources.

That is not enough to make it a Dunton dependency. AHP is explicitly draft;
its wire protocol, state model, security posture, and version/support story may
change. Dunton must not embed or screen-scrape the VS Code workbench, make a
VS Code Profile/Window a Project authority boundary, or allow a draft external
protocol to become canonical Project or Run state.

The native local-file and review direction is intentionally independent of
VS Code. See [RFC-0001b](RFC-0001b-native-project-files-and-change-review.md).

## Parked hypothesis

If reopened, Dunton may evaluate two replaceable integrations:

1. **A VS Code companion:** explicit, user-invoked handoff to a selected
   local workspace/worktree and, later, a small extension that can show scoped
   Project and Run state.
2. **An AHP adapter:** a Runtime-owned, version-negotiated adapter that can
   observe or control an approved Agent Host session and map only
   policy-permitted live events to Dunton Run read models.

Neither hypothesis changes the model in
[ADR-0023: Model Code Environments and bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).
AHP session state and an
external changeset remain external live state; they cannot be a canonical
Dunton Run, Change Set, merge, or receipt. The ordinary Project-Vault action
to open a file in a local editor remains a generic editor handoff, not this
integration.

## Phase 0 threat-model spike

The only permitted next step is a time-bounded, non-product research spike. It
must produce a written threat model and compatibility assessment, not a
shipping adapter or a user-facing Agent Host surface.

The spike must establish:

| Area | Required answer |
| --- | --- |
| Pairing and authentication | How a Runtime discovers, launches, pairs with, authenticates to, and revokes a local or remote host without trusting a topmost editor Window, a URI handler, or an ambient tunnel. |
| Execution boundary | Which filesystem, process, terminal, network, credential, and browser restrictions AHP can prove, which it cannot, and how observed/uncontained hosts are labelled. |
| Root and Run scope | How a host/session is bound to one Environment/Root/revision or a remote repository/branch Binding without gaining a Project-wide local filesystem grant. |
| Event and data mapping | Which visible events, diffs, validation results, approvals, and references may become normalized Run read models; which transcripts, terminal content, resources, and hidden reasoning remain local or guarded. |
| Context and egress | How an AHP resource/channel cannot bypass Root selection, Run Grant, model-context selection, egress policy, or browser-space policy. |
| Versioning and recovery | How protocol capabilities are negotiated, sessions reconnect, unsupported versions fail closed, and host disappearance is reported without silent retargeting. |
| Licensing and distribution | What is allowed for VS Code, Code-OSS, extensions, Marketplace access, VS Code Server, remote hosts, and any Dunton-distributed companion. |

The spike must explicitly test that a browser action still follows the named
browsing-space / restricted-Run-Context policy in
[ADR-0023: Model Code Environments and bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).
It cannot infer a
Chrome Profile from VS Code, and it cannot use a VS Code Profile as a security
identity for browser or Project data.

## Reopening gate

RFC-0001c may be reopened only when all of the following are true:

1. The Phase 0 threat model is reviewed and identifies a credible, bounded
   Runtime ownership and recovery model.
2. AHP has a sufficiently stable, versioned specification and support story to
   permit a tested compatibility matrix; a draft designation alone is not a
   product protocol commitment.
3. The root, Run Grant, review, receipt, and Code Environment model in
   [ADR-0023: Model Code Environments and bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
   remains the accepted contract.
4. The native Project file/review capability in RFC-0001b has an agreed host
   contract, so AHP is not used to smuggle in the missing Files, Changes, or
   Agent Desk UI.
5. A new review explicitly chooses whether the first permitted host is
   Runtime-launched or observed/attached, and states the enforcement limits in
   person-facing language.

Until then, Dunton makes no promise to launch `code agent host`, connect to an
AHP endpoint, render live AHP terminals/changesets, issue AHP client tools,
ship a companion extension, or persist an Agent Host identifier as Project
state.

## Deliberate non-goals while parked

- Embed, fork, rebrand, or screen-scrape the VS Code workbench or Agents
  window.
- Make VS Code profiles, settings, extensions, windows, sessions, terminals,
  or credentials portable Project state.
- Treat `Open in editor` as a VS Code-specific integration or a Project grant.
- Add a generic terminal, debugger, extension host, or provider-specific Agent
  Desk to Dunton.
- Put VS Code/AHP work in the current feature delivery queue.

## Evidence retained for later review

- [VS Code Agents window](https://code.visualstudio.com/docs/agents/run/agents-window)
- [VS Code Agent Host](https://code.visualstudio.com/docs/agents/concepts/agent-host)
- [Agent Host Protocol](https://microsoft.github.io/agent-host-protocol/)
- [Agent Host Protocol specification status](https://microsoft.github.io/agent-host-protocol/specification/overview.html)
- [VS Code Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)

## Related

- [ADR-0023: Model Code Environments and bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [RFC-0001b: Native Project Files and Change Review](RFC-0001b-native-project-files-and-change-review.md)
- [ADR-0008: Integrate agent harnesses](../decisions/ADR-0008-integrate-agent-harnesses.md)
- [Agent Gateway](../architecture/04-agent-gateway.md)
- [Permissions, security, and egress](../architecture/05-permissions-security-and-egress.md)
- [Feature delivery queue](../features/README.md)
