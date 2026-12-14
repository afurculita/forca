---
title: Password managers in Dunton — Fable report
type: research-report
app: dunton
round: "06"
researcher: fable
status: draft
created: 2026-10-28
---

# Password managers in Dunton — Fable report

## 1. Verdict

1. Build **Shape C**: a browser-level credential provider seam. Dunton owns the fill UI, save prompts, passkey ceremonies and the Profile boundary. Managers plug in as providers.
2. Do **not** bundle or fork Bitwarden (Shape A). Its password-manager SDK is marked "not intended for public use" and "unstable". Its biometrics IPC is the only desktop protocol it exposes. Bundling buys a brand we cannot use (trademark) and a rebase tax we cannot afford.
3. Do **not** ship another vault (Shape B). Chromium's own store, hardened and bound to the Profile, is the default provider on day one. No new vault code.
4. Order: (1) seam + hardened built-in provider, (2) OS passkey providers (macOS AutoFill, Windows plugin passkeys) routed through the seam, (3) first external provider = **KeePassXC**, because its KeePassXC-Browser protocol is the only public, documented, full (logins, save, TOTP, passkeys) provider protocol today, (4) Bitwarden and 1Password through their existing extensions, with Dunton code-signed and notarized so 1Password's signature check passes.
5. First proof: a `PasswordStoreBackend` in the Helium fork that speaks the KeePassXC-Browser protocol, with the fill chooser drawn in browser chrome. Measure patch size and the cost of one Helium rebase.
6. Agent Runs: `credential.use` can be safe. The browser fills; the model gets a receipt, never the value. Design in § 5. Gate it behind the Acts master switch and a per-origin, per-Run, human-approved Grant.

## 2. Facts

Every fact has a source. UNVERIFIED marks things I could not confirm with the calls I had.

### Licensing

| Thing | License | Source |
| --- | --- | --- |
| Bitwarden clients (web, extension, desktop, CLI) | GPL-3.0 by default; "Bitwarden Licensed code is found only in the /bitwarden_license directory" | https://raw.githubusercontent.com/bitwarden/clients/main/LICENSE.txt |
| Bitwarden `sdk-internal` (OSS packages) | GPL-3.0. README: the password-manager SDK "is not intended for public use", "not supported by Bitwarden at this stage", and its interface "is unstable and will change without warning" | https://github.com/bitwarden/sdk-internal |
| Bitwarden `sdk-internal` commercial packages (`bitwarden_license/`) | Bitwarden SDK License v2 (7 Oct 2025). Forbids distributing a "Compatible Application" to third parties, use "with software other than Bitwarden", and building "another SDK" | https://raw.githubusercontent.com/bitwarden/sdk-internal/main/LICENSE_SDK.txt |
| Bitwarden server | GPL/AGPL plus Bitwarden License in `/bitwarden_license` (official FAQ) | https://raw.githubusercontent.com/bitwarden/server/main/LICENSE_FAQ.md |
| Oct 2024 SDK episode | Clients briefly depended on a restrictively-licensed SDK. Bitwarden called it a packaging bug, moved the SDK to GPL-3.0, renamed the old repo `sdk-secrets` | https://www.theregister.com/2024/11/04/bitwarden_gpls_password_manager/ ; https://phoronix.com/news/Bitwarden-Code-Cleared-Up |
| Vaultwarden | AGPL-3.0. "This project is not associated with Bitwarden or Bitwarden, Inc." Renamed from bitwarden_rs over "trademark/branding issues" | https://github.com/dani-garcia/vaultwarden |
| KeePassXC | "GPL-2 or GPL-3" | https://github.com/keepassxreboot/keepassxc |
| Proton (WebClients monorepo, includes Pass web app at `applications/pass`) | GPL-3.0 | https://github.com/ProtonMail/WebClients |
| Proton Pass extension and desktop source location and license | UNVERIFIED (Wikipedia says GPLv3 for Pass; I did not find the extension repo) | https://en.wikipedia.org/wiki/Proton_Pass |
| Passbolt browser extension | AGPL-3.0 | https://github.com/passbolt/passbolt_browser_extension |
| Helium (Dunton upstream) | GPL-3.0 for Helium's own code; BSD-3-Clause for imported ungoogled-chromium content | https://github.com/imputnet/helium |

Consequences:

