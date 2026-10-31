# Run log (rebuilt 2026-10-30; the scratchpad copy was lost in a machine restart)

## Agents
- Integrator: a2109c8d91ef47af8
- Checkers (Sonnet, brief `briefs/astra-check.md`): a21fff3e639f71198 arrival+identity; adf24161ebb4c4208 glance+basics;
  a0a7bf3edbfe0c8a3 runs-leases+project-ops; aeabf9d62843ed8fe routing+threads

## State at 10-29 09:50
- All 16 Claude builds done (a and d, 8 clusters). 48 round-1 ports done.
- Astra g: reports for arrival, browser-basics, glance, identity, runs-leases. Cut off by the Codex limit:
  routing, threads-knowledge (files exist, no BUILD-astra.md). project-ops turned out complete.
- Core frozen at 10-29 09:47, reopened by the founder decisions below.
- Home e/f `notOffered` home.pictures added. Only Reach gap left: 17d/g turns AI on outside Settings (design item).

## Founder decisions 10-30 (from the questions asked 10-29)
- Blind reviews: contenders only. Glance at all designs of a view, keep the best 2, full test on those.
- 40 tabs: tab titles count at a quarter, replicas rescored the same way.
- Run access: may send from the start (the Recommended preset default). Agent chose read-only; the founder overruled.
- Live grant: task budget, the access bar counted as a band.

## Fix round list
- Move quiet states back from General to their real space: identity a (12), routing a (empty states), routing d
  (23 link), project-ops a (13 note).
- basics d: drop local NO_SPACE_PROFILE map, use the new download fixtures.
- Astra: CHECK-astra.md items go to the blind review; no Astra fix pass.

## Still to ask the founder at the end
- R-33 (Recommended preset uses 10-D), R-23 (datum rule), `signin.offer` wording vs "Sign-ins".

## Order from here
1. Integrator: 40-tab rule, live-grant budget, Run access default. 2. Checkers finish. 3. `review/final-measure-all.sh`
when load is under 80. 4. Triage, then full blind reviews. 5. Fix round. 6. Wave 4 merge. 7. Final report.
Astra reviews the final combination after 2026-11-04 08:37.

## Checker results
- arrival g: 5 design items. 00 first-paint fails measure (fake page not exempt beside the Shape question); hover previewFrame shifts layout and loses the click; first-answers writes ai.acts and Undo does not restore; 08 six turn-off moments fail Settings search. Worst 42 selection 20.2. Reach 9 of 23 failed.
- identity g: 3 notes, nothing red. Worst 40 repair-tabs 34.4 amber.
- glance g: nothing red, no fixes. Worst 34 = 20.7 (est 28-36); 30/31/32 about 5.8 (est 27-41): checker doubts heavy states are reached; I am checking. Final re-verify hit ERR_STRING_TOO_LONG.
- browser-basics g: nothing red; 142 gone problems fixed mechanically (aria-labelledby on Details). 04, 63 at rest 12.6/12.8 amber vtabs/sidebar (bare frame; expect lower with tab titles at 1/4). Worst 62 export 25.5.
- Glance heavy states ARE reached: I shot 33/g combined-risks, a real dialog, 26 words, 2.6 controls. Low numbers are true; Astra's estimates ran high.
- runs-leases g: 2 items. 50 tab title "Run Browser Context" with AI off, also in a and d (sent to integrator). 52 rest amber 12.5/12.8. Worst 51 requested 19.1. Final-approval states not measured.
- project-ops g: BUILD-astra.md exists after all, 5 views, 171 states, 8 items. 13 resolved sidebar 960 = 31.5 RED (24 rows); 17d ai.acts refused, no replayable moment; 1242 gone problems from Astra's text. Rest 17d 19-26.5.
- ledger heft.jsonl 551 MB: over Node's string limit; sent to integrator (stream + archive).
- routing g: nothing red; worst 21 conflict 18.7. Missing only 22 "Site-to-persona preference (later, gated)". Fix: dialog heading focus in astra.routing.js. Watch 23 undo timing.
- threads g: nothing red; worst 06 rail 24.9. Reach 1/3: 06 threads-unwanted 73, 19 provider-conversations-unwanted 68 (feature rows hidden in collapsed group; recheck after R-06a-1). All states exist.
- ALL 8 ASTRA CLUSTERS CHECKED 10-30 16:22. Waiting: integrator (40 tabs, live grant, Run access, ledger stream + archive, 50 title), then triage, then final measure.

