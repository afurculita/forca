---
title: Dunton — Current AI Browser Feature Matrix
type: research-comparison
app: dunton
round: "00"
status: active
as-of: 2026-08-07
tags: [research, comparison, ai-browsers]
---

# Current AI Browser Feature Matrix

## How to read this matrix

This is a **targeted, evidence-led snapshot**, not a claim of a complete global
market census. It covers products that either ship a desktop browser with
first-party AI or are an actively promoted emerging desktop product. “Features”
means publicly documented user-facing AI capabilities, not conventional browser
features such as bookmarks or ordinary sync.

- **✓** documented as current in a reviewed first-party source.
- **△** preview, waitlist, early access, regional, plan-gated, or otherwise
  limited.
- **?** vendor claim with sparse, undated, or internally inconsistent public
  documentation; do not treat as product parity.
- **—** no current evidence found in the reviewed first-party material.

Short source keys map to direct links and quality notes in
[source-index.md](source-index.md). A product having a feature does not imply it
is enabled by default, available in every region, or safe for sensitive work.

## Feature taxonomy

| Dimension | What is counted |
| --- | --- |
| **Context** | Current-page Q&A, selected/open-tab comparison, history, workspace, or connected-app context. |
| **Research and output** | Search, citations, reports, writing, slides, files, research export, or durable destination. |
| **Actions** | Clicking, typing, navigation, forms, scheduling, cross-site workflows, computer use, or task graphs. |
| **Memory and integrations** | Browsing-memory, persistent projects, profiles, connected applications, MCP, local models, or provider choice. |
| **Control and availability** | Data routing, retention, privacy/safety controls, review/approval, operating system, regional, account, and plan gates. |

## Main comparison

