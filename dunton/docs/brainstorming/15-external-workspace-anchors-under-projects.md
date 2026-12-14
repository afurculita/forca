---
surface: platform
status: exploratory
provenance: Claude Code brainstorming session
created: 2026-08-20
---

# External workspace anchors under Projects

> **Created with Claude Code on 20 August 2026.**
>
> This is a preserved investigation note, not an accepted Dunton decision,
> product contract, or implementation plan. It records a founder-directed
> exploration: the same work is spread across "workspaces" in Notion,
> "projects" in ChatGPT, "projects" in Claude, and equivalent containers in
> many other applications — how should Dunton connect those containers under
> one Dunton Project?

## The question

A person's ongoing effort rarely lives in one application. Today the same
project exists simultaneously as a Notion workspace or page tree, a ChatGPT
Project, a Claude Project, a Slack channel, a Linear project, and a folder of
local files. The constitution names exactly this as Dunton's strategic
opportunity: moving among these separate containers costs orientation —
people lose track of where work lives, which context belongs to it, and how
to resume it ([DUNTON.md](../DUNTON.md) § Strategic opportunity).

The founder direction for this investigation, in one sentence: a Dunton
Project should know, show, open, mirror, and stay paired with every external
home of the work — with all four capabilities wanted, layered:

1. **Orientation & jump** — the Project is the index of all external homes
   and gets you to any of them instantly.
2. **Unified working surface** — bound external containers open as tabs
   inside the Project's Working Set, restored together on switch.
3. **Context mirroring** — selected content from those containers becomes
   durable, provider-neutral Project Knowledge.
4. **Lifecycle pairing** — the set of counterpart containers stays aligned
   with the Project over time (create, rename, archive, repair).

## Prior art already in the corpus

Most of the raw mechanism is already specified; none of it is built
([STATUS.md](../STATUS.md)). The investigation therefore treats unification
and lifecycle as the gap, not the primitives.

| Corpus location | What it already gives us |
| --- | --- |
| [DPPS spec 09 — bindings and provider projections](../specs/dpps-v0.1/09-bindings-and-provider-projections.md) | Binding types `provider_project`, `service_object`, `agent_session`, `mcp_server`, `sync_remote`; roles `projection` / `executor` / `reference` / `sync_peer`. |
| [Sitemap 19 — provider Project binding](../sitemap/browser/19-provider-project-binding.md) | Full UX contract for connecting a ChatGPT-style provider Project: bind-existing or create-from-source, preview, receipt, unlink, manual fallback. |
| [ADR-0017 — provider conversation resources and tab views](../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md) | Explicit `provider_project` Binding; one source identity → one canonical Dunton target; provider Threads as native tab instances. |
| [ADR-0020 — portable interchange and destination projections](../decisions/ADR-0020-portable-interchange-and-destination-projections.md) | The outbound half: Destination Bindings with adapter, mapping profile, direction, receipts, drift. Notion as `notion.knowledge-v1` mirror. |
| [ADR-0003 — Dunton owns the canonical Project](../decisions/ADR-0003-dunton-owns-canonical-project.md) | External containers can only ever be bindings, projections, or execution contexts — never the owner of a Dunton Project. |
| [Brainstorm 07 — provider and agent integrations](07-provider-and-agent-integrations.md) | The anti-pattern ruling: hub-and-spoke only; never ChatGPT ↔ Dunton ↔ Claude relay synchronization. |
| Sweep wedge (`../features/sweep-wedge/`) | A shipping-track Notion adapter and the `guided-hub-creation` pattern for providers without provisioning APIs. |

What no existing document designs:

- a **cross-provider anchor model** — the same "this external container
  belongs to this Project" statement working identically for a Notion page
  tree, a ChatGPT Project, and a Slack channel;
- **recognition** — Dunton noticing, from an explicit binding, that a tab the
  person is viewing belongs to a bound container;
- **lifecycle pairing** — keeping the counterpart set aligned as things are
  created, renamed, archived, or deleted on either side;
- **one unified surface** — today sitemap 19 (provider Projects), ADR-0020
  (destinations), and Resource capture each render separately; nothing shows
  "all the homes of this work" as one cluster.

## Proposal sketch: work anchors on Bindings

No new core object and no fifth primitive. The existing Binding record gains
a typed **work anchor**, and four separately-consented capability layers sit
on top. This follows the corpus pattern for concept introduction (browsing
spaces, Code Environments): a typed record that composes Profile / Project /
View / Run, named at the presentation layer only.

### Anchor shape

A work anchor on a `provider_project` or `service_object` Binding carries:

- **provider** — the adapter identity (`notion`, `chatgpt`, `claude`,
  `slack`, `linear`, …);
- **anchor kind** — provider-native, chosen by the adapter: Notion →
  workspace / teamspace / page subtree / database; ChatGPT and Claude →
  project; Slack → channel; Linear → project or team;
- **stable locator** — a provider-native identifier, never a raw URL. URLs
  are derived data used for jumping and recognition;
- **display metadata** — name, icon, container path, last-verified time;
- **recognition patterns** — the URL shapes that resolve to this anchor,
  derived from the locator by the adapter.

Granularity policy: provider-native anchors are preferred; a top-level
workspace anchor is permitted but marked **coarse**, because recognition and
mirroring at workspace scope sweep in unrelated content.

Cardinality: a Project may hold many anchors across many providers. One
external anchor binds to at most one Dunton Project, preserving ADR-0017's
"one source identity → one canonical target" law. Rebinding requires an
explicit unlink first.

The Connection / Binding / Run Grant separation is untouched: a connected
Notion account is not authorization to import, and an anchor is metadata —
credentials stay in the Profile-local Connection.

### Four capability layers

Each layer is separately consented at bind time or later; a binding with only
layer 1 is useful on day one and requires zero egress.

| Layer | Role | Mechanism | Egress |
| --- | --- | --- | --- |
| 1. Orientation & jump | `reference` | Anchor listed in the Project Thread and Re-entry Brief; command box and optional bang ([RFC-0006](../rfcs/RFC-0006-dunton-bangs.md)) jump to the derived URL. | None. |
| 2. Unified surface | `reference` | Anchor opens as a native tab instance in the Project's View — ADR-0017's conversation-tab pattern generalized to "application surface" Resources. Space selection follows existing origin-to-space rules unchanged. | None. |
| 3. Context mirroring | `projection` | Inbound: explicit, previewed imports of selected objects as Resources/Knowledge. Outbound: Destination Binding per ADR-0020. Tier-1/Tier-2 ceremony per [ADR-0024](../decisions/ADR-0024-central-project-threads.md) on every adapter fetch. | Reviewed. |
| 4. Lifecycle pairing | pairing record | Verify/repair state machine below; provisioning only through official APIs. Not `sync_peer` — full synchronization semantics remain DPPS-peer-only. | Reviewed. |

### Recognition contract

Recognition answers one question deterministically: *does this tab's URL
match a recognition pattern of an anchor bound to some Project?*

- Source of truth is the binding's stored locator and derived patterns —
  never bookmarks, history, or the Profile Library
  ([ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md)
  prohibits enumerating Profile-local data), and never page-content sniffing.
- Matching is a deterministic rule check on navigation, in the spirit of
  "rules before guesses". No probabilistic classification is involved, which
  distinguishes this from the Project-inference that
  [sitemap 22](../sitemap/browser/22-external-link-handoff.md) rightly
  refuses.
- Recognition produces **awareness**, not action: a quiet membership
  association ("this tab belongs to Project P"). Filing and capture proposals
  derived from recognized visits surface at re-entry per the F-02 position
  ([soul/02-strategic-forks.md](../soul/02-strategic-forks.md)) — never as a
  mid-browsing prompt.
- Whether recognition may also *route* is deliberately left open — see the
  tension section below.

## Surfaces

- **Connect flow.** Generalize sitemap 19 from "provider Project" to
  "provider anchor": one flow, N adapters. The adapter contributes the picker
  (Notion page tree, Claude project list); the frame contributes preview,
  receipt, consent-per-layer, and unlink. Where a provider exposes no listing
  API, the manual URL/paste fallback from sitemap 19 applies.
- **Project Thread cluster.** One "Connected workspaces" cluster in the
  Thread's Context area (per ADR-0024's cluster rule, not a new panel): per
  anchor — provider icon, name, pairing state, staleness, jump affordance,
  and the consented layers. This is the unified "homes of the work" view.
- **Re-entry Brief.** Bound anchors appear as named facts with verification
  times, per the attention vocabulary in
  [product 04](../product/04-reentry-brief-and-attention-inbox.md) — e.g.
  "Claude project *Dunton RFCs* — last verified 2d ago, 3 new conversations
  (unimported)".
- **Jump paths.** Command box ("open the notion for this project"), Thread
  cluster, Re-entry Brief links, and optionally a per-project bang alias.

## Lifecycle pairing

Pairing keeps the counterpart set aligned without pretending to be sync.

```text
proposed → paired → drifted   (renamed / moved on either side)
                  → orphaned  (deleted or access lost on provider side)
drifted  → paired   (repair: re-verify, accept rename, update locator)
orphaned → unlinked (person confirms) | paired (access restored)
```

