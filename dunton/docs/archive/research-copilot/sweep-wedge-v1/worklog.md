---
work_item: sweep-wedge
app: dunton
---

# sweep-wedge — Worklog

Append-only log of phase transitions, decisions, blockers. Newest at the bottom.

## 2026-08-07T17:34:32Z — Started

- Entry: L2.to-prd — spec already exists (approved architecture + product docs at app level)
- Goal: ship Dunton's daily wedge — "Sweep this window into Brief" (roadmap Phase 2)
- Status: in-progress

## 2026-08-07T17:47:49Z — L2.to-prd → L2.backlog

- PRD.md written by fable subagent (2 rounds): 36 US-NN stories with
  verification markers; scope held to sweep_window, follow-on action IDs reserved.
- FOUNDER-QUESTION FQ-1 (Notion Hub bootstrap) relayed and resolved: Option C
  — guided creation, per-step HUD confirmation → decisions.md; US-35/US-36 added.
- 7 LOW assumptions logged in PRD Assumptions section.
- Verified: zero PENDING-FOUNDER markers; artifact check green.

## 2026-08-07T17:55:05Z — L2.backlog done + manual override (L3 parked → design track)

- L2.backlog artifact landed by fable subagent: 16 issues (`01-walking-skeleton`
  … `16-arc-manual-validation`), 6 waves in execution-order.md, 36/36 story
  coverage, no founder questions. Same-wave e2e serialization caveat recorded.
- FOUNDER DIRECTION (20:53 EEST): design-first detour before L3 — define all
  features + full product spec, run /work:sitemap extensively, then
  /designing-with-claude (Claude Design canvas) and build a prototype with it.
- L3.pick-issue parked; backlog will be re-triaged against final spec+design.
- Next: fable subagent drafts apps/dunton/docs/product/research-copilot-product-spec.md (feature
  catalog F-NN, tiered) with founder-question rounds for feature definition.

## 2026-08-07T18:06:54Z — design track: product-spec approved

- apps/dunton/docs/product/research-copilot-product-spec.md v1.0, `approved — founder, 2026-08-07`
  (713 lines): 33 features (T1:13, T2:4, T3:10, T4:2, T5:4), 55 surface
  states (S-01…S-55).
- Founder question round resolved 4 FQs → decisions.md: MD export→T2,
  add_to_brief = 4th action ID (T2), all 4 proposed-new accepted (F-13 T1;
  F-23 conservative variant/F-24/F-25 T3), approval modes→T3.
- Spec §9 lists required roadmap.md sync deltas (not yet applied).
- Verified: zero unresolved PENDING-FOUNDER (2 grep hits are resolution prose).
- Next: /work:sitemap from the approved spec.

## 2026-08-07T18:27:47Z — design track: sitemap complete (phase unchanged)

- Skill invoked: sitemap-from-spec (fable subagent, 30 files, 3,541 lines).
- Output: apps/dunton/docs/sitemap/ — 25 page files (T1+T2+T3 full briefs,
  360px-sidebar/floating/drawer geometry, Claude Design prompts + variation
  directives per page), 5 support docs, 9 UI challenges (C1-C9) + 2 non-UI.
- Coverage: 55/55 S-NN (53 in page files via covers: frontmatter; S-52/S-53
  T4 stubs in README § Deferred). Global status family in 41-global-status-family.md.
- Navigation: 5 models explored; chosen chrome = sidebar-primary adaptive
  (architecture §3.1 binds); genuine forks live as prototype variations.
- Spec back-link: product-spec.md §5.10 Surface Map added (only spec edit).
- Roadmap synced to spec §9 in parallel (sonnet subagent).
- Top-3 design priority: 10-hud-layouts → 31-draft-review → 32-confirm-save.
- Status: L2.backlog (sitemap orthogonal — phase not advanced).
- Next: /designing-with-claude Fresh mode (project-context.md + canvas run
  guide → founder runs Claude Design canvas → DESIGN.md + design-system pkg + prototype).

## 2026-08-07T18:33:04Z — design track: canvas package ready (EXTERNAL — founder runs canvas)

- designing-with-claude Fresh mode prep complete (fable subagent):
  `docs/design-system/project-context.md` (canvas DNA: P1-P5, fixed
  constraints incl. arch §3.1 chrome + no-Instrument + multiple-variations,
  monoline imagery direction, C1-C9 variation axes, Q1-Q5 open questions) +
  `docs/design-system/canvas-run-guide.md` (kickoff, 6 kit-validation prompts,
  15 rounds: 1-10 = top-10 priority pages, 11-15 = remaining 25-page coverage;
  export → .claude-design-export/ → re-invoke skill Phase 4).
- No brand-asset upload bundle (none exists — wordmark is a canvas deliverable).
- BALL WITH FOUNDER: run the Claude Design canvas per the guide; Q1-Q5
  (voice register, accent, third theme, vibrancy, C1×C5 coupling) resolve
  in-canvas. On export return, Phase 4 synthesizes DESIGN.md +
  packages/design-systems/src/dunton/ + prototype.

## 2026-08-14T10:25:00+03:00 — re-derived: wedge PRD superseded by v2 spec

- Platform pivot (ADR-0002/0003/0007, 2026-08-12) + wedge-rederivation item (2026-08-13) resolved this item's fate: re-brainstormed on platform rails per founder direction, not resumed
- Founder brainstorm (2026-08-13/14) produced the approved v2 design spec: apps/dunton/docs/specs/2026-08-13-sweep-wedge-v2-design.md — identity = RS-1/RS-2 cited synthesis, one verb, HUD→side-panel→page surfaces, capture-all, local-first gateway Runs, confirm-before-save
- PRD.md (36 stories) + issues/ (16 parked) are historical; FQ decisions carried via the rederivation disposition table; salvage (spike, sitemap briefs, Claude Design package) live inputs to v2
- Sitemap re-derived (7 pages + new 36; 33/34 deferred, 35 superseded); Claude Design project uploads/ synced with v2 briefs + spec
- Phase reset L2.backlog → L1.specify (v2 spec = the specify artifact); design-track blocker cleared; implementation parked until roadmap Phase 3
