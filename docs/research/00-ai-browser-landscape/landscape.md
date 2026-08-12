---
title: AI Browsers Landscape — Features & Comparison
product: Dunton
date: 2026-08-07
status: research
sources: two parallel web-research sweeps (AI-native browsers; AI features in incumbents), 2025–2026 sources cited inline
---

# AI Browsers Landscape (as of 2026-08-07)

Competitive/context research for Dunton: every significant AI browser and in-browser
AI layer, their features, and what the landscape means for a local-first browser
research copilot.

## TL;DR

- **The standalone AI-browser wave is consolidating back into incumbents + extensions.**
  OpenAI Atlas launched Oct 2025, shut down Jul 2026 (capabilities → ChatGPT desktop
  app + a Chrome extension). Operator was folded into ChatGPT Agent (Aug 2025). Edge
  retired "Copilot Mode" as a separate mode (May 2026). Arc is in maintenance mode.
- **Chat is free everywhere; agentic browsing is universally paywalled.** Chrome Auto
  Browse → Google AI Pro/Ultra; Edge "Browse with Copilot" → M365 Premium; Opera
  Neon → $19.90/mo; Claude for Chrome → paid Claude plans; Dia Pro → $20/mo.
  Perplexity Comet is the outlier: full agentic free on all 4 platforms.
- **Prompt injection is the category's admitted-unsolved structural flaw.** OpenAI
  (Dec 2025): may "never be fully solved". UK NCSC: "may never be totally mitigated".
  Zenity "PleaseFix" (Mar 2026): zero-click attacks via calendar invites + 1Password
  credential extraction affecting Atlas/Comet/Dia-class browsers. Brave demonstrated
  Comet exfiltrating email + OTP via hidden Reddit text.
