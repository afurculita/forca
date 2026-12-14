# Astra g · Glance build · 2026-10-28

Built on API 1.1. All numbers below are hand estimates, not measured results.
Browser startup and verify/measure/reach/gone were not attempted, per assignment.
Files: `glance.g.js`, `glance.g.css`, `glance.g.paths.js`; `34-glance-archive.g.js`, `.css`, `.paths.js`; `../_shared/astra.glance.js`.
All five JavaScript files pass `node --check`. A browser-free load through the real core registry accepts six variants with no notices: 68 states, four frames each. This checks registration, not rendering or interaction.

## Registered views and state ids
- `30-window-glance/g`: opened, main-workspace-untouched, route-explained-when-needed, saved-route, navigated-within, closed-untouched, closed-interactive, promoted, overflow, load-failed, restored.
- `31-inline-glance/g`: glance-open, inherited-identity, another-space-requested, dismissed, promoted-split, interactive-glance, opt-in-automatic-glance, difficult.
- `32-glance-promotion/g`: promotion-declined, clean-promotion, promotion-to-split, choose-page, state-loss-warning, another-space-request, choose-space, promotion-after-archive-restore, fresh-tab, move-failed, fresh-opened.
- `33-glance-close/g`: untouched-close, typed-input-present, download-in-progress, download-cancels, permission-request-open, active-media, overflow-eviction, session-end-or-restart, restart, profile-loss, combined-risks, close-options, quit-options, close-failed, active-action.
- `34-glance-archive/g`: empty, populated, restored, promoted-from-archive, retention-configured, expired-cleared, space-temporarily-unavailable, profile-deleted, difficult, clear-confirm, remove-confirm, retention-shorter, restore-failed.
- `35-glance-overflow/g`: under-the-cap, duplicate-within-one-space, same-url-another-space, overflow-safe-eviction, overflow-nothing-safe-to-evict, cap-reached-repeatedly, cap-disabled, review-open-glances, archive-failed, recovery-full.
Quiet/task states respectively: 30 opened/opened; 31 glance-open/glance-open; 32 promotion-declined/clean-promotion; 33 untouched-close/typed-input-present; 34 empty/populated; 35 under-the-cap/duplicate-within-one-space.
Modal states use dialog. Invisible states use empty overlay (API has no author-owned none slot). Web pages are untouched core-issued content regions. Minimal and switches-off add no Glance feature UI; active-action requires Acts and disappears when Runs is off.

## Setting moments
- `glance.limit`, scope space, `glance.g.paths.js`: repeated-cap (primary), first-eviction, all-in-use, no-limit. Pointer menu → option; keyboard ≤6 local Tab stops → Enter, Home/End/arrows. Same-space setting Undo.
- `glance.keep`, scope space, `34-glance-archive.g.paths.js`: recover-an-older-link (primary), retention-at-the-control. Pointer Change → radio or direct radio; keyboard radios and Undo. Shorter retention names irreversible removal; duration Undo does not resurrect removed URLs.
- Forecast Reach after successful Cold: limit moments 92.5 each; keep primary 92.5, direct control 100. Actual replay and Cold are pending; no Reach pass is claimed. Routing setting links delegate to core Settings and are not owned here.

## Hand Heft estimates
Rest is the visible quiet state; frame-only rest after dismissal adds zero Glance controls. “Window” means assembled estimate, not summed surfaces. Frame calibration remains pending.
| View | Own quiet surface | Quiet window, Tab strip | Quiet window, four frames | Worst state / own surface | Busiest window | Band |
|---|---:|---:|---:|---|---:|---|
| 30 | 4–7 overlay | 14–18 | 14–22 | route-explained-when-needed 15–19 | 27–33 | green; possible window amber |
| 31 | 5–9 overlay | 17–22 | 17–27 | difficult 14–20 | 28–35 | green; possible window amber |
| 32 | 4–7 overlay | 14–18 | 14–22 | choose-page 24–28; state-loss-warning 23–28 dialog | 34–41 | amber at explicit choice/loss |
| 33 | 0 | 10–14 | 10–20 | combined-risks / close-options 28–31 dialog | 38–43 | amber: all loss facts visible |
| 34 | 3–5 page | 15–18 | 15–21 | difficult 18–24 page; retention-shorter 17–22 dialog | 28–36 | green surface; possible window amber |
| 35 | 4–7 overlay | 14–18 | 14–22 | review-open-glances 24–29 overlay | 34–41 | amber: temporary recovery list |
33 ceiling: about 450×210, three controls compressed by shared button kind, ~38–42 weighted words, three choices, no nested cards or status hues → ~28–31. The core-issued page is a territory hole; it is never counted as authored Glance UI.

## Contract departures and limits
- R-glance-g-1: desktop() supplies the source app only. Window Glance is an overlay with a plain context/URL line pending core auxiliary browser chrome; archive uses page. No counterfeit omnibox, security icon, native window, or source-app focus proof.
- Core has no native renderer-adoption contract. Prototype promotion retains the issued DOM and adds a real same-space frame tab; leaving that prototype page cannot prove native form/history/media preservation. Same-space split retains the source and page regions.
- Cross-space fresh copies keep the original local model and expose Return to original Glance in the menu. Multiple native windows, exact OS focus return, browser-native permissions/download outcomes and quit/crash recovery remain host-proof work.
- R-glance-g-2: anchor() returns a rectangle despite the documented element. The active-action decision delegates to access review; direct focus of the host End access control is unbuilt.
- Approved fixture set replaces the proposed six archive items with nine, and supplies a Slack/Octopus inline source. Original source node and opener are retained within the prototype; no invented source text. Long identity fixture was not supplied.
- Retention edits the current space only; API cannot edit an arbitrary space without changing host context. Future automatic Anchor Glance remains absent, as required for first release.
- Limit choices use the core's direct radio menu for all encounters, including repeats; the effective value/source stays on the encounter. No extra settings page.
- No NOTES, TRACKER, loader, other authors' files, or git operations changed: this build's later write-lane restriction permits only these files and appended core requests. Integrator can link this report from TRACKER.
