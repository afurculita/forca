# Astra g · runs-leases build · 2026-10-28
Prototype only; no shipment choice between read-only and may-send access.
Files: `50-run-context.g.js/.css`, `51-lease-grant.g.js/.css`, `52-lease-audit.g.js/.css`, `53-brokered-actions.g.js/.css`.
Shared: `views/_shared/astra.runs-leases.js` (access facts and frame projection).
Every view registers variant `g`, all four frames; 960×700 is the intended minimum.

## Registered views and states
`50-run-context`: quiet, requested, created, disposable, restricted, restricted-sending, inspected, inspected-restricted, inspected-sending, terminated, destroyed, denied, cleanup-failed, stop-unknown.
50 quiet/task: quiet / disposable. Slot: page.
`51-lease-grant`: quiet, requested, requested-sending, fresh-grant, narrowed, choose-tabs, forty-targets, long-targets, review, review-sending, review-group, granted, denied, expired, revoked, grant-unknown, targets-changed.
51 quiet/task: quiet / requested. Quiet: empty overlay; review/review-sending/review-group/grant-unknown: dialog; all others: page.
`52-lease-audit`: no-leases, active-lease, active-may-send, action-log, revoked, expired, multi-fault, enforcement-unknown, historical, multiple-active, granted, received-actions, received-stopped, received-expired.
52 quiet/task: no-leases / active-lease. Slot: page.
`53-brokered-actions`: quiet, navigate, validated, navigated, form-fill, filled, submit, sending, sent, send-unknown, download, downloaded, upload, upload-missing, uploaded, refused, read-only-refused, expired, interrupted, upload-interrupted, stopped.
53 quiet/task: quiet / submit. Slot: page.

## Settings moments and input
Owned settings: none (50–53 own no core/settings.js rows). No `.paths.js` is required or written; Reach per settings moment: N/A.
Target count, minutes and once/Run lifetime are per-request controls, never persisted preferences.
Pointer: Choose fewer tabs → checkbox(es) → Use N tabs → Review approval → Allow. Keys: Tab/Space/Enter through those same native controls; five targets per picker page.
Final dialog initially focuses its heading; Enter there does nothing. Tab loops over Deny/Allow; Escape denies, except unknown status remains unknown.
Stop is one click; ⌥⌘. or Ctrl+Alt+. stops current access (all active entries on 52 if no selected record).
Browser text size follows core text.size. Feature-off removes cluster UI. No local turn-on control.

## Hand Heft forecasts, not measured evidence
| View | Rest, Tab strip | Rest, four-frame range | Busiest state, four-frame range | Band |
| --- | ---: | ---: | --- | --- |
| 50 | ≈0 | ≈0–3 | restricted / stop-unknown ≈14–23 | green |
| 51 | 0 | 0 | final approvals ≈30–31.8; forty-target picker ≈12–23 | amber approval; green picker |
| 52 | ≈0 | ≈0–2 | multiple-active ≈20–29 | amber |
| 53 | ≈3–6 | ≈3–7 | partial/unknown ≈12–20; populated two-field review forecast ≈16–25 | green |
51 requested task page ≈7–16. Final modal: territory ≤20 + ≈10–11.8 words; two controls, no option set, nested paint, signals or extra hues. Amber reason: retain all consent facts together.
52 amber reason: each active Profile keeps its own full identity, target, deadline and Stop control.
Assembled task windows forecast ≈25–44 across frames; no frame/rest-rule pass claimed. Off configuration adds zero cluster UI.

## Changes forced by red or data/contract
51 replaces the red all-in-one dialog with an editable page, a five-row paged picker, and a two-button modal signature. All40 membership is reviewed on the page; final modal identifies the frozen selected group. New tabs never join it.
The modal keeps Project, Run/executor/mode, origin/locally derived Profile, exact small target set or frozen group, scope/repetition bound, expiry and stop consequence. Both access modes are built; neither is selected for shipment.
Draft transfers preserve selected targets, shortened deadline and use limit through approval; a fresh reviewer state starts a fresh fixture.
52 separates older actions lacking access provenance from the current grant; historical records are paged newest-first. Missing executor/receipt data is labelled unavailable.
53 has complete review renderers but withholds fill/send/download/upload approval when exact core-issued payload/file data is absent. It never invents completed effects from a request preview.
50 inspection uses a core-issued article region, never an authored page picture or editable site form.

## Remaining integration work / requests
R-runs-leases-g-1: exact action previews, transfer grants and per-access receipts; full fill/send/transfer demonstrations and native chosen-file flow remain blocked on these data.
R-runs-leases-g-2: persistent core access authority/projection, exact narrowed-tab markings, multiple access and off-safe unresolved-stop handling. The current hook shows exact record words; core still uses fixed fixture tab hatching and clears status at unmount.
R-runs-leases-g-3: checker registry regeneration and TRACKER update (outside Astra’s permitted write lane).
R-runs-leases-g-4: core modal focus containment for F6/address/menu chords; local Tab containment is built.
No browser checks attempted, as instructed. `node --check` passed for all five JS files after final edits. Heft, Reach, Gone, four-frame rendering, felt and Cold evidence await the separate checker/reviewer.
