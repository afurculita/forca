# Instructions for agents working on Dunton

Read [`DUNTON.md`](DUNTON.md) and [`BRAND.md`](BRAND.md) before proposing,
designing, or implementing changes. `DUNTON.md` and accepted ADRs establish
product truth; `BRAND.md` is the creative-direction guardrail within those
constraints. Return to the brand check when making material creative or
interaction decisions; do not treat it as a one-time read.

## Priorities

1. Preserve the distinction between **Profile**, **Project**, **View**, and
   **Run**. In Dunton Browser, a named browsing space is a local projection of
   one persistent Profile-backed Browser Context—not a fifth portable primitive
   or a new storage boundary.
2. Treat the local portable Project as canonical; provider objects are bindings or projections.
3. Keep durable data in documented, inspectable formats.
4. Separate local read access, local write access, execution, credential use, and cloud egress.
5. Prefer shared domain logic with surface-specific browser adapters.
6. Prefer structured agent protocols over terminal scraping.
7. Make all consequential actions reviewable and attributable.
8. Preserve a calm, browser-familiar daily interface despite a powerful underlying model.

## Editing rules

- Record durable architectural decisions as ADRs under `decisions/`.
- Update the DPPS changelog and schemas together when changing the portable format.
- Add migrations for breaking schema changes.
- Keep provider-specific fields inside namespaced extension objects or bindings.
- Do not introduce absolute paths, raw secrets, cookies, or hidden chain-of-thought into portable examples.
- Validate bundled examples with `bun run validate:dpps` from the app root.
  The wrapper provisions isolated Python dependencies outside the repository.
  For a custom folder, activate a Python environment with
  `docs/specs/dpps-v0.1/requirements.txt`, then run
  `python3 docs/specs/dpps-v0.1/tools/validate_dpps.py <example-dir>`.

## Current constraints

- Chromium is the chosen browser base.
- Helium core plus its platform packaging is the selected Dunton Browser
  upstream ([ADR-0027](decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md));
  keep inherited patches auditable and Dunton product logic outside Chromium
  internals whenever practical.
- Dunton Browser and Dunton for Chrome are one platform, not independent products.
- Dunton is the selected working public brand; trademark clearance remains a pre-launch and pre-filing gate.
- DPPS v0.1 is draft and may change before implementation compatibility is promised.