- Dunton Browser already carries GPL-3.0 code from Helium. GPL in Bitwarden or KeePassXC clients is therefore not a new constraint on the browser binary. The "closed in parts" question is already answered by ADR-0027: the browser layer is copyleft; closed parts must live outside it (Runtime, cloud).
- AGPL (Vaultwarden, Passbolt) is a harder line. Linking AGPL code into a shipped product pulls network-use obligations. Avoid in the browser.
- The Bitwarden *name* is the real blocker for Shape A. Vaultwarden had to rename. A "Dunton with Bitwarden inside" needs a trademark agreement, not just a license.
- `sdk-internal` is GPL, but Bitwarden says it is unstable and unsupported. Building on it means chasing breaking changes with no contract.

### How others do it today

- Chromium-based desktop browsers (Chrome, Edge, Brave, Opera, Vivaldi) all ship Chromium's password manager. Third-party managers run as extensions. Bitwarden's own guide tells users to turn the built-in manager off because it "can interfere". https://bitwarden.com/help/disable-browser-autofill.md
- Nobody on desktop integrates a third-party manager below the extension layer for *passwords*. Below-extension integration exists only for **passkeys** through OS provider APIs (macOS, Windows) and for **Android autofill** in Chrome (next bullets).
- Chrome on Android: "Autofill using another service" setting lets an Android Autofill service replace Google Password Manager natively. Announced for Chrome 131; one localized version of the post says the timeline moved to Chrome 135. Which shipped: UNVERIFIED. https://android-developers.googleblog.com/2024/10/chrome-3p-autofill-services.html
- Chrome on macOS: the native passkey dialog routes to OS-registered providers (1Password, iCloud Keychain). Bitwarden issue #20973 reports that with Chrome 148 on macOS, "Chrome's native dialog routes requests to 1Password or iCloud Keychain" and the Bitwarden extension never gets the request. https://github.com/bitwarden/clients/issues/20973 ; https://github.com/bitwarden/clients/issues/20743. The exact Chrome version that added macOS third-party provider routing: UNVERIFIED.
- Extension passkey providers work by intercepting `navigator.credentials` in the page. Two such extensions cannot share a profile: "Chrome gives no reliable way for two password-manager extensions to intercept passkey requests in the same profile." https://www.1password.community/1password-at-home-31/1password-extension-breaks-bitwarden-passkey-support-24740
- Safari / Apple: third-party managers plug in through the Credential Provider Extension API on iOS, iPadOS, macOS and visionOS. https://www.1password.community/discussions/1password/lack-of-credential-provider-extension-implementation/159605
- Firefox: built-in manager; third parties via extensions only. (Common knowledge; no primary source fetched.)
- 1Password desktop ↔ extension: the app "verifies the browser's code signature" when the extension connects. Custom trusted browsers work on Mac only; ad-hoc signed browsers are rejected; "the developer would need to sign and notarize the app". https://support.1password.com/code-signature/ ; https://1password.community/discussion/146671/support-unsigned-custom-browsers. Orion waited years for 1Password support; Arc got it early; Kagi's browser "needs explicit signature verification from 1Password". https://1password.community/discussion/124112/support-for-orion-browser/p10
- Arc, Orion, Helium: no evidence of any below-extension manager integration. Helium's README does not mention passwords at all. https://github.com/imputnet/helium
- Windows 11: third-party passkey providers are a system feature. Packaged (MSIX) apps register as a provider; Windows Hello does user verification; the manager does storage and sync. Microsoft Learn ships a sample ("Contoso Passkey Manager"). 1Password shipped; Bitwarden in beta. GA date reported as the 11 Nov 2025 update (KB5068861) by secondary sources — UNVERIFIED against Microsoft release notes. https://learn.microsoft.com/windows/apps/develop/security/third-party ; https://www.bleepingcomputer.com/news/security/microsoft-testing-windows-11-support-for-third-party-passkeys/

### Platform hooks

