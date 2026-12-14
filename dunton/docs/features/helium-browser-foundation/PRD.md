---
title: Dunton — Helium Browser Foundation — PRD
type: prd
app: dunton
feature: helium-browser-foundation
status: draft
date: 2026-08-26
surface: browser
---

# Product Requirements — Helium Browser Foundation

## Problem Statement

People need Dunton Browser to be a trustworthy everyday browser before its
Project workspace or agents can be useful. A browser that permanently consumes
space for agent UI, starts models during ordinary browsing, blurs Profile and
Project authority, cannot reproduce its builds, or falls behind Chromium
security updates would create more risk and friction than it removes.

The foundation must therefore preserve familiar Chromium quality while adding
Dunton's deliberately invoked Browse, Assist, and Workbench presentations over
one Project and Run model. It must also establish an auditable Helium-derived
release operation whose identity, services, licensing, signing, updating,
rollback, and data migration are owned by Dunton.

## Solution

Ship a macOS-first Dunton Browser product integration over the independently
proven Helium upstream baseline. Ordinary Browse uses the full browser content
area and has zero agent footprint. Assist temporarily exposes focused help, and
Workbench deliberately expands into the complete Project workspace; all three
presentations share the same Project, Thread, Run, Artifact, and receipt state.

Keep Dunton product logic in shared UI and behind typed BrowserHost and Runtime
contracts wherever practical. Browser Core owns browser identity and effects;
the Runtime owns canonical Projects, policy, grants, egress, audit, recovery,
and durable receipts. Agent work starts only after an explicit user action and
runs through exact, expiring grants, isolated contexts, semantic browser
actions, and reviewable writes.

Treat release engineering as product scope. Every distributable binary must
have reproducible provenance, matching source and notices, Dunton-owned
identity and endpoints, signing/notarization, tested updating and rollback, and
evidence that a real Chromium security update can be absorbed within the
declared support window.

## User Stories

- **US-01** — As a browser user, I want Dunton to present only Dunton-owned product identity, so that I know which product and organization I am trusting.
  - **Verification:** qa-auto
  - **Acceptance:** a fresh install audit finds no user-visible Helium name, artwork, bundle/profile identity, support link, privacy link, or production destination; production signing identity is accepted separately by US-29
- **US-02** — As a new user, I want Dunton-owned onboarding and consent, so that setup accurately explains the product's privacy and authority boundaries.
  - **Verification:** qa-manual
  - **Acceptance:** every onboarding screen uses Dunton-owned copy and assets, links to Dunton-controlled policy destinations, and requests no account, model, or agent permission merely to browse
- **US-03** — As a person browsing normally, I want Browse to use the complete content area, so that Dunton remains a full-quality browser rather than a permanent agent shell.
  - **Verification:** e2e
  - **Acceptance:** against Helium 0.16.2's inherited 3 CSS px left/right/bottom browser-chrome baseline, a fresh Browse window adds zero agent pixels and shows no persistent agent rail, chat, composer, dashboard, or reserved Workbench pixels before an explicit Assist or Workbench action; the original failed verdict is permanently preserved and Issue 02 must version the contract/validator and bind a separate revalidation result
- **US-04** — As a person browsing normally, I want zero agent footprint, so that opening Dunton or navigating a page has no hidden AI cost or data flow.
  - **Verification:** qa-auto
  - **Acceptance:** opening the browser, opening a page, switching tabs, and navigating start no agent worker, make no model request, acquire no Browser Lease, and require no account
- **US-05** — As a browser user, I want familiar native browser controls in every presentation, so that agent features never displace ordinary browser work.
  - **Verification:** qa-auto
  - **Acceptance:** address bar, tabs, back/forward navigation, downloads, extensions, and settings remain operable in Browse, Assist, and Workbench
- **US-06** — As a browser user, I want Assist to be temporary, so that I can ask for focused help without converting the window into a permanent workspace.
  - **Verification:** e2e
  - **Acceptance:** invoking Assist opens a temporary panel or split, and closing it restores the full Browse content area while preserving the associated Thread and Run
