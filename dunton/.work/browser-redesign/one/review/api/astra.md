Source review and in-memory probes; 10-switcher E ported on paper. Paths below are relative to `.work/browser-redesign/`, except `scripts/ux/`.

1. **Checks can certify red Heft.** [scripts/ux/measure.cjs:174](/Users/afurculita/Developer/dunton/scripts/ux/measure.cjs:174): the documented command exits zero despite blocks; even strict mode ignores window bands. A synthetic green surface over an 80-Heft red window produced zero blocks.
   Fix: make violations fail by default; gate frame, every surface, assembled window, and semantic 13/12 px text limits. **must fix before freeze**

2. **Incomplete evidence looks current.** [scripts/ux/measure.cjs:130](/Users/afurculita/Developer/dunton/scripts/ux/measure.cjs:130), [scripts/ux/run.cjs:45](/Users/afurculita/Developer/dunton/scripts/ux/run.cjs:45): one quick row satisfies freshness; shared CSS/core changes escape hashing, and cluster filenames do not map reliably to registered views.
   Fix: record registration provenance and dependency hashes; require every prescribed state/frame/size/theme/density/configuration key. **must fix before freeze**

3. **Deleting Reach paths removes failures.** [scripts/ux/reach.cjs:192](/Users/afurculita/Developer/dunton/scripts/ux/reach.cjs:192): missing moments only print warnings; an empty result passes. Builders can omit `.paths.js` while still declaring in-place settings.
   Fix: reconcile inventory, variant settings and registered moments; fail missing coverage, fallback failures and unknown view selections. **must fix before freeze**

4. **Heft trusts builder-controlled exemptions.** [scripts/ux/heft-core.js:28](/Users/afurculita/Developer/dunton/scripts/ux/heft-core.js:28), [:132](/Users/afurculita/Developer/dunton/scripts/ux/heft-core.js:132): `.site`/`data-site` hides arbitrary UI; nodes outside the frame escape measurement; one small tagged choice set disables inference for larger untagged decisions.
   Fix: validate DOM ownership and core-issued exemptions; combine tagged and inferred decisions. Reject unmeasurable UI instead of silently excluding it. **must fix before freeze**

5. **Surface geometry corrupts scores.** [one/core/frame.css:22](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/frame.css:22), [scripts/ux/heft-core.js:43](/Users/afurculita/Developer/dunton/scripts/ux/heft-core.js:43): `display:contents` makes dialogs disappear from surface scoring; a painted panel divides territory by its own area, saturating it regardless of width.
   Fix: give every measured surface a real box; divide overlay/dialog/panel territory by window area. **must fix before freeze**

6. **Reach accepts collateral writes.** [scripts/ux/reach.cjs:80](/Users/afurculita/Developer/dunton/scripts/ux/reach.cjs:80): changing Studio’s frame and Personal’s frame together passes the exclusion for the expected scope. Keyboard replay and Undo also lack complete-store comparisons.
   Fix: exempt exactly one setting/scope/identity key; compare complete snapshots after pointer, keyboard and Undo, including effective values. **must fix before freeze**

7. **Human failures do not block acceptance.** [scripts/ux/reach-core.js:24](/Users/afurculita/Developer/dunton/scripts/ux/reach-core.js:24), [scripts/ux/ledger.cjs:37](/Users/afurculita/Developer/dunton/scripts/ux/ledger.cjs:37): failed Cold scored 85 in a probe, despite the specified 59 cap; Felt is stored without enforcing the worse-band rule.
   Fix: incorporate current Cold/Felt evidence into acceptance, recompute scores/status, and reject missing required reviews. **must fix before freeze**

8. **10-E cannot preserve its switching promise.** [one/core/frame.js:393](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/frame.js:393): `setSpace()` reloads fixture tabs and resets selection. Returning loses tab changes; first-space creation has no shell operation, encouraging direct `DN` mutation.
   Fix: provide shell-owned space creation and activation with per-space tab/selection state; explicitly model bringing another Window forward. **must fix before freeze**

9. **Context updates contradict the contract.** [one/core/API.md:46](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:46), [one/core/frame.js:393](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/frame.js:393): space changes do not call `update`; `setState` does not refresh the original `ctx.state`. Builders retain old Project data beneath new chrome.
   Fix: specify and implement one lifecycle sequence for state, context and review-axis changes, including draft/focus preservation. **must fix before freeze**

