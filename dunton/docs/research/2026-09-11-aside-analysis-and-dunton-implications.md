---
title: Aside — product analysis, parity map, and implications for Dunton
type: strategic-research-note
app: dunton
status: design-input
completed: 2026-09-11
tags: [research, aside, competitor, agent, memory, cli, mcp, routines, parity]
---

# Aside — product analysis, parity map, and implications for Dunton

> **Read with the [verification addendum](2026-09-11-aside-verification-addendum.md).**
> It checks this note against Aside's official help pages and supersedes its
> conclusions where they differ. Examples: Aside Projects do carry
> instructions and memory, cloud handoff does not conflict with Dunton's
> constitution, and "Lens → Skill" is not accepted architecture.

## Executive call

Aside (aside.com, YC F25) is the closest competitor to Dunton found so far.
It is a Chromium browser whose agent works inside the user's real,
logged-in sites. Around that agent it ships Projects, a local Markdown
memory, a password manager the agent cannot read, scheduled routines,
remote control from Slack/Telegram/Discord, and a CLI + MCP server that
lets Claude Code, Codex, Cursor, and OpenCode drive the browser.

**Founder direction (2026-09-11):** Dunton is still being built, and it
must cover everything Aside already does. Aside's feature set is treated
as the parity floor, not as a surface to copy.

What this means:

> Aside proves the "browser hosts the assistant" position (F-01) and the
> "web apps become agent bodies" thesis (W-04) with real users. It also
> ships in ten weeks what Dunton has queued for later: a general agent that
> acts on sites. Dunton's differentiation must now come from what Aside
> does not have — portable Projects, re-entry, review, identity separation —
> while closing eleven capability gaps (seven clusters) listed below.

## What was examined

Three independent passes on 2026-09-11:

1. **Local install** (strongest evidence). Aside.app `1.0.910.1`
   (`at.studio.AsideBrowser`) and CLI `1.26.906.1630` on the founder's Mac.
   Read-only: `aside --help` for every command, `aside guide`,
   `aside skills show aside`, `aside memory show TAXONOMY.md`, the app
   bundle, and the data folder layout. No agent task was started.
2. **Public web.** aside.com (home, pricing, download, developers blog),
   docs.aside.com (developers page, changelog, help-center index), YC
   profile, press, Hacker News, and review sites.
3. **Dunton docs** for the comparison: `DUNTON.md`, `STATUS.md`,
   `features/README.md`, `soul/`, and `research/PRODUCT_MATRIX.md`. None of
   them mentioned Aside before this note.

### Scope and date clarification

Aside launched publicly on 2026-06-23. It is about eleven weeks old. Its
changelog ships almost daily (versions `1.26.6xx` → `1.26.9xx` over the
summer), so this map will decay fast. Revalidate before any decision that
depends on "Aside does not have X".

## Evidence-backed observations

### 1. The agent is the product; the browser is its body

Aside's core is one agent that drives the pages the user is already signed
in to. It needs no per-site integrations. Task effort goes from `off` to
`max`, plus `ultrabrowse` ("proactive browsing at the model's highest
thinking level"). Sessions can be resumed, **steered** (interrupt the
current step), **queued** (run after the current step), stopped, and they
spawn child sessions (subagents). Aside self-reports 99.0% on
Online-Mind2Web. Treat that number as a marketing claim until someone
reproduces it.
Source: local CLI help; `aside skills show aside`; aside.com.

### 2. The browser is also a tool for other agents

`aside exec` hands a task to Aside's agent. `aside repl` runs
Playwright-style JavaScript against real tabs (120 s timeout). `aside mcp`
exposes both as MCP tools over stdio. `aside skills install` pushes an
`aside-browser` skill into Claude Code, Codex, Cursor, and OpenCode. This
workspace already has that skill installed. The browser becomes the
"logged-in hands" of the user's coding agents. `aside host` extends this to
a browser running on another machine (remote control).
Source: local CLI help; `aside mcp` startup log; docs.aside.com developers.