## 10-30 16:47 integrator report
- Replicas unchanged: Safari 3.6, Arc 4.9, Chrome 5.9, Edge 11.7. Rest limits 8.6, 9.9, 10.9, 16.7. All frames pass on 02-frame/core: 3.6, 3.6, 1.3, 3.6.
- FALSE PREMISE: tab titles ALREADY counted at 1/4. The 40-tab decision changed nothing. 13 Restore at 40 tabs still vtabs 37-41, sidebar 35.2-40.5 (words 47.8 vs high 40, choices 24 vs high 16). Founder must re-decide; I told them.
- Live grant done (bar = band, 02 lease 5.2-7.5 green). Run access default may-send, `ctx.runAccess`, panel More > Run access. Ledger streams; old file at ledger/archive/heft-2026-10-30.jsonl; full run ~220 MB.
- 17d/g gone problems were the tab title, not Astra's text; gone clean now. The "1242" in CHECK-astra is out of date.
- Sent: core unavailable page for Run-only views with Runs off, plain tab titles (working titles, tell founder). Sonnet wiring ctx.runAccess into 50/g, 51/a, 51/g, 52/g, 53/g, d's 50-52, and 17d/g paths.
- Triage started (8 groups, Fable). runs-leases triage waits for the wiring.

## 10-30 16:50 founder: 40 tabs stays red, accepted as an honest cost; it blocks nothing. No rule or design change.

## 10-30 16:55 triage v1 invalid for 7 groups (my tooling, not the designs)
- shot.cjs --sheet used the default config, so views that need Project features drew only "just a browser" (16/a 22 aria lines vs 67). Sheets now shoot heaviest.
- Pink box = kit :focus-visible on script-focused `h1 tabindex=-1`. Core fix sent. It penalised exactly the designs that handle focus well, mostly g.
- Old results in review/blind/_superseded/ (keep: they hold fix-round notes, e.g. 41/a resume one letter per line, 08/a item named "Off", 34/d text collisions). Ports triage stands (no g; no feature-hidden views).
- Rerun with FRESH reviewers after integrator re-freeze + runAccess wiring: arrival, browser-basics, glance, identity, project-ops, routing, threads-knowledge, plus first run of runs-leases.
- 17d default tab title set to "Run review" (working title, core/views.js) after the 17:01 freeze; nothing was measured on that hash.
- Fresh triage started 17:02 for 7 groups, reading review/shots/triage2-*.

## 10-30 17:08 triage 2 done (7 groups), compared with the invalid first round
- Real changes of the kept set: 08 a->g, 16 g->a, 18 g->a, 43 g->a, 23 g->a, 24 d->a. All other views kept the same two designs. Glance and project-ops unchanged.
- Fix-round words: "Temporary", "Close options", "Keep more Glances" (Glance); confusions at the bottom of each triage.md.
- Roster: review/roster.cjs writes review/blind/roster.md. Rerun after runs-leases triage.
- Order: wiring done -> runs-leases triage -> final measure -> Stage 2.

## 10-30 17:09 Run access wiring done
- 50/g, 51/g, 52/g, 53/g, runs-leases.a, runs-leases.d follow ctx.runAccess. Past-action logs keep their own sending grant. No new words. 17d/g paths: removed the turn-on moment (the view only turns Acts off); refusal gone.
- Checks in may-send: verify 1328/0, gone 7304/0. Read-only only by a one-off script (no page errors, no sending words); verify and gone do not cover it.
- Side effects: 50/g and 51/g state pairs now look the same in a given mode; 51/g review-group is not reached by clicking in may-send.
- Run access triage: a + d kept in all four views (g: full tab of key/value text; 53 has no answer button). Check in Stage 2: d's panel on the Figma tab while the Run acts in the Persona tab. Roster regenerated.

## 10-30 17:26 final measure running (started 17:12, out review/final/)
- reach 170/181: all 11 fails are g. Contenders among them: 00/g (2), 08/g (6). Not contenders: 17d/g, 06/g, 19/g (1 each). `signin.offer` still has no owner view.
- Stage 2 pilot started: identity, 3 reviewers. Others wait for the pilot check (lesson from triage v1).

