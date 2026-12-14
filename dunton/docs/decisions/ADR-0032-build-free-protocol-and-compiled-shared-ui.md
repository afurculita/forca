# ADR-0032: The protocol stays build-free; the shared UI gains a compiler, not a bundler

- **Status:** Accepted, staged — the shared-UI build lands at the work item 2 → 3 boundary
- **Date:** 2026-08-21
- **Source:** The standing constraint in
  [roadmap/00-implementation-sequence.md](../roadmap/00-implementation-sequence.md)
  and its stated revisit condition in
  [RFC-0001b § Build-free Chrome constraint](../rfcs/RFC-0001b-native-project-files-and-change-review.md)

## Context

Dunton for Chrome ships as a deliberately build-free MV3 extension: plain HTML,
CSS, and JavaScript, no bundler, no framework, no `tsconfig.json`, and — across
the entire `apps/dunton` tree — zero `dependencies` and zero
`devDependencies`. `apps/extension/vendor/runtime-protocol.js` is asserted
byte-identical to `packages/protocol/src/runtime-protocol.js` by
`scripts/check.mjs`, and is refreshed through `npm run sync:extension`.

That posture bought three real things: the shipped artefact is exactly the
reviewed source, the supply chain is empty, and no toolchain failure mode
exists between source and output. For a product whose pitch is that it does
nothing sneaky inside your browser, auditability is a feature, not an
implementation detail.

RFC-0001b did not treat the constraint as permanent. It named the condition for
revisiting it: the bounded v1 surface *"must fit the existing vanilla HTML,
CSS, and JavaScript host… If that bounded surface cannot remain usable within
this constraint, revisiting the build-free boundary is an explicit roadmap
decision before implementation — not an implementation convenience."*

That condition has been met, on three pieces of evidence already on disk:

1. **The constraint is shaping the product rather than the reverse.** RFC-0001b
   scoped its own v1 down to what vanilla DOM code can carry — typed tree and
   listing, literal/glob search, capped text preview, bounded image preview,
   and a simple DOM text-diff renderer. That is the exact symptom the RFC
   named.
2. **Extension behaviour has no automated evidence.** The
   [continuity-loop PRD](../features/project-continuity-loop/PRD.md) records
   that no unit harness exists, so US-02, US-03, US-09, US-10, US-12, and
   US-13 are proven only by recorded manual QA in an unpacked Chrome. Every
   regression on those stories costs a person, permanently, and
   `user-story-acceptance` gates on that labour.
3. **Work is serialising, and from two distinct causes.** The continuity-loop
   [execution order](../features/project-continuity-loop/issues/execution-order.md)
   forces issues 03, 05, and 06 into solo waves. Issues 03 and 05 collide on
   the vendored protocol copy. Issue 06 collides on `sidepanel.js` alone — one
   580-line file that every panel change must touch, with no component
   boundary to divide it. The two causes are not the same problem, and only the
   second is a symptom of having no build.

The load ahead is heavier than the load behind. Project Threads (work item 3)
is a composer, message list, streaming state, tier badges, and receipts;
the Extension HUD (4) is an injected overlay; Sweep (5) adds citations, review,
and Change Set diffs. [ADR-0010](ADR-0010-browser-core-and-shared-ui.md)'s
native-parity floor requires every one of those to exist natively in Dunton
Browser as well. That is a shared component library, not more DOM code.

## Decision

### The question splits into two artefacts with opposite answers

Treating "the extension" as one build decision is what made this look like a
trade-off. `packages/protocol` and `packages/ui` have different consumers,
different risk profiles, and different right answers. They are decided
separately.

### The protocol stays build-free permanently

`packages/protocol/src/runtime-protocol.js` never enters a build. It remains
plain ESM with no dependencies, shared unchanged by MV3 code, the native host,
and the future browser host.

Type safety arrives without transformation: JSDoc annotations checked by `tsc`
in `checkJs` strict mode, emitting `.d.ts` for consumers. This satisfies the
workspace TypeScript rule's intent — compile-time guarantees, no `any` — while
the shipped file stays byte-for-byte identical to its source.

Therefore `scripts/check.mjs`'s byte-identical assertion and
`npm run sync:extension` survive unchanged. **The vendoring rule is not
replaced, because the protocol is never compiled.** This is the mechanism by
which [ADR-0031](ADR-0031-dunton-protocol-architecture.md)'s prohibition on a
divergent hand-edited MV3 copy stays enforceable.

