---
title: AI Research & Agentic Browser Extensions — Features & Comparison
product: Dunton
date: 2026-08-07
status: research
sources: two parallel web-research sweeps (AI research/capture extensions; agentic extensions), 2025–2026 sources cited inline
companion: ../00-ai-browser-landscape/landscape.md
---

# AI Research & Agentic Browser Extensions (as of 2026-08-07)

Dunton's direct competitor set: extensions that help users research/capture/organize
web findings, and extensions that let an AI act inside the user's existing browser.
Companion to the [AI browsers landscape](../00-ai-browser-landscape/landscape.md);
evidence-led round data lives in this folder's [findings](findings.md),
[feature-matrix](feature-matrix.md), [gaps](gaps.md), and
[watchlist](watchlist-additions.md).

## TL;DR

- **Durable, cited, multi-tab research output is an unclaimed intersection.** Sidebar
  chat giants (Sider, Monica, Merlin, MaxAI) synthesize but emit ephemeral chat into
  walled gardens. Capture tools (Glasp, Readwise, Recall, Fabric, Otio) are durable
  and source-linked but work highlight-by-highlight — no tab-set synthesis. The only
  true tab-sweep flow (NotebookLM Web Importer) terminates in Google's silo. Notion
  AI now cites per-claim ("always cites", Mar 2026) but **cannot see your browser**.
  Nothing takes "these 14 open tabs" → one per-claim-cited brief in the user's own
  knowledge system.
- **The sidebar-chat category has a documented privacy record.** USENIX 2025
  (UCL/UC Davis): Merlin transmitted **banking details and health records**; Sider
  captured activity in private browsing and sent prompts + IP to Google Analytics;
  Monica built demographic profiles persisting across sessions.