- **US-07** — As a Project member, I want to deliberately open the full Workbench, so that I can use Projects, Threads, Runs, files, Artifacts, Connections, history, and review in one place.
  - **Verification:** e2e
  - **Acceptance:** an explicit Workbench action opens the complete Project surface and leaves native web tabs available beside it
- **US-08** — As a Project member, I want Browse, Assist, and Workbench to share state, so that changing presentation never forks or loses my work.
  - **Verification:** e2e
  - **Acceptance:** the same Project, Thread, Run, Artifact, and receipt identifiers remain visible after moving Browse → Assist → Workbench → Browse
- **US-09** — As an existing Dunton user, I want browser-native parity with Dunton for Chrome workflows, so that moving hosts does not create a second Project model.
  - **Verification:** qa-auto
  - **Acceptance:** the Browser's Project surface consumes the same portable Project and Runtime semantics as the extension, without running the MV3 shell inside Dunton Browser
- **US-10** — As a person with separate identities, I want each named browsing space to show its backing Profile, so that I understand which cookies, sessions, extensions, and policy apply.
  - **Verification:** e2e
  - **Acceptance:** every visible space label identifies its backing Profile, and two spaces backed by the same Profile are never described as isolated identities
- **US-11** — As a browser user, I want a Window to remain in one named browsing space, so that tabs and splits cannot silently mix identity contexts.
  - **Verification:** unit
  - **Acceptance:** attempts to place tabs or splits from different spaces in one Window are rejected, and a Window's `contextId` does not change during its lifetime
- **US-12** — As a browser user, I want links routed to one predictable destination space, so that navigation never duplicates or leaks across contexts.
  - **Verification:** unit
  - **Acceptance:** each accepted navigation resolves one RoutePlan containing exactly one destination `contextId`, with origin-to-space rules evaluated before navigation
- **US-13** — As a Project member, I want browser and Project authority kept separate, so that web state cannot silently become portable Project state.
  - **Verification:** unit
  - **Acceptance:** BrowserHost contract tests reject raw Chromium objects, cookies, Profile storage, credentials, or unrestricted DevTools handles at the shared Project UI boundary
- **US-14** — As a person browsing a page, I want web content treated as untrusted data, so that page text cannot activate or broaden agent capabilities.
  - **Verification:** qa-auto
  - **Acceptance:** prompt-injection scenarios cannot start a Run, expand a Run Grant, select a Profile, acquire a Browser Lease, add context, or approve egress
- **US-15** — As a Project member, I want agent work to start only when I ask for it, so that browsing never silently becomes execution.
  - **Verification:** e2e
  - **Acceptance:** the Agent Gateway starts its worker only after an explicit Assist or Workbench Run action and stops or returns idle according to the recorded lifecycle when work ends
- **US-16** — As a Project member, I want the first agent Runs limited to selected captured tabs and files, so that early assistance is useful without ambient browser access.
  - **Verification:** e2e
  - **Acceptance:** a read-only Run can read only the tabs and files selected in its Run Grant and fails closed when asked for an unselected resource
- **US-17** — As a Project member, I want agent outputs cited and attributable, so that I can inspect what informed the result.
  - **Verification:** e2e
  - **Acceptance:** a completed read-only Run returns a cited Artifact, normalized event history, and a durable receipt naming its selected sources and executor
- **US-18** — As a Project member, I want to cancel and recover agent work, so that a worker failure does not strand or silently repeat a task.
  - **Verification:** e2e
  - **Acceptance:** cancellation produces a terminal recorded outcome, a reconnect resumes only the exact still-live Run, and retrying a terminal Run creates a new Run with provenance to the prior attempt
- **US-19** — As a security-conscious user, I want automated browser work isolated before it touches my human Profile, so that experiments cannot inherit ambient identity.
  - **Verification:** qa-auto
  - **Acceptance:** browser-action Runs begin in an isolated Browser Context; any later human-Profile access requires a separately recorded exact-target Browser Lease
- **US-20** — As a security-conscious user, I want browser actions to use narrow semantic commands, so that an agent never receives unrestricted browser control.
  - **Verification:** unit
  - **Acceptance:** supported actions require an exact live target and valid Browser Lease, and the product contract exposes no raw CDP or unrestricted DevTools capability