Chromium password manager (https://chromium.googlesource.com/chromium/src/+/main/components/password_manager/README.md):

- Layered component: `core/` (no deps), `content/`, `ios/`. Chrome-specific UI lives in `chrome/browser/password_manager/`.
- `PasswordManagerClient` (1 per tab): "Abstracts operations that depend on the embedder environment". Manages settings, UI, and "provides access to the password store". Chrome's impl is `ChromePasswordManagerClient`.
- `PasswordManager` (1 per tab) owns form lifecycle. `PasswordFormManager` (1 per form) decides what to fill and whether to offer save/update.
- `PasswordManagerDriver` (1 per frame) is the browser↔renderer mojo endpoint. Renderer side: `PasswordAutofillAgent` fills credentials; `PasswordGenerationAgent` generates.
- `PasswordStoreBackend` (https://chromium.googlesource.com/chromium/src/+/main/components/password_manager/core/browser/password_store/password_store_backend.h): "The backend is used by the PasswordStore to interact with the storage in a platform-dependent way", "e.g. on Desktop, it calls a local database while on Android, it sends requests to a service". All methods async. Methods: `InitBackend`, `Shutdown`, `GetAllLoginsAsync`, `GetAutofillableLoginsAsync`, `GetGroupedMatchingLoginsAsync`, `AddLoginAsync`, `UpdateLoginAsync`, `RemoveLoginAsync`, `DisableAutoSignInForOriginsAsync`, `CreateSyncControllerDelegate`.

Reading: **the provider seam already exists in Chromium.** The Android backend proves a `PasswordStoreBackend` can be a remote service. A Dunton provider = one more `PasswordStoreBackend` + a small `PasswordManagerClient` change (which backend per Profile, where the chooser renders). Form parsing, fill, generation, save prompts, and the renderer agents stay upstream. This is the cheapest seam on a rebasing fork.

Native messaging and desktop IPC:

- Bitwarden biometrics: browser starts `desktop_proxy` (a native messaging host shipped with the desktop app). Flow: extension → proxy → desktop app → OS biometrics + OS secret store. Extension generates a public key and sends it via the proxy. Desktop app must be running and unlocked. Option "Require verification for browser integration". https://contributing.bitwarden.com/getting-started/clients/browser/biometric ; https://bitwarden.com/en-gb/help/biometrics.md. This IPC covers *unlock*, not fill. Bitwarden has no public desktop fill protocol.
- KeePassXC-Browser protocol: JSON messages encrypted with TweetNaCl box. Three key pairs (session host key, session client key, permanent identification key). `associate` returns an `id` the browser stores; `test-associate` re-checks it. Messages: `get-logins` (url, submitUrl, httpAuth → entries with login/name/password), `set-login`, `get-totp` (2.6.1+), `passkeys-get` and `passkeys-register` (2.7.7+, take WebAuthn options, return `PublicKeyCredential`). https://github.com/keepassxreboot/keepassxc-browser/blob/develop/keepassxc-protocol.md. This is a complete provider protocol: logins, save, TOTP, passkeys. Nothing else in the field is both public and complete.
- Dunton already rejects Native Messaging for the browser: "Dunton Browser ... uses direct typed IPC instead of Native Messaging" (`docs/DUNTON.md:74-76`; `docs/decisions/ADR-0011:83`). The extension's host manifests use "an exact `allowed_origins` list. Wildcards are never" used (`ADR-0011:68`).

Passkeys:

- macOS: third-party passkey providers via `ASCredentialProviderExtension`, available from macOS 14 / iOS 17 (secondary: https://www.corbado.com/blog/passkey-implementation-password-managers). Whether a non-Safari browser can call the system AutoFill provider for *passwords* (not passkeys): UNVERIFIED.
- Windows: plugin passkey providers (above).
- Chrome Signal API (passkey consistency) on desktop since Chrome 132. https://developer.chrome.com/blog/passkeys-signal-api
- FIDO Credential Exchange: **CXF 1.0 is a Proposed Standard** (2025-08-14) with errata 2026-03-09; editors from 1Password, Dashlane, Bitwarden. https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html ; https://fidoalliance.org/specs/cx/cxf-v1.0-ps-errata-20260309.html. **CXP is still a Working Draft** (2024-10-03) and says it is "not intended to be a basis for any implementations". https://fidoalliance.org/specs/cx/cxp-v1.0-wd-20241003.pdf. Shipped CXF/CXP import/export in Bitwarden or 1Password: UNVERIFIED.

### Dunton rules (file:line)

- Profile = "identity and security boundary: cookies, logins, autofill, certificates, extensions..." `docs/DUNTON.md:80`.
- "A Profile's identity and credentials never travel with Project context." `docs/DUNTON.md:92`.
- Spaces inherit the Profile's "passwords/passkeys" and never partition them. `docs/DUNTON.md:102-105`.
- "raw secrets, cookies, passkeys ... must not become portable canonical state." `docs/DUNTON.md:261`.
- "Secrets remain in an OS credential broker and are used by privileged tools without being shown to a model." `docs/DUNTON.md:334`.
- Runs: "Cookies and raw credentials never reach the model." `docs/features/browser-agent-runs/README.md:22-23`. A Run "never receives a raw DevTools endpoint, cookie store, Profile handle, or credential" (`:33-34`). `browser.fill`, `browser.submit`, `credential.use` "stay disabled until a later ADR authorizes them" (`:37-38`). The password manager is out of scope (`:46`).
- ADR-0033 floor: "a credential field ... still asks or denies"; "raw credential values never reach a model, and ... browser credential and cookie stores are never readable as files" (`docs/decisions/ADR-0033-run-permission-modes.md:44-48`).
- Private window: "saved passwords offerable on explicit use, nothing written back" (`docs/GLOSSARY.md:438-441`).
- Protected Profile: Locked or Hidden-and-locked; "opening authenticates first" (`docs/GLOSSARY.md:424-430`).
- Connection: "device-local credential references"; availability "does not give a Project, Craft, Skill, or agent permission to use it" (`docs/GLOSSARY.md:230-234`).
- ADR-0034: every model-using feature has exactly one AI Feature Switch under Answers or Acts (`docs/decisions/ADR-0034-browser-shape.md:34-45`).

## 3. Options compared

| | User value | Security | Licensing | Cost (build) | Cost (rebase) | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| **A. Bitwarden inside** | High for Bitwarden users; zero for 1Password/Apple users | High-privilege third-party code in the browser process; we ship their security fixes on our cadence | GPL OK (Helium is GPL); `sdk-internal` unstable + unsupported; `bitwarden_license/` and trademark need a deal | Very high: port Angular/TS clients or Rust SDK into Chromium; or embed the extension as a component extension (still extension-layer) | High: two upstreams (Helium + Bitwarden) | Trademark, API churn, user trust if we lag a CVE |
| **B. Other OSS vault inside** (KeePassXC, Proton Pass, Passbolt, Vaultwarden server) | Medium; each locks out other users | Same as A; AGPL options add obligations | KeePassXC GPL OK; Passbolt/Vaultwarden AGPL — avoid | High | High | Same as A, smaller brands |
| **B'. Chromium store hardened** (Profile-bound, Protected-Profile unlock) | Medium; it is what every Chromium browser has, made safer | Known code, upstream-maintained; local only | Chromium BSD | Low | Low (config + small patches) | Sync story is ours to build |
| **C. Provider seam** (built-in + OS providers + KeePassXC + extension managers) | High: everyone keeps their manager; Dunton owns the UI | Fill UI in chrome; one chooser; no competing content scripts; provider code runs out-of-process | Protocols only; no code bundling | Medium: 1 backend impl + client patch + chrome UI + IPC | Medium: patch sits on a stable upstream interface | Managers may not adopt; must keep extension path working |

## 4. Recommended design

Components and where they live:

1. **Chromium patch (Helium fork), small and interface-shaped.**
   - `DuntonPasswordStoreBackend : PasswordStoreBackend`. Routes reads/writes to the Profile's selected provider. Default provider delegates to the upstream LoginDatabase backend (no behaviour change for "Just a browser" shape).
   - `DuntonPasswordManagerClient` override points: which backend for this Profile; where the chooser renders; refuse fill in Private windows until explicit use (GLOSSARY § Private window).
   - WebAuthn: route `navigator.credentials` through the OS provider on macOS/Windows where present; else through the selected provider's `passkeys-get/register`; else built-in. One chooser, drawn in browser chrome.
   - Keep upstream form parsing, `PasswordAutofillAgent`, generation, save bubbles. We change *where credentials come from* and *where the chooser is drawn*, not how forms are read.

2. **Dunton Runtime (outside the browser binary; can be non-GPL).**
   - **Provider host**: one process per provider type, talking typed IPC to the browser (ADR-0011: typed IPC, not Native Messaging). Providers: `builtin`, `os-autofill` (macOS AutoFill / Windows plugin passkeys), `keepassxc` (speaks KeePassXC-Browser protocol over its socket), later `bitwarden-desktop` if Bitwarden publishes a fill protocol.
   - **Vault binding record**: per Profile, `provider`, device-local handle, unlock policy. Stored in the OS credential broker (DUNTON.md:334). Never portable (DUNTON.md:261).
   - **Receipts**: every fill, save, passkey ceremony, and `credential.use` writes a receipt with origin, provider, Profile, Run (if any). Never the value.

3. **Extension (Dunton for Chrome)**: unchanged. It cannot reach the seam. It keeps the existing extension-manager world. Document this gap in `docs/product/06`.

4. **OS**: Dunton is **code-signed and notarized** on macOS and signed on Windows so 1Password's signature check accepts it. That one packaging decision makes the biggest manager work with no code.

Provider seam shape (typed IPC, one method per Chromium backend call):

```
provider.capabilities()        -> {logins, save, totp, passkeys, generate}
provider.unlock(profile)       -> ok | needs-user-presence
provider.logins(origin, realm) -> [ {id, username, has_totp} ]      // no secret
provider.fill(id, frame, field)-> receipt                           // secret goes browser→renderer only
provider.save(origin, draft)   -> receipt
provider.totp(id)              -> receipt (value typed into field by browser)
provider.passkey.get(options)  -> PublicKeyCredential
provider.passkey.create(opts)  -> PublicKeyCredential
```

The secret value crosses exactly one hop: provider process → browser process → renderer fill. It never enters Runtime state, Project state, a Thread, or a model.

Profile ↔ vault: **one selected provider per Profile**, many Profiles may point at the same provider with different accounts. Spaces inherit it (DUNTON.md:102). Projects never reference it. Unlock follows Protected Profile unlock: unlocking the Profile may unlock the provider; locking locks both.

What "first-class" buys, ranked by value:

1. Chooser and save prompt in browser chrome, not injected into the page. Kills clickjacking and phishing overlays that target in-page popups.
2. No content script in every page from the manager. Faster, fewer conflicts, no two-extension passkey fight.
3. One passkey chooser across built-in, OS, and external providers.
4. Per-Profile binding and lock tied to Protected Profile.
5. TOTP typed by the browser.
6. Receipts for every credential use (needed for Runs anyway).
7. Breach checks, password-change flows, sharing: provider features, surfaced through capabilities later. Low priority.

## 5. Agent Runs: safe `credential.use`

Do it, but late and narrow. The model never needs the value; it needs the *effect* (a logged-in page).

- **Verb**: `credential.use(origin, field_ref)`. Not `credential.read`. There is no read verb, ever.
- **Grant**: per-origin, per-Run, explicit human approval in Dunton UI (ADR-0033 § 5: only the local user). Default off. Not covered by Full access.
- **Switch**: lives under the Acts master (ADR-0034). Off in "Just a browser".
- **Flow**: Run asks → Runtime checks Grant + Lease target → browser shows an approval card in chrome naming origin, account label, Run → user approves → provider fills via `PasswordAutofillAgent` → receipt to Run with `{origin, account_label, filled: true}`.
- **Blind spots closed**: after a fill, `browser.read_visible` masks password-type fields and any field the browser filled this way. The Run cannot read the DOM value. Submission stays a separate verb (`browser.submit`) with its own gate.
- **Never**: fill in Private windows; fill when the origin differs from the credential's realm (PSL rules only); fill on a page with a captcha or payment field without a fresh gesture; let a Worker Run inherit a `credential.use` Grant wider than its parent.
- **TOTP**: same verb and gate. Value typed by the browser.
- **Passkeys**: a passkey ceremony needs user presence by design (OS or provider prompt). A Run may *trigger* it; the human completes it. No silent passkey use.

## 6. Open decisions for the founder

- **D-1 First external provider.** A) KeePassXC via its public protocol (proof-of-seam, small user base). B) Bitwarden via its extension only, invest in a joint protocol later. C) Both, KeePassXC first.
- **D-2 Built-in store sync.** A) Local only, forever. B) Dunton-run encrypted sync later. C) Defer; let external providers own sync.
- **D-3 Signing and notarization now.** A) Yes, in the next Helium baseline (unlocks 1Password). B) Later.
- **D-4 `credential.use` timing.** A) Design ADR now, ship after seam v1. B) Never; Runs stay read-only forever. C) Ship with passkeys only (human presence built in).
- **D-5 Private windows.** A) No provider fill at all. B) Explicit-use only (current glossary). C) Same as normal windows.

