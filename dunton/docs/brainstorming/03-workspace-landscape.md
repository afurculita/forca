# Workspace landscape synthesis

This document records the ideas extracted from browser and AI products discussed during exploration. Product details are time-sensitive; see `research/REVALIDATION.md` before using them as implementation truth.

## Arc

Strong ideas:

- extremely fast Spaces switching;
- Profiles separated from Spaces;
- pinned and transient tabs;
- command bar;
- split tabs;
- automatic archival;
- external-link routing;
- strong spatial identity through color and icons.

Ceiling:

- a Space is still primarily a tab collection;
- no explicit objective or definition of done;
- no project memory, tasks, decisions, live resources, or agent runs;
- automatic cleanup is mainly time-based rather than intent-aware.

## Zen

Strong ideas:

- calm vertical navigation;
- fast workspace switching;
- compact modes and split views;
- strong customization;
- optional container binding for login separation.

Ceiling:

- workspace remains a tab bucket;
- Firefox/Gecko creates compatibility and development-habit costs for Chromium-first users;
- containers separate some session state but do not constitute a full Project security model.

## Dia

Strong ideas:

- AI attached to browser context;
- contextual switching;
- tab groups and live groups;
- connected work from GitHub, Notion, documents, and meetings;
- generation of outputs rather than only answers.

Ceiling:

- Profiles, identity, AI state, and broad workspace semantics risk being conflated;
- project semantics remain lighter than the persistent object found in dedicated AI Project products;
- the agent needs a durable responsibility to a Project, not only access to context.

## Chrome

Strong ideas:

- compatibility and extension ecosystem;
- DevTools and familiar workflows;
- native tab groups, vertical tabs, side panels, split views, and session APIs;
- broad distribution.

Ceiling:

- groups and windows are visual containers rather than durable Project objects;
- extension APIs cannot replace browser chrome or security primitives;
- Project memory, local roots, provenance, and agent execution are absent.

## Vivaldi

Strong ideas:

- deterministic Workspace Rules;
- deep tab stacks and tiling;
- saved sessions;
- configurable power-user mechanics.

Lesson:

Dunton should preserve a deterministic rule engine beneath semantic AI routing. Not every action should require model judgment.

## Horse

Strong idea:

- Trails preserve parent-child navigation and therefore why a page exists.

Lesson:

Dunton should generalize this into a Project graph with relationships such as `opened_from`, `supports`, `contradicts`, `implements`, `depends_on`, `generated_from`, and `supersedes`.

## Edge Workspaces

Strong idea:

- durable, synchronized project windows with tabs and favorites.

Ceiling:

- Project remains tightly coupled to a window;
- collaboration and generalized Project state are limited.

## Helium

Strong ideas:

- a small team can build a calm Chromium derivative;
- vertical tabs, splits, groups, and extension compatibility can be combined without rebuilding an engine.

Lesson:

Dunton’s browser chrome can be ambitious without inventing a rendering engine, but durable sync, portability, agents, and Project semantics remain separate problems.

## Comet and Perplexity

Comet demonstrates:

- an assistant operating on live authenticated browser context;
- cross-tab and history context;
- browser actions.

Perplexity Projects contribute a stronger persistent object:

- instructions;
- files;
- conversations and tasks;
- memory and running summaries;
- connected tools and skills;
- collaboration.

Lesson:

Fuse the browser context of Comet with the durable Project semantics of Perplexity Projects, while keeping canonical state local and provider-neutral.

## BrowserOS

Strong ideas:

- local/browser agents;
- multiple providers and local models;
- MCP integrations;
- scheduled workflows;
- a separate agent browser/runtime for external agents.

Lesson:

Agent execution should not pollute the user’s live tab set. Dunton needs isolated Runs or a separate Runner before the full browser is mature.

## ChatGPT Desktop, Claude, and OpenWork

This is a founder-led comparator, not a sourced feature inventory. These
desktop agent applications validate the desire for persistent, scoped work,
local-device capability, and agent execution around a continuing effort.

Strong ideas:

- instructions and knowledge scoped to a Project;
- provider conversations grouped by purpose;
- local-folder attachment in desktop/local workflows;
- project memory and reusable sources.

Ceiling:

- provider-specific Projects are not universal work containers;
- app-centered chat, Project, and workspace navigation can make concurrent
  efforts harder to orient and switch among than browser-native navigation;
- browser history, tabs, local roots, identities, external actions, and cross-provider Runs do not share one canonical format;
- public APIs may not support reliable two-way consumer-Project synchronization.

Lesson:

Dunton should retain the browser's learned navigation grammar—tabs, history,
pinning, command switching, and spatially stable Projects—while keeping the
local roots, selected context, permissions, and reviewable agent work for an
effort together.

## Coding harnesses

Codex, Claude Code, Cursor, Devin, OpenCode, Herdr, and Conductor contribute the most important execution patterns:

- repository-local instructions;
- isolated worktrees and environments;
- parallel agents;
- hooks and deterministic policy;
- skills and reusable playbooks;
- background work;
- persistent sessions;
- status and attention;
- review, diff, merge, and discard.

Dunton should translate these patterns from code repositories to general browser Projects.