## 10-30 17:33 Stage 2 pilot (identity) passed; tools fixed
- Ratings quiet/task: 12/g 2/2 (x2 reviewers), 12/d 2/4 (x2), 40/a 2/3 and 2/3, 40/d 2/2 and 2/3, 41/d 2/3 (x2), 41/a 2/4 and 2/5, 43/d 2/4 and 3/4, 43/a 4/4 (x2). Cold: 41/a resume-space fail (the letter-per-line bug); 43/a 4 keyboard pass; 41/d pass; 43/d mic pass; 43/d relock fail, being redone (drive click: landed on the label).
- Real bugs: 41/a resume caption one letter per line at every width; 43/a focus drops to page top after a pick; 43/a "On · Studio only" vs "Same as default".
- Cross-view: "Sign-ins" means two things; clear-data has two vocabularies; "Same as default" vs "Same as everywhere"; two labels for New Profile; Studio's space count 4 vs 2.
- Tools: --strip one image per variant; drive prints FOCUS and says when no moments; control beats label on click; brief asks for a verdict per view.
- Batch 1 of Stage 2 started: arrival x3, routing x3, threads x2. Left: threads opus; browser-basics, glance, project-ops, runs-leases, ports x3 each.
- 43/d relock-switch redo: PASS (the first fail was my tool). Real fix-round items stand: clicking the label does nothing; Tab from the protection radios does not reach the switch.
- threads 06/d cold rail-off fail x2: after turn-off the whole side panel blanks and nothing offers a way back after the Undo toast. Right-click on the Thread tab did nothing (builder says it works: check whether drive rclick reaches the frame menu before blaming the design).
- Recurring across letters: focus drops to the page after a pick (43/a, 08/d): maybe one core cause (view re-render), check before the fix round. Scope caption has five spellings: Everywhere / General · Studio / Studio only / Same as Studio / Same as default. "Remember my pick" has 3 controls in routing.
- Core gap for the fix round: ⌘K Enter on a setting lands at the top of Settings, not on the row (routing opus). 24/a says "opens here" after a toast says it will ask. 22/g refused by opus; 24/g shows no row under Halden SSO.
- routing fable: 22/g refused (2 reviewers), ship d of the 22 pair. Cold fails: 22/d as-tab (real setting hides under the Calendar row), 23/d why-here (note promises F6, F6 lands in Address; Undo 5 keys). 23/d site menu says No rule while 20/d, 23/d note and 24/g say a rule exists. 24/g list heading with no row: confirmed by 2 reviewers.

