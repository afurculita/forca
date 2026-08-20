---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: []
---

# Walking skeleton: extension ⇄ companion round trip with fake adapter

## Context

Tracer bullet for the whole wedge ([PRD](../PRD.md) § Solution, § Implementation
Decisions). Stands up both new layers — `@dunton/extension` (MV3) and
`@dunton/companion` (Bun native-messaging host) — and proves one end-to-end
path: hotkey → HUD → dispatch minimal `sweep_window` → companion over native
messaging → fake adapter → result echoed back to the HUD. Every later issue
fills a region this skeleton creates.

Prior art (verified on disk):

- `apps/dunton/spike/native-messaging/` — pinned-extension-ID host manifest,
  `install.sh`, 4-byte LE length-prefixed JSON framing, `selftest.py` stdio
  harness. Production code copies patterns, never imports from the spike.
- `apps/avocabo/extension/` — in-repo MV3 reference (scaffold, `build.mjs`,
  `src/` layout, tsconfig).
- `tooling/playwright/` — shared Playwright config to extend; no per-app config.

## User stories covered

- **US-04** — hotkey opens/closes the HUD as a docked right sidebar (e2e)

## Acceptance criteria

- [ ] `apps/dunton/extension/` and `apps/dunton/companion/` scaffolded as
      `@dunton/extension` / `@dunton/companion` (Bun, TS strict, no `any`, no
      per-app tooling configs)
- [ ] Framing codec is a dedicated companion module; unit tests cover
      round-trip, truncated frame, oversize frame
- [ ] Companion integration test (TS port of the spike's `selftest.py`
      pattern) frames a request through the host over stdio and gets a typed
      response from a fake adapter
- [ ] US-04 e2e: registered extension command toggles the HUD docked right
      with project badge, provider, source tray, and current-action regions
      visible; firing again closes it
- [ ] Playwright fixture launches Chromium with the built extension
      (persistent context, `--load-extension`), companion stubbed at the
      extension's transport seam
- [ ] Install script writes host manifests (pinned extension origin only)
      into Arc's and Chrome's `NativeMessagingHosts` dirs, idempotent on
      re-run — implementation only here; qa-manual verification is issue 16
      (US-01)
- [ ] HUD shell exposes distinct mount regions (header segments, tray,
      action/result) so issues 07–13 land in disjoint directories

## File scope

- `apps/dunton/extension/` — `manifest.json`, `package.json`, build script,
  `src/background/`, `src/hud/` (shell + regions), `e2e/` fixture
- `apps/dunton/companion/` — `package.json`, `src/main.ts`,
  `src/codec/`, `src/adapters/fake.ts`, `scripts/install.ts`, `test/`

## Test expectations

- unit: codec round-trip/truncation/oversize; companion stdio integration test
- e2e: US-04 toggle spec against the stubbed transport seam

## Blocked by

None - can start immediately.

## Comments
