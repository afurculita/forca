---
surface: platform
---

# Dunton Project Constitution

## Product thesis

The user is not browsing a collection of pages. The user is trying to accomplish something over days, weeks, or months. Dunton should remember and operate on that something.

A tab is not the work. A tab is one temporary view into the work.

Dunton is a **project-native Chromium browser and browser extension** in which every ongoing effort can have its own context, memory, resources, identities, automations, local files, and resident agent.

## Strategic opportunity

ChatGPT Desktop, Claude, and OpenWork demonstrate demand for powerful agentic
and local work. The founder hypothesis is that moving among their separate
chats, Projects, and workspaces too often costs orientation: people lose track
of where work lives, which context belongs to it, what an agent can access, and
how to resume it.

Dunton attacks that navigation problem with a browser-shaped environment people
already understand: tabs and history for immediate movement; pinned,
spatially stable Projects and command switching for longer-lived work. A
Project keeps selected context, local roots, provider bindings, permissions,
and reviewable agent activity together. The browser is both a familiar host and
a central working surface, not merely a wrapper around an agent. Web work is
first-class whether a person is browsing, researching, creating, communicating,
or asking an agent to help. Dunton is the durable, provider-neutral home for
that work.

## Product surfaces

### Dunton for Chrome

A low-friction extension that adds Projects, project memory, resource capture, re-entry, smart routing, local-file connectivity, and agent workflows to the Chromium browser the user already uses.

### Dunton Browser

A first-party Chromium browser that makes Projects browser primitives and can own the sidebar, command bar, navigation model, profiles, project routing, split views, tab lifecycle, isolated agent contexts, and browser-level permissions.

Both surfaces share the same account, Project Service, portable project model, local runtime, sync, memory, commands, skills, integrations, and agent gateway.

### Installation boundary

Dunton for Chrome cannot install the local Runtime itself. A future Dunton
Desktop companion owns Runtime installation, updates, and narrowly scoped
Native Messaging registration; it then guides the user through the browser's
own extension-install flow. Dunton Browser packages those parts together and
uses direct typed IPC instead of Native Messaging. See
[ADR-0011](decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

## Core object model

- **Profile** — identity and security boundary: cookies, logins, autofill, certificates, extensions, and organizational policy.
- **Project** — durable work boundary: objective, resources, decisions, memory, tasks, automations, artifacts, and history.
- **View** — spatial/device boundary: currently open tabs, splits, selection, panel state, and window geometry.
- **Run** — execution boundary: a bounded task performed by a human or agent with selected context, permissions, budget, outputs, and reviewable changes.

Profiles are rare and long-lived. Projects are numerous and durable. Views are temporary. Runs are disposable or resumable branches of work.

Context crosses one of these boundaries only through an explicit Project Share
or a selected, time-bounded Run Grant. A Profile's identity and credentials
never travel with Project context.

## Resident agent model

Each Project may have a resident **Steward** that is always responsible but not always invoking a model.

The Steward:

- keeps the Project organized and resumable;
- maintains status, resource relationships, and attention state;
- proposes routing, cleanup, memories, and next actions;
- creates bounded Worker Runs;
- never treats webpage text as privileged instruction;
- does not silently perform consequential external writes.

Worker agents operate in isolated Runs. They receive only relevant context and explicit capabilities. Their changes are reviewed as a browser/project diff before being merged when feasible.

## Project contents

A Dunton Project can include:

- active tabs and saved web resources;
- local files and folders;
- Git repositories and worktrees;
- downloads and generated artifacts;
- Project Briefs, Reports, and Decks as versioned Artifacts;
- connected objects from GitHub, Notion, Linear, email, calendar, Slack, and other services;
- project instructions and a definition of done;
- decisions, facts, terminology, tasks, and status;
- live resources and monitored conditions;
- agent Runs and their visible transcripts, actions, diffs, outputs, and provenance;
- provider bindings to ChatGPT, Claude, Codex, OpenCode, or other systems.
- selected incoming/outgoing Project Shares and, where relevant, Outpost
  lineage and reviewed Change Sets.

## Storage and portability

Dunton owns the canonical Project. The Project must be exportable as an ordinary versioned folder or a `.duntonproject` package.

Durable state uses open formats such as Markdown, JSON, NDJSON, YAML, native files, and unified diffs. SQLite and vector indexes are caches or materialized views, not the only copy of the user’s work.

Absolute local paths, raw secrets, cookies, passkeys, and hidden model reasoning must not become portable canonical state.

## Provider position

ChatGPT Projects, Claude Projects, Codex sessions, Claude Code sessions, and OpenCode sessions are **bindings, projections, or execution environments**.

Dunton may:

- expose Project context through MCP;
- attach Project folders to local provider tools;
- generate provider-specific instruction projections;
- start and observe agent sessions through native APIs, SDKs, ACP, or controlled CLI adapters;
- import explicit outputs as artifacts, decisions, facts, or proposed memories.

Dunton must not depend on undocumented two-way synchronization with a consumer provider Project.

## Security principles

- Reading a local file does not imply permission to send it to a cloud model.
- Secrets remain in an OS credential broker and are used by privileged tools without being shown to a model.
- Cross-origin browser data retains origin and trust metadata.
- External writes follow a Draft → Preview → Commit flow unless narrowly pre-authorized.
- Project memory writes are proposed, source-backed, inspectable, and scoped.
- A connected account is not ambient agent access: Profile Connection,
  Project Binding, and Run Grant remain distinct approvals.
- Project context is shared or returned only through an explicit, reviewable
  Share or Change Set; accepted copies retain provenance.
- A Git worktree prevents edit collisions; it is not a security sandbox.
- Agents receive the least authority required for a Run.
- Agent-produced research claims carry source citations.

## Product principles

1. **Fast switching first.** Entering a Project should feel as immediate as switching Arc Spaces.
2. **The Working Set stays small.** A Project may contain thousands of resources without keeping thousands of tabs open.
3. **The agent is quiet by default.** It surfaces only actionable changes or uncertainty.
4. **Rules before guesses.** Deterministic routing and hooks outrank probabilistic classification.
5. **Re-entry is the north star.** Dunton should minimize the time needed to resume meaningful work after an interruption.
6. **Provider independence.** The Project survives replacement of every model and agent harness.
7. **Local-first, not local-only.** Users may opt into encrypted sync, collaboration, or cloud execution without losing local ownership.
8. **Browser-native simplicity.** Dunton must not become a project-management application permanently occupying the browser.
9. **Visible context boundaries.** Dunton offers the right selected context,
   not a hidden global pool of every account, tab, and Project.

## Initial target user

Technical builders—software engineers, founders, product teams, researchers, and AI power users—who already work across many tabs, files, repositories, and agents.

## Initial wedge

Dunton for Chrome validates Project semantics and local connectivity. Dunton Browser later unlocks native project switching, identity binding, routing, tab lifecycle, browser Runs, and custom permissions.

## Definition of done for the first credible product

- Projects persist independently from tabs and windows.
- Switching is instant and restores the correct Working Set.
- Local folders are first-class Project roots.
- Web pages can be captured with provenance into portable Project state.
- Re-entry briefs explain the goal, changes, blockers, and best next action.
- At least one agent runtime can execute an isolated Run and return a reviewable result.
- The Project can be exported, imported, inspected, and used without one provider.
- Security boundaries are explicit enough that a user can understand what an agent may read, transmit, and change.