## 7. First spike

Goal: prove the seam is small and survives a rebase.

1. In the Helium fork, add `DuntonPasswordStoreBackend` implementing `PasswordStoreBackend`, selected by a flag. Delegate to the upstream backend by default.
2. Implement the `keepassxc` provider in a Runtime process: association, `get-logins`, `set-login`, `get-totp`. Browser ↔ provider over typed IPC.
3. Draw the account chooser in browser chrome (not in-page) for one test site.
4. Measure: lines of patch, files touched, build time delta, and time to rebase across one Helium upstream bump.
5. Pass criteria: patch < ~1.5k lines; rebase < 1 day; fill works on 3 known sites; no content script added.

If the backend seam needs deep `PasswordManagerClient` surgery, stop and reconsider B' (built-in only) plus OS passkey providers.

## UNVERIFIED list

- Proton Pass extension/desktop source repo and license.
- Whether Chrome Android third-party autofill shipped in 131 or 135.
- Exact Chrome version that added macOS third-party passkey provider routing in its native dialog.
- Windows plugin passkey GA date (KB5068861, 11 Nov 2025) from secondary sources only.
- Whether non-Safari browsers can call macOS AutoFill providers for passwords (not passkeys).
- Whether Bitwarden or 1Password ship CXF/CXP import/export today.
- Firefox and Safari details stated from general knowledge, not fetched.
