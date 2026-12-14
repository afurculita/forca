---
title: Dunton — AI Research Systems and Agentic Browser Extensions Feature Matrix
type: research-comparison
app: dunton
round: "01"
status: active
as-of: 2026-08-07
tags: [research, comparison, ai-research, browser-extensions]
---

# AI Research Systems and Agentic Browser Extensions Feature Matrix

## How to read this matrix

This is a **targeted, evidence-led snapshot**, not a global market census.
Feature statements mean a capability is documented in the linked first-party
material; they do not independently establish reliability, completeness,
security, or availability for every account.

- **✓** documented current capability.
- **△** beta, preview, waitlist, plan/account/region-gated, or rollout-limited.
- **?** vendor claim or operational detail that lacks a current detailed help,
  security, or policy specification.
- **—** no evidence was found in the reviewed first-party material; it does not
  prove a product can never offer the capability.

Short source keys map to direct links and quality notes in
[source-index.md](source-index.md). "Citations" means a product documents
source links, references, or source-grounded answers — not a finding that every
citation validates adjacent AI prose.

## Capability taxonomy

| Dimension | What is counted |
| --- | --- |
| **Source scope** | Public web, selected sites, private/work sources, uploads, scholarly corpus, or an existing browser tab. |
| **Research and evidence** | Multi-step planning, search, extraction, citations, passage links, citation context, report/table generation. |
| **Persistence and handoff** | Project/workspace, export, collaboration, native Docs/Pages/Notion or other destination. |
| **Browser agency** | Current-page/tab access, DOM targeting, click/type/navigation/forms, reusable flows, scheduling, or a local control bridge. |
| **Control and availability** | User selection, review/interrupt, permissions, retention/privacy notes, plan/platform/region gates, and known evidence limitations. |

## General AI research systems

| Product | Source scope and control | Research, evidence, and output | Persistence / handoff | Controls, availability, and caveats | Sources |
| --- | --- | --- | --- | --- | --- |
| **ChatGPT Deep Research** | ✓ Public web; selected sites, files, and enabled apps. | ✓ User can review/edit a proposed plan, follow/interrupt progress, and receive a cited report with sources/activity. | ✓ Full-screen report; Markdown, Word, and PDF export; chat history until deleted. | △ Plan/country limits; enterprise app/RBAC/domain controls. ChatGPT **Agent** documentation is transitional and directs users to ChatGPT Work, so it is not counted as a stable separate product row. | R1–R3 |
| **Gemini Deep Research** | ✓ Google Search by default; user can choose Gmail, Drive, uploads, images, or NotebookLM sources. | ✓ Editable research plan → report; optional native visualizations; NotebookLM can expose candidate sources. | ✓ Canvas sharing and Google Docs export; past report discovery depends on Keep Activity. | △ Signed-in 18+ user; daily/concurrency limits and higher paid limits. Exact regional matrix was not captured. | R4–R5 |
| **Perplexity Research** | ✓ Web, uploaded documents, and Space links/files/custom instructions. | ✓ Iterative search, document reading, reasoning, and coding; source-cited research report. | ✓ Spaces, shareable Perplexity Pages, PDF/document export. | △ Free is limited; Pro/Enterprise access differs. Permanent files and thread attachments have different retention behavior. Model selection is automatic. | R6–R8 |
| **Claude Research** | ✓ Web search plus connected Gmail, Calendar, and Google Docs context. | ✓ Beta multi-search investigation that follows open questions and returns checkable citations. | △ Standard Claude conversation; no direct research-specific export/destination in reviewed sources. | △ Paid Pro/Max/Team/Enterprise; research consumes normal conversation limits faster. Connector scope is narrower than a broad “Workspace” label may suggest; older availability docs conflict with newer pages. | R9–R11 |
| **Microsoft 365 Copilot Researcher** | ✓ Public web plus permission-trimmed work files, mail, meetings, and chats; user chooses web/work/both. | ✓ Multi-step research, clarifying questions, structured cited report and source list. | ✓ Edit/share report; turn work into Microsoft 365 Pages, documents, or presentations. | △ Requires Microsoft 365 Premium or business/enterprise Copilot license; admin enablement can apply. "Deep Research" is retired terminology; Researcher is the current comparable agent. | R12–R14 |
| **Grok DeepSearch** | ✓ Web, X, training data, pasted documents, URLs, and datasets. | ✓ Multi-source synthesis, follow-up reframing, tables, and claim-linked citations. | ? Vendor says output is ready to share/drop into a deck; no specific export mechanism found. | ? Reviewed product material did not specify plan, region, retention, connectors, or governance for this workflow. | R15 |
| **You.com ARI** | ✓/? Enterprise public/private research; API can restrict/boost/block domains and set country/recency. | ✓ Automatic task decomposition; cited research; API returns cited Markdown/structured JSON and sources. | ✓/? Launch describes polished PDF output; API output is documented. Do not count 2025 “coming soon” slide decks as shipped. | ? ARI UI availability, connectors, and data handling are underdocumented in current public material; API pricing is not consumer-UI pricing. | R16–R18 |
| **Genspark Super Agent** | ? Shared context and “deep research” are advertised; source-selection mechanics are not detailed. | ? Research reports/decks and routed agent work are claimed. | ✓/? Team shared workspaces; export/persistence detail is sparse. | ? Credits/subscription and an “unlimited” claim subject to guardrails; weak public detail on citations, source controls, and safety. | R19–R20 |
| **Manus Wide Research** | ✓ Uploads/reference files, Projects context, and claimed Slack/Drive/Notion/Airtable connectors. | ✓ Main agent delegates similar subproblems to many parallel agents; synthesis can yield tables, reports, datasets, charts, and spreadsheets. | ✓/? Projects and shared spaces; vendor describes Notion/Airtable writeback. | △ Paid only; automatic trigger rather than manual switch; each subtask has a 50-credit cap. Privacy and total task economics were not established here. | R21–R24 |

