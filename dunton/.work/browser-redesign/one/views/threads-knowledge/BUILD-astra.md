# Astra · g · threads-knowledge · build
2026-10-28 · API 1.1 · browser verification pending with the separate checker.

Files (all in this folder; no shared files):
- `06-threads.g.js`, `06-threads.g.css`, `06-threads.g.paths.js`.
- `16-knowledge.g.js`, `16-knowledge.g.css`.
- `18-domains.g.js`, `18-domains.g.css`.
- `19-provider-binding.g.js`, `19-provider-binding.g.css`, `19-provider-binding.g.paths.js`.

Registered views and states (109 total):
- `06-threads/g`: rail, command, active, already-open, streaming, attention, reference-only, unavailable, sign-in, missing, restored, difficult, details, change-link, archive, archived, authority, draft.
- `16-knowledge/g`: empty, no-project, browse, search, command, change-draft, keep-source, keep-selection, keep-link, save-note, finding, receipt, capture-failed, inbox, difficult, accepted, superseded, expired, rejected, duplicate, related, relationship, stale, conflict, automation, automation-failed, use-in-run, shared, export, vault, indexing, search-unavailable, runtime-unavailable, already-kept, record, source, history.
- `18-domains/g`: project-only, available, shared-result, correction, pinned, run-selection, release-candidate, publication-review, returned, published, superseded, withdrawn, conflict, access-lost, service-unavailable, link-domains, request-access, pin-review, compare, receipt, source, affected, grant-review, select-records.
- `19-provider-binding/g`: rest, source-selected, destination, preview, difficult, selection, messages, description, instructions, files, access-review, bound, imported, existing, independent, refresh, manual, disconnected, error, deleted, inaccessible, paused, unlink, unlinked, archive, archived, receipt, export, manual-preview, manual-saved.

Quiet/task: 06 rail/authority; 16 empty/difficult; 18 project-only/release-candidate; 19 rest/difficult.
All register strip, vtabs, onerow, sidebar. Pages scroll inside their slot; panels are capped at 420 px.
06 archive and 19 unlink/archive use dialog slots. Other records replace their list; no nested inspector.
06/19 remove dependent UI when Threads or Provider conversations is off; 16/18 gate Run controls individually.
Drafts and selections are per context; Thread drafts are also per Thread. Native Thread tabs are reused in the same space.

Settings moments (pointer and keyboard paths supplied; no Reach or Cold pass claimed):
- `ai.feature.threads` / `threads-unwanted`: 06 details → Threads settings → Settings feature switch; `06-threads.g.paths.js`.
- `ai.answers` / `answers-unwanted`: 06 details → Answers settings → Settings switch; same `.paths.js`.
- `ai.feature.provider` / `provider-conversations-unwanted`: 19 manual record → Provider conversations settings → Settings feature switch; `19-provider-binding.g.paths.js`.
Undo stays in Settings. No turn-on control is offered in these views. 16/18 own no settings moments.
Reach is pending for every moment. Feature paths retain the notes' Settings-only design; their primary target is not proven and core hidden-row Backstop/fallback defects are requested in g-2.

Hand Heft forecasts only, at 960 × 700; frame ranges are across the four layouts. AI-dependent rest is shown with its features enabled.
| View | Rest, Tab strip | Rest range | Busiest state / estimate | Worst window estimate | Band / reason |
| --- | --- | --- | --- | --- | --- |
| 06 | ≈15 | ≈12–19 | details ≈26 (22–29) | ≈35–39 | Rest green; task amber preserves provenance and effective setting sources. |
| 16 | ≈0 | ≈0–3 | difficult ≈26 (23–29) | ≈38–41 | Rest green; task amber preserves before/after evidence and revision limits. |
| 18 | ≈4 | ≈3–6 | release-candidate ≈28 (25–31) | ≈39–43 | Rest green; task amber preserves audience, exclusions and redaction review. |
| 19 | ≈2 | ≈1–5 | difficult ≈35 (31–37) | ≈40–44 | Rest green; task amber keeps independent reference, instruction and file scopes. |
Forecasts use the digest ramp budgets, not ledger measurements. Frame rest-rule, fit, contrast, keyboard replay and human review remain unverified.

Departures forced by contract/data:
- Core names replace illustrative notes: Design team/Tessellate, Halden KYC research, supplied conversation and Knowledge titles.
- Missing immutable revisions, rights, receipts, grants and source URLs read unknown. No success, copied material or publication authority is invented.
- 19's arbitrary pasted URL gets a separate link-only preview; it cannot silently become the sample ChatGPT Project. Supported fixture sources require explicit selection.
- Exact selected IDs cannot cross the current go/summon API. 16 keeps selection visible and labels destination links Open; they disclose that selection must be made again there.
- No active provider composer/consent expiry, exact mixed import result, provider repair success, immutable publication/capture history or successful external publish was possible from the supplied evidence.
- Export-file choice is wired, but parsing/import is unavailable. A link may be kept in local prototype state; it never reads a provider.
Requests appended: R-threads-knowledge-g-1, R-threads-knowledge-g-2, R-threads-knowledge-g-161, R-threads-knowledge-g-162, R-threads-knowledge-g-181.

Validation: node --check passed for all six JS files. Non-browser JSDOM smoke rendered 109 states in Halden, Async runtime and General (327 renders), with zero script failures or registration notices; individual feature removal produced no matching feature tags.
No browser was started; verify, measure, reach and gone were not run. No git, Tracker, notes, core code or other author's files changed; only new request blocks were appended to REQUESTS.md.