| Product | Context | Research and output | Actions / automation | Memory / integrations | Control, availability, and caveats | Sources |
| --- | --- | --- | --- | --- | --- |
| **ChatGPT Atlas** — sunset | ✓ Ask ChatGPT sidebar; page visibility; optional Browser Memories. | ✓ Natural-language new-tab search; research and analysis in browsing context. | △ Agent mode clicks/navigates and handles multi-step work; restrictions on code, downloads, extensions, local files, and sensitive financial use. | ✓ ChatGPT memory plus separate Browser Memories. | macOS; worldwide launch; agent preview for paid/business plans. **Scheduled to stop working 2026-08-09**, so use as historical/category evidence only. | A1–A3 |
| **Perplexity Comet** | ✓ Current tab and named-tab context; multi-tab summaries; Personal Search over history. | ✓ Perplexity search default; page summary / extraction; research assistance; email drafting and research organization. | ✓/△ Multi-step browser work, form fill, meeting/calendar and inbox workflows; restrictions/approvals depend on mode and enterprise policy. | ✓ Gmail/Calendar connector; profiles; browser sync; Enterprise controls. | Mac/Windows; Chromium + most Chrome extensions. Assistant defaults exclude history, all-tab list, cookies, passwords, local files, and typing; needed context may be retained up to 30 days. | C1–C5 |
| **Dia** | ✓ Always-available chat with page, tab, chat, and history context; sensitive-site exclusions. | ✓ Reports across tabs, Slack, Notion, Calendar/GSuite and other sources; shareable reports, to-dos, interview prep; Decks create presentation drafts. | △ Reviewed source material supports drafting, filling, and suggestions, not a general autonomous browser agent. | ✓ Morning Brief; Live Work; meeting preparation; profiles; saved splits; automatic tab groups; connected tools and memory controls. | macOS 14+/M1+; Windows waitlist. Claims local encrypted storage, E2E sync, tracker/ad block, SSO/admin controls, and per-site AI disablement. | D1–D4 |
| **Opera Neon** | ✓ Task workspaces collect tabs, documents, and AI conversations; Cards are reusable prompts. | ✓ ODRA "1-minute research" with sources; Chat agent. | ✓ Chat, Do, and Make agents for browser tasks, web apps, documents, and media; Make can continue cloud work after the browser closes. ✓ MCP Connector and CLI expose live browser context to external AI clients. | ✓/△ Cards and MCP/CLI workflows; external provider acts through live session. | Paid early-access/experimental product; Windows 11/macOS 13+; $19.90/month at public-access launch. Treat model catalog and detailed retention claims as volatile. | N1–N4 |
| **Fellou** | ✓/? Page/context awareness; multi-page comparison; agentic memory joining browser/chat/page/knowledge-base context. | ✓/? Deep web research and visual reports; cross-platform output including claimed research-to-Notion. | ✓/? Plans and executes multi-step web/desktop work; parallel background workspaces; schedules; monitoring; agent can pause for manual login. | ✓/? Cross-app workflow agents and Eko developer framework. | Current Mac downloads and paid task-credit tiers. Browser/desktop privacy and safety claims are marketing-heavy; vendor statements about local logins coexist with stated behavior/usage-data model optimization. | F1–F4 |
| **BrowserOS** | ✓ Page chat for Q&A, summary, extraction, and translation. | ✓ Structured data extraction; local/provider-selected models; supported MCP servers for Gmail, Calendar, Docs, Sheets, Notion. | ✓ Agent Mode clicks, types, navigates, fills forms, and runs workflows; scheduled tasks. △ Graph Mode is coming soon. | ✓ Bring own API keys; Ollama/LM Studio; MCP server for Claude Code, Codex, Cursor and other clients. | Open-source AGPL Chromium fork; Mac/Windows/Linux. Claims local-first sessions/screenshots/history, with anonymous product telemetry switchable off; agent mode needs capable models. | B1–B3 |
| **Genspark AI Browser** | ✓ Super Agent in browser pages; on-device model claims. | ✓/? Browser research and outputs; MCP store. | ✓/△ Autopilot / autonomous web work promoted by vendor. | ✓/△ On-device/offline model claim and MCP ecosystem. | Vendor documents Mac/Windows availability. The official browser experience overlaps a Chrome extension, so the browser-specific advantage requires hands-on validation. | G1–G2 |
| **Google Chrome — Gemini in Chrome** | ✓ Current-page Q&A; up to ten shared tabs; natural-language retrieval of synced history; YouTube Q&A. | ✓ AI Mode from omnibox; summaries; drafting; Workspace links (Gmail, Calendar, Drive); image transformation. | △ Auto Browse performs visible multi-step navigation, clicks and forms. | ✓ Google app integration; conversational context/history subject to account type and settings. | Gradual rollout. Auto Browse is US/English, 18+, personal account, Pro/Ultra, non-Incognito, and experimental; plan review, sensitive-step confirmation, stop/takeover. | CH1–CH5 |
| **Microsoft Edge — Copilot Mode / Browse with Copilot** | ✓ Copilot sidebar/current page; multi-tab reasoning; Vision; Journeys/history re-entry. | ✓ New-tab chat/search/navigation; tab compare/summarize; writing, podcasts, connectors, shopping. | △ Browse with Copilot selects, types and navigates in tabs. | ✓ Copilot Memory; Journeys; Microsoft 365/Graph data in enterprise mode. | Consumer mode is opt-in/preview. Browse with Copilot rolls out to M365 Premium US users; high-risk-site blocks, allow/block lists, screenshots in history, supervision, pause/stop. Enterprise agentic browsing is separately previewed. | E1–E4 |
| **Brave — Leo** | ✓ Page/video/PDF/image/document Q&A; tab mentions, multi-tab context, history search and tab organization. | ✓ Writing, rewriting, translation, source-cited Brave Search answers, meeting summaries/task lists; reusable Skills. | △ AI browsing is an explicit opt-in flag and early testing; runs in a distinct profile. | ✓ Local encrypted chat history/temporary chats; BYOM/local-model options; Skills. | Desktop/Android/iOS. Vendor claims reverse-proxy anonymization, no server retention or model training, and no account requirement. Agent profile is isolated and subject to alignment checks; Brave stresses residual risk. | BR1–BR4 |
| **Opera AI** — Opera One, GX, Air | ✓ Page interaction/summarization/extraction; Tab Island multi-tab context. | ✓ Web answers across sources; writing, planning/shopping help, image generation/understanding, file upload/generation, read-aloud. | △ Tab Commands use natural language to close, group, or organize tabs; no evidence of general transacting agent. | ✓ Accountless core chat; account adds management/higher image limits. | Free embedded assistant; desktop plus mobile. Adult-only, not private windows; sensitive-site/page-context safeguards; vendor says chats/files retain 30 days and are not used for training. | O1–O3 |
| **Firefox — Smart Window and AI controls** | ✓ Smart Window early beta uses tabs, history, optional local memories and web search; general Firefox has optional sidebar chat, AI link previews and AI tab groups. | ✓ Translation; link-preview key points; PDF-image alt-text; third-party chatbot sidebar. | — No current first-party evidence of cross-site transactional automation. | ✓ Selectable chatbot provider; local-memory claim for Smart Window. | Smart Window: US/Canada early beta, Mozilla account, no Private Window. Firefox 148+ has a single control to block current/future AI features and remove downloaded on-device models. | FF1–FF2 |
| **DuckDuckGo Browser + Duck.ai** | ✓ Optional Duck.ai from the address bar; page attachments; multi-model chat and chat history. | ✓ Ask/chat with supported models; search-oriented assistance. | — No first-party evidence of cross-site autonomous action. | ✓ Encrypted sync; local chat history plus privacy-proxy architecture. | Mac/Windows desktop browser. Privacy terms describe model-provider handling; assess selected model/search/sync before treating all work as local. | DD1–DD2 |
| **Samsung Internet for PC** | ✓ Galaxy AI browsing summaries and translations. | ✓ Summary and translation focused. | — No public agentic-action evidence found. | ✓ Cross-device history/bookmarks/Samsung Pass sync. | Windows PC beta/current releases; Galaxy AI availability is US/Korea-specific in reviewed material. | S1–S2 |
| **Yandex Browser with Alice AI** | ✓ Page, video, and document context; neural page/video summary; translation. | ✓ Search/chat, writing, and research assistance. | △ Shopping, booking, and research-agent claims appear on the product page; a 2025 announcement treated active-tab answers/agents as rolling out. | ✓ Alice assistant; Neural Protect security framing. | Regional product; rollout and feature language need version/geography validation before comparison on availability. | Y1–Y2 |
| **SigmaOS + Airis** | ✓ Native contextual chat; page / multi-page web reading; vertical-tab workspaces. | ✓ Search, summaries, and assistant help in workspace flow. | — No documented general browser transaction agent. | ✓ Workspaces/vertical tabs are core context model. | Mac desktop. Product page establishes contextual AI but not detailed data-retention/safety parity. | SO1 |
| **Sigma Private AI Browser** | ✓/? Local Eclipse LLM and page summaries. | ✓/? Deep-research and content-output claims. | ✓/? Vendor advertises navigation, form completion, and task execution. | ✓/? Local model positioning. | Mac/Windows download links on an undated product page. Use only as early/low-confidence category evidence until a current help/privacy specification is available. | SP1 |
| **Tabbit** | ✓/? Multi-provider AI; research/reading-cache outputs; highlights/chats. | ✓/? Claims research outputs and agent skills. | ✓/? Vendor advertises 2,000 agentic skills. | ✓/? Encrypted local history, bookmarks, highlights and chats; model/provider routing conditions matter. | Mac/Windows page provides downloads but also says “Launching Early June,” an internal freshness conflict. Treat maturity/availability as unverified. | T1 |
| **NeoBrowser** | ✓/? Gemini-powered page agent; Spaces isolate tabs, history, and cookies. | ✓/? Browser and app-building claims through Claude/MCP. | ✓/? Web-agent and app-building claims. | ✓/? Separate Spaces; Claude/MCP integration. | Mac/iOS only in reviewed product material; niche/early product with little dated operational documentation. | NB1 |
| **Arc Max** — legacy comparator | △ Link previews; Tidy Tabs / title / download naming; ChatGPT command-bar shortcut; Instant Links. | — No current page-Q&A or durable research workflow. | — No general browser agent. | △ Traditional Arc organization / Spaces remain, but current Max is narrow. | Opt-in/experimental/free on macOS/Windows; not iOS/Arc Search. **Ask on Page was removed 2025-08-28.** Data is sent to AI partners for Max features. | AR1–AR2 |

