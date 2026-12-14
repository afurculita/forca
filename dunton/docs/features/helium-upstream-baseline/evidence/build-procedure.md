# Official Helium macOS Apple Silicon baseline procedure

This is the authoritative U0 route for the newest stable matched pair:

- Helium `0.15.7` at `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03`
- helium-macos `0.15.7.1` at `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`
- Chromium `151.0.7922.173` at `a96602f30358e9b5d256a0464e7e4d4bec223004`

This evaluates unchanged upstream source. It is not a Dunton distribution
procedure.

```bash
set -euo pipefail
git clone --recurse-submodules https://github.com/imputnet/helium-macos.git helium-macos
git -C helium-macos checkout --detach 88cfff0878eaf8891dd1c64f3c0db48778f7a25e
git -C helium-macos submodule update --init --recursive
test "$(git -C helium-macos/helium-chromium rev-parse HEAD)" = 971d367d47ef82b3b6e3a4454aaf67e82c3e5f03
cd helium-macos
./build.sh arm64
```

Run 01 used the upstream entrypoint from a fresh checkout with Python `3.13.15`,
an isolated Go cache, and inherited `GOROOT` unset so Chromium could select its
pinned toolchain. It generated 31,276 GN targets, completed Ninja
57,102/57,102, and exited `0` after 11,615 seconds. The retained build log has
SHA-256 `1348b3cbbe9345a76ca8496f7c3174cb629acac34fffa37e1abeda0f80d687df`.

The local route produced an ad-hoc-signed app and stock DMG. It did not request
Developer ID credentials, provisioning, notarization, or stapling. Those CI
release properties are distribution concerns and are not claimed here.

## Functional smoke

The unchanged executable is launched from a fresh profile with CDP and netlog
capture. The canonical runner adds Helium's own upstream-supported
`--use-mock-keychain` test switch. It verifies:

- the ordinary HTTPS page title `Example Domain`;
- a second tab opened at `https://example.org/` and closed;
- `Browser.close` acknowledgement and child exit `0`;
- no crash report, fatal-log match, owned process, or port listener left behind.

The switch selects Chromium's mock/in-memory Keychain backend. This proves the
U0 browser startup/navigation/tab/shutdown contract under the upstream test
mode. It does not prove real macOS Keychain integration, credential
persistence, or default end-user launch behavior.

Two no-switch readiness failures are preserved as diagnostics. CDP and the
target URL existed, but the page title did not become ready before timeout.
The evidence associates the failure with the Keychain path; it does not prove
a specific prompt or Keychain API failure.

## Historical appendix

The `0.15.6` / `0.15.6.1` official run and earlier component/Siso/PCH
investigations remain immutable feasibility history. They cannot satisfy the
active newest-stable baseline.