- **MV3 forces an architecture choice** — service workers are killed after ~30s idle,
  so agentic extensions either keep a side panel open, bounce to a **companion native
  host** (Claude's Chrome bridge, Open Browser Use), or route work to vendor
  cloud/desktop apps. That's exactly the pattern OpenAI (cloud browser + desktop app),
  Manus (cloud agent, local hands), and Google/Microsoft (native integration, no MV3
  at all) converged on in 2026.
- **Assistant-only is a security decision, not a capability gap.** Anthropic is the
  only extension vendor with a full published human-in-the-loop stack (site
  permissions, approval modes, blocked categories, injection classifiers). OpenAI's
  and Microsoft's Chrome extensions retreated to assistant-only. A Jul 2026 UW study
  found 4 of 7 tested agentic browsers could be made to bypass same-origin policy.
- **Casualties/pivots:** Wiseone dead (Apr 2025); Taxy AI dormant; MultiOn pivoted
  twice (→ Please → AGI Inc., mobile agents); Bardeen pivoted to sales/GTM.

## Matrix 1 — AI research & capture extensions

| | Status | Browsers | Multi-tab synthesis | Where findings GO | Citations | Knowledge base | Privacy record | Pricing |
|---|---|---|---|---|---|---|---|---|
| **Sider** | Active, 10M+ users | Chrome/Edge + apps | ⚠️ Deep Research reports (not tab-set) | **Wisebase** (own silo), share links, no Notion/Obsidian | Good in Deep Research, weak in chat | ✅ Wisebase; flat chat history | ❌ USENIX: private-browsing capture, prompts→GA | Free ~30 cr/day; ~$6.70–25/mo |
| **Monica** | Active (Manus lineage) | Chrome/Edge + apps | ⚠️ Deep Research | Chat + light Memo; copy-paste export | Cited Deep Research reports | ⚠️ chat memory only | ❌ USENIX: demographic profiling | Free 40 q/day; $9.90–19.90/mo |
| **Merlin** | Active | Chrome + mobile | ❌ | Chat only | Basic web-search links | ❌ | ❌❌ USENIX: **banking + health data transmitted** | Free 102 q/day; $19–29/mo |
| **MaxAI** | Active, stagnating | Chrome/Edge | ❌ | Chat only | Weak | ❌ | ⚠️ in USENIX cohort | Free; $12/mo |
| **HARPA AI** | Active | Chrome | ❌ (data plumbing) | **Webhooks/Zapier/Make/n8n/Sheets** (DIY) | Minimal | ❌ | ✅ local automation + BYOK | Free; $12/mo; $240 lifetime |
| **Glasp** | Active, big 2026 rewrite | Chrome/Firefox/Safari + mobile | ❌ (highlight-first) | **Best export matrix**: Notion sync, Obsidian, Roam, Logseq, Readwise, MD/CSV/JSON | ✅ source URL per highlight | ✅ + chat-with-highlights, social graph | ⚠️ **free tier public-by-default** | Free; ~$12.50/mo private |
| **Wiseone** | ☠️ Dead Apr 2025 | — | — | — | — | — | — | — |
| **Elicit** (ext.) | Active; pivoted May 2025 | Chrome/Edge | ✅ in app (papers only) | CSV/RIS/BibTeX from app | ✅ gold standard per-claim quotes | ✅ in app | ✅ credentials on-device | app tiers |
| **SciSpace Copilot** | Active | Chrome | ❌ | SciSpace notebook (silo) | Tied to open paper | ⚠️ in-app | Cloud | Free; ~$12/mo |
| **Otio** | Active | Chrome + apps | ✅ **best multi-doc synthesis** (lit reviews, conflict-finding) | Otio workspace (wants to BE the destination) | Source-grounded Q&A | ✅ searchable library | Cloud; training unknown | Free 5 docs/mo; ~$10–20/mo |
| **Recall** | Very active (2.0, side panel Apr 2026) | Chrome/Firefox | ❌ (item-by-item) | Knowledge graph; **MD export to Obsidian** | Summaries link to source | ✅ auto-linked graph + spaced repetition | ✅ private by default | Free; $7–10/mo |
| **Fabric** | Active | Chromium | ❌ | Fabric cloud drive (silo) | ⚠️ | ✅ self-organizing | Cloud | Free; ~$8/mo |
| **Notion Clipper** | Active but frozen; no AI | Chrome/Firefox/Safari | ❌ | Notion database (single pages) | Page URL only | (Notion) | (Notion) | Free |
| **Readwise Reader** | Active, mature | Chrome/Firefox/Safari | ❌ (one doc at a time) | **Reference standard**: auto-sync to Obsidian/Notion/Roam/Evernote/Logseq w/ metadata | ✅ source metadata | ✅ + daily review | Cloud | ~$9.99–12.99/mo |
| **NotebookLM Web Importer** | Active (Google), v3.29 Apr 2026 | Chrome | ✅ **bulk-imports open tabs** as sources | NotebookLM (Google silo) | ✅ citation-grounded Q&A/reports | ✅ per-notebook | Google cloud | Free-ish |

## Matrix 2 — Agentic browser extensions

| | Status | Browsers | Agentic depth | Safety / HITL | Execution & privacy | Pricing | Models |
|---|---|---|---|---|---|---|---|
| **Claude for Chrome** | Active beta; all paid plans Dec 2025; Quick Mode Mar 2026 | Chrome | ✅✅ clicks/types/forms, multi-tab, background + **scheduled workflows**, workflow recording, Claude Code bridge | **Best in category**: site permissions, Manual/Auto/Skip modes, high-risk confirmations, blocked categories, financial opt-in, injection classifiers | Cloud (page content → Anthropic) | Paid Claude plans; Pro reportedly gated to Haiku 4.5 | Claude (Opus 4.8 <0.08% injection success hardened) |
| **ChatGPT ext.** (Atlas successor) | Active, incomplete rollout, no GA (Jul 2026) | Chrome | ⚠️ **deliberately thin** — agents live in ChatGPT desktop app + OpenAI cloud browser | Inherits ChatGPT patterns; thin-by-design | Cloud | Plan-varied, undisclosed | GPT-5.x |
| **Gemini** (native Chrome) | Native Jan 2026 — **not an MV3 extension** | Chrome | ✅ Auto Browse (paid); WebMCP coming | Thin public detail; Unit 42: panel hijackable by other extensions | Google cloud; privileged native APIs | Free base; Auto Browse → AI Pro/Ultra | Gemini 3.x |
| **M365 Copilot ext.** | Rollout Feb 2026 | Chrome | ❌ assistant-only (actions stay in Edge) | — | Microsoft cloud | M365 licensing | OpenAI + MAI |
| **HARPA AI** | Active since ~2021 | Chrome/Edge | ✅ workflow builder, **monitoring/recurring checks**, extraction, form fill — scriptable RPA-with-LLM, not autonomous | User-authored workflows (implicit) | ✅ local automation, BYOK | Free; $12/mo; $240 lifetime | Multi + BYOK |
| **Bardeen** | Active; pivoted to sales/GTM May 2025 | Chrome | ✅ playbooks, triggers, LinkedIn automation | User-built | Hybrid | Free; ~$20/mo; ent. ~$1.5K/mo | Undisclosed |
| **Axiom.ai** | Active (updated Jul 2026) | Chrome | ⚠️ deterministic no-code RPA + optional AI steps; scheduling, parallel runs | Human wrote every step | ✅ local; BYO AI keys | Free 2h; $20–500/mo | Optional GPT/Claude steps |
| **MultiOn → AGI Inc.** | Pivoted twice; extension legacy | Chrome | (legacy autonomous tasks) | Historically weak | Cloud; new AGI-0 pitched on-device mobile | Opaque | Agent Q lineage |
| **Taxy AI** | ☠️ Dormant research preview | sideload | proto-agent loop | None | ✅ BYOK, fully local | Free OSS | stale (GPT-4 era) |
| **Nanobrowser** | ✅ Active OSS, growing fast | **Chrome + Firefox** | ✅ multi-agent (Planner + Navigator), forms, extraction | Visible execution; no classifier layer | ✅ **BYOK, fully local**; per-agent model assignment | Free OSS | Any (incl. Ollama) |
| **Manus Browser Operator** | Nov 2025 | Chrome/Edge | ✅ cloud agent with **local hands** — reuses your authenticated sessions | unknown | Cloud brain, local execution | Manus plans | Manus stack |
| **Zapier Agents** | Active | Chrome | ✅ actions across 7,000+ apps | Activity dashboard | Zapier cloud | Zapier plans | Mixed |
| **Open Browser Use** | v0.1.41 Jul 2026 | Chrome | Bridge: local native host drives real tabs (dev tool) | — | ✅ local | Free OSS | BYOK |

Not extensions but adjacent: **Browserbase/Stagehand v3** (cloud agent infra,
picks-and-shovels); **Perplexity's "AI Companion" extension** is assistant-only —
Comet the browser carries their agentic play.

## Key product notes

### The research-extension field, by strategy
- **Sidebar chat all-in-ones** (Sider, Monica, Merlin, MaxAI): multi-model chat +
  Deep Research reports. All cloud, account-required, ephemeral-output. The USENIX
  2025 study (UCL/UC Davis, Aug 2025) is the category's scarlet letter — Merlin
  moving banking/health data is the worst finding. Monica is the only one shipping a
  real browser agent ("Browser Operator") from an extension.
- **Capture/KB tools** (Glasp, Recall, Fabric, Otio, Readwise): durable and
  source-linked, but per-item. Glasp has the widest export matrix (Notion sync,
  Obsidian, Roam, Logseq + Jul 2026 imports from Matter/Raindrop) and snippet-level
  provenance; Recall adds a knowledge graph + spaced repetition; Otio is the only one
  doing genuine multi-document synthesis (auto lit reviews, conflicting-findings
  detection) but wants to be the destination, not feed yours.
- **Academic** (Elicit, SciSpace): Elicit's extension pivoted into a full-text
  retrieval companion (fetches paywalled PDFs via your institutional logins,
  credentials on-device); its per-claim source quotes remain the citation-quality
  gold standard. Papers-only universe.
- **The Notion gap**: Notion AI Research Mode now searches web + workspace with
  clickable per-claim citations ("always cites", Mar 2026) and Custom Agents write to
  databases — but **no Notion capability reads browser tabs**. The clipper is frozen
  and AI-free. The browsing-session → Notion-brief gap is unbridged by Notion itself.
- **NotebookLM Web Importer** (200K users): the closest "sweep tabs into a cited
  tool" flow — bulk-imports open tabs, links, RSS as NotebookLM sources for
  citation-grounded Q&A. Output lives in Google's silo.

### The agentic-extension field, by architecture
- **Claude for Chrome** is the reference implementation for safe agency: Manual/Auto/
  Skip approval modes, revocable site-level permissions, hard-blocked categories,
  financial-site opt-in, injection classifiers, scheduled workflows + workflow
  recording, and a Claude Code bridge. Still: zero-click vuln disclosed Dec 2025
  (patched Feb 2026), "ShadowPrompt" trusted-subdomain injection research, and a
  reported site-permission bypass via direct LevelDB write.
- **OpenAI post-Atlas**: the extension replaces only Atlas's page-awareness. Agent
  work routes to the ChatGPT desktop app ("ChatGPT Work") and a **server-side cloud
  browser**. Incomplete rollout, no GA date as of Jul 2026.
- **Google's structural moat**: Gemini in Chrome is native, not MV3 — privileged APIs
  (screenshots, local files, WebMCP) no extension can touch. Unit 42 showed that
  privileged panel is itself hijackable by other extensions.
- **OSS lane**: Nanobrowser (Chrome + Firefox, Planner/Navigator multi-agent, BYOK,
  fully local) is the de facto open reference for MV3 agentic extensions — and ships
  zero injection defenses. Taxy AI, its ancestor, is dormant.
- **RPA survivors**: HARPA (scriptable commands + monitoring + BYOK + lifetime plan)
  and Axiom (deterministic bots, AI as optional steps) sell control, not autonomy.
  Bardeen fled consumer for GTM/sales.

## Cross-cutting patterns

1. **MV3 is the forcing function.** No persistent background page → long-running
   agency needs a visible side panel, a companion **native host**, or vendor
   cloud/desktop offload. Every serious player picked one; owning the browser
   (Google, Microsoft) bypasses the constraint entirely.
2. **Ephemeral vs durable is the real category split** — not "AI vs no AI". Chat
   tools synthesize and forget; capture tools remember but don't synthesize; nobody
   does synthesize-then-persist-with-citations into the user's own system.
3. **Trust is the emerging axis.** USENIX 2025 findings, the UW same-origin study
   (4/7 agentic browsers bypassable), Zenity's PleaseFix family, and Anthropic's own
   published injection numbers pushed the market toward: BYOK/local (HARPA,
   Nanobrowser, Axiom, Taxy), on-device credentials (Elicit), explicit HITL (Claude),
   or assistant-only retreat (OpenAI, Microsoft extensions).
4. **Silo gravity.** Almost every tool wants to be the destination (Wisebase, Otio,
   Fabric, SciSpace, NotebookLM). The few that feed the user's existing system
   (Glasp, Readwise, Recall→Obsidian) are capture-grade, not synthesis-grade.
5. **Churn is high.** Wiseone dead; Taxy dormant; MultiOn double-pivoted; Bardeen
   repositioned; Atlas dead with its extension successor still not GA. Extension-only
   AI businesses without a durable-value moat are getting commoditized by native
   browser AI (free in-page Q&A in Chrome/Edge).

## Implications for Dunton

- **The wedge survives contact with both fields.** "Sweep this window into an
  existing cited Notion Brief" sits precisely in the unclaimed intersection: tab-set
  scope (only NotebookLM Importer has it) × synthesis (only Otio has it) × per-claim
  citations (only Elicit/Notion AI have it) × user's-own-system output (only
  Glasp/Readwise/Recall have it). No competitor has more than one of the four.
- **Architecture validated twice over.** MV3's service-worker limits make Dunton's
  MV3-extension + native-companion design the same pattern the category leaders
  converged on (Claude's Chrome bridge, Open Browser Use's native host). The local
  Codex/Claude Code bridge is Dunton's version of "cloud agent, local hands" — with
  the brain local too.
- **"No silent AI writes" now has market proof.** The assistant-only retreat of
  OpenAI/Microsoft extensions and Claude's approval-mode stack show explicit-action
  HITL is where serious vendors landed. Dunton's action-first HUD is aligned with the
  post-2026 security consensus, and the USENIX findings give it a marketing narrative
  against the sidebar incumbents.
- **Citation integrity is the quality bar to beat.** Elicit's per-claim source quotes
  and Notion AI's "always cites" set user expectations. A Dunton Brief should carry
  claim-level source links, not page-level bookmarks.
- **Watch closely:** NotebookLM Web Importer growing a Notion/export story (closest
  functional threat); Notion shipping any tab-awareness (would close the gap from the
  other side); Claude for Chrome's workflow recording + scheduling maturing into
  research use; Monica's Browser Operator normalizing extension-borne agents;
  WebMCP as a future structured-extraction surface for the sweep.
