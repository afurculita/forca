# sweep-wedge — Decisions

## 2026-08-07 — FQ-1: Notion Research Hub bootstrap

**Decision:** Option C — guided creation on missing schema. Companion schema
validation detects a missing or drifted Project/Brief/Source database and
offers guided creation; every creation step is explicitly confirmed in the HUD.
Companion otherwise keeps the append/update-only posture of architecture §3.3.

**Evidence basis:** architecture.md §5 ("share only their Research Hub" —
pre-existing implied, creation unassigned) + §7 (fixed user-selected Hub);
relayed via founder-question protocol during L2.to-prd, founder answered
2026-08-07.

## 2026-08-07 — Product-spec feature definition (design track)

Four spec-level decisions, founder-answered via question round during the
product-spec draft ([archived product specification](../../archive/research-copilot/product-spec.md)):

1. **Markdown export → T2** (was T4/roadmap Phase 5). Phone-readable briefs
   ship right after the wedge. Evidence: discovery pain #3 (context trapped on
   desktop) + architecture §2 "portable copy" framed as core.
2. **`add_to_brief` = fourth typed action ID, T2.** Own contract action
   alongside ask_page/compare_tabs — closed enum, reserving now avoids a
   contract version bump. Evidence: architecture §2 core-actions row lists it;
   roadmap Phase 3 omission was drift.
3. **All four proposed-new features accepted**: F-13 Settings & Connection
   Health (T1), F-23 Brief Resurfacing (T3, conservative URL-match-on-HUD-open
   variant only — preserves user-invoked-only page access), F-24 Brief Peek
   (T3), F-25 Revisit Reminders (T3).
4. **Graduated approval modes (Manual/Confirm/Auto per action) → T3** (was
   T5 per PRD assumption). Evidence: proven shape in the field (Claude for
   Chrome); by T3 weeks of daily use justify loosening confirmation friction.

Consequences: roadmap.md phase mapping needs a sync pass (Phase 3 gains
add_to_brief + MD export; Phase 4 gains approval modes + F-23/24/25); wedge
PRD (T1) unaffected except F-13 settings surface. Sitemap must cover the
newly accepted surface states.
