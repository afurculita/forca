# Conversation decision trail

This file preserves how the concept evolved so future work can distinguish settled decisions from attractive but uncommitted ideas.

## 1. Initial browser question

The exploration began with whether to build an independent browser and which base to use. Chromium emerged as the long-term default because of compatibility, extensions, DevTools, and user expectations. An extension plus native companion was identified as the fastest way to validate value before accepting browser-maintenance cost.

## 2. Firefox and Zen consideration

Firefox was examined as a small-team discovery platform because products such as Zen can heavily customize browser chrome without becoming Blink engineers. The countervailing concern was the need to relearn development behavior and lose parts of the Chrome extension and compatibility ecosystem.

Decision: Dunton should pursue a Zen/Arc-like experience on Chromium rather than adopting Firefox.

## 3. Independent browser plus extension

The product split became:

- a full independent browser for the complete interaction model;
- a Chrome extension for distribution, validation, and users who cannot switch.

Decision: use one brand and one platform unless the products later diverge fundamentally.

## 4. Workspace thesis

The central product statement emerged:

> The user is not browsing a collection of pages. The user is trying to accomplish something over days, weeks, or months. Dunton should remember and operate on that something.

Arc’s Spaces were identified as the best switching model but too passive and tab-centric.

## 5. Project Runtime

Workspaces were generalized into Projects with objective, lifecycle, resource graph, memory, decisions, tasks, live resources, automations, artifacts, and a resident agent.

Decision: separate Profile, Project, View, and Run.

## 6. Coding-harness influence

Codex, Claude Code, Cursor, Devin, OpenCode, Herdr, and Conductor introduced the missing execution patterns: instructions, worktrees, branches, hooks, skills, persistence, parallel agents, status, review, and merge.

Decision: the resident agent is a Steward; meaningful execution occurs in isolated Worker Runs.

## 7. Local files

The browser Project expanded beyond web state. Local files, folders, repositories, and generated artifacts became first-class resources.

Decision: use a native Runtime and capability broker shared by the extension and browser.

## 8. Portability

Provider-specific Projects and proprietary browser sync were rejected as canonical stores.

Decision: Dunton owns a local-first portable Project folder/package. Provider Projects are projections or bindings; agent harnesses are executors.

## 9. Interoperability

MCP, ACP, provider SDKs, structured application servers, local sockets, and cloud executor APIs were assigned distinct roles.

Decision: DPPS defines state, MCP exposes tools/context, and ACP/native
protocols control Dunton-governed agent sessions. A separately observed
external session remains read-only evidence, not a control or Run-adoption path.

## 10. Current next step

Define and prototype DPPS v0.1, then use it as the contract between Dunton for Chrome, Dunton Browser, local files, the native Runtime, and the first agent adapter.