## Capability patterns that matter for Dunton

| Pattern | Products demonstrating it | What it means for Dunton |
| --- | --- | --- |
| **Selected/open-tab context** | Chrome, Edge, Comet, Brave, Opera AI, Dia, Firefox Smart Window. | The source tray must be visibly better than simply attaching tabs: editable, provenance-preserving, and clear about payload. |
| **History/memory recall** | Atlas, Chrome, Edge, Comet, Dia, Brave, Fellou, Firefox. | Retaining browsing context is becoming normal. Dunton should retain only user-approved research records rather than opaque behavioral memory. |
| **Reports and work outputs** | Dia, Fellou, Genspark, Opera Neon, BrowserOS, Edge. | A generic report is weak differentiation; Dunton needs structured claims, source links, review state, and a usable Brief destination. |
| **Agentic action** | Comet, Chrome, Edge, Neon, Fellou, BrowserOS, Genspark, Brave preview. | Treat actions as adjacent. They expand risk, not just capability; a targeted capture action can remain deliberately non-autonomous. |
| **Local/BYO/MCP agent bridge** | BrowserOS, Opera Neon, Brave. | Validates Dunton's local Codex/Claude Code bridge, but strengthens the need for narrow message schemas, source scoping, redaction, and approval. |
| **Explicit safety and privacy controls** | Atlas, Comet, Chrome, Edge, Brave, Opera AI, Firefox. | Privacy must appear in the UI: source choice, provider, retained data, destination, and confirmation should be inspectable before the write. |