## Core list for the fix round (send to the integrator as one batch after Stage 2)
- Settings: focus lost after a change; radios ignore arrow keys; ⌘K Enter opens all of Settings, not the control; ⌘W on Settings selects the tab but the page stays on Settings (bug or tool: check).
- Focus drops to the page after a pick (43/a, 08/d): check for one core cause.
- 23/d note promises F6, F6 lands in Address. drive `rclick` on frame tabs: check before blaming 06/d.
- Scope caption: one wording (five spellings today). "Studio" vs "Studio Profile".
- Core changes stale every row, so the rows from the running measure are a baseline. After the fix round, re-measure the chosen variants only (--views).
- Cold fails caused by core get redone after these fixes: 06/a keyboard x2, anything else marked so.
- glance: fresh fable refuses all a of 30,31,32,33,35, ships d on each pair; fable ships all six after fixes. Spread on a = verdict split for the fix round to settle with measured numbers. 30/d cold fail x2: space chip does not read as a setting; route note goes stale after a change. Space shown Profile · space vs space · Profile across letters. Space chip truncates at 960/1024.
- basics fresh fable: d wins 60, 61, 62; a wins 05, 63. "Same as default" on 5 views means nothing.
- arrival opus: 00 ship a, refuse g; 08 refuse g; 01/g and 42/a ship after fixes. Cold: 00/g 0/6, 00/a 0/3 (first radio takes 10 Tabs; address suggestions stay open over the heading), 01/g 0/2 by ⌘K, 08/g 7/15. UNCONFIRMED: 00/g scripted click on a frame radio did nothing from strip or one-row; check in a real window before blaming the design.
- Stage 2 left to start: ports x3.
- glance opus: all ship after fixes; 34 a over g. Cold 1 pass, 5 fail (30/a route-sentence, 34/g both, 34/a kept-for, 35/a evicted). Findings: 32 says keeping the form loses the typing but 33 "Keep as a tab" keeps it; "Keep" has five meanings; one space four spellings; retention and cap scope differ between views and Settings; 35/a "Reopen it" never shows the page and removes the control.
- project-ops fable: all five d ship after fixes; 25 preview closest to refuse. Cold 17d/d: before-run pass; before-run-profile fail (menu still reads On after turning off); while-running fail (toast says stopped, page still Working). Runs setting lives only in a menu that vanishes once off; no Runs entry in the Project menu. 17e rows out of order; 26 search says 2 files, lists 6.
- All 27 Stage 2 reviewers started 17:52.
- basics opus: refuse 62/a (save popover broken, repairs mixed into the list); six ship after fixes. Cold 3 pass, 6 fail (04g blocking, 05a, 61a, 62a, 63a, 70g).
- Core list additions: browser menu has no History, Downloads, Bookmarks, Extensions; ⌘K "extensions" opens Settings on an empty section; internal tab titles are spec names ("Project-aware history"): sweep every default title; downloads has no choose-a-folder.
- project-ops fresh fable: prefers a on 13, 17e, 25, 26 and d on 17d. Reads "refuse" as "the loser of the pair": same pattern as its glance verdicts, so weigh it as a preference, not a hard refusal. 25/d rated 4/4 by this reviewer. "Everything is saved" beside Pending (17e/d) confirmed by 2 reviewers.
- runs fable: 51/d ship; 50/d, 52/d, 53/d after fixes. Felt 50/d 3/4, 51/d 3/3, 52/d 3/4, 53/d 4/4. Cold 2 pass, 52/d fail (no "everywhere"; is Studio the whole browser?). Where the Run acts: clear only on a second look; bar over Onboarding says "in 1 tab here" while the Run acts in Pricing; the Run's tab is marked by stripes only, nothing in aria: name the tab everywhere. Log times come before "you allowed it at 15:05" (fixture).
- PATTERN: after Turn off, the side panel stays open and blank with no way back: 06/d and 50, 52, 53/d. Same fix in every d: say "Runs: Off" and offer the way back.
- project-ops opus: 17d/a refuse; 13, 17e, 25, 26 a ship after fixes. Cold 17d/a before-run fail (⌘K Acts vs Runs unclear; click only selects a row; Settings opens at the top). 17e says "Everything is working" above "1 failed"; 26 "everything matches" while a file waits; 26 "Nothing leaves this Mac" vs 17e sends to Notion; 17e/a quiet = task page.
- Core list addition: the frame shows a dangling "Studio ·" with no space name, in all variants (seen by 2+ reviewers; visible in my own shots). Palette: "Acts: On" and "Runs: On" with no clear difference; a click selects without acting.
- basics fable: ship 04/d, 70/g, 61/d, 62/d after fixes; refuse 05/d, 60/d, 63/d. Cold 6 pass, 3 fail (05/d site rule turns off all extensions; 60/d Down arrow dead in the "Keep history for" menu; 63/d ⌘K Change does nothing). Reader mode is a separate tab in 70/d, in place in 70/g. Site settings: card in 04/g, menu in 04/d and 05/d. Star label differs by letter.
- runs fresh fable: ship a for 50, 52, 53; d for 51. Where the action is: clear in every a (panel on the acting tab), not in d (strip says "in 1 tab here" on a tab the Run never touches). 53: a plus d's "Don't send" 10 s strip. Grant "2 tabs" vs "1 tab"; fixture times precede the grant; Stop vs Don't send; Not now vs Don't allow.
- runs opus: 50, 51, 52 a ship after fixes; 53/a refused. Felt 50/a 3/4, 51/a 3, 52/a 2/3, 53/a 4/4. Cold fails 50/a run-window-menu, 52/a audit-menu.
- CORRECTION: "clear in every a" (fresh fable) is NOT settled. Opus: in 50/a and 53/a the selected tab Pricing has no hatch; the hatched tab is Document verification while the Run sends on Pricing. Neither a nor d has solved where the Run acts.
- SAFETY, top of the fix list (may-send is the default): 53/a submit, moving to another tab removed banner, panel, Stop and hatch 3 s before the send; 50/a loses everything the same way. Maybe a mock limit: check. A person must always be able to stop a send, from any tab.
- 51/a grant cannot allow reading without sending. The founder's "read-only stays switchable" is the prototype panel, not a person's choice at the grant step. Ask the founder.
- ports fresh fable: 03 d, 07 d, 10 e, 11 b, 14 d (refuse c), 15 d (refuse f), 17 e, all after fixes. Heaviest 14/c 4/4, 14/d 4, 15/f 4. Spaces vs Profiles as the primary noun; two names for the reopen setting.
- ports fable: ship 03/d, 07/d, 14/d; 10 e over d; 15 d, refuse f; 17 e over d. Cold 1 pass, 6 fail. Core causes: two menus both named "Project" (toolbar label has no AI item, the AI item is behind a faint ···); ⌘K settings rows open the whole Settings page; search engine menu never says it is per space; new-tab choice below the fold at 1024×640 and uses the word "palette".
- ports opus: 03/a, 07/a, 14/c ship after fixes; 11 b, refuse a. Cold 2 pass, 6 fail. 07/a ⌘K leaves focus on the page, typing is lost; 11/a toast names the wrong Profile; 11/b no visible door.
- ALL 27 STAGE 2 REVIEWS DONE 18:02. Synthesis agent writing review/SYNTHESIS.md. Measure still in gone step at 39 minutes.
- 18:16 stopped the baseline measure by PID (gone step, 52 minutes in, no output yet). The fix round changes core, which stales every row. One real final measure runs after the fixes. Reach results from this run stay as reference.
- drive.cjs: focus:Label prints Tab stops; --diff prints only changes. For the cold-find redo.