### 3. Memory is a governed, three-layer Markdown store

Memory lives at `~/.aside/u/<n>/memory/` as plain Markdown, one store per
account. `TAXONOMY.md` defines it:

- **L1** — `MEMORY.md` (agent operating rules) and `USER.md` (stable user
  profile). Small, loaded every session, *derived* from the layers below.
- **Semantic** — one page per subject in `users/`, `agent/`, `people/`,
  `companies/`, `sites/`, `projects/`, `concepts/`, and
  `routines/<slug>/MEMORY.md`. Each page has frontmatter, `Current`, and
  `History`.
- **Episodic** — `episodic/YYYY-MM-DD.md`, append-only raw observations.

A write-routing decision tree and promotion rules move facts upward only on
repeated evidence. A background "Dreaming" pass extracts people, companies,
and decisions after tasks. A custom vector index (`.moss-cache/*.mossvec`)
backs `aside memory search`. Users can view, edit, and delete memory.
Source: local `TAXONOMY.md`; `aside memory list`; aside.com; eesel.ai review.

### 4. Safety is shipped as updatable browser components

Next to Chromium's own components, Aside ships `ActorSafetyLists`,
`AmountExtractionHeuristicRegexes`, and `CaptchaProviders`. The component
updater versions them the way Chrome versions Safe Browsing lists. The
names suggest they gate the agent near risky sites and money amounts. The
password manager uses the Secure Enclave and fills forms without showing
raw secrets to the model. Permission modes are `ask`/`guard` (default:
asks before touching folders outside scope) and `full-access`. Sensitive
actions raise inline approve/deny prompts.
Source: local `~/Library/Application Support/Aside/` component folders;
`aside exec --help`; aside.com.

### 5. Projects exist, but as task scopes

Aside Projects (changelog `1.26.723`) hold files, instructions, and
workspace folders. Sessions and channel connections can be scoped to a
`projectId`. Nothing found shows a portable Project package, re-entry
briefs, a Project-owned working set of tabs, or a steward. Memory is
per-account, and projects are just one folder inside it.
Source: `aside skills show aside` (`aside.projects.list`); docs changelog.

### 6. The agent reaches the user outside the browser

**Routines** are cron-scheduled tasks, each with its own memory page (Free
tier: 3; Pro: unlimited). **Channels** connect Slack, Telegram, and Discord
so the user can start and steer tasks from chat, with heartbeats and run
notifications. **Cloud handoff** (Pro) moves a running task to the cloud.
Its mechanics are undocumented.
Source: `aside skills show aside`; aside.com/pricing; docs changelog.

### 7. Commodity browser table stakes are done

Aside has vertical tabs, split tabs, a side panel that keeps page context
across tab switches, "Lasso" region selection, and import of bookmarks,
passwords, and history (via a dedicated `Aside Password Importer` helper).
It has a per-profile ad blocker (`AsideAdBlock`), a Widevine CDM
(`WidevineCdm/4.10.3050.0` in the data folder), privileged auto-update,
multiple profiles mapped to CLI accounts (`--account u0/u1/u2`) with
profile routing for agent sessions, and image generation and TeX rendering
in chat. A companion Chrome Web Store listing exists. Its relationship to
the app is unclear.

The Widevine folder matters for RFC-0017: a five-person startup shipping
a component-updated CDM suggests the Widevine licence is obtainable at
Aside's size. This is **not yet proof** of VMP signing. A Netflix playback
test in Aside would settle it (see validation list).

### 8. Business model

Prices are credit-metered: Free ($0, 500 credits, 3 routines), Pro
($20/month, 3× capacity, Ultrabrowse, Channels, Cloud handoff), Max
($200/month, 40×), and Enterprise (seats, shared profiles, shared vault,
team login). Users can bring their own ChatGPT or Claude *subscription* or
an API key. The model picker offers GPT-5.6, Grok, DeepSeek, Gemini, and
OpenRouter. The app is macOS only; Windows is in private beta; there is no
mobile app and no Linux build.