10. **Slots lack ownership and dismissal rules.** [one/core/frame.js:355](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/frame.js:355): summoning another overlay overwrites the existing root while both instances remain registered. Dismissal focuses the address, which can immediately summon command suggestions.
    Fix: define replacement/stacking per slot, dispose displaced instances, and restore the invoker’s focus without triggering another overlay. **must fix before freeze**

11. **10-E’s keyboard interaction cannot be ported faithfully.** [one/core/frame.js:282](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/frame.js:282): dispatch supports keydown only; E commits on modifier release. An unmounted switcher also cannot receive its opening shortcut.
    Fix: add frame-owned invocation and scoped keydown/keyup/cancellation hooks; document reserved chords and restrict browser-tab handlers to chrome. **must fix before freeze**

12. **Settings cannot distinguish stored overrides from effective values.** [one/core/dunton.js:90](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/dunton.js:90): with Profile=Vertical tabs and space=Sidebar, `explain('frame.profile')` reports Sidebar. A Profile editor therefore displays the wrong selection.
    Fix: expose scoped stored value, inherited value, effective value/source and reset; document subscription behavior on context changes. **must fix before freeze**

13. **“This site” actually changes the whole Profile.** [one/core/settings.js:61](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/settings.js:61): blocking, microphone and routing settings lack a site/rule key. Turning blocking off for Persona also changes the value seen on Onfido.
    Fix: add explicit target identity to storage, explanation, mutation and Reach expectations. **must fix before freeze**

14. **Window width is insufficient for four-frame layout.** [one/core/frame.js:346](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/frame.js:346): `ctx.width` reports 960 while Sidebar plus the panel leaves roughly 372 px for the page. Viewport media queries also miss a smaller simulated window.
    Fix: document slot bounds/container queries and bounded scrolling; add vertical clipping and target-visibility checks at 960×700. **must fix before freeze**

15. **Declarations promise behavior the runtime ignores.** [one/core/API.md:32](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:32), [one/core/dunton.js:41](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/dunton.js:41): unsupported frames still mount; `needs` does not prevent AI-off states. Duplicate state IDs and invalid frame names were accepted in a probe.
    Fix: validate definitions and enforce frame/state eligibility centrally; define unavailable-state navigation. **must fix before freeze**

16. **AI checks miss the combinations builders will mishandle.** [scripts/ux/gone.cjs:20](/Users/afurculita/Developer/dunton/scripts/ux/gone.cjs:20): only both-off is tested, and every `needs` state is skipped. Runs gated on “either AI switch” pass; Settings-only turn-on metadata is not enforced.
    Fix: test mixed masters, individual feature switches and disabled deep links; enforce turn-on location and validate content exemptions. **must fix before freeze**

17. **The shell definition is an inventory, not a usable contract.** [one/core/API.md:64](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:64): builders must guess whether `tabs.activate` takes an index or ID, what `openTab(spec)` accepts, and how `flags`/`rail` are owned and cleaned up.
    Fix: publish signatures, payloads, return values, coordinate systems and lifetime rules; include address reposition notifications used by the reference port. **must fix before freeze**

18. **“Panel” names two different surfaces.** [one/core/API.md:76](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:76): it says ⌃\ toggles the product side-panel slot; the implementation toggles review controls. Builders will wire product flows to the wrong mechanism.
    Fix: distinguish product side panel from review controls and document product-panel open/close behavior. **must fix before freeze**

19. **Cryptic names require decoding elsewhere.** [one/core/API.md:30](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:30), [:151](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:151): `rest/main`, `where`, `needs`, `newView/level`, `DN/DK`, `say`, `flags(f)/rail`, `primary`, `fp/fs/nv/lvl`, `a1c0`, `text/tint/w`, `mix/tr/shot`, and tour `dwell/expect` invite inconsistent interpretations.
    Fix: add a one-line glossary with purpose, units and defaults; descriptive renaming can follow without blocking the functional fixes above. **can wait**

Freeze after the must-fix items; current gates can certify incorrect measurements, and faithful ports still require private-core access or duplicated state.