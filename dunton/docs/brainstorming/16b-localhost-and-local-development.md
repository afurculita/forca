---
surface: platform
status: exploratory
provenance: Claude Code brainstorming session
created: 2026-08-20
---

# Localhost and local development

> **Disposition:** earlier input to the same direction, dispositioned by
> [RFC-0011](../rfcs/RFC-0011-local-development-sessions-and-developer-tools.md) and accepted as
> [ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md).
> Renumbered to `16b` on 2026-08-20 to resolve a numbering collision.

> **Created with Claude Code on 20 August 2026.**
>
> This is a preserved investigation note, not an accepted Dunton decision,
> product contract, or implementation plan. It records a founder-directed
> exploration: development on localhost domains and local subdomains should be
> handled in a special way in Dunton, with development tools that make local
> work very simple — for developers and for their coding agents.

## The question

A developer's own application is the site they visit most and understand
least well through a generic browser. `http://localhost:3000` is treated
today exactly like any public origin: no memory of which project it belongs
to, no awareness that the server restarts and moves ports, no tooling beyond
raw DevTools, and nothing at all for the coding agent that generated the code
and now cannot see what it does when it runs.

Dunton is project-native. The dev server *is* a projection of a Project — the
most literal one that exists: the working tree, running. The question is how
Dunton should recognize local-development origins, route them, present them,
and instrument them, so that local development becomes materially simpler for
the developer and for agents — without violating the routing and isolation
contracts already in place.

Today the corpus has **zero** treatment of localhost as a navigable
destination. Every existing "localhost" mention concerns Dunton's own
companion IPC transport (a different concern this note does not touch). No
routing tier, glossary term, or ADR addresses local-dev origins.

## Prior art already in the corpus

| Corpus location | What it gives us |
| --- | --- |
| [20-routeplan-resolution.md](../sitemap/browser/20-routeplan-resolution.md) | The seven-tier resolution ladder; deterministic tiers (1–4) before fallbacks (5) before the advisory semantic classifier (6). Local-origin recognition must slot into the deterministic band. |
| [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) | Typed RoutePlan (destination Context + placement + rationale + tier); Profile/Project derived from `contextId`; origin-to-space rules are device-local and never export; the hard boundary that **a DevTools endpoint is never granted** to a Run, Worker, or Steward. |
| [product/09](../product/09-browser-contexts-and-routing.md) | Product contract for contexts and routing; "Profiles isolate; spaces organize." |
| [22-external-link-handoff.md](../sitemap/browser/22-external-link-handoff.md) | The OS/incoming-link entry path — exactly how a localhost URL clicked in a terminal or editor reaches the resolver. |
| [13-project-activation-and-browser-context.md](../sitemap/browser/13-project-activation-and-browser-context.md) | `BrowserContextKind = "profile-backed" \| "disposable" \| "restricted"` — the typed kinds this note reuses for fresh-visitor testing and Run targets; no new kind is proposed. |
| [state-contract.md](../sitemap/browser/state-contract.md) | The transition rule and Stage-0 hazard refusal, which local origins do not bypass. |
| [soul F-02](../soul/) | Rules before guesses; explicit one-gesture capture, never a prompt; no inference from browsing. The recognition below is designed to be spec-deterministic precisely so it stays on the right side of this law. |
| [soul W-04, W-05](../soul/) | The browser as holder of credentials and multiplying identities — bears on local HTTPS trust and on testing an app as several identities. |
| [RFC-0008](../rfcs/) | Guest-preview advisory signal families (lookalike-origin heuristics, source-class origins) — signals that are meaningless for loopback origins and should be suppressed there. |
| [06-project-threads.md](../sitemap/extension/06-project-threads.md) / [06b](../sitemap/extension/06b-page-chat-and-promotion.md) | Thread source chips and explicit context selection — the natural attach point for handing a dev server to an agent as a receipted Resource. |
| [15-external-workspace-anchors-under-projects.md](./15-external-workspace-anchors-under-projects.md) | External homes of the work anchored under a Project. A running dev server is the same shape: a *live, local* anchor — it should eventually be a peer of the external anchors, not a separate concept. |
| [12-openmausbot-local-agent-workbench.md](./12-openmausbot-local-agent-workbench.md) | Earlier note flagging "localhost workflows" as an undesigned opportunity. This note is that design. |

## External prior art

