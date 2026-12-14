# Dunton — App guide

**Start with [TRACKER.md](TRACKER.md).** It lists what is moving, what waits on the
founder, and where everything lives. Update it before you stop.

Read this file, then [README.md](README.md), [docs/AGENTS.md](docs/AGENTS.md),
[docs/DUNTON.md](docs/DUNTON.md), [docs/BRAND.md](docs/BRAND.md),
[docs/STATUS.md](docs/STATUS.md), and the touched feature charter before
proposing, designing, or implementing Dunton work.
`docs/DUNTON.md` and accepted ADRs win over historical documents.

## Product boundary

Dunton is one local-first platform with two hosts:

- **Dunton for Chrome** is the current MV3 extension and the only implemented
  MVP surface.
- **Dunton Browser** is a later first-party Chromium host.

Do not split them into separate products, stores, Project formats, or Runtime
authority. The portable local Dunton Project is canonical. Providers are
optional bindings, projections, or explicitly approved Run executors.

## Design surfaces

The product and the marketing site have separate designs. Dunton Browser and
the extension UI follow [DESIGN.md](DESIGN.md). Marketing-site identity work
(for example [brainstorming/19](docs/brainstorming/19-signature-identity-experiments.md))
never changes the product's design. When the site shows the product, it shows
it in the product's own design. (Founder, 2026-10-23.)

## Read the relevant contract

- Extension work: [Chrome MVP](docs/product/08-dunton-for-chrome-mvp.md) and
  the touched feature charter.
- Runtime, capture, consent, or egress work: [Runtime](docs/architecture/03-local-runtime.md)
  and [permissions](docs/architecture/05-permissions-security-and-egress.md).
- Run work: [domain model](docs/architecture/01-domain-model.md), permissions,
  and the approved feature design.
- Browser work: [browser-first platform](docs/architecture/07-browser-first-platform.md)
  and [browser contexts](docs/product/09-browser-contexts-and-routing.md).

## Delivery order

Work in vertical Project slices:

1. trustworthy Project binding, explicit capture, re-entry, and Working Set
   restoration;
2. Runtime validation, recovery, provenance, limits, consent, audit, and
   egress boundaries;
3. user-invoked HUD using the same Runtime contract;
4. one reviewed, cited Run over selected captured Resources;
5. a typed BrowserHost prototype only after the earlier evidence exists.

Do not begin Chromium distribution work, provider two-way sync, ambient browser
automation, or generic agent tooling before that sequence proves demand.

## Non-negotiable boundaries

- **Profile**, **Project**, **View**, and **Run** are distinct.
- Runtime owns durable Project writes and authority checks; extension/browser
  UI is a host, not the authority.
- Capture is explicit. Never add persistent host permissions, browser-history,
  cookie, password, debugger, form-value, or ambient logged-in-tab access.
- Local read, local write, execution, credential use, and cloud egress need
  distinct, reviewable grants.
- Runs receive selected context through a Run Grant and return reviewable,
  attributable outputs. External writes need a separate approval.
- DPPS changes require schemas, examples, validator/changelog, and migrations
  when compatibility breaks.
- Wedge-era material in `docs/archive/research-copilot/` is provenance only;
  re-derive its value against the current platform corpus.

## Validation

From the repo root:

- `npm run check` — extension invariants and syntax checks.
- `npm test` — protocol, Project store, Runtime, Workshop, and installer tests.
- `npm run selftest:runtime` — after Native Messaging, Runtime host, installer,
  or extension-to-Runtime integration changes.
- `npm run validate:dpps` — after DPPS schemas, examples, or portable-format
  changes.
- `npm run sync:extension` — after changing
  `packages/protocol/src/runtime-protocol.js`; commit the generated extension
  vendor copy, then run checks.

For extension UI work, load `apps/extension/` unpacked in Chrome and verify the
changed capture/re-entry flow. Record the exact manual result in the feature QA
artifact.

Every UI change re-measures Heft and Reach for the views it touches:
`measure.cjs --views … --states …`, `reach.cjs`, `gone.cjs`, then `verify.cjs`.
Record felt scores and Cold finds with `scripts/ux/ledger.cjs`, never by hand.
How and why: [docs/product/16-heft-and-reach.md](docs/product/16-heft-and-reach.md).

## Current implementation facts

The intentionally build-free extension implements side panel/New Tab, explicit
capture, Project/window binding, Working Set restoration, and a local Native
Messaging Runtime. It does not yet implement provider/cloud writes, agent
Runs, consent/audit/egress enforcement, BrowserHost behavior, or the Dunton
Browser core. The [status ledger](docs/STATUS.md) is authoritative.

## Working rules (this repo)

Dunton left the workspace monorepo on 2026-10-27, with its history. These rules
came with it:

- **Track work in [TRACKER.md](TRACKER.md)** and nowhere else.
- **Scratch goes in `.work/{task}/`**: prototypes, drafts, screenshots, agent
  briefs. Never loose in `docs/` or `/tmp`.
- **Competitor code is for reading.** [inspiration/](inspiration/README.md)
  holds read-only clones (`npm run inspiration` updates them). Learn the
  approach, write Dunton's own version, and check the licence before copying.
- **Git:** commit with `git -c commit.gpgsign=false commit`, never
  `--no-verify`. Agents never push. The founder sees the diff before a commit.
- **Shared tooling from the monorepo.** `.agents` is a symlink to
  `../workspace/.agents`. `.claude/` links the monorepo's `settings.json` and
  only the skills and agents Dunton uses (no commands, so no `/work`). To add
  one: `ln -s ../../.agents/skills/<name> .claude/skills/<name>`. Editing a
  linked file edits the monorepo. Dunton's harness overlay is
  [docs/harness.md](docs/harness.md).