- **Verification** is on-visit (a recognized visit refreshes display
  metadata) plus periodic checks under a Run Grant. No webhooks in v1.
- **Dunton-side lifecycle**: archiving a Project marks its anchors dormant —
  it never deletes or archives the provider container. Renames propagate only
  as a *proposal* to the provider side, and only via official APIs.
- **Provider-side lifecycle**: remote deletion or rename is detected drift,
  never silently mirrored — consistent with ADR-0020's "remote deletion never
  silently deletes Project work".
- **Provisioning** ("create the counterpart for me") exists only where an
  official API allows it: Notion ✓, Linear ✓, Slack (channel creation) ✓,
  ChatGPT ✗, Claude consumer ✗. Where absent, the flow degrades to guided
  manual creation + bind — the sweep-wedge `guided-hub-creation` pattern.
  This keeps the constitution's hard line: Dunton must not depend on
  undocumented two-way synchronization with a consumer provider Project.
- **Hub-and-spoke only**: Dunton never relays content between two providers
  (brainstorm 07). Each anchor pairs with the canonical Project; providers
  never pair with each other through Dunton.

## The routing tension (deliberately open)

Recognition-as-awareness coexists cleanly with the accepted corpus.
Recognition-as-routing does not, yet:

- [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
  makes origin-to-space rules the only routing source and sitemap 19
  explicitly notes a provider Project Binding is unrelated to routing.
- Sitemap 22 refuses Project inference on external link intake and lands
  unmatched links in a General-space Window Glance.

**Option A — awareness only.** Recognition informs (membership chip,
re-entry proposals) but never moves a tab. No ADR amendment. The person
routes; Dunton remembers. Cost: the "opened the right link in the wrong
place" moment stays unsolved.

**Option B — anchors as a deterministic routing source.** A bound anchor's
recognition pattern becomes a RoutePlan input alongside origin-to-space
rules: opening a bound container can land in the Project's associated space
or offer a one-tap move. Requires amending ADR-0012 (a second deterministic
rule source), revising sitemap 20/22, and defining precedence
(origin-to-space rule vs anchor match) plus identity implications — an
anchor match must never override the space's Profile identity, only choose
among spaces the URL's origin rule already permits.

**Leaning, not decision:** start with A; treat B as a candidate ADR-0012
amendment once anchors exist in practice and the precedence and
identity-safety questions can be answered with real usage. The failure mode
to avoid is designing B's precedence rules speculatively.

## Constraints honored

- No fifth core object; anchors are typed Binding data, presented as a Thread
  cluster (constitution § Core object model).
- One source identity → one canonical target (ADR-0017).
- Connection ≠ Binding ≠ Run Grant; consent per capability layer.
- No enumeration of Profile-local data for recognition (ADR-0025).
- Imports and outbound mirrors stay explicit, previewed, receipted
  (ADR-0020, ADR-0024 ceremony).
- Hub-and-spoke only; no cross-provider relay (brainstorm 07).
- No dependence on undocumented provider sync (constitution § Provider
  position); provisioning only via official APIs.
- Portable state carries locators and display metadata, never credentials or
  raw URLs with embedded tokens (DPPS 09).

## Open questions

1. **Routing** — the Option A/B tension above; when does B's amendment become
   worth its precedence complexity?
2. **Wedge feasibility** — how much of recognition and the Thread cluster can
   Dunton for Chrome deliver with extension APIs alone, and what is
   Browser-only? (Tab URL observation is available to extensions; the
   question is chrome-surface quality, not data access.)
3. **Verification cadence** — how often may periodic anchor verification run,
   under what Run Grant shape, and what does it cost per provider?
4. **Multi-account** — the same provider connected in two Profiles: an anchor
   is reachable via either. Does the anchor record a preferred Connection,
   and what happens when recognition fires in a space whose Profile lacks
   one?
5. **Anchor kinds v1** — which adapters ship first? Candidate order: Claude
   project, Notion page subtree (reusing sweep-wedge work), ChatGPT project
   (manual bind only).

## Suggested next steps

1. A dated research note validating provider capabilities (listing APIs,
   stable locators, URL shapes for Notion / ChatGPT / Claude / Slack /
   Linear) — the capability matrix above is asserted, not verified.
2. If the direction holds, an RFC proposing the anchor extension to the
   Binding schema (DPPS 09), the recognition contract, and the pairing state
   machine — with the routing question carried as an explicit open item or a
   companion ADR-0012 amendment proposal.
3. Sitemap work: generalize page 19, add the Thread "Connected workspaces"
   cluster to the relevant Thread page.
