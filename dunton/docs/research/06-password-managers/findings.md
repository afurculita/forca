---
title: Dunton — Password Managers as First-Class Citizens (findings)
type: research-findings
app: dunton
round: "06"
status: awaiting decision
created: 2026-10-28
inputs: [prompt.md, fable.md, astra.md]
tags: [research, browser, passwords, passkeys, autofill, bitwarden, security]
---

# Password managers in Dunton — merged findings

Two researchers answered `prompt.md` blind: Fable (`fable.md`) and Astra (`astra.md`).
This file merges them. Conflicts were checked against primary sources on 2026-10-28.
Nothing was built or tested. Costs are estimates, not measurements.

## 1. Verdict

1. Build **Shape C, in stages**: Dunton owns the fill chooser, save prompts and passkey choice. External managers stay the vault. Both reports agree.
2. Do **not** bundle or fork Bitwarden (A). Do **not** ship another vault (B). Both reports agree.
3. Stage 0: make existing manager extensions work well. Sign and notarize Dunton so 1Password's desktop app trusts it.
4. Stage 1: a narrow browser-owned chooser plus an isolated broker process, proved with **KeePassXC** (the only public, complete provider protocol).
5. Stage 2: OS passkey providers (Apple browser passkey API, Windows plugin providers). Stage 3: ask Bitwarden for the desktop integration it already gives DuckDuckGo.
6. Do **not** re-enable Chromium's built-in store by default. Helium turns it off on purpose. That is a separate founder choice.
7. Agent Runs: keep `credential.use` **disabled** for passwords and TOTP. Offer a human sign-in handoff. A passkey-only design can come later in its own ADR.
8. First proof: one KeePassXC fill through a browser-drawn chooser on a pinned Helium build, with a measured patch size and rebase time (§ 8).

## 2. Where they agree / where they differ

They agree on: Shape C; no Bitwarden fork; no new vault; KeePassXC as the technical proof; one provider per Profile; Projects never carry credentials; secrets never reach a model; passkeys need human presence.

