# Dunton Phase-1 spike — Arc native messaging

Proves the two Phase-1 gate claims recorded in the
[archived roadmap](../../docs/archive/research-copilot/roadmap.md):

1. An MV3 extension in **Arc on macOS** can reach a local native-messaging host.
2. That host, launched from the browser's restricted environment, can invoke the
   locally installed **Codex CLI** and **Claude Code** (fixed paths, fixed args).

Prior art that de-risks this: Arc's `~/Library/Application Support/Arc/User
Data/NativeMessagingHosts/` already contains live manifests for 1Password and
Anthropic's Claude Code browser extension — Arc reads its own host directory.

## Pieces

| Path | Role |
| --- | --- |
| `extension/` | MV3 extension, ID pinned via `key` to `gbplipnpepeboknlaiklnkbehbddljlp` |
| `host/dunton-spike-host` | Bun script speaking the 4-byte-LE length-prefixed JSON protocol |
| `install.sh` | Writes the host manifest into Arc's and Chrome's `NativeMessagingHosts` dirs |
| `host.log` | Appended by the host on every launch/message (gitignored) |

## Run it

1. `./install.sh` (idempotent; run again after moving the repo).
2. In Arc: `arc://extensions` → enable **Developer mode** → **Load unpacked** →
   select `extension/`.
3. The spike runs automatically on install; click the toolbar icon to re-run.
4. Read the result off the toolbar badge:
   - **OK** (green) — both gates pass; hover the icon for parent process + CLI versions.
   - **1/2** (yellow) — ping worked, CLI probe pending/failed.
   - **ERR** (red) — hover for the error; `Specified native messaging host not
     found` means Arc did not read the manifest.
5. Cross-check from a terminal: `cat host.log` — records which browser process
   launched the host, its `PATH`, and each probe result.

## Terminal self-test (no browser)

```bash
python3 selftest.py
```

Frames a `ping` + `cli_probe` through the host over stdio exactly as a browser
would — validates the protocol and CLI invocation before the Arc leg.

## Verdict recording

Whatever happens, append the outcome to `../../WORKLOG.md` and tick or fail the
Phase-1 gate in the [archived roadmap](../../docs/archive/research-copilot/roadmap.md).
If Arc fails: the next step per that historical roadmap is a loopback-daemon
spike (with its own auth story), **not** Chrome-first.
