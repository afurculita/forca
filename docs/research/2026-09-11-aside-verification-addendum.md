---
title: Aside verification addendum
type: strategic-research-note
app: dunton
status: design-input
completed: 2026-09-11
tags: [research, aside, verification, parity, agent, browser]
---

# Aside verification addendum

## Purpose and precedence

This supplement verifies and narrows conclusions in the earlier [Aside analysis](2026-09-11-aside-analysis-and-dunton-implications.md). It does not replace that note's observation log. Where the two disagree, this addendum supersedes its conclusions.

Founder direction remains: Dunton should cover every capability Aside offers. “Coverage” is a product target, not a claim that every capability is committed to implementation, scheduled, or required for first launch. A capability can be covered by a contract or proposed home while remaining absent from the product. The [status ledger](../STATUS.md) remains authoritative for what exists.

## Verification basis

This pass used Aside's current official pages and fresh, read-only local metadata. No Aside task was executed, so agent reliability and end-to-end behavior remain untested.

The installed macOS application independently identifies as Aside `1.0.910.1` / build `910.1`, arm64, with bundle minimum macOS 13. The installed CLI identifies as `1.26.906.1630`. Aside's [component changelog](https://docs.aside.com/changelog/components) lists `1.26.908.1846` on September 8, 2026; its [native changelog](https://docs.aside.com/changelog/native) lists `1.0.910.1` without a date. The macOS help requirement says macOS 15+, which conflicts with the bundle metadata. Its help describes `exec`, `repl`, MCP, steering, queueing, stopping, model/effort/permission selection, local/remote/cloud hosts, and a skill catalog. These observations verify exposed interfaces, not successful execution or security properties.

Aside's official [browser-agent page](https://aside.com/features/browser-agent) describes acting in logged-in sites, working with local files, and Ultrabrowse. Its [memory page](https://aside.com/features/memory) describes history retrieval, task-derived “Dreaming,” procedural memory for sites, and editable local Markdown. Its [password-manager page](https://aside.com/features/password-manager) claims password and passkey import from 1Password, Apple Passwords, Bitwarden, Dashlane, LastPass, and Chrome, plus site grants and an audit view. Claims about hardware protection and post-quantum security were not independently verified.

