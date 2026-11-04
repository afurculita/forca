# Dunton Browser — Design Context

Self-contained context for designers and design agents working on the Dunton
Browser sitemap. Read it with the [state contract](state-contract.md) and the
individual page brief. The product constitution, accepted ADRs, and
[product/09](../../product/09-browser-contexts-and-routing.md) win if this file
differs from them.

## What is being designed

Dunton Browser is a first-party Chromium host that makes the correct **Project
context** the ordinary way to browse without confusing that context with an
**identity**. It owns its tab strip, omnibox, sidebar, link routing, pop-up
behavior, Profiles, downloads, Browser Contexts, splits, and permission
prompts, and it embeds the same Project UI as a privileged component calling
the same local Runtime.

The promise is narrower than it sounds:

```text
normal browsing stays normal → the active named space and its backing Profile
are always legible → every executable navigation resolves a visible route → a
resolver-selected identity destination is never silent
```

The Browser also natively carries every shared Project workflow the extension
has shipped. Project Home, explicit capture, re-entry, Working Set restore,
the Project Knowledge, the central Project workbench, Project
health/activity, portable export/destination recovery, later scoped Knowledge Domains, and the later scoped Run workspace are not optional browser
add-ons. They use the same Runtime/Run meaning while native browser surfaces
replace the Chrome Side Panel and injected HUD.

## Product boundary — the inverse of the extension's

The extension sitemap forbids drawing browser chrome. **This sitemap owns it.**
Tab strip, omnibox, command bar, sidebar, Profile manager, permission prompts,
downloads, and history are all in scope here and must be designed as
first-class browser surfaces, not as panels imitating them.

What remains out of scope:

- Anti-detection of any kind: fingerprint spoofing or rotation, identity
  masking, CAPTCHA/anti-bot/anti-fraud bypass, account-ban avoidance, mass
  multi-account operation, or proxy rotation.
- Automatic copying of sessions, cookies, passwords, or credentials between
  Profiles.
- Hidden telemetry, remote control, or cloud synchronization of browsing data.
- Ambient agent access to a human Profile, a raw DevTools endpoint, or a
  general API that enumerates browser storage.
- One Profile per Project. A Profile serves many Projects; Dunton must not
  mint Profiles to imitate a workspace feature.

## Maturity — read this before designing

Dunton Browser sits behind proof gates A–D in the
[implementation sequence](../../roadmap/00-implementation-sequence.md). No page
in this folder authorizes implementation. Their near-term job is to enumerate
the states the drafted `BrowserHost` contract must prove against a real host.
ADR-0012's Browser Context revision is represented in the type seam; the
remaining gate is behavioral proof for routing, isolation, and browser
lifecycle.

| Area | Current design boundary |
| --- | --- |
| Browser shell | Phase 5: ordinary browser quality proven behind a typed `BrowserHost` before any Chromium distribution investment. |
| Context activation | Delivery seq 1: explicit first-space creation, visible space/Profile chrome, Browser Context lifecycle, and local origin-to-space rules. |
| Safe routing | Delivery seq 2: pre-navigation RoutePlan, external-link handoff, Window Glance, conflict prompt, rationale, local activity and undo. |
| Identity management | Delivery seq 3: Profile groups, migration assistant, binding manager, optional default-browser onboarding. |
| Provider Projects and Threads | Phase 4 establishes explicit provider bindings; Phase 5 makes their conversation Resources tab-capable in the native browser. No consumer two-way sync is assumed. |
| Portability and destinations | Phase 4 establishes lossless DPPS export plus explicit destination projection/import plans, receipts, drift, and recovery. Notion and future services are adapters, not Project stores or implied sync peers. |
| Project Knowledge | Platform Phase 2 defines explicit source/note/finding intake, local derived indexes, and a review inbox; Browser Phase 5 renders the same shared library without ambient page/context access. |
| Knowledge-aware command box | Browser Phase 5 renders a Project-bound route for local Find, typed Change preparation, and explicit Ask → Thread/Run handoff. It is later-stage shared-platform work: typing never invokes a model or reads ambient browser/Team/Organization context. |
| Scoped Knowledge Domains | Phase 7 collaboration only: Organization/Team sources need explicit entitlement-checked Knowledge Links, labelled versions, reviewable Project-release publication, and withdrawal recovery. They are never a Profile/account inference or ambient model context. |
| Shared Project UI parity | Browser phase 5: the central workbench and its supporting conformance contracts are required for every corresponding shared feature that has already passed its platform gate. A scoped composer is never ambient chat and does not start a Run directly. |
| Scoped automation | Delivery seq 4 / Phase 6: disposable Run contexts, leases, capability-scoped local integration, audit and revocation. |
| Native Site Lenses | Phase 3A contract, richer rendering here; browser core still owns navigation, Profiles, permissions, and Browser Contexts. |