- **US-21** — As a Project member, I want consequential changes reviewed before commitment, so that agents cannot silently modify external systems or destroy work.
  - **Verification:** e2e
  - **Acceptance:** every external or destructive write produces a Draft and human-visible Preview, and no effect occurs until the user performs Commit unless a narrowly pre-authorized policy explicitly covers it
- **US-22** — As a security-conscious user, I want a Run's authority fixed and revocable, so that an executor, page, connector, or model cannot widen its own scope.
  - **Verification:** unit
  - **Acceptance:** Run Grant, Binding Use Grant, and Browser Lease checks are conjunctive; expiry, revocation, or absence of any required grant denies the action and records the denial
- **US-23** — As a security-conscious user, I want identity material withheld from models and shared UI, so that agent help does not expose my credentials or browser profile.
  - **Verification:** unit
  - **Acceptance:** contract and redaction tests prevent raw credentials, cookies, password/passkey data, Profile storage, and raw Profile identity from entering executor input or shared Project UI events
- **US-24** — As a Project member, I want local read, local write, execution, credential use, and cloud egress approved separately, so that one permission never implies another.
  - **Verification:** unit
  - **Acceptance:** granting any one authority leaves the other four denied until their own policy and grant checks pass
- **US-25** — As a release verifier, I want exact component provenance, so that every Dunton build can be traced to its Chromium, ungoogled-chromium, Helium core, packaging, patch, submodule, and component inputs.
  - **Verification:** qa-auto
  - **Acceptance:** release evidence records immutable revisions and checksums for every listed input and rejects an unpinned or mismatched source pair
- **US-26** — As a release verifier, I want another clean environment to reproduce the release, so that a one-developer build is not treated as shippable evidence.
  - **Verification:** qa-manual
  - **Acceptance:** a clean runner follows the published instructions and produces the releasable product with recorded output hashes and explained deterministic exceptions
- **US-27** — As a recipient of a Dunton binary, I want complete corresponding source and notices, so that the release meets its open-source obligations.
  - **Verification:** qa-auto
  - **Acceptance:** every test or release binary is paired with release-matched source/tag, build and packaging scripts, component records, SBOM, notices, credits, and GPL source offer
- **US-28** — As a privacy-conscious user, I want inherited service endpoints disabled, so that a clean Dunton install communicates only with documented destinations.
  - **Verification:** qa-auto
  - **Acceptance:** a clean-install network audit observes no Helium production endpoints and only allowlisted Dunton, audited extension install/update and ad-block update delivery, user-selected provider, or documented unavoidable certificate/revocation endpoints; updater and bang catalogue delivery are Dunton-owned
- **US-29** — As an alpha user, I want a Dunton-signed and notarized package, so that macOS can verify the publisher and package integrity.
  - **Verification:** qa-manual
  - **Acceptance:** the alpha package carries Dunton-owned bundle identity and signing credentials, passes macOS signature and notarization verification, and launches from a clean supported macOS host
- **US-30** — As a browser user, I want updates authenticated by Dunton, so that a forged or corrupted update cannot install.
  - **Verification:** qa-auto
  - **Acceptance:** the updater uses Dunton-owned keys and feed, installs a valid signed update, and rejects an invalid-signature package without changing the installed version
- **US-31** — As a browser user, I want interrupted updates and rollback to recover safely, so that maintenance cannot destroy my browsing or Project state.
  - **Verification:** qa-auto
  - **Acceptance:** forced interruption and rollback return the browser to a launchable signed version with no silent loss of Profile, browser, or canonical Project data
- **US-32** — As an existing user, I want Profile and Project migrations to be reversible, so that upgrading or reverting preserves my identities and work.
  - **Verification:** qa-auto
  - **Acceptance:** migration and rollback tests preserve Profile boundaries, named-space bindings, browser data, portable Projects, and receipts without cross-Profile leakage
- **US-33** — As a browser user, I want core browser behavior to remain reliable, so that Dunton features do not degrade the browser I depend on.
  - **Verification:** qa-auto
  - **Acceptance:** navigation, tabs, Profiles, extensions, downloads, media, certificates, accessibility, blocker behavior, and bangs pass the release's pinned browser baseline suite
