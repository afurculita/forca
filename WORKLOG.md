# Dunton Worklog

## 2026-08-13 — Dunton rename

- Renamed the product, portable project format, package namespace, companion command, and native-messaging host to Dunton.
- Selected `dunton.ai` as the primary domain.
- Kept trademark clearance as a pre-launch and pre-filing gate.

## 2026-08-07 — Foundation established

- Established the product under an initial working name; renamed it to Dunton on 2026-08-13.
- Compared Claude's validated browser-action discovery with the approved native
  research copilot design.
- Set the primary wedge to **Sweep this window into an existing Brief**.
- Kept the visible source tray, local Codex/Claude Code bridge, Notion
  canonical record, and confirmation boundary for generated findings.
- Registered the product as a concept-stage standalone app.

## 2026-08-07 — Transport decision refined

- Claude ↔ Codex debate resolved: native messaging stays the primary transport
  (exact extension origins, no listening port). A loopback daemon is a
  conditional fallback requiring its own auth + threat model — spiked only if
  Arc native messaging fails, before any Chrome-first declaration.

## 2026-08-07 — Phase-1 spike PASSED

- Built `spike/native-messaging/`: pinned-ID MV3 extension, bun host speaking
  the length-prefixed stdio protocol, installer, terminal self-test.
- Arc launched the host from its own `NativeMessagingHosts` dir on first try
  (1Password and Anthropic's Claude Code extension were prior art there).
- Caught the environment trap live: Arc's bare `PATH` broke codex's
  `#!/usr/bin/env node` shebang. Fix: companion spawns CLIs with an explicit
  fixed PATH. Verified under `env -i` with Arc's exact environment.
- Gate result: native messaging is the transport; no daemon spike needed.
  Next: Phase 2 — Sweep this window into Brief.