## Parity map

Legend: **Covered** = in the Dunton plan with a named home.
**Partial** = the idea exists but the Aside capability is not specified.
**Gap** = no home in Dunton today.

| # | Aside capability | Dunton home | Status |
| --- | --- | --- | --- |
| 1 | General agent acting on logged-in sites | Worker Runs (`product/05-runs-review-and-merge.md`); `helium-browser-foundation` Workbench | **Gap** — no queued feature ships a general site-acting Run |
| 2 | Effort levels, Ultrabrowse long-horizon mode | `sweep-wedge` (cited research Run) | Partial — research only, no act-on-site mode |
| 3 | Steer / queue / stop / child sessions | Run model | Partial — steer vs queue interrupt semantics unspecified |
| 4 | CLI `exec` (delegate a task) | Runtime host (`apps/runtime`), `dunton-protocol` | **Gap** |
| 5 | CLI `repl` (Playwright-style scripting of real tabs) | — | **Gap** |
| 6 | MCP server for external coding agents | F-01 bindings, `provider-conversations`, RFC-0002 external agent sessions | **Gap** — bindings go Dunton→provider, not provider→Dunton browser |
| 7 | Skill installer for Claude Code / Codex / Cursor | — | **Gap** |
| 8 | Remote host control | `desktop-companion` (pairing) | **Gap** |
| 9 | Account-wide memory: people, companies, sites, concepts | Project memory in the Open Project Vault; `knowledge-domains` (org) | **Gap** — Dunton memory is Project-scoped; nothing personal and cross-Project |
| 10 | Episodic → semantic → L1 promotion, background "Dreaming" | F-02 deferred classification; Steward filing proposals | Partial — same shape for resources, not for facts |
| 11 | Memory search (vector index), user-editable memory | Vault is plain files | Partial — no retrieval index specified |
| 12 | Site skills (Gmail, Docs, Sheets, Slack, Notion, LinkedIn, iMessage, YouTube) + user-authored skills | `site-lens-foundation` (read-only), `platform-navigation-adapters` | Partial — Lenses read; skills *act* |
| 13 | Routines (cron tasks with per-routine memory) | Project "automations" in the object model | **Gap** — no feature specifies scheduled Runs |
| 14 | Channels: Slack / Telegram / Discord control + notifications | `attention-controls`, re-entry inbox | **Gap** |
| 15 | Cloud handoff | — (local-first Runtime) | **Gap** — and in tension with W-08 |
| 16 | Agent-blind password manager (Secure Enclave) | `architecture/05` § Secrets (keychain storage, raw values never reach the model) + `credential.use` verb | Covered (contract) — no charter implements `credential.use` yet |
| 17 | Permission modes + inline approval gates | `runtime-policy-and-consent`; [ADR-0033](../decisions/ADR-0033-run-permission-modes.md) Ask / Full access | Covered (planned, queue #3) |
| 18 | Updatable agent-safety lists (risky actors, money amounts, captchas) | `runtime-policy-and-consent` | **Gap** — policy exists; shipped threat lists do not |
| 19 | Projects with files, instructions, folders | Core Project + Open Project Vault + DPPS | Covered — Dunton's model is deeper |
| 20 | Side panel chat with page context, persists across tabs | `extension-hud`, Assist presentation, board 06b page chat | Covered (planned) |
| 21 | Lasso region select | `extension-hud` capture | Partial — not specified |
| 22 | Vertical tabs, split tabs | `helium-browser-foundation` (split views) | Covered (planned) |
| 23 | Multiple profiles + profile routing of agent sessions | Profile object; RFC-0009 personas; profile-bound routing | Covered — Dunton is stronger on paper |
| 24 | Import bookmarks / passwords / history | Helium/Chromium importer; ADR-0025 library | Partial — verify Helium import on macOS |
| 25 | Ad blocker | RFC-0016 Profile-owned content blocking | Covered (RFC open) |
| 26 | Widevine playback | RFC-0017 consent-gated Widevine | Partial — blocked on licence |
| 27 | Multi-provider model picker, BYO key | F-01 multi-provider; `provider-conversations` | Covered in principle |
| 28 | BYO *subscription* (sign in with ChatGPT / Claude plan) | `provider-conversations` | Partial — subscription-as-engine not specified |
| 29 | Image generation, math rendering in chat | `project-threads` | Partial — rendering scope unspecified |
| 30 | Local-first storage, minimal context sent to models | W-08, Runtime egress tiers | Covered |
| 31 | Enterprise: seats, shared profiles, shared vault, team login | `knowledge-domains`, `project-composition` (Shares) | Partial |
| 32 | Chrome extension companion | Dunton for Chrome | Covered — Dunton's first surface |
| 33 | Auto-update with privileged helper | Release pipeline for Helium fork | Partial — verify plan |

Summary: 10 covered, 12 partial, 11 gaps. The gaps fall into seven
clusters (see "Dunton fit" below).

### Where Dunton already goes beyond Aside

Nothing found in Aside matches these. They are Dunton's defensible ground:

- **Portable Project** — Open Project Vault + `.duntonproject`/DPPS. It
  outlives the browser and the provider (W-08). Aside's memory is local
  Markdown, but it is an account store, not a portable work unit.
- **Re-entry and continuity** — "what changed, what needs me", Working Set
  restore (`project-continuity-loop`, W-06).
- **Review surface** — Runs as bounded, reviewable diffs with evidence
  (W-07, `product/05`). Aside shows transcripts and approve/deny prompts.
- **Steward** — a resident, per-Project agent that proposes filing,
  cleanup, and next actions. It never treats page text as instructions.
- **Identity as a security boundary** — Profiles, personas, guest-first
  link preview, Glance, ephemeral browsing.
- **Reading transforms** — Site Lenses (Wikipedia, HN), with provenance
  (W-03).
- **Attention** — Quiet Mode, the attention gate, bangs.
- **Provider neutrality as hosting** — provider conversations as tabs, not
  only models behind one agent.

## Qualitative counter-evidence and guardrails

- **Aside is young.** It is eleven weeks public, with thin HN discussion
  (about 2 comments) against strong X numbers. Reddit reports crashes,
  sign-outs, a large download, and doubt about the benchmarks. Its reach
  may be hype-led. Its feature list is still real, and it is installed and
  working here.
- **Parity is not the product.** Copying Aside's agent-first center would
  drop W-06 and W-07, the two theses Dunton's differentiation rests on. The
  gaps should be closed *inside* the Project/Run model. For example, a
  Routine is a scheduled Run inside a Project. An MCP call opens a Run whose
  result is reviewable. Account memory feeds the Steward.
- **Cloud handoff conflicts with W-08.** If Dunton adds it, it must be an
  explicit, per-Run egress tier under `runtime-policy-and-consent`, not a
  default.
- **Channels widen the prompt-injection surface.** A Slack or Telegram
  message that starts a Run is untrusted input. It must enter the same
  consent and scope checks as page text.
- **The Chrome + Gemini threat (F-01) is unchanged.** Aside is now the
  strongest *independent* reference for what "good enough" looks like.

## Dunton fit: add capabilities to the existing model

No new core object is needed. Each gap maps onto an existing one:

| Gap cluster | Lands on | Suggested vehicle |
| --- | --- | --- |
| General site-acting agent (1, 2, 3) | Run | New feature: `browser-agent-runs` (Workbench), after `runtime-policy-and-consent` |
| External control: CLI, REPL, MCP, skill installer, remote host (4–8) | Runtime + `dunton-protocol` | New feature: `agent-control-surface` — the Runtime already speaks Native Messaging |
| Personal memory beyond Projects (9–11) | Profile (personal) + Steward | RFC: Profile-scoped memory with episodic→semantic promotion, stored in the Vault format |
| Acting site skills (12) | Site Lens foundation, extended from read to act | RFC: Lens → Skill (read-only Lens, consented actions) |
| Routines (13) | Run + Project automations | New feature: `scheduled-runs` |
| Channels (14) | Attention inbox + Runtime | Later feature, after `scheduled-runs` |
| Updatable safety lists (18) | `runtime-policy-and-consent` | Extended 2026-09-11 (see that feature's decisions) |
| Cloud handoff (15) | Runtime egress tiers | Defer. Decide under W-08 |

## Delivery discipline

- The parity floor does **not** reorder the queue by itself. Queue #3
  (`runtime-policy-and-consent`) is a prerequisite for rows 1, 4–8, 13, and
  16–18. Every Aside-shaped agent feature needs consent, scope, audit, and
  egress control first. The cheapest parity move is to widen #3's scope
  now with updatable safety lists. Agent-blind credentials are already in
  the contract (`architecture/05` § Secrets). Aside's `full-access` mode
  was adopted on 2026-09-11 as
  [ADR-0033](../decisions/ADR-0033-run-permission-modes.md): an explicit
  per-Run Grant preset above a safety floor. Both changes landed in #3's
  charter the same day.
- Pick up the agent control surface (CLI + MCP) early. It is small on top
  of the existing Runtime host. It also makes Dunton useful to the
  founder's own Claude Code sessions, just as Aside already is.
- Keep each new capability a Run inside a Project so it lands in re-entry
  and review. That is where Dunton wins.

## What to validate with people

1. **Adoption test** — use Aside for one week of real work. Log which
   features get used daily versus once. Parity effort should follow that
   log, not the feature list.
2. **Widevine** — play a Netflix title in Aside on macOS. Success means
   Aside holds a VMP-signed licence. That is direct evidence for RFC-0017's
   licence path at startup size.
3. **Memory quality** — after a week, read `~/.aside/u/0/memory/`. Is the
   episodic → semantic promotion accurate, or noisy? This decides whether
   Dunton copies the taxonomy or keeps memory Project-scoped.
4. **Agent reliability** — run 10 of the founder's real multi-site tasks.
   Record success, the approvals asked, and failures. This sets Dunton's
   bar for `browser-agent-runs`.
5. **Re-entry gap** — does a user returning to an Aside Project after a
   week know what changed? If not, W-06 stands as Dunton's clearest wedge.

## Source confidence and revalidation

| Evidence | Confidence |
| --- | --- |
| Local install (CLI help, `TAXONOMY.md`, core skill API, bundle, component folders) | High — observed directly, 2026-09-11 |
| aside.com pricing, positioning, feature claims | Medium — vendor claims |
| docs.aside.com changelog entries | Medium-high — dated vendor record |
| Funding ($0.5M / $17M / $28.9M across aggregators) | Low — contradictory; not used |
| Benchmarks (Online-Mind2Web 99.0%) | Low — self-reported |
| Reception (HN, Reddit, press) | Low-medium — sparse, partly second-hand |
| Cloud handoff mechanics, Chrome extension role | Unknown — undocumented |

Revalidate by **2026-10-11** or before any decision that relies on Aside
lacking a capability. Aside ships almost daily. Recheck `aside --help`,
`aside skills list`, and the docs changelog first.

Sources: aside.com; aside.com/pricing; aside.com/download;
aside.com/blog/developers; docs.aside.com (developers, changelog, help
index); ycombinator.com/companies/aside; eomag.io (founder interview);
eesel.ai (review); piunikaweb.com (Windows beta); news.ycombinator.com
item 48651217.