- **US-34** — As a browser user, I want Dunton's Browse performance kept within a declared budget, so that the workspace foundation does not make ordinary browsing sluggish.
  - **Verification:** qa-auto
  - **Acceptance:** startup, idle resource use, representative page performance, and package size remain within the recorded budgets relative to the pinned Helium baseline
- **US-35** — As a user relying on accessibility features, I want the adaptive workspace to remain understandable and operable, so that presentation changes do not exclude me.
  - **Verification:** qa-auto
  - **Acceptance:** Browse, Assist, and Workbench preserve keyboard operation, labelled states, accessible contrast, non-colour status cues, and reduced-motion behavior without blocking native browser controls
- **US-36** — As a security-update owner, I want a real Chromium/Helium security update rehearsal, so that public beta is gated by demonstrated maintenance capacity.
  - **Verification:** qa-manual
  - **Acceptance:** one applicable Chromium security update is imported, built, tested, signed, and made available within 48 hours from Chromium release, including Helium lag (24-hour emergency target), with provenance reuse, exceptions, and escalation owner recorded
- **US-37** — As an existing Chrome-hosted Dunton user, I want to resume a real Project in Dunton Browser gradually, so that adoption does not reset my work or identity boundaries.
  - **Verification:** qa-manual
  - **Acceptance:** a representative pilot using predeclared criteria resumes existing Project content, captured resources, history, and receipts with essential extensions, without developer help, data loss, cross-Profile leakage, credential portability, or uncontrolled concurrent writers; Chrome may remain installed and extension reinstall or sign-in requirements are disclosed

## Implementation Decisions

- Build four deep product modules: the Dunton browser product shell, the
  adaptive Browse/Assist/Workbench presentation coordinator, the typed
  BrowserHost integration, and the versioned Agent Gateway. Build two release
  modules: provenance/compliance production and signed update/migration
  operations. Each module has a narrow contract and can be verified without
  exposing Chromium internals to shared UI. **Evidence basis:** feature
  `README.md` §§ Repository and ownership map, H4–H6; `architecture.md` §§ 2–5.
- Consume the immutable source/build/rebase output of
  `helium-upstream-baseline`; do not choose, mutate, or prove the upstream pin
  inside this feature. **Evidence basis:** feature `README.md` § Upstream
  prerequisite; `decisions.md` § Split upstream proof from Browser product
  integration.
- Use Helium core and its matching platform packaging as the browser upstream,
  retain an auditable unmodified import reference, and append a small Dunton
  patch tail instead of rewriting inherited patches. **Evidence basis:**
  feature `README.md` §§ Repository and ownership map, Layering contract;
  `decisions.md` § Keep product logic out of Chromium internals.
- Keep Dunton product behavior outside Chromium internals wherever practical.
  Shared UI receives typed semantic browser state and commands only; raw
  Chromium objects and unrestricted CDP do not cross the BrowserHost seam.
  **Evidence basis:** `architecture.md` § 2; `decisions.md` § Keep product logic
  out of Chromium internals.
- Present Browse, Assist, and Workbench as three views over the same Project,
  Thread, Run, Artifact, and receipt model. Browse is complete and has zero
  agent footprint; Assist is temporary; Workbench appears only by deliberate
  action. **Evidence basis:** feature `README.md` § Product presentation
  contract; `architecture.md` § 4.
- Preserve divided authority: Browser Core owns identity, navigation targets,
  RoutePlan, Window containment, and browser effects; the Runtime owns
  canonical Projects, policy, grants, egress, audit, recovery, and durable
  receipts. Shared UI is not an authority. **Evidence basis:** feature
  `README.md` §§ Repository and ownership map, Layering contract;
  `apps/dunton/docs/DUNTON.md` § The stable contract.
- Implement ADR-0012 as Browser Core behavior: named spaces are local
  projections of persistent Profile-backed Browser Contexts, Windows are bound
  to one space for life, and RoutePlan resolves exactly one destination
  `contextId`. Profiles isolate; spaces organize. **Evidence basis:**
  `architecture.md` § 3; `decisions.md` § Own the browser-base decisions.
