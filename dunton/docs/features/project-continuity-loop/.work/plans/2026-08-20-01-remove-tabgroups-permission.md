---
issue: 01-remove-tabgroups-permission
write_paths:
  - apps/dunton/apps/extension/manifest.json
  - apps/dunton/scripts/check.mjs
exclusive_resources:
  - dunton-static-checks-gate
---

# Remove the unused `tabGroups` optional permission — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the declared-but-unused `tabGroups` entry from the extension manifest's `optional_permissions` and add a posture assertion so it cannot silently return (PRD US-14, architecture §8 delta 5, §10).

**Architecture:** Permission **reduction** only. `tabGroups` has zero code references anywhere in `apps/dunton/` — re-verified at planning time: the only non-docs occurrence is `apps/extension/manifest.json:16`; no `chrome.tabGroups` call exists in any extension source. The window-versus-tab-group mapping stays an open platform decision (STATUS.md); this loop is window-only. A new negative assertion in `scripts/check.mjs` (same pattern as the existing `cookies`/`history`/`debugger` posture assertions) makes re-adding `tabGroups` an explicit, reviewable permission-posture change, exactly as architecture §3 requires.

**Tech Stack:** Plain MV3 manifest JSON (build-free extension); `node:assert/strict` in `scripts/check.mjs`.

---

## Claim summary

This plan touches exactly two files, both stated in the frontmatter claim:

- `apps/dunton/apps/extension/manifest.json` — remove the `"tabGroups"` string from the `optional_permissions` array. Nothing else in the manifest changes.
- `apps/dunton/scripts/check.mjs` — add one assertion that `tabGroups` is absent from `optional_permissions`.

No path under `apps/dunton/packages/project-store/**` is claimed (issue 02 holds it this wave). Exclusive resource: `dunton-static-checks-gate`, shared with issue 02 — both plans hold the shared working tree's `npm run check` / `npm test` gates deliberately red mid-task, so under the disjoint-claims rule this shared resource serializes wave 1 as 01 → 02 (this plan is minutes long and runs first). No e2e fixture, no Native Messaging, no protocol sync.

## Non-goals (scope guard)

- No other permission is added, removed, or reordered. `permissions`, `optional_host_permissions`, and the remaining `optional_permissions` entry (`tabs`) are untouched.
- No manifest restructuring — `optional_permissions` stays an array with `"tabs"` in it.
- `npm run selftest:runtime` is NOT run (Native Messaging path untouched). `npm run sync:extension` is NOT run (`packages/protocol` untouched). `npm run validate:dpps` is NOT run (no schema change).
- No dedicated manual-QA entry — issue 07 covers whole-loop extension QA (issue record, Implementation notes).

## Proof that nothing regresses

1. **No code path requests the permission.** Planning-time sweep: `grep -rn "tabGroups"` over `apps/dunton/` (excluding `node_modules`) matches only docs, this feature's spec files, and `manifest.json:16`. Task 1's red step re-establishes this on the implementer's tree before any edit.
2. **Existing posture assertions still pass.** `scripts/check.mjs` already asserts MV3, pinned key/ID, `sidePanel` + `nativeMessaging` present, `cookies`/`history`/`debugger` absent, no `host_permissions`, file presence, vendor-protocol equality, and syntax-checks 12 sources — none of these reads `optional_permissions`, and the manifest edit touches only that array, so they pass unchanged. Task 4 proves it by running the full gate.
3. **The reduction cannot silently revert.** The new assertion fails `npm run check` if `tabGroups` ever reappears in `optional_permissions`.

---

### Task 1: Add the failing posture assertion to `scripts/check.mjs`

**Files:**
- Modify: `apps/dunton/scripts/check.mjs` (insert after the `host_permissions` assertion, currently line 19)
- Test: `scripts/check.mjs` is itself the test harness for manifest invariants

- [ ] **Step 1: Re-verify zero code references on the current tree**

Run (from `apps/dunton/`):

```bash
grep -rn "tabGroups" --include="*.js" --include="*.mjs" apps/ packages/ scripts/
```

Expected: **no output, exit code 1** (grep found nothing). If any source file matches, STOP — the triage premise is stale; report instead of editing.

