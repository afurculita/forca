# Dunton Documentation Consistency Cleanup Implementation Plan

> **For agentic workers:** Execute inline and preserve all pre-existing uncommitted changes. Do not commit mixed user changes.

**Goal:** Make Dunton's active documentation, ownership metadata, research dispositions, feature checks, archives, and validation instructions agree with the governing constitution and accepted ADRs.

**Architecture:** Keep one canonical owner for each fact. Separate ADR ownership from ADR constraints, separate decision/contract/delivery status, and keep unresolved research visible without promoting it to product truth. Enforce those rules with the existing feature checker.

**Tech Stack:** Markdown, YAML frontmatter, Node.js contract checker, Python DPPS validator.

---

### Task 1: Make feature governance machine-checkable

**Files:** `scripts/check-features.mjs`, feature charter frontmatter, `docs/features/README.md`, `docs/roadmap/03-decision-coverage.md`, `docs/STATUS.md`.

- Add `owns_adr` for exactly-one ownership and retain `requires_adr` as governing constraints.
- Make structural completeness depend on lifecycle: queued/planned work is complete; proposed/gated work may remain charter-only; completed/superseded work is checked against the artifacts it claims.
- Add checker coverage for duplicate owners and partial ownership.
- Verify with `npm run check:features`.

### Task 2: Repair active design truth

**Files:** active design-system context, README, skill, Browser canvas guide, and an archive copy of the obsolete wedge context.

- Replace Arc/Notion canonicality with the current two-host, local-first platform boundary.
- Resolve theme, voice, celebration, and motif contradictions from `BRAND.md` and ratified visual tokens.
- Keep the generated Hudson namespace as documented technical debt only.

### Task 3: Close research and status traceability

**Files:** research disposition index, affected research notes, `STATUS.md`, RFC and product/architecture frontmatter, product index.

- Record every active research conclusion as adopted, rejected, parked, or awaiting decision.
- Keep General inbox/deferred classification and external workspace anchors explicitly awaiting founder decisions.
- Separate `decision_status`, `contract_status`, and `delivery_status` where `status` was ambiguous.

### Task 4: Remove active-looking historical debris and duplicate ledgers

**Files:** ghost HUD work item, Sweep historical artifacts, docs indexes.

- Remove the unowned `browser-action-hud` scratch folder.
- Move the superseded Sweep PRD and issue tree into the app archive with provenance links.
- Keep detailed ADR coverage only in `roadmap/03-decision-coverage.md`; other files link to it.

### Task 5: Make verification reproducible

**Files:** DPPS validation wrapper/instructions and package scripts as required.

- Add a no-surprise dependency check with an exact setup instruction.
- Run `npm run check`, `npm test`, `npm run validate:dpps`, and the Markdown link scan.