## 10-30 18:40 founder decisions after review (also in synthesis § 6)
- Grant picker "Read and fill" / "Also send", default Also send. Grant: page step when I start, dialog when a working Run asks. Wording list § 4 accepted. Switch: Agent Runs where there is room, Runs where tight; Acts leaves the UI. Title = heading. signin.offer renamed, owned by 12. 10-E in Recommended. Ruler line in every frame.
- Later: update GLOSSARY (Acts), DESIGN.md is now right, ADR-0034 wording. Felt rows taken before the ruler line: re-check frames only.

## 10-30 19:40 core fix round done (integrator finished both rounds, then Opus hit its weekly limit, resets Nov 4)
- Done in core: 1-7, 9, 11-15, 17, 18 core part, 19, 8, 10, grant picker, signin.offer owner, datum rule, 10-E checked. 16 is a view file (opus.command.js).
- No Opus until Nov 4: fix round runs on Fable. Started 8 groups; ports wait for a free slot.
- Quick verify over all variants running in background: review/verify-quick-after-core.log.
- 20:12 spend limit lifted (probe passed). Resumed all 8 fix agents; ports fix started.
- FIX DONE project-ops: verify 392/0, reach 3/3. Truth fixed (17e counts rows, 17d Stop says stopped, 26 no "Take the new one", 25 "Stays on this Mac until you send it"). Grant picker on 17d. Left: 17d after Start jumps to r-415, which uses no tabs, so the chosen access is not shown while it works (reviewer could refuse); "Ask me before each run" has no setting; 25 sync lost "another Dunton". FIX-NOTES.md.
- CORE LEFTOVER (batch after fix round): gone.cjs flags the core "needs Agent Runs on" card (16 problems): it is the way back; exempt the card, not the word.
- FIX DONE glance: verify 360/0, reach 5/5, gone 1980/0. 32/33 agree (Open as tab moves the page and the typing; only the signed-in tax form cannot move). "Stay in Glance". One Open as tab per panel. Chip has border + chevron, never shrinks. Sent back: 34/a Profile-first + date; click-test 30/d note refresh; check 34/d runner-up change from shared bar code.
- FIX DONE identity: verify 400/0, reach 4/4, gone 2200/0; 43/d clear-data 22.9. signin.offer declared in 12/g with a switch and a moment. Relock label click works. Sign-out box not ticked by default. Runner-ups 40/d and 41/a got § 4 words via shared helpers (wording only).
- I did R-fix-identity-1 myself: group "Studio" -> "Tessellate team" (kit/data-clusters.js:40-43).
- glance follow-ups done: 34/a Profile first + dates; 30/d note refresh tested by drive (changes and Undo restores); 34/d runner-up opted out of the shared bar change, looks as reviewed.
- FIX DONE routing: verify 440/0, reach 5/5. One remember control (21/d checkbox). Note under the space button. Rule disagreement cause: the store keeps a site rule per Profile and the fixture had it in one Profile only; view now loads it after the space changes. 22/d pink outline gone (Glance takes focus). 24/g max-height gone, one Change rule menu. Sent back: click-test 23/d site menu. Left: 22 route line "no rule for calendar.google.com"; 24/d (runner-up) got the shared name change, logic unchanged.
- CORE LEFTOVER confirmed by a second group (R-fix-routing-1): gone.cjs flags the core "needs Agent Runs on" card. Fix gone.cjs to exempt the core card.
- FIX DONE arrival: verify 296/0, reach 8/8. 00/a questions as headings, focus on the chosen tile (1 key, was ~10 Tabs), own drawings per frame tile. 08/d same three shapes as first run, "Agent Runs", red task state cut by removing 2 switches + 2 counters (worst window 25.1). 42/a, 01/g fixed. Left: 00/a Undo toast on every arrow press; 08/d Agent Runs can stay on with "Just a browser" (same as first run; left alone).
- CORE LEFTOVERS for me (integrator out): (1) gone.cjs exempt the core "needs Agent Runs on" card (R-fix-project-ops-1, R-fix-routing-1, R-fix-arrival-1); (2) Settings Default browser row should open the system dialog (R-fix-arrival-2).

