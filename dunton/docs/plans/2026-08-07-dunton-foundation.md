# Dunton Foundation Implementation Plan

> **Historical execution record — completed 2026-08-07.** This plan preserves
> the original foundation migration in its then-current file layout. It is not
> current implementation guidance. Use the [Dunton Project Constitution](../DUNTON.md),
> [current implementation sequence](../roadmap/00-implementation-sequence.md),
> and [research-copilot archive](../archive/research-copilot/README.md) instead.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish Dunton as a concept-stage standalone app and co-locate its approved product, architecture, discovery, roadmap, and workspace catalog references.

**Architecture:** Dunton remains documentation-only at this stage. The app folder contains the canonical product context and approved native research copilot architecture; Claude's existing discovery remains in its current feature scratch path as source material. The root-level approved design is moved into Dunton and revised to make the user-invoked “Sweep this window into Brief” flow the primary wedge.

**Tech Stack:** Markdown documentation, Git, workspace catalog.

---

### Task 1: Establish Dunton's app-level documentation shell

**Files:**

- Create: `apps/dunton/README.md`
- Create: `apps/dunton/WORKLOG.md`
- Create: `apps/dunton/docs/product/research-copilot-wedge.md`
- Create: `apps/dunton/docs/roadmap/research-copilot-wedge.md`
- Modify: `WORKSPACE.md`
- Modify: `projects/standalone/README.md`

- [x] **Step 1: Create the app README**

Add required YAML frontmatter with `title: Dunton`, `ecosystem: standalone`,
`vertical: personal-research`, `folder: apps/dunton`, and `status: concept`.
Document the one-line purpose and link only to files that exist after this plan:
product strategy, architecture, roadmap, and the working discovery.

- [x] **Step 2: Create product, roadmap, and worklog documents**

Write a product strategy that names the daily “tabs full, findings unsaved”
problem and Dunton's source-linked Notion outcome. Write a roadmap with the
Arc/native-messaging compatibility spike as the first gate, the user-invoked
window sweep as the first product slice, and the existing ask/compare actions as
follow-on slices. Record this migration and the approved unified wedge in the
worklog.

- [x] **Step 3: Register the concept app**

Add Dunton to the `Standalone` row in the root ecosystem map and add a concept
row to the App Catalog with stack `MV3 extension, native companion, Notion`.
Add one matching concept row to `projects/standalone/README.md`.

### Task 2: Move and reconcile the approved architecture

**Files:**

- Move: `docs/features/native-research-copilot/README.md` → `apps/dunton/docs/architecture/research-copilot-wedge.md`
- Modify: `apps/dunton/docs/architecture/research-copilot-wedge.md`

- [x] **Step 1: Move the tracked design with Git history**

Run:

```bash
git mv docs/features/native-research-copilot/README.md apps/dunton/docs/architecture/research-copilot-wedge.md
```

- [x] **Step 2: Make Dunton the architecture's canonical owner**

Replace the document H1 with YAML frontmatter required for an app architecture
document. Preserve the approved provider, Notion, safety, resilience, and
validation decisions. Change the first product wedge to a user-invoked sweep of
the current browser window: the HUD preselects that window's tabs in a visible
tray; the user can remove tabs; generated findings require confirmation before
the selected Brief is updated.

- [x] **Step 3: Preserve the Arc constraint**

Keep the window-bound project fallback and the explicit rejection of macOS UI
scraping. Update the non-goal wording so it permits the user-invoked current
window sweep while continuing to prohibit automatic background tab collection.

### Task 3: Preserve and link the discovery source

**Files:**

- Preserve: `apps/dunton/docs/features/wedge-rederivation/research/2026-08-07-browser-action-hud-discovery.md`
- Modify: `apps/dunton/docs/product/research-copilot-wedge.md`

- [x] **Step 1: Preserve and commit the founder-provided discovery unchanged**

Do not edit or move the existing discovery file. Add it to the Dunton foundation
commit so product-doc links remain valid in a fresh clone.

- [x] **Step 2: Link the discovery from product strategy**

Add a relative link to the discovery file and identify its validated evidence:
daily research-tab accumulation and the end-of-session capture moment.

### Task 4: Verify and commit the migration

**Files:**

- Verify: `apps/dunton/README.md`
- Verify: `apps/dunton/docs/product/research-copilot-wedge.md`
- Verify: `apps/dunton/docs/architecture/research-copilot-wedge.md`
- Verify: `apps/dunton/docs/roadmap/research-copilot-wedge.md`
- Verify: `WORKSPACE.md`
- Verify: `projects/standalone/README.md`

- [x] **Step 1: Validate document integrity**

Run:

```bash
git diff --check
rg -n 'TODO|TBD|FIXME|XXX' apps/dunton/README.md apps/dunton/WORKLOG.md apps/dunton/docs/product/research-copilot-wedge.md apps/dunton/docs/architecture/research-copilot-wedge.md apps/dunton/docs/roadmap/research-copilot-wedge.md
test -f apps/dunton/docs/architecture/research-copilot-wedge.md
test ! -e docs/features/native-research-copilot/README.md
```

The scan must return no placeholder terms and no whitespace errors.

- [x] **Step 2: Review the scoped diff**

Run:

```bash
git diff -- apps/dunton WORKSPACE.md projects/standalone/README.md docs/features/native-research-copilot
git status --short -- apps/dunton WORKSPACE.md projects/standalone/README.md docs/features/native-research-copilot
```

Confirm the changes include only Dunton documentation, the two catalog files,
and the intended source-document move.

- [x] **Step 3: Commit the app foundation**

Run:

```bash
git add apps/dunton/README.md apps/dunton/WORKLOG.md apps/dunton/docs/product/research-copilot-wedge.md apps/dunton/docs/architecture/research-copilot-wedge.md apps/dunton/docs/roadmap/research-copilot-wedge.md apps/dunton/docs/plans/2026-08-07-dunton-foundation.md apps/dunton/docs/features/wedge-rederivation/research/2026-08-07-browser-action-hud-discovery.md WORKSPACE.md projects/standalone/README.md
git -c commit.gpgsign=false commit -m "docs(dunton): establish product foundation"
```
