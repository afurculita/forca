# Product matrix: workspace and Project models

This matrix captures the conceptual comparison used during brainstorming. Revalidate current product behavior before implementation.

| Product | Canonical workspace object | Identity separation | Durable goal/instructions | Local files | Agent execution | Automation | Portability | Strongest lesson for Dunton |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Arc | Space of pinned/unpinned tabs | Strong through Profiles | Weak | Weak | Weak | Link routing and archive | Low | Fast, spatial context switching |
| Zen | Workspace/tab set, optional container | Partial | Weak | Weak | Weak | Limited | Low | Calm vertical UI and small-team browser innovation |
| Dia | Profiles, groups, contextual AI | Strong but can conflate Project and identity | Medium | Medium through connected context | Medium | Live groups/work | Low | AI should produce work from browser context |
| Chrome | Profile/window/tab group | Strong Profiles | Weak | File APIs only | Extension-dependent | Rules/extensions | Low | Compatibility, extensions, DevTools |
| Vivaldi | Workspace + tab mechanics | Profile-level | Weak | Weak | Weak | Strong deterministic rules | Low | Rules should outrank probabilistic routing |
| Edge Workspaces | Dedicated persistent window | Profile-level | Weak | Weak | Weak | Limited | Medium through sync | Durable workspace can outlive one session |
| Helium | Chromium UI shell | Profile-level | Weak | Weak | Weak | Weak | Low | Chromium chrome can be reshaped by a small team |
| Horse | Hierarchical Trail | Weak | Weak | Weak | Weak | Weak | Low | Preserve why pages were opened |
| Comet | Live browser + assistant context | Profile-level | Medium | Medium | Strong browser actions | Medium | Low | Agent can act on authenticated browser context |
| BrowserOS | Browser + local agents | Medium | Medium | Strong | Strong | Strong | Medium/open | Separate agent runtime and provider choice |
| Perplexity Projects | Provider Project | Provider identity | Strong | Files and connectors | Strong provider tasks | Strong | Provider-bound | Persistent Project object is broader than tab groups |
| ChatGPT Projects | Provider Project | Provider account | Strong | Files/local folders depending on surface | Strong provider tools | Medium | Provider-bound/export-limited | Scoped instructions, sources, and memory |
| Claude Projects/Cowork | Provider/local Project | Provider account/local permissions | Strong | Strong in local folder workflows | Strong through Claude tools | Medium | Provider-bound/local folder | Local folder permissions and execution isolation |
| Grok Bot | Persistent named Bot plus shared cloud computer | Weak between Bots: one account-scoped computer is shared | Strong per Bot role | Cloud workspace; local access is separately controlled | Strong parallel computer use | Strong routines | Provider-bound | Durable roles and observable per-Run work surfaces; screens are not security boundaries |
| OpenMausBot | Named Bot roster backed by a local harness | Weak: a Bot can carry broad computer and app access | Strong per Bot role | Local app persistence; local mode operates on the host | Local CLI agents or persistent cloud computer | Early | Low | A local normalized agent harness and live screens are valuable; model, computer, credentials, and authority should belong to a bounded Run rather than a durable Bot |
| Aside | Account-wide agent + Markdown memory; Projects as task scopes | Profiles mapped to CLI accounts, profile routing for agent sessions | Medium: Project instructions, `USER.md`/`MEMORY.md` | Project files and workspace folders | Strong: acts on logged-in sites; CLI, Playwright-style REPL, MCP for external agents | Strong: cron Routines, Slack/Telegram/Discord Channels | Medium: plain-Markdown memory, no Project package | The browser is the logged-in body for every agent, the user's coding agents included; ship safety as updatable lists ([analysis](2026-09-11-aside-analysis-and-dunton-implications.md)) |
| Dunton target | Portable Project Runtime | Explicit Profile binding | Strong and canonical | First-class multi-root | Multi-runtime isolated Runs | Event-driven rules, Skills, monitors | High/open | Combine instant switching, durable state, local files, and agents |