The official [pricing page](https://aside.com/pricing) lists Free with 500 credits and three routines; Pro at $20/month with 3× capacity, unlimited routines, Ultrabrowse, channels, and cloud handoff; Max at $200/month with 40× capacity; and enterprise shared profiles, vaults, and administration. The [subscription help page](https://docs.aside.com/help/subscription) says Max has 30× capacity, so the multiplier is unsettled; current pricing is the better headline source. These are vendor claims and may change.

Aside's [privacy policy](https://aside.com/policy/privacy), updated June 23, says hosted-model context leaves the device. It also describes opt-in browser sync, including cookies, history, and bookmarks, plus vault sync and encrypted recovery. This more specific policy controls over the homepage's broader statement that nothing is shared with LLM providers.

The engineering post [How we built the SOTA browser agent](https://aside.com/blog/how-we-built-the-sota-browser-agent-that-outperforms-fable) describes background tabs that do not steal focus, a locked viewport, accessibility snapshots with visual fallback, and a REPL/Bash harness. Its benchmark is vendor-run and has not been independently reproduced. The [developers post](https://aside.com/blog/developers) documents CLI, MCP, REPL, screenshots/downloads, reusable skills, monitoring, and routines.

Official help materially corrects the earlier feature map. Aside Projects include a folder, source files, editable `AGENTS.md` instructions, per-Project memory, tasks/routines, and chat move/archive controls. They are more than task scopes, although no evidence yet shows Dunton-like portable packages or re-entry. [Security help](https://docs.aside.com/help/security) documents three UI modes—Read only, Guard, and Full access—and Allow/Ask/Deny tool rules. Aside Full access claims read/write anywhere; Dunton's accepted Full access currently pre-authorizes broad reads and named-model egress only. [Automation help](https://docs.aside.com/help/automation) distinguishes Cron, which creates a new task, from Heartbeat, which continues a chat; overlaps are skipped and unavailable targets pause. Changelog evidence also describes event-driven wakes.

[AI help](https://docs.aside.com/help/ai) documents ChatGPT, Claude, and GitHub Copilot subscriptions as well as API keys. [Memory help](https://docs.aside.com/help/memory) documents a creation toggle, Never/30/90-day episodic retention, editing, and audit. [Password-manager help](https://docs.aside.com/help/password-manager) and [password help](https://docs.aside.com/help/passwords) document URL matching; Always allow, While unlocked, and Never per item; Touch ID; passkeys/FIDO2; TOTP; sync; and no agent password-manager use in Incognito. These expand the parity target beyond a secret broker. Windows builds appear in the native changelog, so distribution and beta status remain unresolved rather than “no Windows.” See also the [setup requirements](https://docs.aside.com/help/get-started).

## Corrected Dunton parity reading

“Covered” in the earlier matrix often means specified, not shipped. Dunton currently implements the extension's explicit capture, Working Set restoration, portable Project store, Native Messaging host, and foundational Runtime packages. Browser Core, governed agent Runs, consent/audit enforcement, and most agent-facing capabilities remain drafted, specified, or unstarted ([status ledger](../STATUS.md#docs-vs-code-ledger)).

The secrets contract is not password-manager parity. Dunton specifies that raw credentials stay outside model context, and [ADR-0033](../decisions/ADR-0033-run-permission-modes.md) preserves that floor. It does not implement a full password/passkey manager, imports, sync, recovery, form filling, TOTP, passkeys, or site-grant audit. ADR-0033 also explicitly excludes `browser.fill`, `browser.submit`, and `credential.use` from Full access until later decisions authorize them. Its Full access is therefore not functional parity with Aside's claimed broad read/write mode.

Cloud execution is compatible with Dunton's constitution. Principle 8 says Dunton is local-first, not local-only, and permits opt-in encrypted sync, collaboration, and cloud execution while retaining local ownership ([constitution](../DUNTON.md#product-principles)). The earlier claim that cloud handoff conflicts with that principle was too strong. Dunton still needs a bounded Run, egress, custody, recovery, and receipt contract before cloud handoff is covered functionally.

Personal memory cannot silently pool identities. Dunton's Profile is a security boundary, while Project Knowledge is Project-scoped and selected context must remain visible. Any account-wide or cross-Project memory proposal must define Profile ownership, explicit crossings, deletion, provenance, and promotion rules. It cannot become ambient context shared across Profiles.

A “Lens → Skill” path is not accepted architecture. Site Lenses are currently explicit, read-only, source-anchored presentation adapters. Acting site skills require a separate proposal and authority model; the Lens contract cannot be treated as implicit approval.

The existing Native Messaging host proves a local transport boundary. It does not establish that CLI task delegation, browser REPL, MCP exposure, remote hosting, or reusable skill distribution are small changes. Each needs authentication, session targeting, capability enforcement, cancellation, receipts, recovery, and prompt-injection tests.

The presence of Aside component directories with names related to risky actors, payment amounts, or captchas does not prove those components govern agent policy. Likewise, an installed Widevine CDM or successful Netflix playback would demonstrate playback capability, not prove licensing terms, VMP credentials, or Dunton's right to redistribute equivalent components.

## Proposed ownership, not approval

Three near-term work packages provide clear homes for the largest operational gaps:

1. **`browser-agent-runs`** — general site-acting Runs, exact target leases, effort modes, steer/queue/stop semantics, background-tab behavior, visual/accessibility observation, and guarded browser actions. It depends on [runtime policy and consent](../features/runtime-policy-and-consent/README.md).
2. **`agent-control-surface`** — authenticated local CLI, REPL, MCP, reusable skills, screenshots/downloads, remote-host pairing, cancellation, and complete Run receipts.
3. **`scheduled-runs`** — Project-owned schedules, per-routine context and memory, missed-run recovery, notifications, budgets, disablement, and review history.

Remaining groups include the memory, credentials, models, channels/cloud, and enterprise capabilities above and the gaps below. These are proposed work packages; their implementation design and delivery order remain open. Additional UI/integration capabilities below are recorded in the [component changelog](https://docs.aside.com/changelog/components); browser behavior is recorded in the [native changelog](https://docs.aside.com/changelog/native).

| Verified or newly clarified Aside group | Dunton parity state |
| --- | --- |
| Background-tab agent operation without focus theft | Target for `browser-agent-runs`; no behavioral proof or implementation |
| Vertical/horizontal/pinned tabs, Split View, Agent Tabs and human takeover | Browser foundation target; verify ordinary browsing and agent coexistence |
| Global Mini Popup and public, read-only, revocable session shares | Unassigned tracked gap |
| Slack, Telegram, and Discord control and notifications | Proposed channel adapters over the same Run authority |
| Local Ollama/LM Studio models and subscription-backed models | Local models are directional; provider and subscription behavior remains unspecified |
| Incoming custom MCP servers and OAuth | Distinct from Dunton exposing MCP; unassigned tracked gap |
| Screenshots, lasso selection, translation, image generation, and Office artifacts | Partial homes across capture, Threads, and Artifacts; equivalent behavior unspecified |
| Windows distribution and browser/media/update polish | Browser-foundation verification scope; current Windows release status unresolved |

## Functional acceptance scenarios and unknowns

Parity should be judged through observable scenarios:

- A user starts a bounded Run that acts in a selected logged-in site, continues in background tabs, asks at the safety floor, and produces complete receipts without exposing cookies or raw credentials.
- A local coding agent uses authenticated CLI or MCP to select exact tabs, run a script, retrieve screenshots/downloads, steer or stop execution, and recover after interruption.
- A Cron starts a new bounded Run, a Heartbeat resumes the intended Thread without overlapping execution, event-driven wakes obey the same authority, unavailable targets pause safely, and every outcome is reviewable.
- A password or passkey import, fill, revocation, audit, sync, and recovery flow works while the model never receives the secret.
- Memory derived from tasks is inspectable, editable, deletable, source-backed, and unable to cross Profile or Project boundaries silently.
- Hosted models, BYO API keys, consumer subscriptions, channels, remote hosts, and cloud handoff each disclose what leaves the device and preserve Run-level control and provenance.

Unknowns remain substantial: no agent task was run; Aside's benchmark, hardware-security, post-quantum, safety-policy wiring, cloud-handoff custody, subscription mechanics, enterprise controls, and licensing claims were not independently verified. The capabilities remain coverage targets. Behavioral tests or documentary evidence are required before claiming equivalent behavior or choosing implementation details from Aside's apparent mechanisms.