## Object language

- **Profile** — a browser identity: cookies, sessions, passkeys, extensions,
  certificates, policy. Long-lived, rare, and never a Project.
- **Project** — the portable, canonical work record. Never owns browser
  credentials or storage.
- **Browser Context** — the concrete container a navigation runs in.
  Profile-backed for a person; disposable or restricted for a Run.
- **Browsing space** — the user-visible, named persistent Browser Context. A
  Project space has a Project association; a General space does not. It
  organizes Windows and routing but inherits, never partitions, all backing
  Profile state.
- **View** — the tab, split, window, or Glance you are looking at. Device-local.
- **Thread** — a durable `conversation` Resource. When open, it occupies an
  ordinary browser tab/View; provider Project and Profile remain separate
  identities.
- **Project Knowledge** — a Project-scoped search and review surface over sources, Memory,
  Decisions, outputs, and proposals. It is derived from Project records, not a
  global AI memory or a second data store.
- **Knowledge-aware command box** — an explicit Browser command mode that
  names Project and scope, distinguishes local retrieval, typed change drafts,
  and a scoped conversational Thread/Run handoff. It is not a permanent chat
  rail or a generic knowledge-write capability.
- **Knowledge Domain** — later Organization/Team-owned shared knowledge,
  available through an explicit entitlement-checked Knowledge Link. It is not
  a Profile, a Project copy, or a Run grant.
- **Destination Binding** — explicit external export, mirror, or import target
  with a scope, adapter/mapping, fidelity plan, receipt, and recovery. It is
  not a Profile/account, provider Project Binding, or canonical store.
- **Origin-to-space rule** — device-local policy associating a Project/origin
  with a named local Browser Context. It contains opaque local references only
  and never owns Profile storage.
- **RoutePlan** — the resolved destination Context + placement + rationale for
  one executable navigation. Project and Profile are derived from that Context.
- **Glance** — a temporary browser-host-local View for a provisional link.
  Inline or Window. Not a Scratch Project, Resource, or durable write.
- **Run** — bounded work with a grant, receipts, and reviewable output.

Never call a Profile a workspace, a space an identity or storage partition, a
Glance a tab, a Browser Context a Project, a Thread merely a tab, or a saved
route a rule the user did not see before it was saved.

## Authority and write posture

Browser core and the Runtime validate **independently** (ADR-0010). The UI must
make that legible rather than collapsing both into one "allowed":

- browser core owns navigation, identity, permissions, downloads, credentials,
  and extension lifecycle;
- the Runtime owns Project policy and every durable Project write;
- neither delegates its check to the other, and a page that shows only one
  verdict is incomplete;
- an agent reaches browser functionality only through a capability broker that
  turns intent into a reviewed command.

## State and resilience rules

Every page follows [state-contract.md](state-contract.md). Surface state where
the work is happening. The minimum recovery promise is factual and calm:

```text
what changed or failed → what remains safe → one or two safe next actions
```

Distinguish, always: Runtime unavailable, missing Project, denied browser
permission, rejected Runtime policy, route conflict, and expired lease. They
have different recoveries and must never share one message.

## Interaction and accessibility floor

- Identity before consequence: the active named space and backing Profile are
  visible before any sign-in, permission prompt, credential use, or Run lease.
- Every space label includes its backing Profile in text; name and icon, never
  colour alone, carry identity.
- A deliberate named-space selection is silent. A resolver-selected route has
  a rationale, and a resolver-selected cross-Profile route has an activity
  entry and undo for the current navigation.
- Ordinary browsing needs zero pickers. A picker appears when identity is at
  stake, not when work context changes.
- Keyboard-first: switching, routing decisions, Glance promotion, and lease
  revocation are all operable and announced without a pointer.
- Respect Jakob's Law hard here — this is a browser. Familiar tab, omnibox,
  download, and settings behavior is the baseline; Dunton's additions sit
  beside those conventions rather than replacing them.

## How to use a page brief

Each `NN-*.md` page names its section, status, phase, purpose, state brief,
required states, boundaries, and contract links. A design exploration may vary
layout or interaction mechanics but must preserve the stated authority,
identity, storage-tier, and recovery behavior.
