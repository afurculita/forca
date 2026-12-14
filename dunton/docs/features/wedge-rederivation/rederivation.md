---
title: Dunton — Wedge Re-Derivation (F-01…F-33 → platform corpus)
type: synthesis
app: dunton
feature: wedge-rederivation
status: founder-decisions-recorded — corpus application APPLIED 2026-08-13
date: 2026-08-13
surface: platform
tags: [synthesis, disposition-table, historical-wedge, feature-backlog]
---

# Wedge re-derivation — disposition table

Synthesis artifact for the `wedge-rederivation` work item. Maps every
research-copilot wedge feature (F-01…F-33, `archive/research-copilot/product-spec.md`
§4) onto the platform corpus under the charter's translation rules, as
**corrected by founder direction 2026-08-13** (decisions.md, "Surface & Notion
direction"):

- Notion Brief → the Dunton Project (DPPS, ADR-0003/0005), **plus** optional
  Project mirroring to a configurable destination (Notion workspace/page
  first — wedge lineage — then local folder, Superhuman Docs, Google Drive,
  and others) — the concrete form of ADR-0003's providers-as-bindings
  (draft amendment D).
- Companion CLI → Dunton Runtime (ADR-0007), installed and paired via Dunton
  Desktop (ADR-0011); the CLI remains as the **dev-mode installer only**.
- Typed actions → Run starting contexts / capability verbs.
- HUD → **first-class primary presentation surface**, alongside the side
  panel and Project Home (NOT superseded by them; corrects the first-pass
  rule). Corpus spots that currently frame the side panel as the only
  extension surface are listed in § Corpus follow-ups.

Dispositions: **absorbed** (already in corpus) · **transformed** (same value,
new mechanism) · **re-proposed** (added to product/07 draft below, wedge
attribution) · **dropped** (none proposed — every drop is founder-only).

**Tally: 11 absorbed · 15 transformed · 7 re-proposed · 0 dropped.**

The audit's five zero-hit concepts resolve as six re-proposed rows
(F-01, F-15, F-17, F-18, F-20, F-25), grouped into the "Research synthesis"
backlog section (RS-1…RS-6) — **founder-approved 2026-08-13** (decisions.md).
The seventh re-proposal, F-02, follows the HUD-primary correction: the HUD
overlay has zero corpus hits and is re-proposed as amendment E.

## Disposition table

| F | Wedge feature | Disposition | Corpus anchor | Rationale |
| --- | --- | --- | --- | --- |
| F-01 | Sweep Window into Brief | **re-proposed** (RS-1 + RS-2) | product/07 draft § Research synthesis | Tab *capture* is absorbed (product/08 § MVP user loop, § Included in the shipped MVP scaffold), but the wedge's core — cited multi-tab **synthesis** into a durable conclusion — has zero corpus hits. Re-proposed as a Run kind over captured web Resources. |
| F-02 | Adaptive HUD | **re-proposed** (amendment E) | product/07 draft § Presentation surfaces; existing rails: roadmap/00 Phase 1 side panel + Project Home; ADR-0010 shared UI | Founder direction 2026-08-13: Dunton supports multiple presentation surfaces with the **HUD overlay as primary** — the corpus names only the side panel and Project Home (zero HUD hits), so the HUD overlay (and adaptive layouts) is re-proposed rather than mapped away. Shared-controls-across-layouts survives via ADR-0010's shared Project UI. Corpus spots declaring side-panel-only framing → § Corpus follow-ups. |
| F-03 | Source Tray | transformed | architecture/01 § Run ("context selector and resource snapshot"); product/08 § MVP user loop (explicit selected-tab capture); architecture/05 § Local read versus cloud egress | "Visible, editable list of what the AI reads" → the Run context selector plus explicit capture; payload inspection → egress decision preview (arch/05: egress decisions specify what leaves). Same guarantee — nothing collected silently — new mechanism. |
| F-04 | Project Badge + Window Context Memory | absorbed | roadmap/00 Phase 1 MVP scaffold "window-to-Project binding"; architecture/01 § View; product/07 § Switching and navigation | Window-remembered project is literally the View object + window-to-Project binding, already scaffolded. AI-suggested-never-applied switching = product/07 "rule explanation and correction" + Steward proposes-only posture (DUNTON.md § Resident agent model). |
| F-05 | Provider Picker | absorbed | product/07 § Runs "runtime chooser or automatic routing"; § Provider and runtime interoperability (Codex/Claude/OpenCode adapters); ADR-0008 | Per-request choice among locally authenticated CLIs is the runtime chooser over gateway adapters. Local entitlements posture carried by ADR-0007/ADR-0008. |
| F-06 | Cited Draft Review + Write Policy | transformed | DUNTON.md § Security ("External writes follow a Draft → Preview → Commit flow unless narrowly pre-authorized"); product/05 § Review surface; product/07 § Runs "staged external actions" | The two-tier companion-enforced Notion write policy → Draft→Preview→Commit enforced by the Runtime capability broker (ADR-0007), with staged external actions and Run review. The *per-claim citation rendering* half is not in the corpus — carried by RS-2. |
| F-07 | Inline Create Brief | transformed | product/07 § Project foundation ("create … Projects"); architecture/01 § Resource (note/artifact kinds) | "Create a research thread without leaving the flow" → inline Project (or note Resource) creation from any presentation surface (HUD or side panel). The Brief lives in the Dunton Project (ADR-0003); mirroring it to a configured destination (Notion first) is optional per amendment D. |
| F-08 | Guided Notion Research Hub Setup | transformed | roadmap/00 Phase 2 "import/export and schema validation"; product/07 § Trust "schema migrations"; § Provider interop "explicit ChatGPT/Claude Project binding" | The protected value — first-run works from empty state, drift blocks writes instead of corrupting — is DPPS schema validation + migrations (ADR-0005). Guided destination setup returns as the configuration flow of the optional Project **mirror** (amendment D — configurable destinations, Notion first) — founder direction 2026-08-13. |
| F-09 | Companion Install & Provider Connection | absorbed | ADR-0011 (Dunton Desktop installs/pairs Runtime); roadmap/00 Phase 2 MVP scaffold (installer, exact extension origins, no listening port, keychain references) | Fully carried forward, upgraded: companion CLI → Dunton Runtime (ADR-0007) installed and paired via Dunton Desktop (ADR-0011), with the CLI retained as **dev-mode installer only**; Keychain-only credentials → "keychain references" + DUNTON.md § Security (secrets in OS credential broker). |
| F-10 | Sensitive-Page Guard + Payload Bounds | absorbed | product/08 § Capture safety (auth/payment/credential-bearing pages rejected, excerpt + batch caps); architecture/05 (untrusted page content, egress bounds) | Same guard, same bounds, now stated as platform capture-safety policy rather than wedge extraction rules. |
| F-11 | Activity History | absorbed | product/07 § Trust "inspectable egress log", "portable visible Run history", "explain every consequential action"; DUNTON.md § Project contents (visible transcripts, actions, provenance) | Local auditability of every consequential action is a platform invariant, broader than the wedge's per-op log. |
| F-12 | Resilience & Draft Recovery | absorbed | product/05 § Resumption (exact live-Run reconnection); product/07 § Runs (Runtime-confirmed active status, new bounded retry, and staged external actions) | Never-lose-work → durable Run state + staged (never background-replayed) external actions; a still-live Run can reconnect, while a terminal Run retry is a new bounded proposal. Failed-write drafts are staged actions awaiting explicit commit. |
| F-13 | Settings & Connection Health | transformed | roadmap/00 Phase 2 "visible Runtime pairing state"; ADR-0011 (pairing state); product/07 § Provider interop (binding status implied) | Pairing/connection health is corpus-anchored. **Partial:** no single named settings surface exists in the corpus; treated as UI composition detail of the presentation surfaces (HUD / side panel / Project Home), not a missing feature. Flagged in notes, not re-proposed. |
| F-14 | Ask This Page | transformed | product/07 § Runs "start from current page, selection, Resource, issue, file, or task" | `ask_page` → a Run starting context, verbatim in the backlog. Per-claim citation on the answer → RS-2. |
| F-15 | Compare Selected Tabs | **re-proposed** (RS-1) | product/07 draft § Research synthesis | "Start from selection" exists as a Run context, but the structured *cited comparison* output — the decision moment of research — has zero corpus hits. Re-proposed with sweep as the two variants of cited multi-source synthesis. |
| F-16 | Add to Brief | absorbed | product/08 § MVP user loop + § Included in the shipped MVP scaffold (explicit current-page capture with title, URL, canonical URL, timestamp, excerpt, hash, provenance) | The lightest verb is exactly MVP explicit capture with provenance into portable Project state (DUNTON.md § Definition of done). |
| F-17 | Brief Delta | **re-proposed** (RS-3) | product/07 draft § Research synthesis; faint echo: product/07 § Automation "source contradiction detection"; architecture/01 § Relationship (supports/contradicts) | The relationship vocabulary exists but nothing produces a per-synthesis adds/confirms/contradicts report. Externally validated differentiator (Otio conflict-surfacing per spec F-17). |
| F-18 | Countercase | **re-proposed** (RS-4) | product/07 draft § Research synthesis | Zero corpus hits. Named anti-confirmation-bias differentiator; nothing in Steward or Runs plays this role today. |
| F-19 | Session Close | transformed | product/04 § Re-entry Brief; DUNTON.md principle 5 ("Re-entry is the north star"); product/07 § Steward "re-entry brief" | The value — resume in seconds — is carried by the Steward-maintained re-entry brief; user-invoked close becomes unnecessary when the Steward maintains state continuously. |
| F-20 | Source Health | **re-proposed** (RS-5) | product/07 draft § Research synthesis; hook: architecture/01 § Resource (state is separate from kind) | Zero corpus hits. Classification (manufacturer / independent / anecdote / retailer / stale) is Resource metadata + staleness detection ("source snapshots and change detection" covers change, not trust class). |
| F-21 | Decision Ledger | transformed | architecture/01 § Memory ("Decisions remain distinct records because they need alternatives, rationale, consequences, and status"); product/07 § Steward "open decisions" | Decision records are first-class in the domain model. The wedge's *confidence + revisit date* fields are the dropped delta → RS-6. |
| F-22 | Brief-Aware Additions | transformed | product/07 § Steward "routing and resource-role classification", "proposed facts, memories, tasks, and decisions"; architecture/01 § Relationship | "How does this source relate to the work" → Steward classification + typed relationships (supports/contradicts/references). The open-question mapping report folds into RS-3. |
| F-23 | Brief Resurfacing | transformed | product/07 § Resources "duplicate detection", "full Project search", "Project-aware browser history"; § Switching "project-aware external-link routing" | Conservative variant (URL-match on open, no page reads — FQ-3) maps to known-source/duplicate detection at capture and project-aware history. No-background-collection posture preserved by product/08 § Permission posture. |
| F-24 | Brief Peek | absorbed | roadmap/00 Phase 1 "new-tab Project Home"; product/07 § Steward "ambient Project state"; product/00 (project experience) | Read-only in-browser view of the work record is the Project Home + ambient Project state, rendered on any presentation surface including the primary HUD overlay — stronger than the wedge version because DPPS is local (no Notion fetch, ADR-0003/0005). |
| F-25 | Revisit Reminders | **re-proposed** (RS-6) | product/07 draft § Research synthesis; rails: product/04 § Attention Inbox; product/07 § Automation "schedule … triggers", "waiting-condition wake-up" | The delivery rail (Attention Inbox, schedule triggers) is absorbed, but nothing records or reads decision revisit dates. RS-6 adds the fields (with F-21) and routes due revisits to the Attention Inbox. |
| F-29 | Graduated Approval Modes | absorbed | DUNTON.md § Security ("unless narrowly pre-authorized"); product/07 § Steward "budget and autonomy controls"; ADR-0007 (capability broker); product/05 (permission requests) | Manual/Confirm/Auto per action + per-site → capability policies, pre-authorization, and autonomy controls enforced by the broker. |
| F-27 | Project Packs | transformed | product/07 § Project foundation "Project templates"; § Steward "successful-work detection and Skill creation"; § Automation "recurring Skill execution" | Per-project tailored action sets → Skills scoped to Projects + Project templates; typed-only actions posture preserved (Skills are data, never page-provided prompts). |
| F-28 | Shareable Proof Pack | transformed | product/07 § Trust "`.duntonproject` export; thin, standard, and archive modes; selective redaction"; § Provider interop "selected-context export" | Conclusion + uncertainty + sources packet → selective, redacted selected-context export. The "how sure I am" line depends on RS-6 confidence fields. |
| F-30 | Per-Leg Model Assignment | transformed | product/07 § Runs "runtime chooser or automatic routing"; § Provider interop "local-model runtime/driver alongside provider and CLI adapters" | Cheap-model extraction + strong-model synthesis → automatic runtime routing across drivers. Explicit per-leg split within one request is a routing-policy refinement, not a separate feature. |
| F-31 | User-Configurable Actions | transformed | architecture/01 § Automation (trigger, conditions, actions, capability policy); product/07 § Steward "Skill creation"; § Automation "recurring Skill execution" | Actions-as-data → Skills + Automations with declared capability policy and budgets — the platform's generalization of the wedge's closed-contract extension design. |
| F-32 | Cross-Browser Support | absorbed | roadmap/00 Phase 1–2 MVP scaffolds ("recognized installed Chromium browsers", per-browser registration dry-run); ADR-0011 | Already implemented at scaffold level: installer discovers recognized Chromium browsers; per-browser side-panel compatibility is a named manual gate. |
| F-33 | Public Distribution | absorbed | roadmap/00 Phase 5 (build/update pipeline, stable/beta/nightly), Phase 7 (team policy, enterprise audit), § Gates | "Build personal, design productionizable" is the roadmap's own gate structure; store packaging and multi-user auth live in Phases 5–7. |

Row order follows spec §4 (F-26 sits in T2, F-29 in T3).

## Notes and residual ambiguities (MEDIUM — not founder-blocking)

- **F-13 partial:** the corpus names pairing state but no unified
  settings/health surface. Treated as presentation-surface composition
  detail (HUD / side panel); if the
  founder wants it inventoried, one line under product/07 § Browser-specific
  or § Trust would close it.
- **F-23:** mapping is the conservative FQ-3 variant only; any stronger
  resurfacing (semantic match while browsing) would violate product/08
  § Permission posture and is NOT carried.
- **F-19:** if Steward-maintained re-entry briefs prove insufficient, a
  user-invoked "close session" trigger is a one-line automation, not a
  feature; no amendment proposed.

## Proposed amendments (drafts — APPLIED to corpus files)

A–C are **founder-approved 2026-08-13** (decisions.md "Adopt RS-1…RS-6");
D–E implement the founder's corrections of the same date — configurable
multi-destination Project mirroring (decisions.md, "Project mirroring is
configurable and multi-destination") and HUD-primary presentation surfaces.
All are APPLIED verbatim.

### A. `product/07-feature-backlog.md` — new group, insert after "## Project Steward" — APPLIED

```markdown
## Research synthesis

Wedge-derived (research-copilot F-NN attributions); per-claim citation and
review posture inherits the Draft → Preview → Commit security principle.

- cited multi-source synthesis Runs: sweep a window's captured tabs, or
  compare a selected set, into a durable synthesis artifact (answer, cited
  claims, open questions) appended to the Project [F-01, F-15];
- per-claim citations on every synthesis output — each claim traceable to a
  source Resource, excerpt, and timestamp [F-01, F-14, F-15];
- synthesis delta against prior findings: what each new synthesis adds,
  confirms, or contradicts, using supports/contradicts relationships
  [F-17, F-22];
- countercase generation: on demand, argue against the Project's current
  conclusion from its own sources, listing weak assumptions [F-18];
- source-health classification as Resource metadata — manufacturer claim,
  independent review, forum anecdote, retailer copy, stale fact — shown
  wherever sources appear [F-20];
- decision confidence and revisit dates on Decision records, with due
  revisits surfaced through the Attention Inbox [F-21, F-25].
```

(Internal IDs RS-1…RS-6 in table order; the backlog itself stays unnumbered
to match house style.)

### B. `roadmap/00-implementation-sequence.md` — sequencing deltas — APPLIED

1. Phase 3 ("First isolated Run"), append bullet:
   `- cited research-synthesis Run over captured web Resources (sweep/compare) with per-claim citations;`
   Rationale: RS-1/RS-2 need only Runs + captured Resources + review —
   all Phase 3 rails; this also gives Phase 3 a non-code Run proving the
   review surface on the founding research use case.
2. Phase 6 ("Browser Runs and automation"), append bullet:
   `- synthesis delta, countercase, source-health classification, and decision revisit surfacing;`
   Rationale: RS-3…RS-6 depend on accumulated Project findings, Steward
   maturity, and the Attention Inbox rail.

### C. `DUNTON.md` — § Security principles, append one line — APPLIED (citations as platform invariant)

```markdown
- Agent-produced research claims carry source citations.
```

RS-2 is the implementing feature; this line makes the trust property
non-droppable by omission.

### D. `product/07-feature-backlog.md` — Project mirroring — configurable destinations (§ Provider and runtime interoperability, append bullet) — APPLIED

```markdown
- optional Project mirroring to configurable destinations — a pluggable
  binding mechanism with per-Project destination configuration; destinations
  include a Notion workspace or page, a local folder, Superhuman Docs,
  Google Drive, and other providers over time; every destination is a
  binding/projection of Project state, never the durable record (ADR-0003)
  [F-06, F-08, F-26];
```

Founder direction 2026-08-13 (decisions.md, "Project mirroring is
configurable and multi-destination"): "save Brief to Notion" → save to the
Dunton Project **plus** optional mirroring to a configured destination.
Notion is the first named target (wedge lineage F-06/F-08/F-26), never a
privileged case — hard-coding one destination would re-introduce the
provider coupling ADR-0003 removed. No existing backlog item covers
mirroring (the corpus mentions Notion only as "connected objects",
DUNTON.md § Project contents).

### E. `product/07-feature-backlog.md` — new group "Presentation surfaces", insert before "## Browser-specific features" — APPLIED

```markdown
## Presentation surfaces

- multiple presentation surfaces sharing identical Project controls: HUD
  overlay (primary), side panel, New Tab Project Home, and future surfaces
  [F-02];
- adaptive layout switching between overlay, docked, and drawer forms on
  narrow pages [F-02].
```

Founder direction 2026-08-13: the HUD overlay is NOT superseded — it is the
primary presentation surface, and it is **in the extension MVP** (decisions.md,
"HUD overlay is in the extension MVP"). Zero corpus hits today; § Corpus
follow-ups carries the verbatim drafts for the side-panel-only spots this
correction touches.

## Corpus follow-ups — HUD in the extension MVP (APPLIED)

Founder-gated and decided: **HUD overlay enters the extension MVP as the
primary surface** (decisions.md 2026-08-13, "HUD overlay is in the extension
MVP"), with the permission-posture change accepted. The drafts below (10
drafts across the 8 flagged files) are APPLIED verbatim to the corpus files
listed.

Posture note used consistently below: the HUD overlay is **injected into the
visited page on each explicit user invocation** (hotkey / toolbar) via
`activeTab` + `scripting`. This ends the "extension UI never enters the page"
property of the side-panel-only posture — that is the honest change. It does
NOT introduce persistent `<all_urls>` access or background content scripts;
overlay persistence across navigations on a site requires an optional,
revocable per-origin host grant.

### FU-1. `roadmap/00-implementation-sequence.md` — Phase 1

Replace bullet `- extension shell and persistent side panel;` with:

```markdown
- extension shell with the HUD overlay as the primary surface, plus the
  persistent side panel;
```

The MVP-scaffold paragraph is a historical record — do not rewrite it; append
one bullet directly after it:

```markdown
- **Scope addition (2026-08-13):** the HUD overlay is in MVP scope as the
  primary presentation surface (wedge-rederivation decisions.md); not yet in
  the scaffold.
```

### FU-2. `product/08-dunton-for-chrome-mvp.md` — § MVP user loop

Replace step 1 `1. Open the Dunton side panel from Chrome's toolbar.` with:

```markdown
1. Summon the Dunton HUD overlay on the current page (hotkey or toolbar), or
   open the side panel from Chrome's toolbar.
```

### FU-3. `product/08-dunton-for-chrome-mvp.md` — § Included in the shipped MVP scaffold

The shipped-scaffold list is factual — do not edit its bullets; append after
the list:

```markdown
The HUD overlay — the primary presentation surface per the 2026-08-13
wedge-rederivation decision — is in MVP scope but not yet part of the
scaffold.
```

### FU-4. `product/08-dunton-for-chrome-mvp.md` — § Permission posture (and § Explicit non-goals)

Add a table row:

```markdown
| `commands` + `activeTab` + `scripting` | user-invoked HUD overlay injected into the current page | on each explicit hotkey/toolbar invocation |
```

Append after the "never requests" paragraph:

```markdown
The HUD overlay changes one property of the original posture: extension UI
now enters the visited page. Injection happens only on an explicit user
invocation and is torn down with the overlay; keeping the overlay alive
across navigations on a site requires an optional, revocable per-origin host
grant. There are still no persistent `<all_urls>` permissions and no
background content scripts.
```

§ Explicit non-goals: keep `No persistent <all_urls> permission or background
content scripts.` unchanged — it remains true; the overlay is user-invoked,
not background.

### FU-5. `product/06-extension-vs-browser-capabilities.md` — capability matrix

Replace row `| Custom vertical sidebar | Side panel only | Full |` with:

```markdown
| Custom vertical sidebar | Side panel only | Full |
| HUD overlay (primary surface) | User-invoked page injection | Native overlay |
```

(The sidebar row stays accurate; the HUD gets its own row.)

### FU-6. `product/01-workspace-switcher.md` — possible mappings

Replace bullet `- extension side panel and new-tab Project selector.` with:

```markdown
- HUD overlay, extension side panel, and new-tab Project selector.
```

### FU-7. `architecture/02-extension-browser-shared-platform.md` — Chrome adapter list

Replace list item `- side panel;` with:

```markdown
- side panel and user-invoked HUD overlay (via scripting);
```

### FU-8. `architecture/07-browser-first-platform.md` — § Dunton for Chrome

Replace "The extension contributes a calm side panel, a New Tab Project
Home," with:

```markdown
The extension contributes a user-summoned HUD overlay (the primary surface),
a calm side panel, a New Tab Project Home,
```

The Arc Side Panel compatibility-gate sentence stays; per-browser overlay
injection behavior joins that same manual gate. The "must not provide ambient
agent control of logged-in user tabs" sentence is unaffected — the overlay is
UI, not agent control.

### FU-9. `sitemap/README.md` — scope line

Replace "the MV3 side panel, New Tab Project Home, and companion pairing
flows" with:

```markdown
the HUD overlay (primary), MV3 side panel, New Tab Project Home, and
companion pairing flows
```

### FU-10. `decisions/ADR-0010-browser-core-and-shared-ui.md` — append-only amendment

ADRs are append-only; add an amendment note after the mounting paragraph:

```markdown
**Amendment (2026-08-13):** Dunton for Chrome additionally mounts the shared
UI in a user-invoked HUD overlay injected into the visited page — the primary
presentation surface (wedge-rederivation decisions.md). Side-panel and New
Tab mounting remain; neither surface may fake browser chrome its host does
not own.
```

(FU-2/3/4 are the three product/08 spots; 8 files, 10 drafts.)

## Sweep-wedge work item — resolution (founder-decided 2026-08-13)

**Re-brainstorm on platform rails with founder direction** — neither retired
nor mechanically rewritten (decisions.md, "sweep-wedge re-enters
brainstorming"). The wedge's product intent is re-explored under the platform
model carrying the corrected translations: Brief → Dunton Project with
optional configurable-destination mirroring, Notion first (amendment D);
HUD-first multi-surface presentation
(amendment E); Dunton Runtime + Dunton Desktop instead of the companion CLI
(CLI = dev-mode installer only).

Salvaged as brainstorm inputs (unchanged): `spike/native-messaging/` proof
(already feeding the Phase 1/2 scaffolds), the 25 sitemap page briefs
(marked for re-derivation), FQ-1…FQ-4 decisions (carried here as
F-08/F-13/F-16/F-23/F-24/F-25/F-29 rationale), and the Claude Design canvas
package (surface-agnostic per ADR-0010).

`dropped` was never applied to any feature, so no per-feature drop sign-offs
are needed.