## Scholarly and evidence-research tools

| Product | Corpus / source scope | Evidence and workflow | Persistence / handoff | Controls, availability, and caveats | Sources |
| --- | --- | --- | --- | --- | --- |
| **Elicit** | ✓ 138m+ papers advertised; Plus adds clinical trials; full text only where available. | ✓ Research Agent, reports, systematic-review screening, structured extraction tables and source views. | ✓ Zotero import; RIS, CSV, BIB, PDF, and DOCX export; Scale collaboration/API. | △ Free agent/report usage is limited. Hosted team terms and API terms differ on data-use/training, so do not generalize an API opt-in promise to the UI. | S1–S3 |
| **Consensus** | ✓ 220m+ peer-reviewed papers, including a medical corpus/guidelines mode; vendor lists Semantic Scholar, OpenAlex, crawl, and publisher sources. | ✓ Search/compare literature; accessible full-text AI quotes link to a specific passage/PDF context; graph and library features. | ✓ Private paper library, PDF upload/Zotero sync; API returns papers and metadata. | ? Current subscription details and a general training/retention commitment were not established. Corpus completeness depends on rights and indexing. | S4–S6 |
| **scite** | ✓ Citation-intelligence corpus of 1bn+ citation statements advertised. | ✓ Supporting/contrasting citation statements, visual networks, alerts, and reference checking for retractions/contrasting citations. | ✓ CSV export, dashboards, Zotero plugin, and Chrome/Firefox/Safari extensions. | △ Product pricing page is internally inconsistent about report/visualization limits. Citation treatment is not proof of factual validity or research quality. | S7–S8 |
| **SciSpace** | ✓ 200m+ papers advertised; search metadata/full text where available. | ✓ Literature-review workspace, table fields, paper Copilot, selected-passage help, and Deep Review drafts. | ✓ Library/notebook, CSV/XLSX/BibTeX exports, Zotero/ChatGPT integrations, shared links. | △ Vendor says uploaded library PDFs are private and not used to train AI; public plan limits/prices should be confirmed at checkout. No native real-time shared workspace is documented. | S9–S11 |
| **NotebookLM** | ✓ User-supplied notebook sources: Drive, files, text, URLs, YouTube transcripts, and Fast/Deep Research results. It is **not** a scholarly index. | ✓ Source-grounded chat with citations, reports, notes, audio/video overviews, mind maps, and data tables. | ✓ Persistent notebooks; viewer/editor/public sharing; reports → Google Docs and data → Sheets. | △ Source/chat caps by tier; web imports are HTML only/no paywalls; short documents may get document-level rather than passage-level citations. Consumer feedback is a training/review exception; Workspace/Education treatment differs. | S12–S15 |
| **ResearchRabbit** | ✓ 270m+ scholarly articles advertised; seed papers drive citations/references/authors and recommendations. | ✓ AI-assisted discovery, interactive paper/author/concept maps, collections, notes, and alerts. | ✓ Share collections and Zotero import. | ✓/? Core product is free; RR+ details were not verified. It is seed/network discovery, not a general-web or generated cited-answer system. | S16–S17 |

