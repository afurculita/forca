---
title: Browser Foundation, Licensing, Commercial Model, and OpenWork
type: strategic-research-note
app: dunton
status: graduated-to-adr-0027
completed: 2026-08-20
tags: [research, browser, helium, ungoogled-chromium, licensing, commercial-model, openwork, agents]
---

# Browser Foundation, Licensing, Commercial Model, and OpenWork

## Executive call

**Dunton is an open, local-first work browser.** It must be excellent as a
simple private browser with no account and no agent required. When a person
explicitly grants a bounded scope, Dunton can also do work: research approved
sources, prepare a draft, manipulate approved local files, use a connected
service, or take a reviewed external action.

The product promise is:

> Everything Dunton knows, does, and proposes is visible, attributable,
> permissioned, and reversible.

This makes Dunton a long-term replacement for an OpenWork-style desktop agent
workspace, not merely another browser or chat surface. The distinction is
important: OpenWork begins with an agent workspace and reaches the browser;
Dunton begins with the browser, durable Projects, and normal work, then lets a
person deliberately delegate bounded work.

The foundation decision is now accepted in
[ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md):
**Dunton Browser will use a pinned Helium core plus matching platform package
as its upstream.** The earlier alternative remains here as comparison evidence,
not as an open choice.

| If the priority is… | Recommended foundation | Consequence |
| --- | --- | --- |
| Fastest route to Helium's current product surface | Fork Helium at a pinned release | The distributed browser is GPL-3.0; match source to every release. |
| A permissive/proprietary browser codebase | Start from ungoogled-chromium | Rebuild or selectively port a large amount of Helium's product layer. |

For Dunton's present stage, validate its Project/capture/re-entry loop first.
The accepted Helium upstream and commercial model do **not** authorize skipping
the existing delivery order, broad browser automation, or a generic agent
platform. The actionable, gated implementation plan is the
[Helium Browser Foundation charter](../features/helium-browser-foundation/README.md).

## Product posture: browse, organize, delegate

| Mode | What the person gets | What Dunton may do |
| --- | --- | --- |
| **Browse** | A calm, private, useful browser. | Ordinary navigation only; no account, model, or agent is required. |
| **Organize** | Projects, captured resources, routes, notes, local files, re-entry, and export. | Store explicit local work and prepare local, inspectable organization. |
| **Delegate** | A named, bounded Run with a visible plan, inputs, budget, output, and review path. | Do only the reads, model calls, browser actions, file changes, and external actions that the person grants. |

The third mode is not an ambient assistant. It follows the existing Dunton
model: a **Profile** owns identity; a **Project** owns durable work; a **View**
is temporary; and a **Run** is a bounded execution. A connected account,
visible browser tab, or local folder never becomes implicit agent authority.

The practical action ladder is:

```text
read -> propose -> draft -> preview -> commit
```

For early product work, this means:

- selected resources and roots only, not blanket browser or disk access;
- a clear egress review before any data is sent to a model or cloud service;
- browser pages treated as untrusted input, never as agent instructions;
- drafts and previews before sends, purchases, publishing, deletion, or other
  consequential external changes; and
- a visible receipt with sources, actions, and resulting changes.

This is not a new architecture. It expresses the existing constitution,
Run-Grant model, local Runtime, and `Draft -> Preview -> Commit` boundary in a
simple customer-facing form.

## The browser foundation

### ungoogled-chromium: a privacy substrate, not a finished product

[ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium)
is a shared configuration, pruning, substitution, and patch overlay for
Chromium. It aims to remove Google web-service dependency while retaining a
mostly vanilla Chromium experience. Platform packaging repositories carry
important remaining configuration and build scripts; the common repository is
not a complete browser product by itself.

Its useful starting qualities are de-Googling, a transparent patch stack, and
a BSD-3-Clause licence for its own overlay. Its limits are equally important:
the extension workflow is manual, Google Safe Browsing is disabled by default,
and a product must supply its own branding, UI/defaults, updater, platform
packaging, services, signing, and release process.

### Helium: ungoogled-chromium plus an opinionated product layer