### The shared UI gains a compiler, not a bundler

`packages/ui` adopts TypeScript compiled by `tsc` to plain ESM. Explicitly
excluded: bundling, minification, tree-shaking, and any transform that
flattens the module graph or renames identifiers.

The distinction is the whole point. What build-free protected was
auditability — a reviewer being able to read what runs. A *compiler* emitting
one readable module per source file preserves that; a *bundler* destroys it.
Output must remain diffable against source by inspection.

### The build lives in `packages/ui`, never in `apps/extension`

`apps/extension/` stays a plain MV3 directory that a person can load unpacked
and read. It consumes built output from `packages/ui`; it does not become a
build target, acquire a bundler config, or import a framework runtime it did
not vendor.

### The trigger is the work item 2 → 3 boundary

The build lands before Project Threads and not before. Work item 1 has its
issues already ordered and its vendored-copy waves already planned;
interrupting it costs more than it saves. Work item 2 is predominantly
Runtime-side. Work item 3 is the first genuinely component-shaped surface and
the first that must exist natively in both hosts, which is when `packages/ui`
needs its first real component and therefore its tooling.

Landing it earlier is churn. Landing it later means rewriting hand-rolled DOM
code, which is the outcome RFC-0001b's "not an implementation convenience"
clause exists to prevent.

### The first devDependency is an accepted, recorded cost

This introduces TypeScript as `apps/dunton`'s first dependency of any kind. It
is build-time only and never shipped, so SBOM and release-matched source
obligations under the
[Helium foundation charter](../features/helium-browser-foundation/README.md)
continue to describe an artefact with no runtime dependencies. The zero-runtime-
dependency posture is retained and is now an explicit invariant rather than an
accident of having no tooling.

## Consequences

- `packages/ui` can hold real shared components, which is a precondition for
  ADR-0010's native-parity floor and for the Chrome and Browser adapters that
  [`ProjectSurfaceHost`](../../packages/ui/src/project-surface-contracts.ts)
  was written for and that nothing currently implements.
- Extension-visible behaviour becomes unit-testable. The six continuity-loop
  stories currently carried by manual QA can obtain automated evidence, and
  future UI stories are not born with a manual-only acceptance path.
- The protocol keeps its strongest property — shipped bytes equal reviewed
  source — permanently, and gains type checking it does not have today.
- **The solo-wave cost is resolved on one half only, deliberately.** Component
  boundaries in `packages/ui` remove the `sidepanel.js` contention that forces
  issue 06 solo. The protocol contention behind issues 03 and 05 remains:
  keeping `vendor/runtime-protocol.js` byte-identical means two issues touching
  it still cannot run in parallel. That residue is the accepted price of the
  auditability invariant, not an oversight, and it must not be cited later as a
  reason to compile the protocol — the parallelism argument is already spent on
  the UI half, where it was legitimate.
- A frontend framework decision now becomes *necessary* and is deliberately not
  made here.

## What this does not change

- [ADR-0031](ADR-0031-dunton-protocol-architecture.md): `packages/protocol` and
  `packages/browser-contracts` migrate only through reviewed, tested mappings,
  and a divergent hand-edited MV3 copy remains prohibited.
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md): shared Project UI depends
  on `ProjectSurfaceHost`, never on raw tabs, pages, Profiles, credentials, or
  browser storage. A compiler changes how that UI is authored, not what it may
  reach.
- The Runtime-side packages — `project-store`, `runtime-core`,
  `workshop-core`, `installer` — stay plain JavaScript. This ADR does not
  migrate them, and their JSDoc typing is optional follow-on work.
- The extension's permission posture, Native Messaging boundary, and pinned
  extension identity.
- Zero shipped runtime dependencies, in either host.

## Explicitly out of scope

- Choosing a frontend framework, or deciding whether `packages/ui` uses one at
  all. A `tsc`-only pipeline permits plain ESM components, and the framework
  question is a separate decision owed before work item 3 begins.
- Bundling, minification, or any artefact transformation beyond type erasure.
- The open DPPS question of whether to add a normative TypeScript or Rust model
  package, recorded in [STATUS.md](../STATUS.md). That concerns portable schema
  representation, not host tooling.
- Migrating the Runtime packages or `apps/runtime` to TypeScript.