## Agentic browser extensions and control bridges

### Native browser operators

| Product | Browser context and actions | Output / integration / automation | Controls, data, and gates | Sources |
| --- | --- | --- | --- | --- |
| **Claude in Chrome** | ✓ Chrome desktop side panel can read, click, navigate, type, fill forms, and open/close/switch tabs and tab groups. | ✓ Pull page detail into notes, documents, and forms; browser tasks can start in Chrome, Cowork, or Claude Code. | △ Beta/paid-plan availability changes rapidly. Requires powerful debugger, scripting, tabs, storage, and tab-group permissions; Anthropic labels browser use risky. Team/Enterprise site allow/block lists exist; browser-specific retention detail was not established. | X1–X2 |
| **Genspark Chrome Extension** | ✓ Active-page context, screenshot/region capture, DOM targeting, click/fill/login/search forms, batch extraction, and claimed multi-step automation. | ✓ Sidebar tables/lists, comparison and analysis; session conversation memory across page switches. | △ Genspark says active-page reading occurs when used, not background history capture. No reviewed evidence of external destinations, MCP, scheduled flows, or a hard review/approval system; safety documentation is thin. | X3 |
| **Sider + Sider Operator** | ✓ Operator companion controls logged-in browser sessions, pages, clicks, typing, and multi-step workflows; work runs in dedicated tab groups. | ✓ Research, reports/files, tables, form fills, cross-site work, and Gmail triage claims; main Sider adds page/PDF/file/knowledge-base assistance. | △ Chrome-only Operator; users can view, pause, or stop steps. Public material does not substantiate injection defenses, retention, or site action allowlists. | X8–X10 |

### Reusable browser automation / RPA

| Product | Browser context and actions | Output / integration / automation | Controls, data, and gates | Sources |
| --- | --- | --- | --- | --- |
| **HARPA AI** | ✓ Opt-in page/selection/transcript/screenshot context; commands support navigate, wait, click/paste/scroll, extract, request, JavaScript, conditionals, loops, and jumps. | ✓ Page/search/PDF/YouTube research; scheduled monitors; Make, Zapier, n8n, webhook/REST and remote-browser GRID integrations. | △ Chrome and Chromium-family browsers; local chat history by default with optional cloud backup. Background access is for explicitly scheduled work. Custom JavaScript and remote access create a broad trust surface. | X4–X7 |
| **Bardeen** | ✓ Chrome-native scraper, web search, enrichment, and AI-assisted Playbooks; manual Playbooks plus event/date-triggered Autobooks. | ✓ CSV, Google Sheets, Airtable, Notion, CRM, Gmail, Slack, and other workflow destinations. | △ Local execution by default or optional cloud execution while off; account/credit consumption applies. Vendor states SOC 2 Type II, GDPR, and CASA tiers, but reviewed sources do not specify prompt-injection or action-approval controls. | X11–X13 |

### Developer / agent control bridges — adjacent to the end-user extension surface