## Exclusions and adjacent products

The Donut Browser entry below is a targeted post-round addendum reviewed on
2026-08-14; it does not change the AI-browser comparison snapshot above.

| Product / category | Why it is not a row above | Sources |
| --- | --- | --- |
| Browser Use Desktop | Its README describes keeping a normal Chrome browser; it is the agent half, not a browser replacement. | BU1 |
| Donut Browser | A profile-isolation and local-routing comparator, not an AI-browser product. Its profile, import, and MCP patterns inform Dunton’s browser-context UX but its anti-detection positioning is explicitly out of scope. | DB1–DB3 |
| ChatGPT Agent / Operator, Project Mariner, Manus, Taya, Moimobi | Browser-control agents, hosted automation services, extensions, or social-account automation rather than a standalone desktop browser. | Scope assessment |
| Genspark Chrome extension | An adjacent extension, not the standalone browser product compared above. | G1 |
| Naver Whale / CLOVA | Not included in this comparative evidence set because the targeted scan did not capture sufficient current first-party documentation of a comparable embedded-AI browser surface. | Scope assessment |
| Sidekick Browser | Treated as historical rather than a current competitor in this scan. | Scope assessment |

## Comparison limits

- A **✓** records what a vendor documents, not an independent reliability or
  security finding.
- A blank action cell means no evidence was found in the reviewed sources, not
  that a product could never add an action through an extension or external AI.
- The long tail changes quickly. Recheck regional availability, plan gates,
  pricing, model catalogs, and security claims immediately before an adoption or
  build decision.