- **An explicit anti-AI counter-market exists.** Vivaldi (4M+ users, "Browse Without
  AI" manifesto), DuckDuckGo (AI optional/off), Firefox shipped a global AI kill
  switch after community backlash.

## Comparison matrix

| | Status | Platforms | Engine | Sidebar chat / page Q&A | Agentic (acts on pages) | Memory / cross-tab | Privacy model | Agentic pricing | Models |
|---|---|---|---|---|---|---|---|---|---|
| **Perplexity Comet** | GA all platforms Apr 2026 | mac/Win/And/iOS | Chromium | ✅ free, voice, Deep Research | ✅ free — forms, booking, email/calendar, background tasks (paid) | ✅ history-aware; flagship cross-tab synthesis | Local storage claim, but CEO stated ad-profiling intent | **Free** (Pro $20, Max $200 for premium models) | Sonar + GPT/Claude/Gemini; "Model Council" on Max |
| **OpenAI Atlas** | ☠️ **Dead Aug 9, 2026** (launched Oct 2025) | macOS only | Chromium | ✅ | ✅ Agent Mode (Plus+) | ✅ "browser memories" | No training by default | — (successors: ChatGPT app, cloud browser, Chrome ext.) | GPT-5 family |
| **Dia** (Browser Co. / Atlassian $610M) | GA, v1.33 Jun 2026 | macOS AS only (Win waitlist) | Chromium | ✅ chat-first URL bar, multi-tab chat | ⚠️ limited — "Skills" = user shortcuts, not autonomous agents | ✅ Memory + cross-device sync | Cloud; training policy undisclosed | Pro $20/mo (Skills, Memory, unlimited) | Undisclosed frontier mix |
| **Opera Neon** | GA Dec 2025 | Win/mac | Chromium | ✅ Neon Chat multi-model | ✅ Neon Do (local DOM) + Make (cloud sandbox builds sites/reports) | ✅ per-Task workspaces ("Tasks" + "Cards") | Do runs locally, no cloud auth sharing | **$19.90/mo, no free tier** | Gemini 3 Pro, GPT-5.1, Veo 3.1 |
| **Fellou** | GA (2.0) | mac/Win | Chromium | ✅ + Deep Search multi-site reports | ✅ core identity — Deep Action, shadow windows, open-source Eko framework | ✅ behavioral memory + knowledge base | Local action execution; policy unknown | Credits: free ~4 tasks; $19–$199/mo | Multi-model via Eko (Claude, GPT) |
| **Genspark** | GA | mac/Win | Chromium | ✅ Super Agent on every page | ✅ Autopilot + 700-tool MCP Store | unknown | 169 on-device local models for core outputs | Free tier; Plus ~$25/mo credits | On-device open models + cloud frontier |
| **Chrome + Gemini** | Agentic Jan 2026; UK/EMEA Jul 2026 | Win/mac/CrOS/And/iOS | Chromium | ✅ free side panel, cross-tab compare | ✅ Auto Browse (Gemini 3) — **paid** | ✅ tabs + Google-account integration | Cloud; "Keep Activity" training toggle, 72h retention | Google AI Pro/Ultra | Gemini 3 |
| **Edge + Copilot** | "Mode" retired May 2026 → modular opt-in features | Win/mac/iOS/And | Chromium | ✅ free; Voice/Vision, Study & Learn | ✅ Browse with Copilot — **M365 Premium, US** | ✅ long-term memory, History-Aware (opt-in), Journeys | Cloud; Feb 2026 default-on data-sharing criticism | M365 Premium | GPT-series + MAI |
| **Brave Leo** | Agentic early access May 2026 | Win/mac/Linux/And/iOS | Chromium | ✅ pages, PDFs, Docs, YouTube | ⚠️ early access, isolated profile | ❌ none by design (no server-side storage) | **Strongest**: no account, no storage, no training, IP-stripping proxy | Premium $14.99/mo (bigger models) | Llama/Qwen/Haiku free; Sonnet/DeepSeek/Kimi paid; Ollama BYO |
| **Opera (mainline) Aria** | Operator agentic since Mar 2025 | Win/mac/Linux/mobile | Chromium | ✅ + image gen, NL browser control | ✅ Browser Operator — local DOM, **free** | ⚠️ chat history; NL tab commands | Operator local; Aria cloud | Free | GPT + Gemini mix (Composer) |
| **Firefox** | Smart Window beta US/CA Mar 2026 | Win/mac/Linux | Gecko | ✅ provider-choice sidebar (Claude/GPT/Gemini/Mistral/Copilot) | ❌ none shipped | ⚠️ Smart Window sees tabs/history | Third-party cloud, opt-in; **global AI kill switch** | Free | User-selected third-party |
| **Safari** | AI expansion ships fall 2026 (WWDC Jun 2026) | Apple platforms | WebKit | ⚠️ no chat sidebar; Siri/Reader summaries | ⚠️ narrow agents: Notify Me watcher, password rotator | ⚠️ on-device semantic; no chat memory | **On-device + Private Cloud Compute, no training** | Free (hardware-gated) | Apple Foundation Models + ChatGPT fallback |
| **Vivaldi** | Anti-AI manifesto reaffirmed Jan 2026 | all desktop | Chromium | ❌ by pledge | ❌ | ❌ | N/A | Free | None |
| **Claude for Chrome** (ext.) | All paid plans since Dec 2025 | Chrome only | — | ✅ page-aware sidebar | ✅ full agent: clicks, types, forms, multi-tab | ⚠️ session context | Classifiers, high-risk-site blocks, permission prompts | Paid Claude subscription | Claude |

## Per-browser detail

### AI-native browsers

#### Perplexity Comet — the free-tier leader
- Launched Jul 2025 (Max first) → free Oct 2025 → GA on macOS/Windows/Android/iOS by Apr 2026.
- Sidebar assistant on every page: Q&A, summarization, voice mode, agentic search, Deep Research — all free, no account required.
- Agentic: navigates, fills forms, books, shops, manages email/calendar; background assistant tasks on higher tiers.
- Flagship feature: **cross-tab synthesis** — summarize/compare/find contradictions across all open tabs.
- Pricing ladder: free core → Comet Plus $5/mo (publisher content, 80% revenue share, $42.5M pool) → Pro $20 → Max $200 (Model Council multi-model deliberation).
- Criticisms: Brave's Aug 2025 research showed indirect prompt injection via hidden Reddit spoiler text exfiltrating email + OTP; CEO publicly framed the browser as an off-app data-collection vehicle for hyper-personalized ads (proton.me, time.com).

#### OpenAI ChatGPT Atlas — first major casualty
- macOS-only, Oct 2025 → shutdown announced Jul 9, 2026, dead Aug 9, 2026 (30-day export window, no auto-migration). Windows/mobile never shipped.
- Had: Ask ChatGPT sidebar, inline cursor writing help, Agent Mode (Plus+), "browser memories" (persistent page recall).
- Replaced by three things: upgraded browser inside the ChatGPT desktop app ("ChatGPT Work" multi-step office agent), a sandboxed **cloud browser** running agentic tasks on OpenAI servers, and a **Chrome extension** — OpenAI's browser play is now itself an extension.
- OpenAI conceded (Dec 2025) prompt injection in AI browsers "may never be fully solved".

#### Dia (The Browser Company → Atlassian) — the enterprise bet
- Atlassian acquired for $610M cash (Sep 2025). Arc: maintenance mode since May 2025, security patches only, no sunset date.
- Chat-first URL bar; "talk to your tabs" multi-tab chat; inline writing; Memory with cross-device sync (early 2026).
- Deliberately copilot-first, not agent-first: "Skills" are user-created shareable shortcut automations, not autonomous background agents.
- macOS Apple Silicon only; Windows behind waitlist (Jun 2026). Free tier with usage limits; Pro $20/mo.
- Complaints: lacks Arc's power-user tab model; models undisclosed; same prompt-injection exposure class as peers.

#### Opera Neon — the premium workspace play
- GA Dec 2025, $19.90/mo, no meaningful free tier — the only major AI browser that is subscription-only.
- Three agents: **Chat** (multi-model), **Do** (local DOM-based actions with live view + take-over), **Make** (cloud-sandbox agent that builds websites, games, reports, videos with shareable output) + ODRA deep-research agent.
- Strongest workspace-AI concept: "Tasks" = self-contained AI workspaces preserving context across sites/chats/docs; "Cards" = reusable community prompt components.
- Bundles frontier models (Gemini 3 Pro, GPT-5.1, Veo 3.1) under one fee.

#### Fellou — the agent-maximalist
- Startup; Fellou 2.0 built on its open-source **Eko** multi-agent framework (computer/file/browser agents, workflow planning, loop tasks).
- Deep Action: natural-language → multi-step workflows running in shadow windows/background; Deep Search: parallel multi-site research (Google/Reddit/LinkedIn/Quora) → structured reports; behavioral memory + personal knowledge base.
- Credit ("Sparks") pricing: free ≈ 4 tasks; $19/$39.90/$199 per month.
- Reliability criticized: gets stuck on complex layouts, loops, can't pass CAPTCHAs; small-vendor trust problem for credential-touching automation.

#### Genspark — the on-device angle
- Super Agent on every page (comparisons, review analysis, deal-finding); Autopilot autonomous browsing; **MCP Store with 700+ external tools**.
- Distinctive: 169 local models run on-device without internet for core outputs; free tier includes them. Limited independent review coverage.

### Incumbents

#### Chrome + Gemini — distribution wins
- Free Gemini side panel (Sept 2025) → **Auto Browse** agentic upgrade Jan 2026 (Gemini 3): scrolls, clicks, types, books, manages subscriptions — gated behind Google AI Pro/Ultra.
- Cross-tab reasoning, AI tab grouping, omnibox "AI Mode", Gmail/Calendar hooks.
- Pushing **WebMCP** (announced I/O 2026) as the standard for structured site↔agent interaction — the "agentic web" infrastructure play.
- Privacy: "Keep Activity" training toggle; up to 72h retention even when off; criticized for deep account-data weaving.

#### Edge + Copilot — from "mode" to modular
- Copilot Mode (Jul 2025) retired May 2026; features folded into the browser as **opt-in modular tools** — a notable strategic retreat toward consent-driven AI.
- Free: sidebar, Voice/Vision, Study & Learn, long-term memory, History-Aware Assistant (opt-in), Cross-Tab Reasoning, "Journeys" (resumable AI project sessions).
- Paid: "Browse with Copilot" in-page actions — M365 Premium, US only.
- Feb 2026 criticism: cross-product data-sharing toggle found on by default.

#### Brave Leo — the privacy pole
- Chat over pages, PDFs, Google Docs, YouTube; no account, no server-side conversation storage, no training, reverse-proxy IP stripping.
- Agentic browsing early access (May 2026) runs in an **isolated browser profile** — the most conservative agentic architecture shipped.
- Model picker incl. open models + local BYO via Ollama; Premium $14.99/mo. Also publishes prompt-injection research attacking rivals.

#### Opera mainline (Aria + Browser Operator)
- First incumbent with native agentic browsing (Operator, Mar 2025) — DOM-based, executed locally, free.
- Aria: sidebar + command line, real-time web via Composer (GPT + Gemini mix), image gen, natural-language tab commands ("close tabs untouched for an hour").

#### Firefox — provider-neutral, opt-in
- Sidebar with user-chosen provider (Claude, ChatGPT, Gemini, Mistral, Copilot). "Smart Window" beta (US/CA, Mar 2026) adds tab/history-aware assistant. No agentic execution.
- Only major browser with a formal **global AI kill switch** ("Block AI enhancements") — shipped after community backlash.

#### Safari — narrow, on-device, late
- Fall-2026 cycle (WWDC Jun 2026): automatic AI tab grouping, "Notify Me" page-watch agent, **agentic password rotator** (navigates sites, rotates compromised passwords), and the unique **AI-generated custom Safari extensions** (describe → Safari builds it).
- No chat sidebar, no general agent. Apple Foundation Models on-device + Private Cloud Compute; no training on user data; hardware-gated.

#### The anti-AI counter-market
- **Vivaldi**: "Browse Without AI" manifesto, reaffirmed Jan 2026; Vivaldi 8.0 (May 2026) shipped its biggest redesign with zero AI. 4M+ users; ~95% of polled users oppose AI features. **DuckDuckGo** joined the anti-AI-browsing push (AI optional/off).

### Agentic extensions (normal browser → agent)
- **Claude for Chrome** (Anthropic): limited beta Aug 2025 → all paid plans Dec 2025. Page-aware sidebar + full agent (clicks, types, forms, multi-tab). Safety layer: classifiers, high-risk-site blocks, permission prompts; Anthropic still labels browser use "inherent risk". Chrome-only.
- **OpenAI**: Operator dead (Aug 2025, → ChatGPT Agent); Atlas dead (Aug 2026, → ChatGPT app + Chrome extension). The extension IS the strategy now.
- Copilot and Gemini ship cross-browser extensions, but their agentic power stays native to Edge/Chrome.

## Cross-cutting patterns

1. **Consolidation, not proliferation.** Every standalone AI browser that lacked its own distribution died or pivoted (Atlas, Operator); survivors either have distribution (Chrome, Edge, Safari), a differentiated business model (Comet's free agentic + publisher revenue share), an acquirer (Dia/Atlassian), or a niche (Neon premium, Fellou agent-maximalist, Brave privacy).
2. **The paywall line is drawn at "acts on your behalf".** Reading/summarizing/chatting is free table stakes; clicking/typing/booking is monetized everywhere except Comet and Opera mainline.
3. **Security is the category's open wound.** Prompt injection is admitted-unsolved by OpenAI and the UK NCSC; every agentic browser shipped with demonstrated exploit chains (Comet email/OTP exfiltration, Zenity zero-click calendar + 1Password vectors). Mitigations shipped so far: isolated profiles (Brave), local DOM execution (Opera), permission prompts + site blocks (Claude), opt-in-everything (Edge post-May-2026).
4. **Memory/context is converging on "sees your tabs + history".** Cross-tab synthesis (Comet), Journeys (Edge), Smart Window (Firefox), Tasks (Neon), browser memories (Atlas†) — everyone converged on the same primitive Dunton calls a "research window".
5. **Two trust poles formed.** Cloud-maximal personalization (Google, Perplexity's ad-profiling stance) vs. local/private (Brave, Safari, Opera's local Operator, Genspark on-device, Vivaldi's refusal). The middle is emptying.

## Implications for Dunton

Dunton's wedge — *sweep a research window into a cited Notion Brief, local-first, no silent AI writes* — sits in gaps this landscape confirms rather than closes:

- **Nobody ships durable, cited research output.** Every browser above synthesizes *ephemerally* (chat answers, summaries that die with the session). Comet's cross-tab synthesis and Fellou's Deep Search reports are the closest, and neither lands findings in the user's own knowledge system with source links. The "findings trapped in tabs" problem is still unsolved.
- **"No silent AI writes" is now a differentiator with evidence behind it.** The category's exploit record (OTP exfiltration, credential extraction) makes autonomous write-access the scary part. Dunton's explicit-action HUD aligns with where the market retreated (Edge's opt-in modularization, Brave's isolated profiles, Claude's permission prompts).
- **Local-first has a proven audience.** Brave, Vivaldi's 4M anti-AI users, Safari's on-device stance, and Genspark's on-device models show the trust-pole Dunton claims is real and growing.
- **Extension strategy validated.** OpenAI abandoning its browser for a Chrome extension confirms Dunton's MV3-extension + native-companion architecture targets the right distribution surface — users keep their browser.
- **Watch:** WebMCP (Chrome's structured site↔agent standard) as a future integration surface; Safari's "Notify Me" page-watcher overlapping monitoring-type Brief updates; Comet potentially adding persistent/exportable research artifacts, which would be the closest competitive encroachment.