| # | Topic | Fable | Astra | Adopted | Why |
|---|---|---|---|---|---|
| 1 | First provider | Chromium's built-in store, hardened, on day one (`fable.md:17-18`) | Reliable support for existing extensions first (`astra.md:9`) | **Astra** | Helium force-disables the built-in store and passkey saving, even against enterprise policy ([patch](https://github.com/imputnet/helium/blob/main/patches/helium/core/disable-password-manager.patch)). Re-enabling it is a product reversal, not "no behaviour change" (`fable.md:115` is wrong for Helium). |
| 2 | `credential.use` for Runs | Safe with a per-origin, per-Run, human-approved grant; mask filled fields (`fable.md:156-167`) | Keep password and TOTP disabled; passkeys maybe later (`astra.md:230-258`) | **Astra** | Once filled, the page owns the password. A hostile page can echo it into visible text, titles or URLs. Masking the field does not keep the "model never sees it" promise (`astra.md:249`). Fable's grant rules are kept for the later passkey ADR. |
| 3 | Order after KeePassXC | Bitwarden and 1Password via their extensions; Bitwarden "has no public desktop fill protocol" (`fable.md:18,76`) | Pursue a supported Bitwarden desktop integration next (`astra.md:11`) | **Astra, with Fable's caveat** | DuckDuckGo for Mac fills, creates and updates logins from the Bitwarden desktop app, no extension ([Bitwarden help](https://bitwarden.com/help/duckduckgo-macos-browser-integration/)). So a desktop path exists. It is not a published protocol, so it needs Bitwarden's agreement (UNVERIFIED that they would offer it). |
| 4 | 1Password code signing | 1Password checks the browser's signature; ad-hoc rejected; Mac only (`fable.md:58`) | Never bypass signature checks (`astra.md:228`) | **Fable, corrected** | Official doc: Mac needs a browser "code signed by Apple" in Applications; Windows needs signed or Program Files; Linux uses an allow-list file; works on all three ([1Password](https://support.1password.com/additional-browsers/)). "Mac only" is wrong. Ad-hoc rejection comes from 1Password staff forum posts, not docs ([forum](https://www.1password.community/1password-at-home-31/support-unsigned-custom-browsers-14851)). |
| 5 | Seam shape | One more `PasswordStoreBackend` (`fable.md:70-72,115`) | Do not swap the whole store; hook suggest, use, save (`astra.md:81,180`) | **Astra** | `PasswordStoreBackend` needs `GetAllLoginsAsync` and a sync delegate (`fable.md:70`). KeePassXC only answers URL-matched lookups (`fable.md:77`). Faking a full database adds behaviour no provider supports. The spike confirms the exact hook point. |
| 6 | Does the adapter see secrets? | `logins` returns no secret (`fable.md:134`) | KeePassXC `get-logins` returns passwords for all matches (`astra.md:94,178`) | **Astra** | The protocol returns passwords ([protocol](https://github.com/keepassxreboot/keepassxc-browser/blob/develop/keepassxc-protocol.md)). The UI can be metadata-only. The broker cannot. It must drop unused values fast. |
| 7 | Profile lock vs provider lock | Profile unlock may unlock provider; locking locks both (`fable.md:144`) | Separate; locking a Profile must not lock a shared app other Profiles use (`astra.md:190`) | **Astra** | One KeePassXC or Bitwarden app serves the whole device. Locking it from one Profile would break another. |
| 8 | `sdk-internal` license | GPL-3.0 (`fable.md:31`) | GPLv3 **or** SDK License v2; `bitwarden_license` dirs SDK-only (`astra.md:38`) | **Astra** | Verified in the [LICENSE file](https://raw.githubusercontent.com/bitwarden/sdk-internal/main/LICENSE). |
| 9 | Bitwarden server license | "GPL/AGPL" (`fable.md:33`) | AGPLv3 default, Bitwarden License in one dir (`astra.md:39`) | **Astra** | Verified in [server LICENSE.txt](https://raw.githubusercontent.com/bitwarden/server/main/LICENSE.txt). |
| 10 | Below-extension integration on desktop | "Nobody" for passwords (`fable.md:52`) | DuckDuckGo + Bitwarden is a real one (`astra.md:67`) | **Astra** | See row 3. |
| 11 | Cost | Patch < ~1.5k lines, rebase < 1 day (targets) (`fable.md:185`) | Staged C ≈ 4–8 engineer-months, 0.5–1 engineer ongoing (`astra.md:127-129`) | **Both, labelled** | They measure different things. Fable's are spike pass lines. Astra's are delivery estimates. Neither is measured. |
| 12 | Build state | Not mentioned | Browser code paused; old Helium builds deleted (`astra.md:29`, citing `docs/STATUS.md:178,193`, `TRACKER.md:41,50`) | **Astra** | The spike needs a reproducible Helium build first. That is a hidden dependency in Fable's plan. |

## 3. Facts

Each fact has a source. "Verified" means checked against the primary source on 2026-10-28.

### Dunton rules

- The Profile is the identity and security boundary. It owns logins, autofill and passwords/passkeys. `docs/DUNTON.md:80`
- Project context never carries Profile credentials. `docs/DUNTON.md:92`
- Raw secrets and passkeys must not become portable state. `docs/DUNTON.md:261`
- Secrets stay in an OS credential broker and are never shown to a model. `docs/DUNTON.md:334`
- The browser uses direct typed IPC, not Native Messaging. `docs/DUNTON.md:75`; `docs/decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md:83`
- `browser.fill`, `browser.submit` and `credential.use` stay disabled until a later ADR. The password manager is out of scope. `docs/features/browser-agent-runs/README.md:37-38,46`
- Full access never lowers the floor: a credential field still asks or denies. `docs/decisions/ADR-0033-run-permission-modes.md:42-51`
- Private window: saved passwords offered on explicit use, nothing written back. `docs/GLOSSARY.md:440`
- ADR-0034 (browser shape, AI switches) is still **Proposed**. `docs/decisions/ADR-0034-browser-shape.md:3`
- The Dunton for Chrome extension never collects passwords or form values. `docs/product/08-dunton-for-chrome-mvp.md:89` (Astra's citation)

### Licensing

| Thing | License | Source |
|---|---|---|
| Bitwarden clients | GPL-3.0, except `/bitwarden_license` (Bitwarden License) | [LICENSE.txt](https://raw.githubusercontent.com/bitwarden/clients/main/LICENSE.txt) |
| Bitwarden `sdk-internal` | Verified: "your choice of GPL v3.0 OR" the SDK license; `bitwarden_license` dirs are SDK-license only | [LICENSE](https://raw.githubusercontent.com/bitwarden/sdk-internal/main/LICENSE) |
| `sdk-internal` status | Verified: "not intended for public use and is not supported"; interface "unstable and will change without warning" | [README](https://github.com/bitwarden/sdk-internal) |
| SDK License v2 | Forbids giving a "Compatible Application" to third parties under that license | [LICENSE_SDK.txt](https://raw.githubusercontent.com/bitwarden/sdk-internal/main/LICENSE_SDK.txt) |
| Bitwarden server | Verified: AGPL-3.0 default; Bitwarden License v1 only in `/bitwarden_license` | [LICENSE.txt](https://raw.githubusercontent.com/bitwarden/server/main/LICENSE.txt) |
| Bitwarden trademark | Separate from code license; a branded fork must not imply endorsement | [Trademark guidelines](https://github.com/bitwarden/server/blob/main/TRADEMARK_GUIDELINES.md) |
| Vaultwarden | AGPL-3.0; renamed from bitwarden_rs over branding | [repo](https://github.com/dani-garcia/vaultwarden) |
| KeePassXC / KeePassXC-Browser | GPL-2 or GPL-3 / GPL-3.0 | [COPYING](https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/COPYING), [extension](https://raw.githubusercontent.com/keepassxreboot/keepassxc-browser/develop/LICENSE) |
| Proton Pass | GPL-3.0 (WebClients monorepo, `applications/pass-extension`) | [manifest](https://github.com/ProtonMail/WebClients/blob/main/applications/pass-extension/package.json) |
| Passbolt | AGPL-3.0; no trademark grant | [extension](https://github.com/passbolt/passbolt_browser_extension#license) |
| Helium | GPL-3.0 for its own code; Chromium is BSD-style | [Helium](https://github.com/imputnet/helium#license) |

What this means: Dunton's browser is already GPL through Helium (`ADR-0027:98`, per `astra.md:27`). GPL clients add no new duty to the binary. AGPL code (Vaultwarden, Passbolt) is a harder line. The Bitwarden **name** needs a deal, not just a license.

### How others do it

- Chrome, Edge, Brave, Opera, Vivaldi ship Chromium's own store. Third-party managers run as extensions. [Vivaldi](https://help.vivaldi.com/desktop/privacy/password-management/), [Bitwarden: turn off built-in](https://bitwarden.com/help/disable-browser-autofill.md)
- **Helium disables its built-in manager.** Verified: the patch sets `kCredentialsEnableService` and `kCredentialsEnablePasskeys` to false. It adds a policy handler to "keep credential saving disabled regardless of user or enterprise settings." [patch](https://github.com/imputnet/helium/blob/main/patches/helium/core/disable-password-manager.patch)
- Helium's maintainer: "we are building a browser, not a password manager." Points users to Bitwarden and Proton Pass. [issue #1115](https://github.com/imputnet/helium/issues/1115)
- **DuckDuckGo for Mac + Bitwarden** is the only verified desktop browser that uses a third-party vault without an extension. Verified: needs the Bitwarden desktop app installed and unlocked; fills, creates and updates logins; user approves pairing in Bitwarden; not in the Mac App Store build. Passkeys and TOTP not mentioned. [Bitwarden help](https://bitwarden.com/help/duckduckgo-macos-browser-integration/)
- Chrome on Android: "Autofill using another service" lets an Android autofill service replace Google's. Google moved it from Chrome 131 to **Chrome 135** (stable 1 April 2025). [Feb 2025 update](https://android-developers.googleblog.com/2025/02/chrome-3p-autofill-services-update.html), [Chrome help](https://support.google.com/chrome/answer/142893?co=GENIE.Platform%3DAndroid&hl=en)
- Two passkey-intercepting extensions conflict in one Chrome profile. On Chrome 148 / macOS 15.7.3, Chrome's own dialog routes to 1Password or iCloud Keychain; Bitwarden never sees the request. Bitwarden closed it "not planned" (24 Sep 2026), saying provider choice "would need to be implemented as a browser feature." [bitwarden/clients#20973](https://github.com/bitwarden/clients/issues/20973). This is direct support for Dunton owning the chooser.
- Safari: managers plug in through Apple credential provider extensions. [Apple security guide](https://support.apple.com/guide/security/credential-provider-extensions-sec6319ac7b9/1/web/1)
- 1Password's macOS AutoFill works in Safari. Its page names no other browser. Needs macOS 14+. [1Password](https://support.1password.com/macos-autofill/)
- Firefox's built-in manager does not store passkeys. [Mozilla](https://support.mozilla.org/dsb/kb/usernames-and-passwords-are-not-saved)
- Orion: Keychain-backed store plus extensions; 1Password needs its extension. [Kagi](https://help.kagi.com/orion/features/password-management.html)

### 1Password desktop trust

- Verified: custom browsers work on Mac, Windows and Linux. Mac: "code signed by Apple" and in Applications. Windows: code signed, or installed in Program Files. Linux: binary name in `/etc/1password/custom_allowed_browsers`. The extension must install from the Chrome Web Store. [1Password](https://support.1password.com/additional-browsers/)
- Ad-hoc signed browsers are rejected; the developer must sign and notarize. Source: 1Password staff forum posts, not official docs. [forum](https://www.1password.community/1password-at-home-31/support-unsigned-custom-browsers-14851)
- Chromium is unsigned, so 1Password cannot verify it. [1Password](https://support.1password.com/code-signature/)

### Platform hooks

- Chromium: `PasswordManagerClient` (per tab, embedder-specific UI and store access), `PasswordManager` and `PasswordFormManager` (form lifecycle), `PasswordManagerDriver` (per frame) to renderer `PasswordAutofillAgent`. [README](https://chromium.googlesource.com/chromium/src/+/main/components/password_manager/README.md)
- `PasswordStoreBackend` is async and platform-swappable (Android uses a remote service). Its methods include `GetAllLoginsAsync` and `CreateSyncControllerDelegate`. [header](https://chromium.googlesource.com/chromium/src/+/main/components/password_manager/core/browser/password_store/password_store_backend.h)
- Native fill still hands the password to the page. Chromium has frame and origin fill rules an adapter must keep. [autofill across iframes](https://chromium.googlesource.com/chromium/src/+/main/docs/security/autofill-across-iframes.md)
- KeePassXC-Browser protocol: NaCl-box encrypted JSON; `associate`, `get-logins`, `set-login`, `get-totp` (2.6.1+), `passkeys-get` / `passkeys-register` (2.7.7+). [protocol](https://github.com/keepassxreboot/keepassxc-browser/blob/develop/keepassxc-protocol.md)
- Bitwarden's native messaging bridge covers biometric **unlock** only. [Bitwarden contributing](https://contributing.bitwarden.com/getting-started/clients/browser/biometric)
- **Apple browser passkeys.** Verified: `ASAuthorizationWebBrowserPublicKeyCredentialManager` (macOS 13.3+) "works with passkeys stored on the keychain or managed by third-party credential managers." It needs the `web-browser.public-key-credential` entitlement. Apple reviews each request. [guide](https://developer.apple.com/documentation/authenticationservices/passkey-use-in-web-browsers), [entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.web-browser.public-key-credential)
- **Apple password save.** Verified: `ASCredentialDataManager` (macOS 26.2+) submits new or updated credentials "to any credential manager enabled on the system." It does not report success. [docs](https://developer.apple.com/documentation/authenticationservices/ascredentialdatamanager)
- **Apple password lookup for non-Safari browsers: UNVERIFIED.** No API found that lets a browser ask AutoFill providers for passwords for any website. Passkeys yes; passwords, save only.
- **Windows plugin passkey providers.** Generally available with the Windows 11 November 2025 security update. [Microsoft IT Pro blog](https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-11-expands-passkey-manager-support/4467572) (page body read via search excerpt). KB5068861 is named only by secondary sources ([lecrabeinfo](https://lecrabeinfo.net/actualites/windows-11-les-gestionnaires-de-cles-dacces-passkeys-tiers-sont-desormais-pris-en-charge-dont-1password-et-bitwarden/)). Passkeys only, not passwords. [sample](https://github.com/microsoft/Windows-classic-samples/tree/main/Samples/PasskeyManager)
- **Chrome desktop routing to third-party passkey providers on macOS:** observed in Chrome 148 (#20973 above). The version that added it: **UNVERIFIED**.
- FIDO CXF 1.0 is a Proposed Standard (errata March 2026). CXP is a Working Draft. They are for migration, not live fill. [CXF](https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html), [FIDO index](https://fidoalliance.org/download-credential-exchange-specifications/). Bitwarden import from Safari via exchange: [Bitwarden](https://bitwarden.com/help/import-from-safari/) (Astra's citation, not re-checked).
- Browser-owned UI matters: USENIX Security 2025 phished extension unlock screens that users mistook for web pages. [USENIX](https://www.usenix.org/conference/usenixsecurity25/presentation/anliker)

## 4. Options compared

| Option | User value | Security | Licensing | Cost | Risk |
|---|---|---|---|---|---|
| **A. Bitwarden inside** (fork or embed) | High for Bitwarden users only | Third-party vault code in a privileged place; their CVEs ship on our cadence | GPL code usable; SDK unsupported; trademark needs a deal | 6–12+ engineer-months (Astra) | Two upstreams; SDK churn; fix lag |
| **B. Other OSS vault inside** | One ecosystem only | Same as A; AGPL adds duties | KeePassXC GPL fine; Passbolt/Vaultwarden AGPL | 6–12+ engineer-months | We become a password-manager maintainer |
| **B'. Re-enable Chromium store** | Works with no other app | Known upstream code; we own storage, recovery, sync | BSD inside GPL | 3–6+ engineer-months for local only (Astra) | Reverses Helium's choice; sync is ours |
| **C. Staged provider seam** (recommended) | Everyone keeps their vault; one trusted chooser | Narrow browser patch; broker out of process; provider keeps the vault | Protocols, no bundled vault code | 4–8 engineer-months for one platform and provider (Astra) | Managers may not join; rebase burden |

All costs are unmeasured estimates.

## 5. Recommended design

**Components and where they live**

| Part | Where | Job |
|---|---|---|
| Chooser and save prompt | Small Chromium patch on Helium | Drawn in browser chrome. Shows Profile, provider, account and destination. Page CSS cannot touch it. |
| Target check and fill | Browser core | Re-check top frame, frame origin, live document and field right before fill. Reuse Chromium form parsing and `PasswordAutofillAgent`. |
| Credential broker | Separate Dunton process | Talks typed IPC to the browser. Pairs with providers. Holds secrets briefly. Never logs them. |
| Providers | Outside Dunton | KeePassXC app first. Then Apple and Windows passkey providers. Then Bitwarden desktop if Bitwarden agrees. |
| Pairing keys, binding record | OS credential broker | One record per Profile: provider, account, vault scope. Never portable. |
| Receipts | Dunton Runtime | Origin, provider, Profile, outcome. Never the value. |
| Extensions | Unchanged | Manager extensions keep working. Dunton for Chrome gets no password access. |

**Provider seam** (private and versioned; freeze only after two real providers):

```
capabilities()            -> {logins, save, update, totp, passkeys}
connect(profile) / disconnect(profile)
suggest(target)           -> [{handle, account_label}]   // no secret leaves the broker
use(handle, target)       -> receipt                     // fresh target check, one redemption
save(target, draft) / update(handle, draft)              // separately confirmed
cancel() / invalidate(profile|target)                    // on navigate, lock, disconnect
```

No bulk export in the fill interface. Migration (CXF) is a separate, user-started flow.

**Rules**

- One provider per Profile at first, with a chosen account and vault scope. Several Profiles may share one vault; show that.
- Profile lock cancels pending work and revokes handles. It does not lock the provider app.
- Private windows: fill on explicit use only. No save prompts. Handles die with the session. Guest gets nothing.
- Signing: Developer ID sign and notarize on macOS; sign on Windows. Never bypass a provider's signature check or pretend to be another browser.

**Threat model, in short:** malicious pages, compromised renderers, local processes impersonating the broker, compromised provider updates, prompt-injected Runs. Controls: browser-drawn UI; fresh target checks; authenticated IPC with replay protection; broker out of the browser process; a kill switch per provider that never erases the vault; no secrets in logs, crash dumps, telemetry or screenshots (`astra.md:216-228`).

**Never:** expose a `getSecret` tool, scrape vault files, widen the Chrome extension's permissions, or ship a vault fork.

## 6. Agent Runs

Keep `credential.use` **disabled** for passwords and TOTP. Reason: after a fill, the page holds the password. A hostile page can copy it anywhere the model later reads. No field masking closes that hole (`astra.md:249`).

Offer a **human sign-in handoff** now. The Run pauses, the person signs in, the Run resumes with a bounded status.

A later ADR may allow **passkey sign-in triggered by a Run**:

- Verb `credential.use(target)` only. No read verb, ever (`fable.md:160`).
- Per-origin, per-Run grant. Approved by the local person in browser chrome. Not covered by Full access (`fable.md:161`, ADR-0033:42).
- Lives under the Acts switch (ADR-0034, still Proposed).
- The provider does its own user verification. One redemption, bound to target and expiry.
- The Run gets a status and a receipt. No assertion, cookie or token.
- Signing in never authorizes purchases, messages, password changes or exports (`astra.md:258`).

## 7. Open decisions for the founder

- **D-1 Product shape.** A) Bundle Bitwarden. B) Own a vault. **C) Staged provider seam — recommended.**
- **D-2 First native provider.** **A) KeePassXC for the proof — recommended.** B) Bitwarden desktop partnership first. C) OS passkeys only.
- **D-3 Built-in store.** **A) Keep Helium's off switch; no Dunton vault — recommended.** B) Re-enable a local Chromium store as a fallback. C) Build a synced Dunton vault.
- **D-4 Signing and Apple entitlement.** **A) Sign and notarize from the first distributed build, and request Apple's browser passkey entitlement now — recommended.** B) Sign later. C) Never distribute signed builds on Mac.
- **D-5 Profile and unlock.** **A) One provider per Profile; separate unlocks — recommended.** B) Profile unlock also unlocks the provider. C) Several providers per Profile.
- **D-6 Agent credentials.** **A) Disabled now; human handoff; passkey-only ADR later — recommended.** B) Password fill under a per-Run grant (Fable's design). C) Never, for any credential.
- **D-7 Broker custody.** **A) ADR says an approved external vault behind Dunton's broker meets `DUNTON.md:334` — recommended.** B) OS-native stores only. C) Defer native work until the constitution is clarified.
- **D-8 Private windows.** A) No provider fill. **B) Explicit use only, no save prompts — recommended.** C) Same as normal windows.

### Founder answers (2026-10-28)

- **D-1 → C.** Staged provider seam.
- **D-4 → B, sign later.** Consequence: Stage 0's 1Password desktop trust and the Apple browser passkey entitlement wait until signing starts. Apple reviews entitlement requests one by one, so file the request before Stage 2 is due. The KeePassXC spike does not need signing.
- **D-6 → A.** `credential.use` stays off for passwords and TOTP; human sign-in handoff; passkey-only ADR later.
- **D-3 → open.** Founder asked why Helium disables the store. Answer: scope only. Maintainer, [#109](https://github.com/imputnet/helium/issues/109) (25 Sep 2025, closed "not planned", no reason) and [#1115](https://github.com/imputnet/helium/issues/1115) (19 Mar 2026): "there are other projects that do it well and have people that focus specifically on making password managers… we are building a browser, not a password manager." No security reason is given. Inference, not stated by Helium: with Google sync removed, a built-in store would be single-device.
- **D-3 → C, on by default, local** (against the recommendation; founder choice after the Helium answer). Consequences for the design:
  - Drop Helium's `disable-password-manager.patch`. Respect user and enterprise policy again. One more patch to carry on every Helium rebase.
  - The built-in store is the **default provider behind the seam**, not a parallel system. Choosing an external provider for a Profile turns built-in fill off for that Profile, so there is never a second fill menu (the problem in bitwarden/clients#20973).
  - Single device, no sync. Dunton owns its export (CSV now, CXF later), recovery story and support.
  - The § 8 spike keeps its scope (KeePassXC, no built-in store); a second check confirms the built-in store routes through the same chooser.
  - UNVERIFIED: where Chromium saves passkeys on macOS with Google services removed (iCloud Keychain or not at all). Check before turning `kCredentialsEnablePasskeys` on.
- D-2, D-5, D-7, D-8: not yet answered.

## 8. First spike

**Question:** Can a small Helium patch show a browser-drawn chooser fed by KeePassXC and fill one login safely?

**Needs first:** a reproducible, pinned Helium build on macOS Apple Silicon (old builds were deleted, `astra.md:29`).

**Scope:** one KeePassXC install, synthetic logins, two Profiles, five local HTTPS test pages. No real accounts, no agent, no built-in store.

**Steps**

1. Record the Helium revision. Read its password-disablement patch.
2. Add a broker process that pairs with KeePassXC and calls `get-logins`.
3. Hook Chromium at the suggestion and fill points. Draw the chooser in browser chrome.
4. Fill one chosen login through `PasswordAutofillAgent`.
5. Run the adversarial cases. Grep all logs and crash output for the synthetic secrets.
6. Rebase the patch onto the next Helium release.

**Pass (all must hold)**

| Measure | Pass |
|---|---|
| Patch size | ≤ 1,500 changed lines in ≤ 15 Chromium files |
| Correct fills | 3 of 3 normal test pages |
| Wrong fills | 0 of 5 attacks: wrong origin, cross-origin iframe, hidden field, navigate during unlock, Profile B completing Profile A's request |
| Secret leaks | 0 grep hits for synthetic secrets in logs, crash dumps, Runtime messages |
| Page touching chooser | 0 (page script cannot read or restyle it) |
| Rebase | ≤ 1 working day of manual fixes |
| Timebox | ≤ 10 working days after the build exists |

**Fail:** any wrong fill, any leak, or patch over 1,500 lines. Then stop native work. Keep extensions. Reconsider OS passkeys only.

Before calling the seam provider-neutral, repeat the core flow with a second real provider.

## UNVERIFIED

- Whether Bitwarden would offer its DuckDuckGo-style desktop integration to Dunton.
- The Chrome version that first routed macOS passkeys to third-party providers (seen in Chrome 148).
- Any API letting a non-Safari macOS browser read passwords from AutoFill providers.
- 1Password's ad-hoc rejection rests on staff forum posts, not official docs.
- KB5068861 as the Windows GA update (secondary sources only; Microsoft names "November 2025 security update").
- Whether Dunton can get Apple's browser passkey entitlement.
- Bitwarden's Windows passkey plugin status (named a launch partner by secondary sources).
- Proton Pass native provider interface: none found.
- `docs/STATUS.md` and `TRACKER.md` line numbers are Astra's; not re-read here.