[Helium](https://github.com/imputnet/helium) states that it is based on
ungoogled-chromium but heavily modified. Its active patch stack retains the
de-Googling substrate and adds a much larger browser product layer, including
onboarding/branding, native bangs, a bundled uBlock component, extension and
spellcheck delivery plumbing, fingerprinting/noise controls, networking and
security settings, browser layouts, and update/service integration.

That is why porting Helium feature-by-feature back to ungoogled-chromium is
the slow path. A Dunton fork can begin with the working feature surface; a
Dunton extension/workspace layer then holds the differentiators so that they do
not become unnecessary Chromium rebase cost.

For a macOS-first experiment, use a *matched* Helium core and packaging release
rather than either repository's moving `main` branch. Helium identifies macOS
as its primary development platform and the macOS packaging repository pins
the core as a submodule. The current known matched pair is
[Helium 0.15.5](https://github.com/imputnet/helium/tree/0.15.5) with
[helium-macos 0.15.5.1](https://github.com/imputnet/helium-macos/releases/tag/0.15.5.1).
Revalidate versions at the time of implementation.

### Fastest technical route

1. Prototype **Dunton Workspace** as a normal MV3 extension running in Helium.
   Use a New Tab experience, side panel, action/shortcut, and local storage.
   This tests the differentiators without first maintaining a Chromium build.
2. When the workflow is useful, fork Helium core and one platform package for
   a Dunton-branded alpha. Keep the upstream patch stack intact.
3. Add a small final `dunton/` patch layer only for browser-native behavior an
   extension cannot deliver. Keep product work in the extension/shared layer
   whenever practical.
4. Keep Helium's native bang implementation for inherited parity initially.
   A normal extension only receives omnibox input after its own registered
   keyword, so it cannot transparently reproduce arbitrary bare `!bang` input.
   Dunton-specific workspace routes can start from New Tab, side panel, or an
   extension keyword until native integration is proven necessary.

Do not introduce a Dunton component updater or unremovable component extension
for v1. Bundle/update the extension with the browser release only after the
product warrants that integration.

## Licensing and release obligations

### Helium path

Helium says its unique code, patches, and modifications are GPL-3.0; imported
material retains its original licence. Treat a distributed Dunton browser fork
as GPL-covered.

In plain language: when Dunton gives someone a browser binary, it must also
make the matching corresponding source available under GPL-3.0. This means the
exact browser revision, Dunton and upstream patches, platform packaging,
submodules/components, licences/notices, and scripts needed to build/install
that release—not merely a partial public repository.

If Dunton forks, modifies, and hosts
[Helium Services](https://github.com/imputnet/helium-services), the service
has an additional AGPL-3.0 obligation: remote users must be offered the
corresponding source for the deployed modified service. Open source is still
compatible with paid hosting, operations, support, and enterprise deployment.

### Do not inherit blindly

- Replace the Helium name, logo, app/bundle identifiers, profile paths,
  entitlements, support URLs, updater keys/feed, crash destination, and service
  endpoints. A copyright licence does not grant trademark permission.
- Do not ship Helium's
  [non-free asset collection](https://github.com/imputnet/helium-nonfree-assets).
  It includes third-party brand artwork under a project-specific fair-use
  rationale, not a broad downstream trademark licence.
- Do not direct Dunton users to Helium's update, crash, extension-proxy, bang,
  dictionary, or filter services. Disable them for a private alpha or operate
  Dunton-owned replacements after a deliberate privacy and operations review.
- Use Dunton's own signing, notarization, update keys, and release feed. A
  manual, signed update path is safer than inheriting an updater before its
  trust chain exists.

### UGC path

ungoogled-chromium itself uses BSD-3-Clause, but its dependencies and borrowed
patches still require a normal third-party notice/credit audit. The permissive
licence is not a shortcut around Chromium's own licences or delivery
responsibilities.

### Zen as a licensing reference, not Dunton's current foundation

[Zen Browser](https://github.com/zen-browser/desktop) uses MPL-2.0 for its
main desktop codebase. MPL is file-level copyleft: when an executable is
distributed, modified MPL-covered files must remain available under MPL, while
wholly separate new files can often use another licence. This is more flexible
than Helium's GPL path, but it is not a drop-in licensing shortcut: Firefox and
third-party licences still apply, and neither MPL nor an open-source code
licence grants a right to reuse Zen's name or visual branding.

Zen is Firefox-based, whereas Chromium remains Dunton's accepted engine
direction. It is useful as a reference for product and licensing strategy, not
as a reason to reopen that browser-engine decision.

### Release checklist

Before a public Dunton browser beta based on Helium:

1. Publish release-matched browser source and build materials beside the
   binary; preserve notices and third-party credits.
2. Use Dunton's name, visual assets, IDs, signing credentials, legal pages,
   update feed, crash policy, and service domain.
3. Remove/review non-free assets and every inherited remote endpoint.
4. Decide whether a Dunton service is independent, open source, or derived
   from Helium Services; meet AGPL source-offer obligations where applicable.
5. Ship a signed/notarized macOS build and maintain a credible security-update
   cadence. Defer automatic updating if it is not yet trustworthy.

This note is product and engineering guidance, not legal advice. Perform a
release-specific open-source, trademark, and privacy review before public
distribution.

## The commercial model: sell trustworthy operation, not secret browser code

Open source does not prevent Dunton from earning revenue. The GPL permits
commercial sale, but people who receive the browser can inspect and redistribute
it. The durable business is therefore the optional service and operational
layer—not a closed browser binary or paywalled privacy protection.

| Offering | Free/open Dunton | Paid Dunton service |
| --- | --- | --- |
| **Community browser** | Private browsing, blocker, local Projects, Routes, explicit capture, local export, and basic BYO-model/local work. | — |
| **Dunton Pro** | — | Encrypted multi-device sync, backup, source monitoring, and optional managed private AI/compute. |
| **Dunton Teams** | — | Shared evidence/workspaces, provenance and review queues, organization routes, role controls, managed connections, and billing. |
| **Dunton Enterprise** | — | SSO/SCIM, audit/retention, private/VPC/on-prem deployment, data-residency choices, support, implementation, and SLA. |

The customer is not paying for a hidden algorithm. They are paying for scarce,
ongoing value: reliable encrypted operation, collaboration, storage, compute,
policy, administration, support, and accountability.

The first buyer should be a research-heavy small team—consultants, product/UX
researchers, analysts, policy/legal teams, or agencies—whose paid work depends
on turning web research into a defensible output. The sellable unit is a
**verified work packet**: sources, findings, draft, decisions, and a
reviewable trail. The best early revenue test is 5–10 paid design-partner
pilots, not a race for a large free consumer audience.

An illustrative pricing hypothesis, to validate rather than adopt blindly, is
EUR10–15/month for Pro and EUR20–35/user/month for Teams, followed by annual
enterprise contracts. Do not charge for browser security updates, core privacy,
basic local export, or the ability to leave.

### What not to monetize

- behavioural profiling, browsing-data resale, or surveillance advertising;
- a default-search deal as the primary early business model;
- core privacy and security protections;
- automatic, hidden AI processing of browsing or Project content; or
- a vague "AI employee" promise that outruns consent and review.

Optional private search/API revenue, paid model capacity, or carefully disclosed
partner referrals may be evaluated later. They must remain secondary to user
choice and must never pressure Dunton to weaken the privacy promise.

Open-source precedents show the basic model: Bitwarden charges for team
administration, event logs, SSO, and enterprise controls while retaining a
free/open foundation; Nextcloud sells enterprise operations and support for
open-source software; Brave offers optional subscriptions and paid API access.

## OpenWork investigation

### The relevant OpenWork

The comparator here is **OpenWork by Different AI, Inc.**
([openwork.studio](https://openwork.studio/),
[different-ai/openwork](https://github.com/different-ai/openwork)), not the
older `openwork.me` desktop agent or LangChain's unrelated repository.

OpenWork presents itself as an open Claude Cowork/Codex alternative: a
local-first desktop application for macOS, Windows, and Linux that supports
many model providers, files, browser automation, skills, plugins, MCP
connections, and team sharing. It also exposes a hosted MCP gateway so an
organization's approved capabilities can be used from Codex, Claude Code,
Cursor, ChatGPT, and other MCP-compatible clients.

### How OpenWork makes money

OpenWork's current model is a useful template:

| Revenue line | Current public offer |
| --- | --- |
| **Free desktop** | Open-source desktop app; user brings their own model keys. |
| **Team Starter** | USD10/seat/month after the first five free seats; API access, Extension Marketplace, and team-distributed LLM keys. |
| **Managed models** | Optional managed model access for organizations. |
| **Enterprise** | Custom-price SSO/SAML/SCIM, policies/version controls, managed or self-hosted deployment, rollout support, custom skills, and MCP consulting. |

This is not a donation model. It sells a control plane, shared capabilities,
managed inference, administration, and professional services around a free
local client. It supports the Dunton commercial direction above.

### Important licensing nuance

OpenWork's repository is not uniformly MIT even though its marketing uses
"open source" language. Its root licence says content outside `/ee` is MIT,
while `/ee` uses the Functional Source License 1.1–MIT Future License. That
licence prevents offering a competing commercial product/service using the
covered code until a version converts to MIT two years after release.

The lesson is to learn from OpenWork's packaging and go-to-market model, but
not copy its enterprise code. Dunton must build its own work/control layer and
obey the licences of any code it actually uses.

## Dunton as the complete OpenWork replacement

This is a **long-term product outcome**, not a reason to copy OpenWork or skip
Dunton's validated delivery sequence.

| OpenWork-style capability | Dunton's intended answer |
| --- | --- |
| Desktop agent workspace | Project-native browser plus extension and local Runtime. |
| A task has local files and tool access | A bounded Run names its Project, selected roots/resources, capabilities, egress, budget, and review path. |
| Browser automation is reached from outside the browser | The browser is the host, so selected web context, navigation, identity, and user-visible browser state can be governed directly. |
| Agent/session is the main visible object | The durable Project remains canonical; a Run is disposable execution and a View is temporary. |
| Shared skills/MCPs/configuration | Later explicit Skills, Connections, Bindings, and Organization/Team Knowledge Domains, all with attributable approval. |
| Team control plane | Paid Teams/Enterprise service for policy, shared work, audit, managed connectors/models, and deployment. |

Dunton's differentiator is not simply "an agent inside a browser." It is a
private, evidence-led work environment where browser context, local files,
agent outputs, decisions, and re-entry remain connected to the same portable
Project without making identity, account access, or page content ambient agent
authority.

## Recommended phased outcome

| Phase | Outcome | Deliberately excluded |
| --- | --- | --- |
| **1. Validate Projects** | Current extension: explicit capture, Project/window binding, Working Set restoration, portable local state. | Model calls, browser automation, cloud writes. |
| **2. Dunton Research** | Selected-resource/local-file read-only Runs that produce cited briefs and reviewable drafts. | Blanket tab/disk access and silent egress. |
| **3. Dunton Work** | Plans, research, drafts, source monitoring, and narrowly scoped browser/file actions with Preview -> Commit. | Unbounded logged-in-tab control and irreversible autonomous actions. |
| **4. Dunton Browser** | A first-party browser host that makes Project routing, browsing spaces, isolated Runs, and native permissions possible. | Platform expansion before host proof and product demand. |
| **5. Dunton Teams/Enterprise** | Encrypted sync, shared workspaces, managed connectors/models, policies, audit, private deployment, and support. | Selling user data or hiding authority behind a generic agent. |

The simple version for a customer is:

> **Use Dunton as your browser. Turn on Work Mode only when you want help, and
> approve what it may read, send, and do.**

## Sources and revalidation

Revalidate exact releases, licences, commercial terms, package relationships,
browser policies, service endpoints, and product claims before implementation
or a public launch.

### Browser foundations and licensing

- [ungoogled-chromium repository](https://github.com/ungoogled-software/ungoogled-chromium)
- [ungoogled-chromium design](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/docs/design.md)
- [ungoogled-chromium building guide](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/docs/building.md)
- [ungoogled-chromium FAQ](https://ungoogled-software.github.io/ungoogled-chromium-wiki/faq)
- [Helium repository and licence statement](https://github.com/imputnet/helium)
- [Helium patch series](https://raw.githubusercontent.com/imputnet/helium/main/patches/series)
- [Helium macOS packaging](https://github.com/imputnet/helium-macos)
- [Helium Services](https://github.com/imputnet/helium-services)
- [Helium non-free assets](https://github.com/imputnet/helium-nonfree-assets)
- [GNU GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html)
- [GNU AGPL-3.0 section 13](https://www.gnu.org/licenses/agpl-3.0.html#section13)
- [Chromium third-party licence guidance](https://chromium.googlesource.com/chromium/src/+/main/docs/adding_to_third_party.md)
- [Zen Browser desktop repository and MPL-2.0 licence](https://github.com/zen-browser/desktop)
- [Mozilla Public License 2.0](https://www.mozilla.org/en-US/MPL/2.0/)

### Open source business precedents

- [GNU GPL FAQ: charging money](https://www.gnu.org/licenses/gpl-faq.en.html#DoesTheGPLAllowMoney)
- [Bitwarden business pricing](https://bitwarden.com/pricing/business/)
- [Nextcloud Enterprise pricing](https://nextcloud.com/pricing/)
- [Brave premium products](https://brave.com/premium/)
- [Brave Search API](https://brave.com/search/api/)

### OpenWork

- [OpenWork product site](https://openwork.studio/)
- [OpenWork pricing](https://openworklabs.com/pricing)
- [OpenWork Cloud documentation](https://openworklabs.com/docs/cloud/get-started)
- [OpenWork Enterprise](https://openworklabs.com/enterprise)
- [OpenWork repository](https://github.com/different-ai/openwork)
- [OpenWork root licence](https://raw.githubusercontent.com/different-ai/openwork/dev/LICENSE)
- [OpenWork `/ee` licence](https://raw.githubusercontent.com/different-ai/openwork/dev/ee/LICENSE)

### Dunton contracts

- [Dunton constitution](../DUNTON.md)
- [Dunton for Chrome MVP](../product/08-dunton-for-chrome-mvp.md)
- [Agent Gateway](../architecture/04-agent-gateway.md)
- [Permissions, security, and egress](../architecture/05-permissions-security-and-egress.md)
- [Dunton Bangs research](2026-08-20-helium-duckduckgo-and-dunton-bangs.md)
