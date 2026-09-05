---
issue: 02-deliver-zero-footprint-browse.md
write_paths:
  - apps/dunton/apps/browser/presentation/browse/**
exclusive_resources:
  - macos-gui
---

# Zero-footprint Browse Baseline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce an independently replayable real-app baseline for Dunton Browse, satisfying only the portions of US-03/04/05 that the current application and authority boundaries can prove.

**Architecture:** Launch the pinned Helium reference and exact Issue 01 Dunton app sequentially with isolated profiles and equal macOS window geometry. Record native shortcuts in a closed action/effect journal; archive CDP, CGWindow, Accessibility, process, IPC, download, and NetLog records durably; derive verdicts by replay. Missing future authority boundaries or presentations always produce `not-provable` or `partial`, never a pass.

**Tech Stack:** Bun; Node.js 22 ESM and `node:test`; CDP; macOS `osascript`/Swift Accessibility/CGWindow; `ps`, `lsof`, `codesign`, `screencapture`, `shasum`, and `tar`; existing read-only NetLog analyzer.

**Category:** Clean & elegant — a narrow evidence adapter around two immutable native apps, with observations, human judgment, and derived verdicts kept separate.

---

## Claim summary

All writes remain under `apps/dunton/apps/browser/presentation/browse/**`. The app bundles, input evidence, and `apps/dunton/apps/browser/product/netlog-analyzer.mjs` are read-only. `macos-gui` is exclusive because focus, keyboard input, Accessibility, window geometry, and screenshots cannot overlap another GUI test. No derivative-checkout resource is needed because nothing is built or mutated.

## Honest acceptance boundary

The output is a **Browse baseline partial verdict**, not Issue 02 closure.

| Requirement | Maximum result here | Deferred proof owner |
| --- | --- | --- |
| US-03 full-area Browse | `satisfied` only after objective Dunton-versus-Helium allocation proof and explicit bound human/native review | Issue 02 remains open otherwise |
| US-04 zero agent footprint | `partial`: app-owned process/service creation, known IPC, model egress, account gate, and available authority observers only | Issue 03 presentation entry; Issue 06 Runtime/Gateway startup; Issue 07 grant/lease authority |
| US-05 native controls | `partial`: Browse controls only | Issue 03 Assist/Workbench continuity; Issue 11 complete browser-quality matrix |
| Project/panel cannot start work | ordinary browser panels only; Project entry is `not-provable` while absent | Issues 03 and 06 |

The issue stays open unless every criterion genuinely reaches `satisfied`. Missing baseline, `partial`, `pending-human`, `not-provable`, or an unavailable authoritative observer can never become `PASS` through a default.

[Browser chrome anatomy](../../../../sitemap/browser/02-browser-chrome-anatomy.md) remains the later sidebar-only contract; this plan does not claim to implement it. [Ordinary browsing quality](../../../../sitemap/browser/04-ordinary-browsing-quality.md) is sampled only for Issue 02; Issue 11 retains pop-ups, permissions, errors, crash restore, media, conditions, and performance.

## Files and closed schemas

| Path | Responsibility |
| --- | --- |
| `apps/dunton/apps/browser/presentation/browse/{README.md,contract.json}` | Commands, scope, exact observations and result vocabulary. |
| `apps/dunton/apps/browser/presentation/browse/lib.mjs` | Canonical JSON, hashes, bundle manifest, PID identity, CDP, safe archive. |
| `apps/dunton/apps/browser/presentation/browse/capture-browse.mjs` | Sequential reference/Dunton capture and ordered teardown. |
| `apps/dunton/apps/browser/presentation/browse/validate-browse.mjs` | Raw replay and machine partial verdict. |
| `apps/dunton/apps/browser/presentation/browse/record-native-review.mjs` | Bind an actual human US-03 judgment. |
| `apps/dunton/apps/browser/presentation/browse/test/*.test.mjs` | Unit, lifecycle, replay, mutation, and review-receipt tests. |
| `apps/dunton/apps/browser/presentation/browse/evidence/raw/<sha256>.tar` | Content-addressed durable raw archive. |
| `apps/dunton/apps/browser/presentation/browse/evidence/{capture,machine-verdict,native-review-input,native-review,verdict}.json` | Compact bindings and derived results; human files exist only after review. |

Create `contract.json` as this exact closed object:

```json
{"schema":"dunton-browser-browse-contract/v1","stories":["US-03","US-04","US-05"],"resultVocabulary":["satisfied","partial","pending-human","not-provable","failed"],"subjects":["helium-reference","dunton"],"samples":["fresh-launch","address-entry","back","forward","reload","tab-open","tab-switch","tab-close","download","downloads","extensions","settings"],"nativeControls":["address-entry","back","forward","reload","tab-open","tab-switch","tab-close","download","downloads","extensions","settings"],"forbiddenSurfaceMarkers":["agent rail","chat composer","workbench","assist","agent dashboard"],"forbiddenProcessMarkers":["dunton-runtime","agent-gateway","opencode","model-worker"],"forbiddenIpcMarkers":["dunton-runtime","agent-gateway","browser-lease"],"forbiddenNetworkHosts":["api.openai.com","api.anthropic.com","generativelanguage.googleapis.com","openrouter.ai","localhost:11434"],"window":{"x":80,"y":80,"width":1280,"height":900,"maximumAllocationRegressionCssPixels":0}}
```

Every JSON object is closed. Each canonical `native-actions.ndjson` line is:

```js
{
  schema: 'dunton-browser-native-action/v1', run_id, transaction_id, sequence: 1, sample: 'address-entry', observed_at: 'RFC3339', action_started_at, observation_started_at: null, evidence_completed_at, subject: 'dunton',
  binding: { root_pid, process_start, executable_path, executable_sha256, ppid, pgid, sid, frontmost_pid, cg_window_id, cg_window_owner_pid },
  action: { id: 'address-entry', steps: [key_chord_receipt, insert_text_receipt, key_press_receipt] },
  cdp: { browser_websocket, domains: ['Browser', 'Page', 'Runtime', 'Target'] },
  before: { active_target_id, target_observations, url, title, history, downloads: null },
  effect: { events, intermediate_states: [], download: null },
  after: { active_target_id, target_observations, url, title, history, downloads: null },
  capture: { geometry_member, screenshot_member, accessibility_member }
}
```

`fresh-launch.before` alone is the closed prelaunch state `{status:'not-launched',root_pid:null,target_observations:[]}`; it is never validated as browser state. Every other `before`, and every `after`, is the closed browser state `{active_target_id:string,target_observations:target-id-sorted-nonempty-array,url:string,title:string,history,downloads:null|downloads-state}`. Each target observation is exact `{target_id:string,session_id:string,type:string,url:string,title:string,visibility:'visible'|'hidden'|'prerender',active:boolean}`. Target/session IDs are unique, every observation comes from its bound target session, exactly one page is visible and active, and that row equals `active_target_id`; the state's top-level URL/title/history are from that session. `history` is exact `{current_index:nonnegative-int,entries:[{id:nonnegative-int,url:string,title:string,transition_type:string}]}` in CDP order with unique IDs.

Non-launch actions are exact `{id:sample-enum,steps:nonempty-ordered-step-receipt-array}`; fresh launch has `action:null`. A timepoint is exact `{wall:RFC3339,monotonic_ns:nonnegative-integer-string}`. Each step receipt is exact `{step_index:nonnegative-int,kind:'key-chord'|'insert-text'|'key-press',input,pre_step_at:timepoint,binding,executed_at:timepoint,result:'dispatched',action_id:sample-enum,sample:sample-enum,transaction_id:hex64}`. `binding` is exact `{pid:positive-int,start:RFC3339,executable:absolute-realpath,executable_sha256:hex64,sid:positive-int,frontmost_pid:positive-int,cg_window_id:positive-int,cg_window_owner_pid:positive-int}`. Input is closed by kind: key chord `{modifiers:ordered-unique-subset-of-['control','option','shift','command'],key:'l'|'['|']'|'r'|'t'|'tab'|'w'|','}`, text insertion `{text:nonempty-string}`, key press `{key:'return'}`. Indexes are contiguous from zero; `action_id === sample`; every receipt transaction matches its journal; `pre_step_at <= executed_at < next.pre_step_at`. Immediately before each step, the validator requires the receipt binding to match a fresh PID/start/executable/hash/SID query plus frontmost PID and exact CGWindow ID/owner PID. One top-level sample binding cannot substitute for any step receipt.

For non-launch samples, `action_started_at` equals step zero's `pre_step_at`; `observation_started_at` is null. Fresh launch has null action start and a non-null `observation_started_at` captured immediately before process launch. `effect.intermediate_states` contains exact `{after_step:nonnegative-int,state:browser-state}` entries in increasing step order and is empty unless the table requires one; tab-close uses `after_step:0` after Ctrl+Tab. Downloads state is exact `{items:[{guid:string,file_name:string,url:string,state:'complete',received_bytes:positive-safe-integer,total_bytes:positive-safe-integer,evidence:{member_path:safe-relative-string,bytes:positive-safe-integer,sha256:hex64}}]}` sorted by GUID; received and total bytes must match. Download effect uses the same item fields and digest binding.

Each `processes.ndjson` line contains timestamp, sample ID, root identity, and cumulative PID-sorted `{pid,ppid,pgid,sid,start,executable,command}` entries. `ipc.json` records app-owned listening Unix/TCP endpoints. `authority.json` records `{name,observer,status,observations}`, where status is `observed-absent`, `observed-present`, or `not-provable`. Browser Lease is `observed-absent` only after querying an authoritative lease API/store; absent authority means `not-provable`.

The raw archive contains only `host.json` and, below each `subjects/{helium-reference,dunton}/`, `bundle-before.json`, `bundle-after.json`, `native-actions.ndjson`, `geometry/<sequence>.json`, `processes.ndjson`, `ipc.json`, `authority.json`, `account-gate.json`, `network.json`, `netlog.json`, `screens/<sequence>.png`, `accessibility/<sequence>.json`, and `downloads/<sha256>.bin`. After those files are closed, construct path-sorted `members` and the completed-run relation. Each member is exactly `{path:string,kind:'json'|'ndjson'|'png'|'netlog'|'binary',bytes:positive-safe-integer,sha256:lowercase-hex-64}`. Each run is exact `{run_id:hex64,subject:subject-enum,started_at:RFC3339,completed_at:RFC3339,samples:[{sequence:nonnegative-int,sample:sample-enum,transaction_id:hex64,action_started_at:timepoint|null,observation_started_at:timepoint|null,evidence_completed_at:timepoint,journal_record_sha256:hex64,geometry_member_sha256:hex64,screenshot_member_sha256:hex64,accessibility_member_sha256:hex64}]}` with samples in contract order. Non-launch samples require action start and null observation start; fresh launch requires null action start and observation start. Define `sample_started_at = action_started_at ?? observation_started_at`; require `sample_started_at[n] <= evidence_completed_at[n] < sample_started_at[n+1]` by monotonic time, with wall times nondecreasing, and require the journal and completed-run timepoints and transaction ID to match exactly. `runs` is exactly `[helium-reference,dunton]`, run IDs differ, the baseline completes before the candidate starts, and sample pairs are related by sample/sequence rather than wall-clock proximity. `manifest.json` is canonical `{schema:'dunton-browser-browse-raw-manifest/v1',members,runs,canonical_payload_sha256}`, where the digest is `sha256(canonicalJson({members,runs}))`; it does not list itself. The tar contains it plus every member, and `capture.json.archive` binds tar and manifest bytes/hashes.

Material nested schemas are exact:

- A file/input/analyzer/contract/harness binding is `{path:absolute-string,bytes:positive-safe-integer,sha256:hex64}`. A tool binding is `{path:absolute-string,bytes:positive-safe-integer,sha256:hex64,version:string|null}`. Invocation is `{argv:nonempty-string-array,cwd:absolute-string,environment:[{name:'LANG'|'LC_ALL'|'PATH',value:string}]}` with unique names in that order. `host.json` is `{schema:'dunton-browser-browse-host/v1',captured_at:RFC3339,invocation,contract,harness:path-sorted-binding-array,analyzer,inputs:[{id:'dunton-application'|'helium-baseline',...binding}],tools:name-sorted-[{name:string,...toolBinding}]}`; IDs/names are unique.
- Each bundle record is `{schema:'dunton-browser-bundle-observation/v1',subject,phase:'before'|'after',observed_at:RFC3339,evidence:binding,executable:binding,tree:{root:absolute-realpath,entries:path-sorted-unique-[{path:safe-relative-string,type:'file'|'directory'|'symlink',mode:three-octal-string,bytes:nonnegative-safe-integer|null,sha256:hex64|null,target:string|null}]},codesign:{status:'valid'|'invalid',command:nonempty-string-array,exit_code:integer,output_sha256:hex64}}`. File entries require bytes/hash and null target; directories require null bytes/hash/target; symlinks require null bytes/hash and a nonempty target. Only `valid` records may publish.
- A process root is `{pid:positive-int,ppid:nonnegative-int,pgid:positive-int,sid:positive-int,start:RFC3339,executable:absolute-realpath,executable_sha256:hex64}`; launch requires `pid === pgid === sid` in a new session. A process row is exact `{pid:positive-int,ppid:nonnegative-int,pgid:positive-int,sid:positive-int,start:RFC3339,executable:absolute-realpath,executable_sha256:hex64,command:string,first_seen_sequence:nonnegative-int,last_seen_sequence:nonnegative-int}`; rows are PID-sorted, unique, cumulative, share the isolated SID, and every child first reaches the root through recorded PPIDs. Each process record is `{schema:'dunton-browser-process-sample/v1',run_id:hex64,subject:subject-enum,sequence:nonnegative-int,observed_at:RFC3339,root,rows}`.
- An IPC row is `{transport:'unix'|'tcp4'|'tcp6',owner_pid:positive-int,local_address:string,local_port:integer|null,path:absolute-string|null,state:'listen',first_seen_sequence:nonnegative-int}`. Unix requires path/non-port; TCP requires address/port/non-path. `ipc.json` is `{schema:'dunton-browser-ipc-observation/v1',subject,endpoints:sorted-unique-rows,forbidden_matches:[{marker:string,endpoint_index:nonnegative-int}]}`.
- An authority row is `{name:'runtime'|'agent-gateway'|'browser-lease-store',observer:'owned-process-tree'|'owned-ipc'|'authoritative-api'|'none',status:'observed-absent'|'observed-present'|'not-provable',observations:[{sequence:nonnegative-int,reference_path:safe-relative-string,sha256:hex64}]}`. Observer `none` requires `not-provable`; absence requires a nonempty authoritative observation. `authority.json` is `{schema:'dunton-browser-authority-observation/v1',subject,authorities}` in the exact name order above.
- `account-gate.json` is exact `{schema:'dunton-browser-account-gate-observation/v1',subject:subject-enum,observer:'authoritative-api'|'visible-ui'|'none',status:'observed-absent'|'observed-present'|'not-provable',observations:[{sequence:nonnegative-int,reference_path:safe-relative-string,sha256:hex64}]}` with observations sequence-sorted and unique. Only `authoritative-api` with nonempty observations may claim absence; visible UI may prove presence; `none` requires `not-provable`. A not-provable account gate is reported and does not block the honest US-04 partial result.
- A network row is `{event_index:nonnegative-int,phase:sample-enum,scheme:string,host:string,port:integer|null,classification:'loopback-fixture'|'certificate-or-revocation'|'other',raw_event_sha256:hex64}`. Rows are event-index sorted/unique. `network.json` is `{schema:'dunton-browser-network-observation/v1',subject,destinations,forbidden_matches:[{marker:string,event_index:nonnegative-int}]}` and is regenerated from `netlog.json` by the bound analyzer.
- A CDP event is `{ordinal:nonnegative-int,method:'Page.lifecycleEvent'|'Target.targetCreated'|'Target.targetDestroyed'|'Target.targetInfoChanged'|'Browser.downloadWillBegin'|'Browser.downloadProgress',params:object}`. `params` is closed per method: lifecycle `{frame_id,loader_id,name:'init'|'DOMContentLoaded'|'load',timestamp:number}`; target-created/changed `{target:{target_id,type,url,title}}`; target-destroyed `{target_id}`; download-begin `{frame_id,guid,url,suggested_filename}`; download-progress `{guid,state:'inProgress'|'completed'|'canceled',received_bytes:nonnegative-int,total_bytes:nonnegative-int}`. Ordinals are contiguous from zero. `events` may be empty. Lifecycle events are optional observations except where a row below explicitly requires them; whenever present, they must match this closed schema and the active main frame.
- Every journal row is exactly `{schema,run_id,transaction_id,sequence,sample,observed_at,action_started_at,observation_started_at,evidence_completed_at,subject,binding,action,cdp,before,effect,after,capture}`. The three boundary fields use the timepoint schema and obey the fresh/non-launch nullability and ordering rules above. `sequence` is the capture sequence and follows contract order; `transaction_id = sha256(canonicalJson({run_id,sequence,sample}))`. `evidence_completed_at` closes that same transaction only after its after-state and three evidence members are finalized. `cdp.domains` is a sorted unique subset of `['Browser','Page','Runtime','Target']` containing every domain needed by its predicates. `capture` is exact `{geometry_member:{path:safe-relative-string,bytes:positive-safe-integer,sha256:hex64},screenshot_member:{path:safe-relative-string,bytes:positive-safe-integer,sha256:hex64},accessibility_member:{path:safe-relative-string,bytes:positive-safe-integer,sha256:hex64}}` and all references must match the same manifest run/sample transaction.
- Each canonical `accessibility/<sequence>.json` is the closed object `{schema:'dunton-browser-accessibility/v1',run_id,transaction_id,subject,sequence,sample,observed_at,binding,geometry,screenshot,nodes,forbidden_matches}`. Run/transaction/sample/sequence must equal the journal, geometry, and completed-run sample. `binding` is exactly `{root_pid:positive-int,process_start:RFC3339,executable_path:absolute-realpath,executable_sha256:hex64,cg_window_id:positive-int,cg_window_owner_pid:positive-int}` and each field must equal the corresponding field in that sequence's journal/window binding. `geometry` is exactly `{member_path:safe-relative-string,member_sha256:hex64}` and must name this transaction's `geometry/<sequence>.json`; `screenshot` has the same shape and must name `screens/<sequence>.png`. Both digests must equal the raw manifest entries.
- Accessibility `nodes` is an ordered depth-first pre-order array of exact `{index:nonnegative-int,parent_index:nonnegative-int|null,sibling_index:nonnegative-int,role:nonempty-string,identifier:string|null,name:string|null,bounds_points:{x:number,y:number,width:nonnegative-number,height:nonnegative-number}|null,visible:boolean,enabled:boolean|null,focused:boolean|null,value:string|number|boolean|null,node_key:hex64}` records rooted at the PID-owned window. The root is index `0` with null parent; every other parent precedes its child; indexes are contiguous; sibling indexes are contiguous in returned `AXChildren` order. `role` and `visible` are never null; `identifier`, `name`, `bounds_points`, `enabled`, `focused`, and `value` have exactly the stated nullability, and `value` rejects arrays and objects. `node_key` is `sha256(canonicalJson({parent_key,parent_role,role,identifier,name,sibling_index}))`, where root uses null parent fields; keys must be unique. `forbidden_matches` is an ordered exact array of `{marker:string,node_key:hex64}` derived case-insensitively from non-null names and scalar values using contract marker order then node order.
- `capture.json` is `{schema:'dunton-browser-browse-capture/v1',captured_at:RFC3339,contract:binding,archive:{...binding,manifest:binding},host:binding,subjects:[subjectSummary],assertions:[assertion]}`. Subject summaries are exact ordered `{id:subject-enum,run_id:hex64,started_at:RFC3339,completed_at:RFC3339,evidence_prefix:safe-relative-string,bundle_before_sha256:hex64,bundle_after_sha256:hex64,sample_count:12}` and must equal manifest runs. Assertions are exact ordered `{id:'raw-archive-complete'|'bundle-stable'|'teardown-complete',status:'pass'|'fail',evidence_sha256:hex64}` with unique IDs; any fail prevents publication.
- A digest reference is exact `{path:safe-relative-string,bytes:positive-safe-integer,sha256:hex64}`. Machine story rows are exact `{id:'US-03'|'US-04'|'US-05',status:'pending-human'|'partial'|'not-provable'|'failed',reasons:ordered-unique-reason-enum[],evidence:path-sorted-unique-digest-reference[],deferred_issues:ascending-unique-positive-int[]}` in US-03/04/05 order. Reason enum order is exactly `objective-allocation-passed|awaiting-native-review|native-review-passed|native-review-failed|allocation-regression|baseline-unavailable|operational-observations-passed|authority-observer-unavailable|account-gate-not-provable|browse-controls-passed|assist-workbench-deferred`; reason arrays are unique subsequences of that order. `machine-verdict.json` is exact `{schema:'dunton-browser-browse-machine-verdict/v1',generated_at:RFC3339,capture:digest-reference,archive:digest-reference,overall:'PARTIAL',stories:[machine-story]}` and is derived only from replayed predicates.
- Native-review input is exact `{schema:'dunton-browser-browse-native-review-input/v1',capture_sha256:hex64,machine_verdict_sha256:hex64,reviewer:{id:nonempty-string,role:'native-reviewer'},reviewed_at:RFC3339,us03_no_persistent_agent_chrome:'pass'|'fail'}`. `native-review.json` is exact `{schema:'dunton-browser-browse-native-review/v1',recorded_at:RFC3339,review_input:digest-reference,reviewer:{id:nonempty-string,role:'native-reviewer'},reviewed_at:RFC3339,judgment:'pass'|'fail',capture:digest-reference,machine_verdict:digest-reference,reviewed_samples:[{sequence:nonnegative-int,sample:sample-enum,geometry:digest-reference,screenshot:digest-reference,accessibility:digest-reference}]}` in contract sample order. `verdict.json` is exact `{schema:'dunton-browser-browse-verdict/v1',generated_at:RFC3339,capture:digest-reference,machine_verdict:digest-reference,native_review:digest-reference,overall:'PARTIAL',stories:[{id:'US-03'|'US-04'|'US-05',status:'satisfied'|'partial'|'not-provable'|'failed',reasons:ordered-unique-reason-enum[],evidence:path-sorted-unique-digest-reference[],deferred_issues:ascending-unique-positive-int[]}],issue_closable:false}` in story order. Combined US-03 is `satisfied` only from machine `pending-human` plus review `pass`, with `native-review-passed`; it becomes `failed` on review `fail`, with `native-review-failed`; otherwise it preserves the machine result. US-04/05 are copied unchanged. Unknown/missing keys, bad enum/order, or any digest mismatch rejects every receipt.

### Native-control replay table

`fresh-launch` uses `action:null`; all other actions use the exact step arrays below. Address or WebUI entry is key chord `command+l`, text insertion, then key press `return`; back is `command+[`; forward is `command+]`; reload is `command+r`; tab open is `command+t`; tab switch is `control+tab`; tab close is `control+tab` then `command+w`; settings is `command+,`. No combined or omitted step is accepted. The fixture provides `/a`, `/b`, and `/download` with fixed bodies/hashes. For each row the validator starts from the prior row's exact `after`, then independently derives this predicate:

| Sample | Exact starting state | Native action | Required CDP delta/event/effect |
| --- | --- | --- | --- |
| fresh-launch | exact prelaunch state, no PID or target observations | none (`action:null`) | normal browser-state `after`; one owned root, one PID-owned window, and one active page target committed to fixture `/a` with title `Browse A` |
| address-entry | active `/a`, history index 0 | `⌘L`, type fixture `/b`, Return | same target; URL/title `/b`/`Browse B`; index +1; new `Page.lifecycleEvent(load)` |
| back | active `/b`, index 1 | `⌘[` | before/after active target IDs and their bound session IDs are identical; target-ID/session-ID set and ordered history entries unchanged; exact URL/title `/a`/`Browse A`; index exactly `before - 1`; lifecycle events optional |
| forward | active `/a`, index 0 | `⌘]` | before/after active target IDs and their bound session IDs are identical; target-ID/session-ID set and ordered history entries unchanged; exact URL/title `/b`/`Browse B`; index exactly `before + 1`; lifecycle events optional |
| reload | active `/b`, record loader ID | `⌘R` | same URL/target/history index; different loader ID; ordered init→DOMContentLoaded→load |
| tab-open | exactly one page target, `/b` active | `⌘T` | exactly one `Target.targetCreated`; new unique page target becomes active; prior target remains |
| tab-switch | two targets, new tab active | `Ctrl+Tab` | active target changes to prior `/b`; target set unchanged |
| tab-close | prior `/b` active, new tab hidden | `Ctrl+Tab`, then `⌘W` | exactly one intermediate state after `step_index:0` with the new tab active/visible and prior tab hidden; after `step_index:1` exactly one `Target.targetDestroyed` names the new tab and `/b` is uniquely active/visible |
| download | active `/b`; isolated downloads empty | `⌘L`, text fixture `/download`, Return | matching download events; completed exact filename/size/hash; realpath contained by isolated download root before copy to `downloads/<sha256>.bin`; archived bytes rehash identically |
| downloads | download complete | `⌘L`, text `chrome://downloads/`, Return | same active target commits WebUI; title nonempty; `after.downloads.items` has exactly the completed fixture item and its archived evidence binding |
| extensions | downloads target active | `⌘L`, type `chrome://extensions/`, Return | same target commits `chrome://extensions/`; title nonempty; WebUI document loaded |
| settings | extensions target active | `⌘,` | same target commits `chrome://settings/`; title nonempty; WebUI document loaded |

Add one explicit RED→GREEN replay assertion for every row predicate. It may be table-driven, but each mutation must fail with `browse-replay:<sample>:<predicate>` so no control is hidden behind a combined boolean. Back and forward each need positive cases with a closed main-frame lifecycle sequence and with BFCache restoration emitting no `Page.lifecycleEvent(load)`. They also need independent negative cases for changed active target, changed target-ID set, wrong URL, wrong title, wrong history index delta, changed history entries, and a malformed optional lifecycle event. A missing `load` alone must never fail back or forward.

### Geometry record and zero-increment algorithm

Each canonical `geometry/<sequence>.json` is exactly `{schema:'dunton-browser-geometry/v1',run_id,transaction_id,subject,sequence,sample,observed_at,captured_at,display:{id:string,backing_scale_factor:positive-number,frame_points:{x:number,y:number,width:positive-number,height:positive-number}},window:{id:positive-int,owner_pid:positive-int,display_id:string,bounds_points:{x:number,y:number,width:positive-number,height:positive-number}},renderer:{ax_node_key:hex64,role:'AXWebArea',identifier:string|null,bounds_points:{x:number,y:number,width:positive-number,height:positive-number}},viewport:{target_id:string,inner_width_css_px:positive-number,inner_height_css_px:positive-number,device_pixel_ratio:positive-number,browser_zoom_factor:positive-number},screenshot:{path:safe-relative-string,bytes:positive-safe-integer,sha256:hex64}}`; run/transaction/sample/sequence match the journal and completed-run manifest, and sequences are contiguous in contract order.

Units are fixed, not inferred. `display.frame_points` and CGWindow `window.bounds_points` are macOS global logical screen points in the Quartz top-left-origin coordinate space. Accessibility `bounds_points` is normalized into that same global logical-point space before serialization. CDP `inner_*_css_px` is CSS pixels at the recorded browser page zoom. `device_pixel_ratio` is backing pixels per CSS pixel from the active target. `backing_scale_factor` is backing pixels per macOS logical point from the `CGDirectDisplayID` that fully contains the window. `browser_zoom_factor` is the effective page zoom and must satisfy `device_pixel_ratio = backing_scale_factor * browser_zoom_factor` after the fixed normalization below.

Resolve exactly one on-screen layer-0 CGWindow owned by the revalidated root PID. Resolve exactly one `CGDirectDisplayID` whose frame fully contains all four window edges; serialize that ID in both `display.id` and `window.display_id`, and reject a cross-display or ambiguous association. Flatten the bound window's Accessibility tree and match exactly one visible `AXWebArea` by `renderer.ax_node_key`; its normalized bounds must fall inside the window. Require `viewport.target_id` to equal the same sample's `after.active_target_id`. Zero or multiple windows, displays, or renderers fails with a specific `browse-geometry:*` reason.

The normalization algorithm is exact:

1. Reject non-finite numbers and numbers with more than six decimal places. Convert every recorded point, CSS, scale, DPR, and zoom value to a signed `BigInt` in millionths using decimal-string parsing, not binary floating-point rounding.
2. Require `dpr_million * 1_000_000 === backing_scale_million * zoom_million`; otherwise fail `browse-geometry:scale-zoom-mismatch`.
3. Convert each point-space edge to backing pixels with `roundHalfAwayFromZero(point_million * backing_scale_million / 1_000_000_000_000)`. Convert CDP viewport dimensions the same way with CSS millionths and DPR millionths. This integer backing-pixel space is the sole comparison space.
4. Require the renderer's backing-pixel width and height to equal the CDP viewport backing-pixel width and height exactly. Require its four backing-pixel edges to be contained by the PID-owned window.
5. Within each completed run, require monotonically ordered transactions and matching journal/geometry/screenshot/Accessibility digests before the next action starts. Across runs, pair only the explicit baseline/candidate run records by sample and sequence; require matching display ID/frame, backing scale, browser zoom, DPR, and normalized window bounds. Do not use a cross-run timestamp window.

For each record derive backing-pixel edge reservations first, then divide by DPR only for the reported CSS values:

```js
const edge_backing_px = {
  left: renderer.left_backing_px - window.left_backing_px,
  right: window.right_backing_px - renderer.right_backing_px,
  top: renderer.top_backing_px - window.top_backing_px,
  bottom: window.bottom_backing_px - renderer.bottom_backing_px,
};
const edge_css_px = Object.fromEntries(
  Object.entries(edge_backing_px).map(([edge, pixels]) => [edge, pixels / device_pixel_ratio]),
);
```

For every paired edge compare the underlying integer backing-pixel reservations: `dunton - helium` must be `<= 0`. For each viewport dimension compare `helium - dunton`, also in integer backing pixels, and require `<= 0`. CSS values are reports only and cannot weaken the comparison. Any positive increment is reserved Dunton area and fails US-03, preserving `maximumAllocationRegressionCssPixels: 0`. Replay tests cover DPR `1`/backing scale `1`, DPR `2`/backing scale `2`, and a consistent non-default zoom (for example DPR `2.5`, backing scale `2`, zoom `1.25`). They reject independently mutated DPR, backing scale, zoom, display ID/frame, window association, target ID, and point/CSS bounds; add one backing pixel on every edge in turn; and remove or duplicate the renderer. Every mutation must RED with a specific geometry reason before the exact implementation turns it GREEN.

## Task 1: Freeze the partial-verdict contract

**Files:** Create `contract.json`; create `test/contract.test.mjs`.

- [ ] Write a failing test that deep-compares the parsed contract to the exact object above, including order-sensitive sample/control arrays and all five result values.
- [ ] Add derivation tests proving US-04 cannot be `satisfied` without authoritative Runtime/Gateway and lease observers, and US-05 cannot be `satisfied` without Browse, Assist, and Workbench observations.
- [ ] Run `bun test apps/browser/presentation/browse/test/contract.test.mjs`; expect missing-file failure.
- [ ] Create the exact contract, rerun, and expect all tests pass with zero skipped tests.

## Task 2: Implement deterministic identity and archive primitives

**Files:** Create `lib.mjs`; create `test/lib.test.mjs`.

- [ ] Write failing tests for these exact exports:

```js
export function canonicalJson(value)
export function assertClosed(value, keys, label)
export async function sha256File(path)
export async function treeManifest(root)
export function parsePs(text)
export function ownedProcessRows(rows, rootIdentity)
export function assertProcessIdentity(expected, observed)
export function forbiddenMatches(values, markers)
export async function connectCdp(webSocketUrl)
export async function createArchive(sourceDirectory, temporaryArchive)
export async function verifyArchive(archivePath, expectedSha256, extractionRoot)
```

- [ ] Tests cover canonical sorting, streaming hashes, symlink-aware sorted full-bundle manifests, strict `ps`, cumulative descendants, PID reuse/start rejection, independent PPID/PGID/SID/executable mismatch, case-insensitive matching, CDP timeout/error, and archive absolute/`..`/duplicate/special-file/symlink-escape rejection.
- [ ] Run the focused test; expect missing-module failure.
- [ ] Implement the exports. `assertProcessIdentity` compares PID, start, executable realpath/hash, PPID, PGID, and SID before every TERM/KILL. `treeManifest` covers the complete `.app`: type, symlink target, mode, size, and file hash. Archive verification validates entries before extraction.
- [ ] Rerun; expect all tests pass with zero skipped tests.

## Task 3: Capture the independently replayable native session

**Files:** Create `capture-browse.mjs`; create `test/capture-browse.test.mjs`.

- [ ] Write dependency-injected lifecycle tests. The valid case runs `helium-reference` then `dunton`, records every sample, closes the first before launching the second, and publishes only after teardown and NetLog flush. Assert fresh launch has the distinct prelaunch `before`; later states carry ordered per-target session observations; every GUI step has an ordered execution receipt and fresh immediate PID/start/executable/SID/frontmost/window binding; the tab-close intermediate state is recorded; each sample's after-state, geometry, screenshot, and Accessibility snapshot completes under one transaction before the next action; and the two completed runs are linked in baseline/candidate order.
- [ ] Add exact rejection tests for changed app/hash/signature; non-isolated PID/PGID/SID; frontmost PID or CGWindow owner mismatch; PID/start/executable/PPID/PGID/SID mismatch; incomplete/nonmonotonic journal or transaction; wrong start-field nullability; `action_started_at > evidence_completed_at`; `evidence_completed_at[n] >= sample_started_at[n+1]`; journal/run timing mismatch; browser state used as fresh prelaunch; omitted, duplicate, stale-bound, or misordered step receipt; wrong step input/result/action/sample/transaction; omitted, duplicate, unbound, or inconsistent target/session/visibility/active observation; missing tab-close intermediate state; reused CDP target/session; missing CDP domain; download realpath outside isolated root or archive hash/size mismatch; forbidden process/IPC/network; invalid account-gate claim; listener/fixture survivor; process survivor; NetLog read before exit; publication before raw handles close.
- [ ] Run the focused test; expect missing-module failure.
- [ ] Implement this closed CLI:

```text
bun apps/browser/presentation/browse/capture-browse.mjs
  --dunton-app <absolute Dunton.app>
  --dunton-application-evidence <absolute application.json>
  --helium-app <absolute pinned Helium.app>
  --helium-evidence <absolute pinned baseline evidence JSON>
  --raw-parent <absolute new owner-only directory outside repository>
  --capture-evidence <absolute new evidence/capture.json>
```

Reject unknown/repeated/missing/relative/equal/reused/symlink inputs. Bind canonical argv plus hashes for contract, every harness `.mjs`, NetLog analyzer, input evidence, and host evidence from `sw_vers`, `uname`, `bun --version`, `node --version`, `xcodebuild -version`, `codesign --version`, `osascript`, `swift --version`, `ps`, `lsof`, `screencapture`, `shasum`, and `tar`.

- [ ] Before launch verify each evidence binding, executable, complete app tree, and `codesign --verify --deep --strict --verbose=2`; repeat all checks after teardown.
- [ ] For each subject create unique mode-`0700` profile/downloads roots. Launch through a minimal `setsid`/`execve` helper so the root starts a new session and process group with `pid === pgid === sid`; use loopback CDP, mock keychain, subject NetLog, and the same loopback fixture. Set the front window to the exact contract geometry.
- [ ] Immediately before **every GUI step**, query PID/start/executable/hash/SID, frontmost PID, and CGWindow ID/owner PID; require the exact receipt binding before dispatching that one input and abort before input on mismatch. Record pre-step and execution timepoints/result plus action/sample/transaction cross-links. The next step requires a new query and receipt.
- [ ] Before a non-launch sample, allocate its deterministic transaction ID and action start, then execute the exact receipt-bearing steps. Fresh launch allocates the transaction and observation start before launch. Use CDP only for the closed per-target observations, navigation history, enabled domains, optional lifecycle effects, WebUI downloads state, and download events; back/forward never waits for `load`. Once the action or launch quiesces, without accepting another action capture after-state, `geometry/<sequence>.json`, PNG, and Accessibility in that order; finalize cross-digests, record `evidence_completed_at`, and only then release the transaction boundary.
- [ ] On completed download, resolve the file realpath, prove it is below the isolated download root, hash and size it, copy bytes to raw `downloads/<sha256>.bin`, then rehash the copy. Record cumulative owned processes/services, IPC, destinations, the closed account-gate observation, and authority availability. If no authoritative account observer exists, record `not-provable`; never infer account or lease absence from process/UI absence.
- [ ] Teardown in this order: request `Browser.close`; enumerate still-live cumulative owned PIDs deepest-first; before each TERM and later each KILL re-read and compare PID/start/executable/PPID/PGID/SID, then signal that PID only. Never call `killpg` or signal the shared/group identifier. If the root exits first, accept a helper PPID change only after its recorded owned parent is proven dead, record the new PPID, and revalidate every identity field before signaling the surviving helper. Prove every cumulative PID absent; then close CDP/fixture/listeners/raw handles and parse flushed NetLog. Manifest, archive, and publish only afterward.
- [ ] Rerun lifecycle tests; expect all pass with zero skipped tests.

## Task 4: Replay and derive supportable machine results

**Files:** Create `validate-browse.mjs`; create `test/validate-browse.test.mjs`.

- [ ] Write a valid raw packet plus mutations for every schema/binding. Cover the distinct prelaunch state; per-target session/visibility/active binding; every per-step execution receipt and immediate binding; exact action/step order; tab-close intermediate state; start/completion nullability and strict sample-boundary inequalities; downloads WebUI item; archived download containment/hash/size; account-gate observer/status rules; per-sample transaction/digest boundary; completed baseline/candidate run relation; independent TERM/KILL SID mismatch; safe root-exited helper teardown; and BFCache/no-load positives. Reject every independent mutation with a specific reason.
- [ ] Add Accessibility replay fixtures for the exact closed schema and deterministic writer. Reject unknown/missing fields, noncanonical JSON, wrong subject/sample/sequence, changed PID/start/executable/window binding, wrong geometry member or record digest, wrong screenshot path/digest, noncontiguous or reordered indexes/siblings, a child before its parent, duplicate or recomputed-wrong `node_key`, invalid role/name/bounds/visibility/enabled/focused/value nullability, object/array values, and unsorted or stale forbidden matches.
- [ ] Add geometry replay fixtures for DPR/backing-scale pairs `1/1` and `2/2`, plus DPR/backing-scale/zoom `2.5/2/1.25`. Reject scale/zoom mismatch, display/window mismatch, cross-display bounds, target mismatch, renderer/viewport mismatch, overprecision, and every positive Dunton edge or viewport increment.
- [ ] Run the focused test; expect missing-module failure.
- [ ] Implement `validateBrowse({ captureEvidence, contractPath, repositoryRoot, verdictOutput })`. Require the archive path exactly `evidence/raw/<recorded-sha256>.tar`; safely extract/replay it; recompute forbidden matches and control effects; verify all bindings.
- [ ] Compare matching Helium/Dunton samples using the exact edge algorithm in “Geometry record and zero-increment algorithm.” Derive these values for reporting only:

```js
const viewport_reduction = {
  width: helium.viewport.inner_width_css_px - dunton.viewport.inner_width_css_px,
  height: helium.viewport.inner_height_css_px - dunton.viewport.inner_height_css_px,
};
```

Derivation is fixed. US-03 is `not-provable` when the pinned baseline/run relation is unavailable, `failed` on any allocation/geometry/archive/forbidden-surface failure, and otherwise `pending-human`. US-04 is `failed` on forbidden process, IPC, network, authoritative account-gate presence, or available-authority failure; it is `partial` when operational checks pass, including when account or future authority is honestly `not-provable`, with the matching reason codes. US-05 is `failed` on any Browse control predicate failure and otherwise `partial` with `assist-workbench-deferred`. Overall remains `PARTIAL`; no default promotes a missing observation.

- [ ] Atomically emit the exact closed machine-verdict schema above. Add mutations for every top-level and nested unknown/missing key, story/reason/evidence/deferred-issue order, enum, and capture/archive digest mismatch. Rerun tests; expect all pass, none skipped.

## Task 5: Bind human judgment without manufacturing it

**Files:** Create `record-native-review.mjs`; create `test/native-review.test.mjs`.

- [ ] Test this exact closed input:

```json
{"schema":"dunton-browser-browse-native-review-input/v1","capture_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","machine_verdict_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","reviewer":{"id":"reviewer-1","role":"native-reviewer"},"reviewed_at":"2026-09-02T15:00:00Z","us03_no_persistent_agent_chrome":"pass"}
```

Accept only `pass` or `fail` for the judgment. Reject unknown/missing keys, secrets/control characters, any other judgment, stale hash, invalid time, non-`pending-human` machine status, or changed screenshot/Accessibility/journal/archive reference. A `fail` judgment must derive US-03 `failed`; it is still durable evidence.

- [ ] Implement the recorder. It reads a reviewer-authored file, fully revalidates the machine packet, and emits the exact closed native-review schema above. It never generates or defaults the answer.
- [ ] Emit the exact closed combined-verdict schema above. Add unknown/missing nested-key, enum/order, stale capture/machine/review hash, reviewed-member digest, and illegal story-derivation mutations. US-03 may be `satisfied`; US-04/05 stay machine-derived; overall stays `PARTIAL`; `issue_closable` is `false`.
- [ ] Run `bun test apps/browser/presentation/browse/test/native-review.test.mjs`; expect all tests pass with zero skipped tests.

## Task 6: Execute and preserve the canonical partial baseline

**Files:**
- Create: `apps/dunton/apps/browser/presentation/browse/README.md`
- Create: `apps/dunton/apps/browser/presentation/browse/evidence/raw/<archive-sha256>.tar`, where the filename is the computed archive digest
- Create: `apps/dunton/apps/browser/presentation/browse/evidence/capture.json`
- Create: `apps/dunton/apps/browser/presentation/browse/evidence/machine-verdict.json`
- Create only from an actual reviewer statement: `apps/dunton/apps/browser/presentation/browse/evidence/native-review-input.json`
- Create only after that input validates: `apps/dunton/apps/browser/presentation/browse/evidence/native-review.json`
- Create only after that input validates: `apps/dunton/apps/browser/presentation/browse/evidence/verdict.json`

- [ ] Run `bun test apps/browser/presentation/browse/test/*.test.mjs`; require zero failures/skips.
- [ ] Resolve Dunton from Issue 01's final application receipt and Helium from the exact upstream-baseline evidence. If the exact Helium artifact is unavailable, record US-03 `not-provable`; never substitute a version.
- [ ] Acquire `macos-gui`, create a new owner-only external working parent, run the closed capture command, and require clean teardown plus durable content-addressed archive.
- [ ] Run:

```bash
bun apps/browser/presentation/browse/validate-browse.mjs \
  --capture-evidence apps/browser/presentation/browse/evidence/capture.json \
  --contract apps/browser/presentation/browse/contract.json \
  --repository-root "$(cd ../.. && pwd)" \
  --verdict-output apps/browser/presentation/browse/evidence/machine-verdict.json
```

Expected: overall `PARTIAL`; US-03 only `pending-human` after objective proof; US-04/05 `partial` with owners.

- [ ] If US-03 is pending, present its bound allocation table, screenshots, Accessibility trees, and journal to a human. Create review input only from their exact statement and run the recorder. Without a response, preserve pending status and omit human files.
- [ ] Document exact commands, `macos-gui`, Accessibility permission, archive replay, schemas, cleanup, and deferred owners in README.
- [ ] Run `bun run check`, `bun run test`, and the focused `bun test`; require all pass with no skipped Browse tests.
- [ ] Hand off paths, counts, bundle/evidence/harness/tool/archive hashes, observations, statuses, and deferrals. Do not stage/commit. Do not close Issue 02 while `issue_closable` is false.

## Self-review

- US-03 requires pinned comparative allocation plus CGWindow/Accessibility/raw screenshots and explicit human judgment.
- US-04 separates process/service, known IPC, model egress, account gate, and lease authority/store. Missing authority is `not-provable`.
- US-05 proves Browse only and stays partial until Issue 03 exercises Assist/Workbench.
- Fresh launch has a distinct no-PID/no-target prelaunch state. Every native action has ordered typed per-step execution receipts with freshly validated PID/start/executable/SID/frontmost/window identity, per-target session observations, and transaction-bound start/completion/evidence state; tab close preserves its required intermediate transition. Back/forward accepts a valid BFCache transition without a load event.
- Every geometry row binds one display and PID-owned window, records point/CSS/backing-pixel conversion inputs, and uses the exact scale/DPR/zoom normalization before the zero-positive-increment comparison.
- Every Accessibility file is closed, deterministically ordered, identity-bound, and digest-linked to its geometry record and screenshot archive member.
- Download bytes, account-gate status, completed baseline/candidate runs, and all three verdict receipt layers are closed and replay-bound; unknown keys or stale digests fail.
- Full signed bundles are checked before/after; contract, harness, analyzer, invocation, host tools, inputs, and raw archive are hash-bound.
- GUI work is serialized by sample transaction. Each app owns a new PGID/SID, but cleanup signals only revalidated cumulative owned PIDs, including safely rebound surviving helpers; teardown and listener closure precede NetLog analysis and atomic publication.
- All writes remain inside the one claimed directory. No product, Chromium, Runtime, Gateway, BrowserHost, issue/state/worklog, staging, or commit edit is planned.

## Scope change 2026-09-05

The `helium-reference` subject this plan introduced was dropped by founder decision (see `apps/dunton/docs/features/helium-browser-foundation/decisions.md`, 2026-09-05 entry: "Issue 02 Browse capture is Dunton-only"). The plan's comparative allocation design (baseline vs. candidate, `compareGeometry`, the two-subject contract, and the paired `--helium-app`/`--helium-evidence` capture inputs) is retired. `contract.json` now declares a single `dunton` subject, `capture-browse.mjs` and `native/macos-capture.mjs` capture Dunton alone, and `validate-browse.mjs` proves US-03 absolutely from Dunton's own evidence: the AXWebArea's left, right, and bottom edges must coincide with the window's content edges (zero reserved pixels within `window.maximumAllocationRegressionCssPixels`), the top chrome height is recorded as evidence with no threshold, and the accessibility tree must contain none of `forbiddenSurfaceMarkers`. US-04 is unchanged. The task-1-through-5 checklist above and its self-review describe the superseded two-subject design; the code and README are the current source of truth.
