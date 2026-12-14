---
work_item: wedge-rederivation
app: dunton
---

# wedge-rederivation — Worklog

Append-only log of phase transitions, decisions, blockers. Newest at the bottom.

## 2026-08-13T21:24:24+03:00 — Started

- Entry: L1.synthesize — unify existing research into corpus amendments (charter's named entry; research already exists: wedge spec, sweep-wedge PRD, 2026-08-13 coverage audit)
- Goal: map all 33 research-copilot wedge features (F-01…F-33) onto the platform model with one disposition each (absorbed / transformed / re-proposed / dropped), amend the canonical corpus, and recommend the fate of the blocked sweep-wedge item
- Lane: feature-research (lane-terminal at L1.synthesize — item ends at approved corpus amendments, no implementation)
- Status: in-progress

## 2026-08-13T22:03:00+03:00 — L1.synthesize → lane-end

- Synthesis complete (fable subagent, 3 rounds via founder-question protocol): rederivation.md written — 33-row disposition table, tally 11 absorbed · 15 transformed · 7 re-proposed · 0 dropped
- Founder Q&A resolved 5 decisions (persisted in decisions.md): adopt RS-1…RS-6 into product/07; roadmap split RS-1/RS-2 → Phase 3, RS-3…RS-6 → Phase 6; per-claim citations elevated to DUNTON.md invariant; HUD overlay = primary surface AND in the extension MVP (permission-posture change accepted); Brief → Dunton Project with optional Notion workspace/page mirroring; sweep-wedge re-enters brainstorming on platform rails (not retired, not rewritten)
- Corrections applied mid-synthesis: HUD translation rule reversed (F-02 re-disposed transformed → re-proposed, amendment E), Notion-mirror added (amendment D), Runtime/Desktop/dev-CLI wording (F-09)
- Amendments staged, corpus untouched: A (product/07 RS group) · B (roadmap bullets) · C (DUNTON.md citations invariant) · D (Notion mirroring) · E (presentation surfaces) + FU-1…FU-10 (10 drafts across 8 files, HUD-in-MVP wording incl. product/08 permission posture: `commands` + `activeTab` + `scripting`, no persistent `<all_urls>`)
- Status: awaiting-founder-confirmation — founder reviews rederivation.md; follow-ups on request: amendment-application pass, sweep-wedge brainstorm
- Subagent usage: ~364k tokens across 3 rounds, 63 tool calls

## 2026-08-13T22:19:00+03:00 — founder review round 1 (amendment D generalized)

- Founder refinement while reviewing rederivation.md: Project mirroring is configurable and multi-destination (Notion workspace/page, local folder, Superhuman Docs, Google Drive, …), one pluggable binding mechanism per ADR-0003 — Notion never a privileged case (decisions.md entry added)
- Amendment D retitled "Project mirroring — configurable destinations"; 5 other spots aligned (translation rules, F-07/F-08 rationale, amendments preamble, sweep-wedge resolution); grep-verified no Notion-only mirror wording remains; corpus still untouched
- Status: awaiting-founder-confirmation (unchanged)

## 2026-08-13T22:28:00+03:00 — amendments applied (founder pick: A)

- Fresh sonnet subagent applied all 15 drafts (A–E + FU-1…FU-10) verbatim to 10 corpus files: product/07 (RS group, mirroring bullet, Presentation surfaces group), roadmap/00 (Phase 3/6 bullets, Phase 1 HUD scope), DUNTON.md (citations invariant), product/08 (HUD loop + scope + `commands`/`activeTab`/`scripting` permission posture), product/06, product/01, architecture/02, architecture/07, sitemap/README, ADR-0010 (append-only amendment note)
- Verification: every draft grep-confirmed in target; git diff shows only intended hunks (107 insertions, 8 deletions); docs validator green (`node scripts/check.mjs` — "Dunton MVP static checks passed"); zero placement deviations
- rederivation.md markers flipped to APPLIED (D/E headers gained the marker for consistency)
- NOT committed — working tree only, founder reviews diff first
- Status: code-complete (charter fulfilled: corpus amended per approved dispositions)

## 2026-08-13T22:31:00+03:00 — committed

- Commit a4507cc0cc on master: 15 files, 729 insertions / 8 deletions — the 10 amendment targets (carrying tonight's earlier consolidation edits on 9 shared files, disclosed to founder) + the 5 new wedge-rederivation files
- 18 other dunton docs files remain uncommitted (earlier sessions' consolidation work, not this item's scope)
- No push (Stage-2 founder-owned). Item remains code-complete; open follow-up: sweep-wedge re-brainstorm