| Product / mechanism | What it proves |
| --- | --- |
| **Arc Developer Mode ("Dev Tab")** | Auto-activates on `localhost` tabs; toolbar with quick toggles for console, network, element inspector, plus screenshots; per-site override in the Site Control Center. The single most-praised dev feature of Arc — and Arc is now in maintenance mode, so the loved behavior is orphaned. ([Arc help](https://resources.arc.net/hc/en-us/articles/20468488031511-Developer-Mode-Instant-Dev-Tools)) |
| **Chrome Automatic Workspace Folders (2025)** | Dev server serves `/.well-known/appspecific/com.chrome.devtools.json` → `{ workspace: { root, uuid } }`; DevTools auto-binds edit-to-disk. Chromium fetches it **only when the inspected origin is localhost** — a security precedent worth copying. ([docs](https://developer.chrome.com/docs/devtools/automatic-workspaces)) |
| **Reserved-name RFCs** | `.localhost` (all subdomains loop back, RFC 6761), `.test` / `.example` / `.invalid` (RFC 2606), loopback literals. Local-origin recognition can be a protocol fact, not a heuristic. |
| **mkcert / OrbStack `*.orb.local` / Caddy local CA** | Locally-trusted HTTPS is the top ergonomic complaint, and every solution today mutates the OS trust store. A browser that owns its trust store can solve this natively and scoped. |
| **Polypane / Sizzy / Blisk / Responsively** | A real market for synced multi-viewport preview, breakpoints-from-CSS, per-device screenshots — proof of demand, and proof these are *view arrangements*, which Dunton's View/split model already covers structurally. |
| **Ports app / localhost scanners** | "What dev servers are running right now?" is a product category of its own — demand for discovery as first-class UI instead of `lsof`. |
| **Chrome DevTools MCP / Playwright MCP / browser-use** | Agents bolt inspection onto the browser from outside (29 CDP-wrapped tools; profile persistence for auth). **No browser ships agent-native dev features** — structured console/network access under a permission model. This is white space, and it is exactly the shape of Dunton's Grant/receipt machinery. |
| **Chrome secure-context rules; `#allow-insecure-localhost` removed in 119** | Browsers already special-case loopback for *security*; none of them followed through on *ergonomics*. |

## Proposal sketch

### 1. Local Origin: a deterministic class, not a guess

Define **Local Origin** as an origin whose host is spec-reserved for loopback
or testing: `localhost` and `*.localhost` (RFC 6761), loopback IP literals
(`127.0.0.0/8`, `[::1]`), and `.test` (RFC 2606). Membership is a protocol
fact computed from the URL alone — no content inspection, no browsing-derived
inference — so it belongs with the deterministic machinery, fully consistent
with F-02's "rules before guesses."

Near-local names that are *not* provably loopback — mDNS `.local` hosts,
RFC 1918 LAN addresses, `*.orb.local`, tunnel hostnames — are excluded from
the deterministic class. A user can extend treatment to them with an explicit
**treat-as-dev rule** (the same device-local, never-exported shape as an
origin-to-space rule).

Being a Local Origin changes resolution in three ways, none of which add a
tier:

- **Tier 6 (semantic classifier) never runs** for Local Origins — there is
  nothing legitimate for a semantic guess to add about `localhost:3000`.
- **RFC-0008 advisory signals are suppressed** — lookalike-origin heuristics
  and source-class diversion are meaningless for loopback and would only
  produce noise. Stage-0 hazard refusal is **not** relaxed: unsafe schemes and
  embedded credentials are refused on localhost exactly as anywhere else.
- **Dev Bindings resolve at saved-rule strength** (next section).

### 2. Dev Binding: keyed to the project root, not the port

The persistent problem with origin-keyed rules for local dev is that the
origin is unstable: the same app is `:3000` today and `:3001` after a restart
collision. Two dev servers from *different* projects can occupy the same
origin on different days.

A **Dev Binding** links a running dev server to a Dunton Project, keyed by
evidence that survives port drift:

- **Declared (preferred):** the dev server serves
  `/.well-known/appspecific/com.chrome.devtools.json` with a workspace root
  and uuid. Dunton fetches it only for Local Origins (copying Chromium's
  gate), and the uuid/root — not the origin — becomes the binding key. The
  same server reappearing on a new port is *the same binding*; a different
  project's server landing on a reused port is *not misrouted*. This is a
  machine declaration by the server, not an inference from browsing.
- **Gestured:** for servers that declare nothing, the Dev Lens (below) shows
  an unbound chip — one gesture binds the origin to the active Project.
  Never a modal, never a prompt, per F-02.

Resolution: a Local Origin with a live Dev Binding resolves to the bound
Project's browsing space at saved-rule strength (the tier-2/3 band), with the
binding recorded as the RoutePlan rationale. Unbound Local Origins fall
through tiers 4–5 unchanged. External link handoff inherits this for free:
cmd-clicking `localhost:3000` in a terminal or editor lands in the owning
Project's space, not wherever focus happened to be — probably the single
highest-value behavior in this note.

Dev Bindings are device-local and never export (workspace roots are absolute
paths — sensitive by construction), matching the existing rule posture in
ADR-0012.

### 3. Dev Lens: the development presentation of a Local Origin

The corpus already has the right concept: a **Site Lens** is a first-party
host-local presentation adapter. Dunton ships one built-in lens, the **Dev
Lens**, active by default on Local Origins and toggleable per origin in site
controls (Arc's Site Control Center override, in Dunton's vocabulary).

The Dev Lens toolbar carries, roughly in Arc's proven order plus Dunton's
additions:

- **Quick toggles** — console, network, element inspector (the Arc trio),
  full-page and viewport screenshot.
- **Server identity** — port, framework badge when declared, binding chip:
  bound → the Project name; unbound → "bind to «active Project»" as the
  one-gesture capture.
- **Copy** — copy URL, copy as Markdown link (title + URL), for pasting into
  PRs, issues, and Threads.
- **Liveness** — dev-server reachability; on restart, an unobtrusive
  reconnect affordance; on port drift detected via the workspace uuid, a
  "server moved to :3001 — follow" affordance instead of a dead tab.
- **Try-as** — the identity/viewport tools from § 4.

### 4. Testing tools that reuse existing kinds

No new context kinds; the typed `BrowserContextKind` set already covers the
three testing moves developers make constantly:

- **Fresh visitor** — one click opens the current local URL in a
  `disposable` Context: logged-out, cold storage, first-visit state,
  discarded on close. (What developers fake today with incognito windows.)
- **As another identity** — open the same local URL under a different
  Profile side by side, for multi-account and permission-boundary testing.
  W-05's multiplying identities, pointed at your own app.
- **Viewport spread** — a split View arrangement of the same Local Origin at
  phone/tablet/desktop widths with synchronized scroll and input —
  Polypane's category-defining feature expressed as a View arrangement
  rather than a separate product. A later refinement can read breakpoints
  from the page's own CSS.

### 5. Local HTTPS that just works

Every current solution (mkcert, OrbStack, Caddy) works by installing a root
CA into the OS trust store — a machine-global mutation to solve a
browser-local problem. Dunton owns its trust decisions and can scope them:
trust for a dev certificate is granted per Local Origin, device-local,
receipted, and never exported — no OS trust-store mutation, no wildcard
authority. Concretely: `https://localhost:3000` with a self-signed or
mkcert-style cert renders without warnings once the origin holds a trust
receipt, and that trust means nothing outside Local Origins. (Whether Dunton
also *issues* certificates — a built-in mkcert — is an open question below;
accepting scoped trust is the 90% win.)

### 6. Dev Instruments: what the agent gets instead of CDP

The hard boundary is non-negotiable: **a DevTools endpoint is never granted
to a Run, Worker, or Steward** (ADR-0012 et al.). But the coding agent's need
is real — it wrote the code and cannot see it run. Chrome DevTools MCP exists
precisely because browsers offer agents nothing better than raw CDP.

Dunton's answer: **Dev Instruments** — mediated, receipted, read-shaped
Resources scoped to a Local Origin, granted through the existing Grant
machinery rather than an endpoint:

- **Console stream** — structured errors/warnings/logs since page load.
- **Network summary** — requests with status, timing, and size; bodies only
  by explicit per-request grant.
- **Screenshot** — current viewport or full page, on request.
- **DOM snapshot** — accessibility-tree-shaped, on request.

Instruments are **only available on Local Origins** (the Chromium
devtools.json gate, generalized), every read is receipted, and the grant is
Thread- or Run-scoped and expires with it. In the extension, a dev server
appears as an explicit source chip on a Project Thread — "attach
localhost:3000" — after which "why is the page blank?" is answerable from
the console stream without the agent ever holding CDP. A Run executing
against a dev server gets the same instruments inside a `restricted` Context
whose allowlist is the Local Origin.

This is the white-space feature: no browser ships an agent-facing
inspection surface under a permission model. Dunton already owns the
permission model.

### 7. Discovery: what is running right now?

The Project is the index of its running surfaces, same as it is the index of
its external anchors (doc 15):

- **Project home / switcher** lists the Project's dev servers — live Dev
  Bindings first (declared servers with liveness), then recently-seen bound
  origins. No port scanning is required for this tier: it is built from
  declarations and history.
- **Command box**: typing a bare `:3000` navigates to `localhost:3000`;
  typing a Project name surfaces its live servers alongside its spaces.
- An opt-in **local port scan** ("what's on my machine?", the Ports-app use
  case) is deliberately separated and deferred: a browser probing local
  ports is exactly the behavior malicious pages are blocked from, so if it
  ever exists it is first-party UI only, never page- or agent-triggerable.

## Surfaces

- **Browser chrome**: Dev Lens toolbar on Local Origins; site-controls
  toggle; fresh-visitor / as-identity / viewport-spread actions; trust
  receipt UI for local HTTPS.
- **RoutePlan resolver**: Local Origin classification; Dev-Binding
  resolution at saved-rule strength; tier-6 and RFC-0008 suppression.
- **External link handoff**: localhost links from terminal/editor routed by
  Dev Binding to the owning Project's space.
- **Project switcher / home**: running servers under the Project.
- **Command box**: `:port` shorthand; servers in Project results.
- **Extension / Threads**: dev server as explicit source chip; Dev
  Instrument grants; console-aware page chat on your own app.
- **Runs**: `restricted` Contexts targeting a Local Origin with instruments.

## Constraints honored

- **No DevTools endpoint for agents** — instruments are mediated, receipted,
  origin-scoped Resources; CDP is never exposed (ADR-0012, sitemap 5x).
- **Rules before guesses (F-02)** — Local Origin membership is spec-
  deterministic; bindings come from a machine declaration or one explicit
  gesture; no prompts, no inference from browsing; tier 6 is *removed* from
  the local path, not augmented.
- **Device-local, never exported** — Dev Bindings, treat-as-dev rules, and
  trust receipts follow the origin-to-space rule posture; workspace roots
  never leave the device.
- **Stage-0 hazards unchanged** — localhost is not a safety exemption.
- **Profiles isolate; spaces organize** — no new profile-crossing: bindings
  operate at saved-rule strength inside the existing tier contract; testing
  tools reuse `disposable`/`restricted` kinds as typed.
- **No new context kind, no new tier** — the design lands as one origin
  class, one binding type, one built-in lens, and one grant family.

## Open questions

1. **Scope of the deterministic set** — should RFC 1918 LAN addresses ever
   join by default (device-on-my-network dev), or stay strictly behind
   treat-as-dev rules? Current lean: strictly behind rules; loopback-provable
   only by default.
2. **Embrace vs. extend `com.chrome.devtools.json`** — adopt Chromium's file
   as-is (ecosystem alignment: Vite et al. are adding support), or also
   define a richer Dunton well-known (framework, HMR endpoint, multi-app
   monorepo roots)? Current lean: embrace as-is first; extension only with a
   demonstrated need.
3. **Does Dunton issue certificates** (built-in mkcert) or only accept
   scoped trust for presented certs? Issuing is nicer ergonomics but makes
   Dunton a CA, with lifecycle obligations.
4. **Dev Lens vs. Site Lens machinery** — is the Dev Lens literally a
   built-in Site Lens (one mechanism), or does it need capabilities beyond
   the lens contract (DevTools panel embedding likely exceeds it)?
5. **Continuity semantics (W-06)** — do dev-server Views participate in
   re-entry surfaces and lifecycle aging like ordinary Views, or age faster
   (a dead server's tab is instant clutter)?
6. **Instrument granularity** — is a Thread-scoped console grant one grant
   or per-read? Where is the line between Steward passive observation
   (probably never) and explicit Thread attachment (the design above)?
7. **Viewport spread depth** — minimal synced splits first, or is
   breakpoints-from-CSS cheap enough to include at v1?
8. **Relationship to doc 15 anchors** — should a Dev Binding formally *be*
   an anchor type ("live local anchor") under the external-anchors model, so
   the Project's index shows Notion + ChatGPT + `localhost:3000` in one
   list? Current lean: yes, eventually; don't block on it.

## Suggested next steps

1. Settle open questions 1–3 with the founder; they determine the contract
   surface.
2. Graduate the routing delta (Local Origin class + Dev Binding + tier-6/
   RFC-0008 suppression) into an RFC; on acceptance it lands as an ADR-0012
   amendment plus a [20-routeplan-resolution.md](../sitemap/browser/20-routeplan-resolution.md)
   update, following the RFC-0004/7/8/9 pattern.
3. Spec the Dev Lens as a new `sitemap/browser/` page (chrome anatomy
   already reserves lens presentation slots) once the routing RFC holds.
4. Fold Dev Instruments into the Run-Grant / Thread-context work already in
   flight around ADR-0024, as one grant family.
5. Add GLOSSARY entries when the terms stabilize: **Local Origin**, **Dev
   Binding**, **Dev Lens**, **Dev Instrument**, **treat-as-dev rule**.
6. After the brainstorm settles, add the one-line inventory bullet to
   [product/07-feature-backlog.md](../product/07-feature-backlog.md).
