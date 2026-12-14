# Decisions — wedge-rederivation

## 2026-08-13 — Surface tags instead of docs split

**Decision:** Express the extension-vs-browser distinction with `surface:`
frontmatter tags (`platform` / `extension` / `browser` / `historical-wedge`)
plus a surface map in `docs/STATUS.md` — do NOT split the corpus into
`browser-docs/` and `extension-docs/` trees.
**Why:** ADR-0002 (one brand, two surfaces) and ADR-0010 (shared UI + typed
contracts) make most docs shared-platform; a physical split would force
duplication or arbitrary assignment, and would churn the 2026-08-13
consolidation (archive dissolved into corpus, 124 renames) a day after it
landed. The split already exists where it matters (product/06 capability
matrix, product/08 extension MVP, `apps/` boundaries).

## 2026-08-13 — Plan from the platform corpus, not the wedge spec

**Decision:** Feature planning targets `product/07-feature-backlog.md` +
`roadmap/00-implementation-sequence.md`. The T2–T5 tier charters drafted from
the research-copilot spec were premature — the one created (`rails-reuse/`)
was deleted the same session.
**Why:** The research-copilot spec is `historical-wedge`: its own header says
inventories "must be re-derived against the platform corpus before
implementation" (Notion is no longer the durable record — ADR-0003).

## 2026-08-13 — Full re-derivation work item (this charter)

**Decision:** Close the wedge→platform gap with a dedicated thinking-phase
work item mapping all 33 features, rather than folding only the 5 known
dropped features into product/07 directly, and rather than letting them go.
**Why:** The coverage audit was a term-sweep, not a semantic mapping — only a
per-feature disposition pass can distinguish absorbed / transformed / dropped
reliably, and dropping a feature should be an explicit founder sign-off, not
a silent omission.

## 2026-08-13 — Adopt RS-1…RS-6; split sequencing; citations are an invariant

**Decision:** (a) Adopt all six "Research synthesis" backlog items (RS-1…RS-6)
into `product/07-feature-backlog.md` as drafted. (b) Roadmap split as drafted:
RS-1/RS-2 in Phase 3, RS-3…RS-6 in Phase 6. (c) Per-claim citations are a
platform **invariant** — one line in `DUNTON.md` security principles
("agent-produced research claims carry source citations"), with RS-2 as the
implementing feature.
**Evidence basis:** L1.synthesize disposition pass (rederivation.md,
2026-08-13) over the 33 wedge features; the 2026-08-13 coverage audit's five
zero-hit research-synthesis concepts.

## 2026-08-13 — Surface & Notion direction (corrects two translation rules)

**Decision:** (a) "Save Brief to Notion" translates to "save the Brief to the
Dunton Project", **plus** an option for a Dunton Project to mirror a Notion
workspace or a Notion page (the concrete form of ADR-0003's
Notion-as-binding). (b) The HUD overlay is NOT superseded: Dunton supports
multiple presentation surfaces — sidebar, HUD overlay, and more — with **HUD
as the primary one**. This corrects the "HUD → side panel / Project Home"
translation rule used in the first disposition pass. (c) The companion CLI
translates to the Dunton Runtime (ADR-0007) paired/installed via Dunton
Desktop (ADR-0011); the CLI remains as the dev-mode installer only.
**Why:** Founder direction during the rederivation Q&A (2026-08-13). The HUD
and Notion-mirror points are product intent the corpus rewrite had
over-normalized away.

## 2026-08-13 — sweep-wedge re-enters brainstorming (not closed, not rewritten)

**Decision:** The blocked `sweep-wedge` work item is neither retired nor
mechanically rewritten. It goes through **brainstorming again** on platform
rails, carrying the founder direction above (Brief → Dunton Project with
optional Notion mirroring; HUD-first multi-surface presentation; Runtime +
Dunton Desktop instead of companion CLI). Salvaged as inputs: the
native-messaging spike, the 25 sitemap briefs, FQ-1…FQ-4 decisions, and the
Claude Design package.
**Why:** The founder wants the wedge's product intent re-explored under the
platform model, not administratively disposed of — several of its
"outdated" assumptions (HUD, Notion) are direction to translate, not discard.

## 2026-08-13 — HUD overlay is in the extension MVP

**Decision:** The HUD overlay enters the extension MVP as the primary surface
— `product/08-dunton-for-chrome-mvp.md` and roadmap Phase 1 are to be amended
accordingly (via the corpus follow-up pass, drafts staged in rederivation.md
first). Accepted consequence: the MVP's permission posture changes — an
overlay requires content-script injection into visited pages, which the
side-panel-only posture deliberately avoided.
**Evidence basis:** Founder answer to the rederivation follow-up question
(2026-08-13, HIGH). Gates the wording of the 8 corpus follow-up amendments;
amendments A–E were answer-independent and already approved.

## 2026-08-13 — Project mirroring is configurable and multi-destination

**Decision:** Generalizes the earlier Notion-mirror direction: a Dunton
Project mirrors to a **configurable destination**, not Notion specifically —
Notion workspace/page, a local folder, Superhuman Docs, Google Drive, and
other providers over time. Mirroring is one pluggable binding mechanism with
per-Project destination configuration; Notion is simply the first named
target (wedge lineage), never a privileged case. Draft amendment D is to be
reworded accordingly.
**Why:** Founder direction on reviewing amendment D (2026-08-13). Matches
ADR-0003 exactly — ALL providers are bindings/projections of the canonical
Dunton Project, so hard-coding one destination would re-introduce the
provider coupling the pivot removed.
