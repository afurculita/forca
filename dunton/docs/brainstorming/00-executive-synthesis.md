# Executive synthesis

## The central insight

The browser’s primary object should no longer be the tab, window, or saved workspace. It should be a durable **Project** representing what the user is trying to accomplish over time.

A tab is a temporary view. A Project persists when every tab is closed and can span web resources, local files, repositories, connected services, conversations, tasks, decisions, automations, artifacts, and agent Runs.

## Product form

Dunton should be one platform with two delivery surfaces:

- **Dunton for Chrome:** distribution, validation, and a useful product for users who do not want to switch browsers.
- **Dunton Browser:** a Chromium browser with first-class Projects, profiles, routing, custom navigation, isolated agent contexts, and complete browser-level control.

The same brand, account, Project Service, local Runtime, agent gateway, and portable Project format should power both.

## What Dunton learns from current products

- **Arc:** instant Space switching, Profiles separate from Spaces, pinned versus temporary tabs, command bar, link routing, and visual continuity.
- **Zen and Helium:** calm vertical navigation and proof that a small team can materially reshape browser chrome.
- **Dia:** contextual intelligence, live work, connected tools, and AI embedded into normal browser activity.
- **Chrome:** compatibility, extensions, DevTools, and the user’s existing development habits.
- **Vivaldi:** deterministic workspace routing and deep tab mechanics.
- **Horse:** causal navigation—preserve why a page was opened.
- **Comet and BrowserOS:** browser agents acting on live authenticated context.
- **Perplexity Projects, ChatGPT Projects, and Claude Projects:** persistent instructions, files, memory, and provider conversations grouped by purpose.
- **Codex, Claude Code, Cursor, Devin, OpenCode, Herdr, and Conductor:** isolated workspaces, parallel agents, skills, hooks, background execution, persistent sessions, visible status, review, and merge.

## Problems with current workspaces

Current workspaces usually:

- collect tabs without representing an objective;
- use open tabs as memory;
- conflate identity, project, window, and execution state;
- require manual routing and cleanup;
- lose why resources were opened;
- lack lifecycle and definition of done;
- have no durable, scoped memory model;
- have no persistent executor;
- let agents act directly in the user’s live context without branching;
- provide poor re-entry after interruption;
- are locked inside one browser or provider.

## Dunton’s proposed model

```text
Profile → Project → View → Run
```

- **Profile:** who and which credentials.
- **Project:** why and what durable work.
- **View:** what is spatially open on this device now.
- **Run:** who or what is executing a bounded task.

Each Project can have a quiet resident **Steward**. The Steward organizes, monitors, remembers, and creates bounded Worker Runs. Significant Worker Runs are isolated, visible, reconnectable while live, and reviewable; a terminal retry is a new bounded proposal.

## Local-first extension

The Project must connect deeply to local files through a native Runtime. Local files are live resources, not one-time attachments. A Project may attach multiple roots with independent capabilities for read, write, create, watch, execute, Git, indexing, and cloud egress.

The Runtime is shared by the extension and browser and owns:

- filesystem brokering;
- file watching and hashing;
- Git and worktrees;
- snapshots and diffs;
- local search and optional embeddings;
- local model execution;
- credentials;
- background tasks;
- agent runtimes;
- import/export.

## Portability

Dunton must own a provider-neutral portable Project format. Durable state should live in Markdown, JSON, NDJSON, YAML, native files, and diffs. SQLite and vector databases are caches.

Provider Projects are projections or bindings. Agent harnesses are executors. Neither owns canonical Project state.

## Strongest product moat

The moat is not vertical tabs, a sidebar, or “chat with open tabs.” It is the **Project graph** connecting:

- goals and status;
- web sources and local files;
- searches and causal navigation;
- specifications and implementation;
- decisions and evidence;
- agent Runs and generated artifacts;
- live external objects and monitored changes;
- permissions, provenance, and attention.

## North-star outcome

Dunton should minimize the time from switching into a dormant Project to performing the first meaningful action. The user should understand within seconds:

- what they were trying to achieve;
- what changed;
- what is blocked;
- what agents completed;
- what decision needs attention;
- what the best next action is.
