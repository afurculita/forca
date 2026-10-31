# Identity · Astra g · build handoff · 2026-10-28

API 1.1; 4 variants, 102 registered states. All four frames declared; layout uses slot width and internal scrolling at 960 × 700. No browser was started.

## Files
- `views/identity/12-create-profile.g.js`
- `views/identity/40-space-binding.g.js`
- `views/identity/41-profile-groups.g.js`, `41-profile-groups.g.paths.js`
- `views/identity/43-isolation.g.js`, `43-isolation.g.paths.js`
- `views/_shared/astra.identity.js`, `astra.identity.css`
- Appended requests `R-identity-g-1` through `R-identity-g-4` in `core/REQUESTS.md`. No other author's files, core implementation, tracker, or git changed.

## Registered states
- **12-create-profile/g** (overlay; quiet `quiet`, task `offered`): `quiet`, `offered`, `current`, `existing`, `create-choice`, `create`, `created`, `cancelled`, `create-error`, `navigation-error`, `create-signin`, `signin-created`, `signin-error`.
- **40-space-binding/g** (page; quiet `one`, task `repair-tabs`): `one`, `no-space`, `create-space`, `several`, `general`, `details`, `unavailable`, `recovered`, `repair`, `repair-tabs`, `fresh-opened`, `partial-failure`, `retire-review`, `retired`, `retire-blocked`, `retire-failed`, `delete-preflight`, `deleted`.
- **41-profile-groups/g** (page; quiet `single`, task `project-resume`): `single`, `few`, `many`, `many-all`, `no-match`, `grouped`, `group-edit`, `new-group`, `delete-group`, `organize`, `profile-organize`, `project-resume`, `project-default`, `project-default-missing`, `other-spaces`, `profile-resume`, `profile-resume-40`, `restore-failed`, `restored`, `nothing`, `project-empty`, `unavailable`, `deletion`, `deleted`, `resume-from-menu`.
- **43-isolation/g** (page; quiet `scoped`, task `permissions`): `scoped`, `same-profile`, `storage`, `cookies`, `cache`, `background`, `clear-review`, `cleared`, `clear-failed`, `permissions`, `permission-denied`, `permission-managed`, `extensions`, `extensions-empty`, `history`, `history-empty`, `downloads`, `downloads-empty`, `saved-windows`, `restore-empty`, `restored`, `private`, `guest`, `sign-ins`, `sign-in`, `signout-review`, `signout-done`, `signin-delete-review`, `signin-deleted`, `actions`, `rename`, `protection`, `protection-review`, `protected`, `relock`, `locked`, `unlock-failed`, `hidden`, `hidden-auth`, `disconnect-review`, `unavailable`, `recovered`, `delete-preflight`, `delete-expanded`, `deleted`, `delete-failed`.

## Setting moments and paths
- 41 `project.defaultSpace` → `resume-here`, in `41-profile-groups.g.paths.js`: 2 pointer steps; native menu keyboard path; same-Project destinations only; effective source and Undo.
- 43 `site.permissions` → `microphone-in-place` (primary, 1 pointer step) and `call-page-site-menu` (2 steps), in `43-isolation.g.paths.js`: native radios/site menu, Profile + site scope, effective source and Undo.
- 43 `protect.relockOnSwitch` → `switch-lock`, in `43-isolation.g.paths.js`: 1 pointer step or native switch activation; Profile scope, effective source and Undo.
- 12 and 40 own no inventory rows. `signin.offer` is not offered. Reach replay and Cold findings are pending for every moment; no measured Reach score is claimed.

## Hand Heft forecasts — surface scores, not measured window scores
| View | Quiet Tab strip | Quiet range, four frames | Busiest estimate | Band / reason |
| --- | --- | --- | --- | --- |
| 12 | 0 | 0 | `create` 26–29; offered 14–18 | Amber: labelled name/group and full empty-by-default guarantee. |
| 40 | ~4 | 3–6 | `repair-tabs` 34–39 conservative full-40-choice envelope | Amber: deliberately requested selection review; original pages remain. |
| 41 | ~3 | 2–5 | `group-edit` / expanded `deletion` 32–38 | Amber: explicit 15-Profile organization or named loss review. |
| 43 | ~17 | 15–20 | `delete-expanded` 30–36 | Amber: required deletion consequences and available names. |
The 40-tab checklist is one scrollable selection decision; all 40 remain selectable and filtering preserves selections. Inputs are siblings with explicit labels; no pagination or automatic selection. Its full-choice forecast is intentionally more conservative than the visible viewport.
Ramps used: page controls 8–24, words 40–150, choices 3–9, territory .20–.55; overlay 6–14 / 20–70 / 4–9 / .10–.40. No extra signal badges, nested cards or tiny text. No calibrated rest-rule, assembled-window or Felt result is claimed. Checker measurements may require visual revisions.

## Changes from notes and boundaries
- Founder decision: the first creation question uses `createChoice`; the feature reads Sign-in/Sign-ins, with job-style names. This replaces the notes' earlier terminology.
- API inventory added `project.defaultSpace` and `protect.relockOnSwitch`; both are offered with paths. Fixture names Bank review/Halden staging replace illustrative Vendor checks/Client review. Fixture totals replace representative deletion counts.
- 12 remains nonmodal: no scrim, Tab trap or modal semantics. Its created receipt remains visible because the frame cannot open a new Profile; opening shows a retained-identity navigation failure, never substitution.
- `R-identity-g-1`: new Profile/Sign-in creation and opening cannot reach the frame. Lifecycle outcomes are view-owned prototype models. Existing General-space opens, fresh tab copies and space creation/retirement use the supplied shell API.
- `R-identity-g-2`: deletion, disconnect/recovery, clear data, rename, restore and protection outcomes are local previews where no host operation exists. Frame-wide teardown/redaction and post-revocation acknowledgement cannot be proven. Locked/hidden authentication fails closed; these states do not prove protection gates passed.
- `R-identity-g-3`: preflight shows supplied totals and only supplied names; exact complete window/archive/route/capture-origin inventory is unavailable. Storage type sizes are not invented. Downloads without explicit Profile ownership are not assigned by Project; the scoped list reports unavailable records.
- `R-identity-g-4`: Sign-in preflight names sites; exact affected tab membership is unavailable. Protection gate/authentication fixtures and host key protection are absent; fixed timing copy is a future-state preview, not an implemented policy editor.
- TRACKER.md was read but not edited because this task explicitly restricts writes to Astra's lane; request 3 asks the integrator to update it.

## Checks actually run
- `node --check` on all 7 written JavaScript files: pass.
- Loaded fixtures + real core registry/settings + these files in Node VM: 4 variants and 3 setting-path registrations, zero API refusals.
- DOM-free mount/setState smoke: all 102 states rendered without JavaScript errors or undefined visible copy. This does not inspect layout, focus, accessibility trees or live shell behavior.
- No `verify`, `measure`, `reach` or `gone` invocation. The separate checker must generate the file manifest and run browser checks; visual/copy changes return via `CHECK-astra.md`.