## 2026-10-30 20:30 · fix round results + core leftovers (orchestrator)
- Done fix agents: project-ops, glance, identity, routing, arrival, threads (a2b4…), runs-leases (a692…), browser-basics (adfa…). Running: ports (a88c…).
- Pre-change quick verify (all variants): 15,716 checks, 0 problems.
- Core leftovers done by me (integrator out):
  - gone.cjs exempts `.fr-notbuilt[data-unavailable]` (the core card). gone 13/a, 20/d, 08/d: 0.
  - R-fix-arrival-2: row field `confirm` + Settings page shows the system sheet; only "Use “Dunton”" writes. Driven OK; reach 01/g 2/2.
  - R-fix-threads-knowledge-1: `Dunton.FEATURE_VIEWS` (Run-only → runs, 06 → threads, 19 → provider) read by frame, router, run.cjs. gone 2,156/0; verify 496/0.
  - R-fix-runs-leases-1: refocus queued after retireOff (reach 53/d OK); actionLog r-412 now 15:05–15:12; 53/d times shifted.
  - R-fix-browser-basics-1 deferred (chosen folder = new feature) → founder question.
- Merge notes: r-412 "finished 13:47" in research views vs grant 15:05; 70/g two tabs "Octopus"; 63/a "Search normally" vs "Change"; 53/d upload row "bar above the page" wording.
- Next: ports report → full quick verify → cold-find redo (SYNTHESIS §6 + 60/d) → final measure → Wave 4 merge.
- 20:32 ports done (verify 584/0, reach 8/8, gone 3212/0). All 9 groups done. Full quick verify started; cold redo dispatched (3 fable-fresh, review/blind/cold-redo.md).
- 20:42 cold redo 1 (rows 1–10): 10/10 pass. Caveat: Arc rows 4, 5, 8 clicked the visible control, ⌘K route not retested. Merge confusions: 06/d with Threads off has no way back except Undo; 00/a level choice names Studio only after the pick; 03/d "palette" (W); Turn off AI in this Project hides other Projects' badges; 01/g "Use Dunton" moves the selected tab away.
- 20:46 orchestrator check: 01/g ⌘K 'default browser' Enter lands focus on radio "Dunton" (was: top of Settings). Then the system sheet asks. Route works; longer than the declared 2 steps (the page's own button).
- 20:50 cold redo 3 (rows 20–28): 7 pass, 2 fail. FAIL 24/g saved-rule-correction (Arc): ⌘K "where links" shows "Links from this site: No rule" while the page shows the figma.com rule (truth). FAIL 30/d as-tabs (Chrome): "Open as tab" is one-off and jumps to Personal's window; the setting hides behind chip "Personal · General ▾". Confusions: core card "This is turned off. It is turned on in Settings." names nothing; 50/a Tokio Run menu says "Turn off Runs for Halden onboarding redesign" (wrong Project); 60/d 14 Tabs to "Keep history for", beside Cancel.
- 20:58 cold redo 2 (rows 11–19): 4 pass, 5 fail (07/d typing confirmed by orchestrator: ⌘K in state go loses focus). Total redo 21/28. Fix round 2 dispatched (briefs/fix-round-2.md, 10 items). Core card text now 'This is turned off. You can turn it back on in Settings.' Founder questions: 17/e space-level AI; 11/b 'Everywhere' level and pin-by-rechoosing; downloads chosen folder.
- 21:05 fix round 2 done: 10/10 fixed, failed moments pass when re-driven; verify 0, reach 16/16, gone 4576/0. Filed R-fix2-1 (ctx.project stale after a space switch in first setState; 17d/d and 50/a work around). Merge check: ⌘K = 07/d everywhere under the Recommended preset (driving one variant makes a same-cluster view follow its letter).
- 21:12 full quick verify (run during fix round 2): 15,720 checks, 216 problems, all Glance d at 960 = stale; re-run 30–33/35 d: 296/0. Final picks measure started (review/final-measure-picks.sh).
- 21:20 Recommended preset = the 46 picks (core/presets.js). Measure restarted on it. ⌘K check under it: 17/e and 07/d go both land in the address box; 'search engine' selects 'Search with: Google Settings'. The 'three meanings of ⌘K' failure was the old provisional preset + same-state bug, now gone.
- 21:25 founder: space AI switch YES; chosen downloads folder YES; 'Everywhere' → 'All Profiles'. Measure stopped (core changes coming); measure once after.
- 21:40 core built for founder decisions: 'Everywhere' → 'All Profiles' (dunton.js sourceText, settings-page, review-panel, 00/a, 61/a comment); row ai.space (Allowed here / Off here, section This space, no owner) + frame Project menu 'Turn off AI in <space> only' + ai() counts it; downloads.folder value 'chosen' (Desktop) behind confirm sheet 'folder'; vocabulary AI exception gains ai.space. Driven: folder writes only on Choose; Bank review off, Halden onboarding still on, 0 errors. View wiring agent dispatched (03/d, 17/e moments; 61/d folder menu).
- 21:50 R-fix2-1 done in core (show() catches ctx up after listing the instance); verify 50/a, 17d/d, 52/a, 08/d: 288/0. Replied 'no arki files' to workspace-f7 (arki moved to ~/Developer/arki). Waiting: view wiring agent → then final picks measure.
- 22:05 view wiring done (03/d, 17/e: ai.space moment bank-work + state bank; 61/d folder sheet). ctx.settings.confirmOf(id) added (frame ctx + hook info, API.md); 61/d reads it instead of copying. verify 384/0, reach 9/9. Final picks measure started.

## 2026-10-30 23:55 · Final measure over the 46 picks, and the final round

- Final measure (after the founder decisions): Gone 20,064 checks / 0 problems · Reach 49/49 moments · Verify 10,944
  checks / 0 problems · ledger Typical 14.2, Worst 41. Logs in `review/final/*.log`.
- Status: 27 of 46 picks accepted. 19 not yet: 4 measure red (34/a overlay 33.4, 21/d dialog ~34.6, 51/d dialog ~37.1,
  16/d side panel ~40.8); 8 felt-red scores predate the fix rounds; 10 cold finds were never redone after their fix
  (2 new: ai.space/bank-work on 03/d and 17/e).
- Fixed in core: the Settings scope buttons still said "Everywhere"; they now read SCOPE_LABEL.browser ("All Profiles").
- Final round dispatched (`briefs/final-round.md`): H1 (Opus) 21/d + 51/d, H2 (Opus) 16/d + 34/a, blind felt + cold by
  fable, fable-fresh, opus, opus-fresh.
- Felt (opus, opus-fresh): 50/a restricted 3 · 3; 19/a bound 2 · 3. Both leave red (with the old fable-fresh 4: means 3.3, 3.0).
  Cut in 19/a: the sheet's "Connected ChatGPT Project" line (repeats the row title) and the count in "Now:" (the row
  phrase says it). Checks: verify 72/0, gone 396/0, window worst 22.9. Not cut: the address-bar hatch on 50/a, which both
  reviewers named. It is the frame's (`frame.js` data-leased-active) and the only lease mark in One row, which has no tabs.
