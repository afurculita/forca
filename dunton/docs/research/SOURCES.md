# Research sources captured from the brainstorming

These links were discussed or cited during exploration. They are a bibliography, not a guarantee of current behavior. Revalidate before implementation.

## Browser architecture and embedding

- Chromium build documentation: https://chromium.googlesource.com/chromium/src/+/main/docs/
- Chromium component extensions: https://chromium.googlesource.com/chromium/src/+/main/extensions/docs/component_extensions.md
- CEF general usage: https://chromiumembedded.github.io/cef/general_usage.html
- Brave patching guidance: https://github.com/brave/brave-browser/wiki/Patching-Chromium
- Chrome extension APIs: https://developer.chrome.com/docs/extensions/
- Native Messaging: https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- Chrome extension distribution and consumer-install constraints: https://developer.chrome.com/docs/extensions/how-to/distribute/install-extensions
- Chrome manifest `key` and stable unpacked development IDs: https://developer.chrome.com/docs/extensions/reference/manifest/key
- Microsoft Edge Native Messaging and multi-store origin allow-lists: https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/native-messaging
- File System Access API: https://developer.chrome.com/docs/capabilities/web-apis/file-system-access

## Browsers and workspaces

- Arc resources: https://resources.arc.net/
- Zen Browser: https://zen-browser.app/
- Zen documentation: https://docs.zen-browser.app/
- Dia Browser: https://www.diabrowser.com/
- Chrome product updates: https://blog.google/products-and-platforms/products/chrome/
- Vivaldi Workspaces: https://help.vivaldi.com/desktop/tabs/workspaces/
- Edge Workspaces: https://www.microsoft.com/edge/features/workspaces
- Helium: https://helium.computer/
- Horse Browser: https://browser.horse/
- Perplexity Comet help: https://www.perplexity.ai/help-center/comet/
- BrowserOS: https://www.browseros.com/

## Browser-first architecture

- Vivaldi architecture: https://vivaldi.com/blog/vivaldi-browser-vs-google-chrome/
- Vivaldi Chromium integration: https://vivaldi.com/blog/vivaldi-code-integration/
- Vivaldi extension compatibility: https://help.vivaldi.com/desktop/appearance-customization/extensions/
- Arc privacy and Chromium base: https://resources.arc.net/hc/en-us/articles/19434846038935-Privacy-Security
- Arc Profiles: https://resources.arc.net/hc/en-us/articles/19227964556183-Profiles-Separate-Work-Personal-Browsing
- Dia product: https://www.diabrowser.com/
- Dia security and controls: https://www.diabrowser.com/security
- Chromium Profile architecture: https://www.chromium.org/developers/design-documents/profile-architecture/
- Chromium multi-process architecture: https://www.chromium.org/developers/design-documents/multi-process-architecture/
- Chromium Site Isolation: https://www.chromium.org/developers/design-documents/site-isolation/
- Electron extension limits: https://www.electronjs.org/docs/latest/api/extensions/
- Electron `WebContentsView`: https://www.electronjs.org/docs/latest/api/web-contents-view

## Provider Projects

- ChatGPT Projects help: https://help.openai.com/en/articles/10169521-projects-in-chatgpt
- OpenAI developer documentation: https://developers.openai.com/
- Claude Projects help: https://support.claude.com/

## Agent runtimes and protocols

- Codex: https://openai.com/codex/
- Codex developer documentation: https://developers.openai.com/codex/
- Claude Code/Agent SDK: https://docs.anthropic.com/
- OpenCode V2: https://opencode.ai/v2/docs/
- Herdr: https://herdr.dev/ and https://github.com/herdrdev/herdr
- Aside: https://aside.com/, https://docs.aside.com/, and the local install (`aside --help`, `aside skills show aside`, `aside memory show TAXONOMY.md`)
- Conductor: https://www.conductor.build/
- Agent Client Protocol: https://agentclientprotocol.com/
- Model Context Protocol: https://modelcontextprotocol.io/

## Grok Bot

- Grok Bot overview: https://docs.x.ai/grok-bot/overview
- Computer and application model: https://docs.x.ai/grok-bot/computer-and-apps
- Bot roles and lifecycle: https://docs.x.ai/grok-bot/bots
- Messaging and collaboration: https://docs.x.ai/grok-bot/chat-and-collaboration
- Approvals, security, and privacy: https://docs.x.ai/grok-bot/approvals-security-and-privacy
- Frequently asked questions: https://docs.x.ai/grok-bot/faq

## OpenMausBot

- Repository and architecture: https://github.com/milind-soni/OpenMausBot/tree/4356961d59b36018885e237089b69d149c69b46a
- Canonical provider contracts: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/contracts.ts
- Built-in drivers: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/drivers/builtIn.ts
- Bot persistence model: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/store.ts
- Harness and Run dispatch: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/index.ts
- Cloud Box lifecycle: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/server/box.ts
- Security policy: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/SECURITY.md
- Computer-use integration plan: https://github.com/milind-soni/OpenMausBot/blob/4356961d59b36018885e237089b69d149c69b46a/docs/computer-use-integration.md

## Provider workspace APIs (anchors research, 2026-08-20)

- Notion API references (pages, databases, search, capabilities, webhooks): https://developers.notion.com/reference/
- Slack Conversations API and Events API: https://docs.slack.dev/reference/methods/conversations.list
- Linear developer docs (GraphQL, OAuth, webhooks): https://linear.app/developers
- Linear production GraphQL schema (official, MIT): https://github.com/linear/linear/blob/master/packages/sdk/src/schema.graphql
- OpenAI Compliance API overview: https://help.openai.com/en/articles/9261474
- ChatGPT Projects help article: https://help.openai.com/en/articles/10169521
- OpenAI Terms of Use: https://openai.com/policies/row-terms-of-use
- Claude deep-link URL shapes: https://support.claude.com/en/articles/14729294
- Claude data export: https://support.claude.com/en/articles/9450526
- Anthropic Admin API: https://platform.claude.com/docs/en/manage-claude/admin-api
- Anthropic Consumer Terms: https://www.anthropic.com/legal/consumer-terms
