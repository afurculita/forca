# Competitor parity

Generated 2026-11-23 by `npm run competitors -- parity`. Do not edit by hand: the data is in [features.json](features.json) and [snapshot.json](snapshot.json). The full matrix is [parity.html](parity.html).

Evidence, strongest first: ● verified by a real-use probe · ◐ in the app's menu bar · ○ vendor claim · ✕ a probe tried it and it failed.

381 features. Dunton: 6 has, 143 planned, 10 wont, 222 gap. Probe evidence (● or ◐) on 34 features.

## Gaps to decide

Features Dunton has no plan for, ordered by who has them (tier 1 counts 3, tier 2 counts 2, tier 3 counts 1). Each needs a decision: plan it, or mark it `wont` with a reason.

| Feature                                                                            | Category                  | Who has it                                                                                                       | Score |
| ---------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----: |
| **Immersive fullscreen** `fullscreen-modes`                                        | ui-and-accessibility      | ◐ aside, ◐ dia, ◐ arc, ◐ comet, ◐ chrome, ◐ brave, ◐ edge, ◐ opera, ◐ vivaldi, ◐ zen, ◐ helium, ◐ crest, ◐ ardia |    31 |
| **Save page as archive** `save-page-archive`                                       | reading-and-capture       | ◐ aside, ◐ arc, ◐ comet, ◐ chrome, ◐ brave, ◐ edge, ◐ opera, ◐ vivaldi, ◐ zen, ◐ helium, ○ crest, ◐ ardia        |    28 |
| **Cast** `cast`                                                                    | media-and-drm             | ◐ aside, ◐ arc, ◐ comet, ◐ chrome, ◐ brave, ◐ edge, ◐ vivaldi, ◐ helium, ◐ ardia                                 |    22 |
| **Native share sheet** `native-share-sheet`                                        | sharing-and-collaboration | ◐ aside, ◐ comet, ◐ chrome, ◐ brave, ◐ edge, ◐ vivaldi, ◐ zen, ◐ helium, ◐ ardia, ○ firefox                      |    22 |
| **Page translation** `translate-page`                                              | reading-and-capture       | ○ comet, ○ brave, ○ opera, ○ vivaldi, ○ zen, ○ safari, ○ helium, ○ crest, ○ ardia, ○ firefox                     |    20 |
| **Agent completes multi-step browser tasks** `agent-browser-tasks`                 | ai-agent                  | ○ comet, ○ chrome, ○ edge, ○ openwork, ○ opera-neon, ○ fellou, ○ genspark, ○ browseros, ○ claude-for-chrome      |    15 |
| **Rebindable keyboard shortcuts** `keyboard-shortcuts`                             | ui-and-accessibility      | ○ brave, ○ vivaldi, ○ zen, ○ helium, ○ crest, ○ ardia, ○ openwork                                                |    14 |
| **History page** `history-page`                                                    | notes-and-library         | ◐ dia, ◐ opera, ◐ vivaldi, ◐ zen, ◐ crest, ◐ ardia                                                               |    13 |
| **Pricing, plans and subscriptions** `pricing-plans`                               | platform-and-distribution | ○ aside, ○ dia, ○ comet, ○ fellou, ○ genspark                                                                    |    11 |
| **AI tab grouping** `ai-tab-grouping`                                              | tabs-and-windows          | ○ chrome, ○ edge, ○ opera, ○ safari, ○ firefox                                                                   |    10 |
| **Enterprise and admin policies** `dev-admin-policies`                             | platform-and-distribution | ○ chrome, ○ brave, ○ edge, ○ openwork, ○ claude-for-chrome                                                       |    10 |
| **Mobile and tablet apps** `mobile-apps`                                           | platform-and-distribution | ○ comet, ○ chrome, ○ brave, ○ crest                                                                              |    10 |
| **Themes and wallpapers** `themes`                                                 | ui-and-accessibility      | ○ opera, ○ vivaldi, ○ zen, ○ helium, ○ ardia                                                                     |    10 |
| **Built-in VPN** `priv-built-in-vpn`                                               | privacy-and-blocking      | ○ brave, ○ edge, ○ opera, ○ vivaldi, ○ firefox                                                                   |     9 |
| **Screenshot and page capture** `screenshot-capture`                               | reading-and-capture       | ◐ arc, ○ opera, ◐ vivaldi, ○ helium                                                                              |     9 |
| **Toolbar customization** `toolbar-customization`                                  | ui-and-accessibility      | ○ brave, ○ vivaldi, ○ safari, ○ helium, ○ browseros                                                              |     9 |
| **Spoken conversation with the assistant** `ai-voice-conversation`                 | ai-chat                   | ○ comet, ○ chrome, ○ edge                                                                                        |     8 |
| **Auto-hide sidebar and toolbars** `auto-hide-ui`                                  | ui-and-accessibility      | ○ vivaldi, ○ zen, ○ helium, ○ ardia                                                                              |     8 |
| **Scheduled and recurring agent tasks** `automation-scheduled-runs`                | automation                | ○ aside, ○ openwork, ○ fellou, ○ browseros, ○ claude-for-chrome                                                  |     8 |
| **Browser exposed as an MCP server** `dev-mcp-server-for-agents`                   | integrations              | ○ aside, ○ openwork, ○ opera-neon, ○ browseros, ○ claude-for-chrome                                              |     8 |
| **Live folders** `live-folders`                                                    | tabs-and-windows          | ○ dia, ○ arc, ○ zen                                                                                              |     8 |
| **Native macOS look (Liquid Glass)** `native-macos-look`                           | ui-and-accessibility      | ○ zen, ○ safari, ○ helium, ○ ardia                                                                               |     8 |
| **Reader mode** `reader-mode`                                                      | reading-and-capture       | ○ brave, ○ edge, ○ vivaldi, ○ crest                                                                              |     8 |
| **Generate images in chat** `ai-image-generation`                                  | ai-chat                   | ○ aside, ○ edge, ○ opera                                                                                         |     7 |
| **Mini window for quick links** `mini-link-window`                                 | tabs-and-windows          | ○ arc, ○ crest, ○ ardia                                                                                          |     7 |
| **Start page and speed dials** `start-page`                                        | navigation-and-search     | ○ vivaldi, ○ safari, ○ ardia, ○ firefox                                                                          |     7 |
| **Auto-archive and clean up tabs** `tab-auto-archive`                              | tabs-and-windows          | ○ arc, ○ crest, ○ ardia                                                                                          |     7 |
| **Rename tabs** `tab-rename`                                                       | tabs-and-windows          | ○ arc, ○ zen, ○ ardia                                                                                            |     7 |
| **Install sites as web apps** `web-apps`                                           | tabs-and-windows          | ○ brave, ○ vivaldi, ○ safari, ○ firefox                                                                          |     7 |
| **CLI to script real tabs** `dev-cli-repl`                                         | developer-and-extensions  | ○ aside, ○ ardia, ○ opera-neon                                                                                   |     6 |
| **Layout presets** `layout-presets`                                                | ui-and-accessibility      | ○ vivaldi, ○ helium, ○ crest                                                                                     |     6 |
| **Natural-language history search** `nl-history-search`                            | navigation-and-search     | ○ comet, ○ chrome                                                                                                |     6 |
| **Reading list** `reading-list`                                                    | notes-and-library         | ○ brave, ◐ vivaldi, ○ safari                                                                                     |     6 |
| **Address bar calculator** `address-bar-calculator`                                | navigation-and-search     | ○ brave, ○ vivaldi, ○ firefox                                                                                    |     5 |
| **Queue follow-up prompts while the agent runs** `agent-queue-followups`           | ai-agent                  | ○ aside, ○ openwork                                                                                              |     5 |
| **Ask about videos and played media** `ai-video-and-media-qa`                      | ai-chat                   | ○ chrome, ○ brave                                                                                                |     5 |
| **Early access and beta channel** `beta-channel`                                   | platform-and-distribution | ○ aside, ○ opera                                                                                                 |     5 |
| **Close all unpinned tabs** `clear-unpinned-tabs`                                  | tabs-and-windows          | ○ dia, ○ zen                                                                                                     |     5 |
| **Copy page or tab URL** `copy-page-url`                                           | tabs-and-windows          | ○ zen, ○ helium, ○ firefox                                                                                       |     5 |
| **Enterprise policy and MDM** `enterprise-policy`                                  | platform-and-distribution | ○ vivaldi, ○ ardia, ○ firefox                                                                                    |     5 |
| **Control and notify through Slack, Telegram, Discord** `integ-chat-app-control`   | integrations              | ○ aside, ○ openwork                                                                                              |     5 |
| **Onboarding and setup flow** `onboarding`                                         | ui-and-accessibility      | ○ helium, ○ crest, ○ browseros                                                                                   |     5 |
| **PDF viewer and editor** `pdf-viewer-editor`                                      | reading-and-capture       | ○ edge, ○ zen, ○ firefox                                                                                         |     5 |
| **Send tab or file to another device** `send-to-device`                            | sharing-and-collaboration | ○ edge, ○ opera, ○ firefox                                                                                       |     5 |
| **Sidebar apps and web panels** `sidebar-web-panels`                               | ui-and-accessibility      | ○ edge, ○ vivaldi, ○ firefox                                                                                     |     5 |
| **Tab folders** `tab-folders`                                                      | tabs-and-windows          | ○ arc, ○ zen                                                                                                     |     5 |
| **Injection review and updatable safety lists** `agent-safety-lists-and-review`    | ai-agent                  | ○ aside, ○ claude-for-chrome                                                                                     |     4 |
| **Built-in knowledge of Gmail, Slack, Docs and similar sites** `agent-site-skills` | ai-agent                  | ○ aside, ○ claude-for-chrome                                                                                     |     4 |
| **Vendor-managed models and paid tier** `ai-managed-models-paid-tier`              | ai-chat                   | ○ brave, ○ openwork                                                                                              |     4 |
| **Several models answer together** `ai-multi-model-council`                        | ai-chat                   | ○ comet, ○ fellou                                                                                                |     4 |
| **Contextual prompt suggestions** `ai-prompt-suggestions`                          | ai-chat                   | ○ dia, ○ claude-for-chrome                                                                                       |     4 |
| **Back returns to opener tab** `back-to-opener`                                    | tabs-and-windows          | ○ zen, ○ helium                                                                                                  |     4 |
| **Simplified context menu** `context-menu-declutter`                               | ui-and-accessibility      | ○ zen, ○ helium                                                                                                  |     4 |
| **Custom tab icons and emoji** `custom-tab-icons`                                  | tabs-and-windows          | ○ opera, ○ zen                                                                                                   |     4 |
| **Remote control and hosted session API** `dev-remote-control-and-session-api`     | integrations              | ○ aside, ○ browseros                                                                                             |     4 |
| **Rewards, tipping and cashback** `integ-cashback-rewards`                         | integrations              | ○ brave, ○ opera                                                                                                 |     4 |
| **News feed on start page** `news-feed`                                            | navigation-and-search     | ○ brave, ○ opera                                                                                                 |     4 |
| **Reset pinned tab to its home URL** `pinned-tab-home-url`                         | tabs-and-windows          | ○ zen, ○ crest                                                                                                   |     4 |
| **Privacy report and tracker dashboard** `priv-privacy-dashboard`                  | privacy-and-blocking      | ○ vivaldi, ○ safari                                                                                              |     4 |
| **Site permissions panel** `site-permissions-panel`                                | privacy-and-blocking      | ○ edge, ○ zen                                                                                                    |     4 |