- Integrate executors only through the versioned Agent Gateway. Start workers
  lazily after an explicit Assist/Workbench action; begin with read-only Runs
  over selected captured resources; normalize, redact, validate, and record
  events before shared UI consumes them. **Evidence basis:** feature
  `README.md` § H5; `apps/dunton/docs/DUNTON.md` §§ The stable contract,
  Resident agent model.
- Require conjunctive, exact, expiring, and revocable Run Grant, Binding Use
  Grant, and Browser Lease checks. Web content, connectors, models, and
  executors cannot grant or broaden authority. **Evidence basis:** feature
  `README.md` § Layering contract; `apps/dunton/docs/DUNTON.md` § The permission
  hierarchy.
- Add browser actions only after read-only Runs pass capability and
  prompt-injection gates. Run automated browser work in isolated contexts;
  require exact-target leases for any approved human-Profile target; use
  semantic commands rather than raw CDP. **Evidence basis:** feature
  `README.md` § H5.
- Enforce `Draft -> Preview -> Commit` for external and destructive writes,
  with only narrow explicit pre-authorization allowed. **Evidence basis:**
  feature `README.md` §§ H5, Acceptance criteria;
  `apps/dunton/docs/DUNTON.md` § Security principles.
- Own all visible branding, onboarding, consent, privacy links, bundle/profile
  identity, signing, update infrastructure, and support destinations. Disable
  inherited Helium endpoints by default and add no independent service without
  a validated product need. **Evidence basis:** feature `README.md` §§
  Repository and ownership map, In scope.
- Make release evidence a shipping artifact: exact inputs, commands,
  environment, hashes, endpoints, results, exceptions, and owner are recorded;
  a second clean environment must reproduce the exit gate. **Evidence basis:**
  feature `README.md` § Verification and handoff; `decisions.md` § Release
  engineering is a shipping gate.
- Ship manual signed/notarized macOS alpha packaging before automatic update.
  Public beta additionally requires Dunton-owned updater trust, rollback,
  migration, browser baseline, source/binary correspondence, and one real
  security-update rehearsal. **Evidence basis:** feature `README.md` §§ In
  scope, H6, Acceptance criteria.
