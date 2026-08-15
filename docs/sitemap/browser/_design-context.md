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
normal browsing stays normal → the active Project and Profile are always
legible → every navigation resolves a visible route → an identity change is
never silent
```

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
the states the revised `BrowserHost` contract must express — a revision three
documents currently block on (ADR-0012, the Glance charter, and the
[STATUS ledger](../../STATUS.md)).

| Area | Current design boundary |
| --- | --- |
| Browser shell | Phase 5: ordinary browser quality proven behind a typed `BrowserHost` before any Chromium distribution investment. |
| Context activation | Delivery seq 1: default Profile inheritance, visible Project/Profile chrome, Browser Context lifecycle, Profile Binding data model. |
| Safe routing | Delivery seq 2: pre-navigation RoutePlan, external-link handoff, Window Glance, conflict prompt, rationale, local activity and undo. |
| Identity management | Delivery seq 3: Profile groups, migration assistant, binding manager, optional default-browser onboarding. |
| Scoped automation | Delivery seq 4 / Phase 6: disposable Run contexts, leases, capability-scoped local integration, audit and revocation. |
| Native Site Lenses | Phase 3A contract, richer rendering here; browser core still owns navigation, Profiles, permissions, and Browser Contexts. |

## Object language

- **Profile** — a browser identity: cookies, sessions, passkeys, extensions,
  certificates, policy. Long-lived, rare, and never a Project.
- **Project** — the portable, canonical work record. Never owns browser
  credentials or storage.
- **Browser Context** — the concrete container a navigation runs in.
  Profile-backed for a person; disposable or restricted for a Run.
- **View** — the tab, split, window, or Glance you are looking at. Device-local.
- **Profile Binding** — device-local policy associating a Project (or an origin
  rule inside one) with a local Profile. Opaque references only.
- **RoutePlan** — the resolved Project + Binding + Context + placement +
  rationale for one navigation.
- **Glance** — a temporary browser-host-local View for a provisional link.
  Inline or Window. Not a Scratch Project, Resource, or durable write.
- **Run** — bounded work with a grant, receipts, and reviewable output.

Never call a Profile a workspace, a Glance a tab, a Browser Context a Project,
or a saved route a rule the user did not see before it was saved.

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

- Identity before consequence: the active Project and Profile are visible
  before any sign-in, permission prompt, credential use, or Run lease.
- Name and icon, never color alone, for Project and Profile identity.
- Every non-default route shows its rationale; every automatic cross-Profile
  route has an activity entry and an undo for the current navigation.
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