- Felt (fable, fable-fresh): 08/d 3·3 · 43/d 2·2 · 14/d 2·3 · 22/d 4·3 · 53/d navigate 4·4 (still red) · submit 3·4.
- Cold: pass 07/d typing, 14/d reopened, 17/e ai.project, 30/d as-tabs, 12/g stop-asking, 11/b space-menu (opus, 3 steps).
  Fail 03/d + 17/e ai.space/bank-work, 23/d why-here, 24/g saved-rule-correction.
- Core fix for ai.space: the Settings headings now name the place ("This space: Bank review", "This Project: …").
  verify 03/d + 17/e 184/0, reach 6/6. Needs a fresh cold find.
- H2: 16/d side panel 40.8 → 33.7 (cut the extra "Recent" group under "Waiting for you · N"); 34/a overlay 33.4 → 28.3
  ("Signed out" in place of a 15-word line). verify 160/0, gone 880/0.
- H1: 21/d dialog 36.3 max → 30.6 max on all five red states (reason sentences that repeat each candidate's line);
  51/d dialog 37.1 → 31.9 max (Project line, space row, end time: the frame shows them). Build rule for later: if a
  Run ever asks for a tab in another space, the grant dialog must name that space again. verify 144/0, gone 792/0.
- Fix round 3 dispatched (Opus): 23/d why-here, 24/g saved-rule-correction, 17/e ai.space keyboard path, 53/d cuts.
- Cost notes from builders: `measure.cjs --help` starts a full run; parallel builders shared one scratch folder (brief
  now names a subfolder per agent, as the workspace memory already says).

## 2026-10-31 09:30 · Fix round 3 and the space AI switch on the space button

- Fix round 3 (Opus; paused overnight by the 5-hour limit, resumed): 23/d "Always open in another space…" names the
  rule and shows Profile · space with "You clicked the link here"; 24/g "Change rule" lists every space (2 clicks);
  53/d drops the repeated panel sentence, Project line, second "Don't send" and the footer in navigate/submit (kept in
  interrupted, where its ai.acts moment lives). verify 240/0, reach 4/4, gone 1320/0. 53/d worst window 37.2 (amber).
- R-fix3-1 (core, answered): the space button's right-click / ContextMenu / Shift+F10 opens the frame menu headed
  "This space: <space>" with "Turn off AI in <space> only". One item and one pick shared with the Project menu
  (`spaceAiItem`, `pickSpaceAi`). Driven on 17/e bank with AI on: item shown, pick sets ai.space off. With AI off the
  item is absent (off means gone). Enter on the space button still switches spaces.
- Re-test dispatched: fable (03/d ai.space, 23/d why-here, felt 53/d) and fable-fresh (17/e ai.space, 24/g
  saved-rule-correction, felt 53/d). Picks-wide reach + verify and a frame-focused gone run in the background.
- Re-test (fable, fable-fresh): all four cold finds pass — 03/d ai.space 3 steps via "This space: Bank review"; 17/e
  ai.space 3 steps via ⌘, (the tester did not try the space button: its name says "switch space"); 23/d why-here 3
  steps; 24/g saved-rule-correction 3 steps. Felt 53/d navigate 4 · 3, submit 3 · 3.
- **Ledger: 46 of 46 picks accepted (11 green, 35 amber, 0 red).** Small cuts both 53/d testers still name: the tab's
  "Run has access" badge (frame-owned, see 50/a note) and the panel's End access next to the banner's Don't send.

## 2026-10-31 10:40 · The ruler is removed (founder)

- Founder: "remove the ruler line from everywhere". Removed the datum ruler (chain ticks + accent origin mark):
  core frame edge (`frame.css`; the `--dn-origin` setter in `frame.js`) now one plain 1 px line, across and down;
  02/a masthead ruler; 02/f ruler, origin and violet lease ruler (renamed "F · Two-line plate"); 03/f ruler under the
  header (header keeps the space); 03/e ruler inside the "You left here" row (the row and Resume stay).
- Kept: 17/f's "Since you left" divider (a plain labelled line, no ticks). Not touched: the round-1 design files
  (archive) and the Claude Design bundle in `docs/design-system/` (generated; the motif is named there as "datum rule").
- verify 02/a, 02/f, 03/e, 03/f, 04/d: 232 checks, 0 problems. Screenshot 04/d strip: plain edge.
- Founder "yes": the ruler is also gone from the round-1 designs (22 files) and 17/f. `.o-datum` → `.o-edge`, a plain
  1 px line that still shows page-load progress and the One-row lease countdown. Divider rulers became plain 1 px edges
  (`.mast-edge`, `.spine-edge`, `.ctx-edge`). Rows kept as content: 03/e "You left here" (with Resume), 17/f labels.
  0 console errors on the 17 changed HTML files; verify 17/f 88/0. Still naming the ruler: the Claude Design bundle in
  `docs/design-system/` (motif "datum rule") and `review/SYNTHESIS.md` (history).
- Founder "no line at all": the frame edge (`frame.css`, across and down) is gone; the chrome's own ground sets it
  apart. Round-1 dividers (`.mast-edge`, `.spine-edge`, `.ctx-edge`) keep their spacing with no colour; `.o-edge` shows
  nothing at rest, only the load bar and the One-row lease countdown. verify 04/d, 02/a, 02/f 80/0; screenshot 04/d
  vertical tabs: no line between chrome and page.
- Founder: "the page frame should have some 3d effects around, to feel like it is pushed in front". `.fr-body` (page +
  side panels) is now an inset card: margin 2px 8px 8px, `--radius`, overflow hidden, `box-shadow: var(--shadow-page)`.
  New token `--shadow-page` in `kit/tokens.css` (light + dark): lit top edge (inset 1px), contact shadow, short soft
  shadow sized for the 8 px gap (`--shadow-md` was clipped flat). 02/e's ring card rules removed (the frame does it; its
  lease ring stays). Picks: verify 3,648/0, reach 49/49.

