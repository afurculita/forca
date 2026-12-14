# Product thesis and principles

## Thesis

**Other browsers organize pages. Dunton organizes ongoing work.**

The conventional browser assumes the user’s durable state is bookmarks, history, and open tabs. Modern knowledge work is instead distributed across webpages, local files, repositories, documents, conversations, SaaS objects, and agent sessions. Dunton should maintain continuity across those surfaces.

## The four separations

### Identity is not work

A work login can serve many Projects. A Project may occasionally touch several identities. Therefore a browser Profile cannot be the Project.

### Work is not a window

A Project may have several simultaneous Views. A window may temporarily display material from several Projects. Therefore a browser window cannot be canonical Project state.

### A resource is not a tab

A resource may belong to a Project for years without remaining open. The tab is only a current view.

### An agent session is not the Project

A Run has a temporary task, context, permissions, and outcome. It may fail or be discarded. The Project outlives every Run.

## Product principles

### 1. Continuity over accumulation

Dunton should preserve enough state to resume work, not preserve every open tab forever.

### 2. Fast switching over dashboards

The Project switcher should be as immediate and spatially memorable as Arc Spaces. Rich Project management remains available without obstructing ordinary browsing.

### 3. Automated organization with transparent rules

Routing uses explicit rules, identity, domain/path rules, link-origin inheritance, semantic classification, and user corrections—in that order. Learned behavior must remain inspectable and editable.

### 4. Small Working Set, large Project memory

Only the resources needed now should remain open. Everything else stays searchable, related, cited, and resumable.

### 5. Agent presence without agent noise

The Project Steward should continuously maintain responsibility, primarily through deterministic events and low-cost classification. Large-model reasoning wakes only when useful.

### 6. Review before integration

Agent output becomes a proposed Project diff: resources, files, memories, tasks, decisions, artifacts, and external actions. The user accepts or rejects changes at the appropriate granularity.

### 7. Local-first ownership

The user should be able to inspect, back up, version, export, and migrate their Project without Dunton’s cloud or a specific LLM provider.

### 8. Source-backed memory

Durable facts and decisions retain provenance, status, confidence, and supersession relationships. Web content cannot silently write long-term instructions.

### 9. Capability-scoped authority

Read, write, execute, use credentials, submit browser actions, and send data to cloud providers are separate capabilities.

### 10. Replaceable intelligence

Dunton should select the best executor for a Run: deterministic automation, local model, Codex, Claude Code, OpenCode, another ACP agent, or a remote execution service.

## Positioning

Publicly, Dunton should not be described as “Arc + Zen + Dia.” Those products are implementation references.

A stronger description is:

> **Dunton is a project-native work environment centered on the web. It gives ongoing work a familiar browser home, where web activity, local roots, tools, and reviewable agent Runs belong to one portable Project.**

Its competitive bet is neither more AI than a desktop agent application nor
another AI browser. The browser is not a skin around an agent: it is the
central working surface for both human and agent activity. The durable Project
system connects that surface to local roots, tools, selected context,
permissions, and agent status as people move among efforts.

## Initial audience

The highest-leverage first audience is technical builders who:

- already use many tabs and repositories;
- understand Projects and agents;
- tolerate an early alternative browser;
- can benefit from local files and Git;
- can articulate where extension boundaries hurt;
- perform expensive, resumable knowledge work.