- Apply the adopted daily-check, immediate-security-integration, weekly plus
  emergency capacity policy. Target 48 hours from applicable Chromium release
  to signed Dunton availability, including Helium lag, and 24 hours for an
  emergency. Cap routine refresh work at eight hands-on engineer hours,
  excluding unattended build wait; two consecutive overruns pause native
  expansion, not security updates. Maintainer backup, budget, burden, and
  delivery performance remain unproven. **Evidence basis:**
  `decisions.md` §§ [Q1](decisions.md#q1-upstream-maintenance),
  [Q4](decisions.md#q4-security-update-capacity).
- Use no Helium production endpoints. Preserve extension install/update and
  ad-block updates through audited delivery, and own update and bang delivery.
  Keep U1 unchanged and replay-ready, with an independent repeat optional; U3
  proves maintenance while Issue 13 proves the signed security path and may
  reuse provenance evidence. **Evidence basis:** `decisions.md` §§
  [Q2](decisions.md#q2-service-ownership),
  [Q3](decisions.md#q3-unchanged-build-scope).
- Adopt gradual Chrome-to-Dunton Project continuity under US-37, without
  portable credentials or uncontrolled concurrent writers, and require a
  representative pilot with predeclared criteria. Keep Browser Core identity
  and effects, Project Service semantics, and Runtime storage/policy/Run records
  separate; specify contracts and conformance now, with a stable wire major only
  for a second consumer. **Evidence basis:** `decisions.md` §§
  [Q5](decisions.md#q5-migration-adoption),
  [Q6](decisions.md#q6-browserhost-boundary).
- Preserve Q7's closed keyboard-dispatch finding. For Q8, allow only the exact
  inherited Helium 0.16.2 3 CSS px left/right/bottom frame and zero additional
  agent pixels; retain the original failed verdict while Issue 02 updates the
  contract and validator, with no new Helium reference capture required.
  **Evidence basis:** `decisions.md` §§
  [Q7](decisions.md#q7-keyboard-dispatch),
  [Q8](decisions.md#q8-inherited-browser-frame).

## Testing Decisions

- Tests assert observable contracts and authority boundaries, not Chromium
  implementation details. A refactor behind BrowserHost, Runtime, or Agent
  Gateway should not break a test unless user-visible behavior or the typed
  contract changes.
- The adaptive presentation coordinator receives browser-level tests for
  Browse's zero-agent footprint, temporary Assist behavior, deliberate
  Workbench expansion, native-control continuity, and shared state across all
  three presentations.
- BrowserHost receives contract and conformance tests for one-context
  RoutePlans, immutable Window containment, Profile/space semantics, exact
  targets, semantic actions, raw-object rejection, and fail-closed behavior.
- Agent Gateway and Runtime integration receive unit and integration tests for
  lazy startup, selected read-only context, event normalization/redaction,
  citation and receipt production, cancellation/recovery, grant conjunction,
  expiry/revocation, isolated contexts, prompt injection, and
  `Draft -> Preview -> Commit`.
- Release operations receive clean-runner and artifact checks for provenance,
  reproducibility, matching source, notices, SBOM, brand and endpoint
  isolation, signing/notarization, valid and invalid updates, interruption,
  rollback, Profile/Project migration, and source/binary correspondence.
- The browser baseline covers navigation, tabs, Profiles, extensions,
  downloads, media, certificates, accessibility, blocker behavior, bangs,
  startup, idle use, page performance, and package size against the pinned
  Helium baseline.
- Manual evidence is reserved for onboarding clarity, clean-environment
  reproduction, macOS signing/notarization, and the real security-update
  rehearsal. Stable interaction flows are e2e; policy and contract invariants
  are unit/integration; endpoint, baseline, migration, and performance checks
  are automated QA.
- Prior art is the existing Dunton protocol, Project store, Runtime, Workshop,
  and installer suites, plus the upstream-baseline reproducibility evidence.
  Browser-native tests extend those authority and evidence patterns instead of
  creating a separate Project model or test vocabulary.
- A milestone passes only when commands, environment, result hashes, endpoint
  observations, exceptions, and owner are recorded. Skipped or environment-
  blocked checks remain explicit failures or exceptions, never silent passes.

## Out of Scope

- Selecting, pinning, reproducing, or rehearsing the base Helium source pair;
  `helium-upstream-baseline` owns U0–U3.
- Reimplementing Helium feature-by-feature on ungoogled-chromium or renaming
  every internal `helium_*` symbol that has no user, packaging, privacy,
  security, or maintenance impact.
- Forking Helium Services by default, using Helium production infrastructure,
  or shipping Helium non-free assets.
- Making OpenCode, an extension, shared UI, or a web renderer the browser,
  Project, permission, or durable receipt authority.
- Ambient page inspection, hidden browser-wide chat, raw credential access,
  unrestricted DevTools/CDP product access, or a capability that web content
  can activate.
- Linux and Windows releases until macOS rebase, updater, and support
  operations are sustainable.
- Encrypted sync/backup, collaboration, managed inference, team policy,
  enterprise operations, or any other optional Dunton service until a
  validated product need exists.
- Public beta or product integration before the Project, consent, Thread,
  Sweep, BrowserHost, Runtime, Run, and upstream-baseline prerequisites pass.

## Further Notes

- This PRD reshapes the approved feature charter; the feature `README.md`,
  accepted ADRs, and append-only `decisions.md` remain the architecture and
  rationale sources of truth.
- H4–H6 are the implementation and release foundation. H7 describes later,
  validated expansion and does not weaken the macOS-first or no-service-by-
  default gates.
- U0 `GO` permits implementation to begin, but U1–U3 must pass before this
  feature is complete, before public beta, and before downstream product
  acceptance.
- The missing app-level `docs/product-spec.md` is not treated as a blocker;
  the app constitution, accepted ADRs, status ledger, and feature corpus supply
  the applicable product contract.
- User-story IDs in this file are canonical and must never be reused. If a
  story is removed after implementation starts, retain a dated tombstone
  rather than deleting or renumbering it.