- [ ] **Step 2: Write the failing assertion**

In `apps/dunton/scripts/check.mjs`, insert directly after the line
`assert.ok(!manifest.host_permissions, "The MVP must not ship persistent host permissions.");`:

```js
assert.ok(!(manifest.optional_permissions ?? []).includes("tabGroups"), "Dunton must not declare the unused tabGroups permission; re-adding it is an explicit permission-posture change with its own review (project-continuity-loop US-14).");
```

The `?? []` guard keeps the assertion valid even if `optional_permissions` is ever removed entirely — absence of the array also means absence of the permission.

- [ ] **Step 3: Run the check to verify it fails (red)**

Run (from `apps/dunton/`):

```bash
npm run check
```

Expected: **FAIL** — `AssertionError` with message `Dunton must not declare the unused tabGroups permission; ...`, because the manifest still declares `tabGroups`. Non-zero exit; `check-features.mjs` does not run (the `&&` short-circuits). This proves the new assertion actually guards the posture.

### Task 2: Remove `tabGroups` from the manifest (green)

**Files:**
- Modify: `apps/dunton/apps/extension/manifest.json:14-17` (the `optional_permissions` array)

- [ ] **Step 1: Edit the array**

Change:

```json
  "optional_permissions": [
    "tabs",
    "tabGroups"
  ],
```

to:

```json
  "optional_permissions": [
    "tabs"
  ],
```

No other line in the file changes — same indentation, same key order, trailing comma layout preserved.

- [ ] **Step 2: Run the check to verify it passes (green)**

Run (from `apps/dunton/`):

```bash
npm run check
```

Expected: **PASS** — output ends with `Dunton MVP static checks passed.` followed by `check-features.mjs` output, exit 0.

### Task 3: Full static-checks gate

**Files:** none (verification only)

- [ ] **Step 1: Run the issue's full verification command**

Run (from `apps/dunton/`):

```bash
npm run check && npm test
```

Expected: **PASS** — `Dunton MVP static checks passed.`, then `node --test` reports all suites passing (protocol, project-store, runtime-core, workshop-core, installer, feature-contract, validate-dpps), exit 0. No test reads the manifest's `optional_permissions`, so no snapshot/expectation update is needed. This plan holds the `dunton-static-checks-gate` exclusive resource and runs first and alone in wave 1, so the tree carries no other plan's edits while this gate runs: any test failure is real. STOP and report it — do not re-run it away, and do not widen scope to fix it under this claim.

### Task 4: Hand off

- [ ] **Step 1: Report to L3.commit**

Report exactly: touched paths `apps/dunton/apps/extension/manifest.json` and `apps/dunton/scripts/check.mjs`; evidence = Task 1 red output, Task 2 green output, Task 3 full-gate pass; exclusive resources used: none. Do **not** stage or commit — `L3.commit` owns the shared Git index and commits by pathspec.

---

## Self-review

- **Spec coverage:** US-14 acceptance (`tabGroups` absent → Task 2; no other permission change → Non-goals + Task 2 diff shape; check+test pass → Task 3). Issue AC all covered. Architecture delta 5 (remove from `optional_permissions`) → Task 2; §10 (posture otherwise unchanged) → Non-goals; §3 "re-adding is an explicit change with its own review" → Task 1 assertion enforces it mechanically.
- **Placeholder scan:** none — every step carries exact code, exact command, expected output.
- **Type consistency:** single assertion, names match `check.mjs`'s existing `manifest` binding and `node:assert/strict` import; no new imports needed.

## Risks

- **Concurrent wave verification — serialized, not transient.** This plan and issue 02 share the `dunton-static-checks-gate` exclusive resource, so under the disjoint-claims rule wave 1 runs 01 → 02: issue 02's deliberately-red suite is never on the tree while this plan's gates run. A store-test failure during this plan is therefore a real failure — report it; never dismiss it as concurrent-wave noise or re-run it away.
- **check.mjs shared-file drift:** no other wave-1 plan claims `scripts/check.mjs`; issue 02's claim is `packages/project-store/**` only, so the claim set stays disjoint.