| Product | Browser context and actions | Output / integration / automation | Controls, data, and gates | Sources |
| --- | --- | --- | --- | --- |
| **Browser Use** | ✓ Local CLI/MCP can attach through CDP to an existing Chrome profile, preserving open tabs, cookies, extensions, logins, and authenticated state; it can navigate/click/type/scroll/manage tabs/extract content. | ✓ Structured MCP tools; local agent skill; cloud sessions with recording/live view. | △ Open-source local MCP needs the user's LLM key; Cloud uses API key/credits. Docs expressly warn its local MCP has **browser and filesystem access** and should only connect to trusted or sandboxed clients. | X14–X16 |
| **Browser MCP** | ✓ Open-source local MCP server plus Chrome extension lets Claude/Cursor/VS Code/Windsurf control the signed-in browser for navigation, forms, extraction, testing, and general interaction. | ✓ Structured local control substrate, not a research/productivity suite. | ? Product claims local activity stays on device and uses the existing profile. Reviewed sources do not establish granular per-site policy, prompt-injection defenses, or retention guarantees. | X17–X18 |

## Assistant-only adjacent extensions

| Product | Documented AI assistance | Why it is adjacent rather than agentic | Sources |
| --- | --- | --- | --- |
| **Monica** | Page/chat/PDF/video assistance, writing, translation, search, and multi-model sidebar features. | No first-party evidence found in this pass for autonomous click/type/form/browser-control flows. | A1 |
| **MaxAI** | Chrome/Edge summaries, writing, translation, search, and assisted replies. | No first-party evidence found in this pass for autonomous click/type/form/browser-control flows. | A2 |

## Capability patterns that matter for Dunton

| Pattern | Products demonstrating it | What it means for Dunton |
| --- | --- | --- |
| **Chosen-source research** | ChatGPT, Gemini, Perplexity, Microsoft, You.com API, NotebookLM. | A source tray is no longer novel by itself. Dunton must make the current-browser source set visible, editable, bounded, and easy to return to. |
| **Claim-level evidence** | Consensus passage links, scite citation statements, Elicit/SciSpace extraction, NotebookLM source citations. | Store claim ↔ source relationship, excerpt/location, capture time, uncertainty, and review state; do not settle for a bibliography. |
| **Durable work surface** | Gemini Canvas/Docs, Microsoft Pages, Perplexity Spaces, NotebookLM, Manus/Bardeen claims. | A Notion destination is table stakes adjacent; Dunton's advantage must be structure and handoff quality. |
| **Authenticated browser action** | Claude, Genspark, Sider, HARPA, Browser Use, Browser MCP. | Real page action is feasible, but risks scale with permissions and privilege. Keep Dunton's first action read/capture-focused and visibly supervised. |
| **Reusable automation** | HARPA, Bardeen. | Generic workflows, variables, schedules, and integrations are a distinct RPA product. Do not inherit that scope by accident. |
| **Local agent bridge** | Browser Use, Browser MCP, HARPA. | Validates a local provider connection, but strengthens the case for Dunton's fixed native-messaging action schema and privilege separation. |

## Exclusions and comparison limits

| Product / category | Disposition | Why |
| --- | --- | --- |
| Native AI browsers | Covered in Round 00 | Chrome, Edge, Comet, Dia, Brave, BrowserOS, and similar browsers are a distinct delivery surface and already have a dedicated Dunton matrix. |
| Generic chat websites without a research or existing-browser action surface | Excluded | A product merely hosting a chatbot does not answer this comparison. |
| Standalone/hosted browser agents such as Operator or Mariner | Excluded | They are not extensions in the user's existing browser; use the AI-browser landscape when browser distribution is the question. |
| Every regional or long-tail extension | Excluded | This is a targeted scan of material, currently documented categories, not a claim of worldwide market completeness. |

## Comparison limits

- Vendor documentation describes intended capability, not a hands-on quality or
  safety result.
- A privacy or local-processing statement is not an independent audit, and
  enterprise contractual terms may differ from consumer terms.
- Availability, quotas, pricing, models, Chrome Web Store listings, and safety
  controls change frequently. Recheck first-party material before a build,
  procurement, or security decision.
