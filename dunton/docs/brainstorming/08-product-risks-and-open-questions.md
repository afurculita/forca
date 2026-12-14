# Product risks and open questions

## Product risks

### Dunton becomes a project manager inside the browser

Mitigation: keep the default sidebar spatial and calm. Integrate with canonical task/document systems instead of replacing them.

### The agent becomes noisy

Mitigation: event-driven Steward, confidence thresholds, quiet mode, and a Project-oriented Attention Inbox.

### Automatic routing feels unpredictable

Mitigation: rules before inference, visible explanations, editable learned rules, and low-confidence fallback to Glance or Scratch.

### Local context feels like surveillance

Mitigation: local indexing by default, explicit roots, transparent capture, visible egress, redaction, and data-lifecycle controls.

### The extension and browser diverge

Mitigation: one Project Service, common domain model, shared Runtime, shared UI primitives, and separate capability adapters.

### Agent Runs damage files or accounts

Mitigation: least authority, branch/copy isolation, Draft → Preview → Commit, deterministic policy broker, and complete visible audit.

### Portability slows iteration

Mitigation: versioned schemas, namespaced extensions, migrations, compatibility tests, and a clear distinction between canonical records and caches.

### Provider integrations break frequently

Mitigation: adapters, version pinning, official APIs/protocols, graceful degradation, and provider-independent Project state.

### Browser maintenance consumes the company

Mitigation: validate the product in the extension first; isolate Chromium changes; use a stable browser-platform boundary; minimize upstream patches; automate rebase and compatibility work.

## Open product questions

- What is the smallest Project object users understand immediately?
- Should users explicitly choose Area, Project, or Scratch, or should lifecycle infer it?
- Should the default extension mapping be tab group, dedicated window, or adaptive?
- How much history should be associated with a Project automatically?
- What should the Project switcher show when several Runs require attention?
- Which local files should be indexed automatically after attaching a root?
- How does a Project attach multiple identities without becoming confusing?
- Which actions are safe enough for Organize mode without confirmation?
- How should a Project represent collaboration and shared identity?
- What does “Done” mean for an ongoing research or monitoring Project?

## Open architecture questions

- CEF prototype versus early full Chromium derivative.
- Rust Runtime versus a TypeScript-first prototype.
- Local authenticated WebSocket in addition to Native Messaging.
- Event-sourced canonical state versus entity snapshots plus append-only events.
- Sync conflict strategy for collaborative Projects.
- Encrypted sync data model and key recovery.
- Browser-context isolation implementation for Worker Runs.
- Cross-platform local-file bookmarks and root relocation.
- Provider authentication and subscription reuse constraints.
- ACP coverage versus native adapters.
- Binary artifact versioning and visual comparison.
- Project graph storage: normalized relational, graph layer, or both.

## Brand questions

- Is Dunton legally clear in relevant software and browser categories?
- Does it communicate the product thesis or only sound infrastructural?
- Is a distinct browser-specific name necessary later?
- Can the extension store title remain concise and understandable?