## 2026-10-31 12:00 · Founder: "The UX is not good at all." Sidebar layout, UX review 2

- The browser now opens in the Sidebar layout (`settings.js` frame default 'sidebar'). "Most familiar" keeps the tab
  strip on purpose (Chrome-like).
- UX review 2 (`briefs/ux-review-2.md`, review only): fable-frame (sidebar frame + browsing), opus-projects (arrival,
  Projects, Home), fable-settings (Settings, privacy, library), opus-ai (AI, Runs, routing), fable-day (a whole day,
  cross-view consistency). Reports in `review/ux2/`. Next: synthesis, then a build round, then re-measure.
- UX review 2 done: 5 reports, merged in `review/ux2/SYNTHESIS.md` (8 themes, 6 packages). Founder took D1–D4 as
  recommended (Project name over "Profile · space"; address asks AI and starts a Run after "Start run"; sidebar
  resizes 200–360 and hides ⌃⌘S; notices under their row, palettes and sheets centred). D5 deferred.
- Fixed in core during review: Settings `land()` now focuses the checked radio (FS4).
- Build round 2 (`briefs/ux-build-2.md`): P1 sidebar frame (Opus), P2 surface kit (Fable), P3 Settings + page template
  + fixture names (Fable) started. P4 Projects, P5 AI front door, P6 browsing start when P1–P3 land their shared pieces.