## Claims a probe contradicts

- `drm-playback` × aside
- `drm-playback` × crest
- `priv-ad-blocking` × aside
- `priv-ad-blocking` × opera
- `priv-ad-blocking` × crest
- `priv-tracker-protection` × zen

## Coverage by competitor

| Competitor                  | Tier | ● verified | ◐ in UI | ○ claimed | ✕ failed |
| --------------------------- | ---: | ---------: | ------: | --------: | -------: |
| Aside                       |    1 |          0 |      20 |        55 |        3 |
| Dia                         |    1 |          1 |      15 |        33 |        2 |
| Arc                         |    1 |          0 |      14 |        19 |        0 |
| Comet                       |    1 |          2 |      18 |        21 |        1 |
| Google Chrome (with Gemini) |    1 |          1 |      19 |        20 |        2 |
| Brave                       |    2 |          3 |      21 |        62 |        0 |
| Microsoft Edge              |    2 |          0 |      16 |        35 |        0 |
| Opera                       |    2 |          1 |      13 |        27 |        2 |
| Vivaldi                     |    2 |          0 |      15 |        41 |        0 |
| Zen                         |    2 |          1 |      13 |        58 |        2 |
| Safari                      |    2 |          0 |       0 |        40 |        0 |
| Helium                      |    2 |          2 |      19 |        37 |        1 |
| Crest                       |    2 |          0 |      12 |        34 |        3 |
| Ardia                       |    2 |          0 |      20 |        52 |        0 |
| openwork                    |    2 |          0 |       0 |        37 |        0 |
| Opera Neon                  |    3 |          3 |       0 |        10 |        0 |
| Fellou                      |    3 |          0 |       0 |        18 |        0 |
| Genspark Browser            |    3 |          0 |       0 |         9 |        0 |
| Firefox                     |    3 |          0 |       0 |        55 |        0 |
| BrowserOS                   |    3 |          0 |       0 |        36 |        0 |
| Claude for Chrome           |    3 |          0 |       0 |        24 |        0 |
