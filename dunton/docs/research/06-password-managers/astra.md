# Dunton — Password managers as first-class citizens

Research round 06 · 28 October 2026  
Source research only. No browser integration was built or tested. Recommendations below are proposals, not accepted Dunton contracts.

## 1. Verdict

- **Choose C, implemented gradually:** a browser-owned credential interface with adapters for supported providers.
- Start with reliable support for users’ existing password-manager extensions.
- Prove native integration with an external KeePassXC app; keep vault storage and cryptography with the provider.
- Pursue a supported Bitwarden desktop integration next. Do not start by embedding `sdk-internal`.
- Use OS passkey-provider mechanisms separately from password filling.
- Bind access to Profiles. Projects carry no credentials or vault authority.
- Keep password and TOTP `credential.use` disabled. Consider human-approved passkey sign-in through a later ADR.
- **First proof:** one native fill flow on a pinned Helium build, with two Profiles, explicit approval, cancellation, and adversarial navigation tests.

## 2. Facts

### Dunton constraints that change the answer

| Verified fact | Consequence |
|---|---|
| Profiles own identity and browser security state. Same-Profile spaces share passwords and passkeys. Project context never carries Profile credentials. [Constitution:80](/Users/afurculita/Developer/dunton/docs/DUNTON.md:80) | A vault belongs to a Profile-level configuration, never to a Project or space. |
| Secrets remain behind an OS credential broker and never reach a model. Raw secrets and passkeys cannot enter portable state. [Constitution:261](/Users/afurculita/Developer/dunton/docs/DUNTON.md:261), [334](/Users/afurculita/Developer/dunton/docs/DUNTON.md:334) | Provider integration needs a privileged, local credential path outside Project data and agent messages. |
| Browser Runs currently exclude the password manager. `credential.use`, `browser.fill`, and `browser.submit` remain disabled pending a later ADR. Full access does not enable them. [Run charter:25](/Users/afurculita/Developer/dunton/docs/features/browser-agent-runs/README.md:25), [ADR-0033:42](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0033-run-permission-modes.md:42) | This research does not authorize agent login or form submission. |
| Private windows may offer saved passwords on explicit use. Guest windows have no Profile. Private sessions are shared across Private windows of one Profile. [Glossary:436](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:436) | Private credential use is deliberate access to the backing Profile, not a new vault. Guest inherits none. |
| ADR-0027 treats the distributed Helium-derived browser as GPL-3.0-covered and requires exact corresponding source. [ADR-0027:98](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md:98) | A closed browser core is already inconsistent with the accepted release posture. Separately developed closed components require their own boundary analysis. |
| ADR-0034 is marked **Proposed**. Its design separates ordinary browsing from AI switches. [ADR-0034:3](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0034-browser-shape.md:3) | Password management should work fully with AI off. Do not describe that ADR as accepted. |
| Runtime capability enforcement is not implemented. Browser product work remains incomplete, code is paused, and the previous Helium builds were deleted. [Status:178](/Users/afurculita/Developer/dunton/docs/STATUS.md:178), [193](/Users/afurculita/Developer/dunton/docs/STATUS.md:193), [Tracker:41](/Users/afurculita/Developer/dunton/TRACKER.md:41), [50](/Users/afurculita/Developer/dunton/TRACKER.md:50) | Treat the spike as bounded research. It does not reorder the delivery queue or authorize distribution. |

### Licensing and distribution

**Commercial distribution is possible under GPL. Keeping a combined derivative closed is the harder question.** Separate aggregation can preserve independent licensing, but a process boundary alone does not settle whether components form one combined work. Exact source, notices, dependencies, interfaces, and packaging matter. [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html), [GNU aggregation guidance](https://www.gnu.org/licenses/gpl-faq.en.html#MereAggregation)

| Candidate/component | Verified licensing | Implication for Dunton |
|---|---|---|
| **Bitwarden clients, including browser extension** | GPLv3 by default; `/bitwarden_license` uses Bitwarden License v1. The latter grants limited internal development/testing rights and restricts distribution. [License declaration](https://raw.githubusercontent.com/bitwarden/clients/main/LICENSE.txt), [commercial-module license](https://github.com/bitwarden/clients/blob/main/LICENSE_BITWARDEN.txt) | A GPL-compliant source build is possible for eligible code. Do not assume the complete official binary is freely redistributable. **UNVERIFIED:** permission to bundle the branded official artifact. |
| **Bitwarden `sdk-internal`** | Default choice of GPLv3 or SDK License v2. Directories named `bitwarden_license` are SDK-license-only. SDK v2 prohibits offering the compatible application to third parties under that license; independently OSS-licensed components retain their OSS terms. [Declaration](https://raw.githubusercontent.com/bitwarden/sdk-internal/main/LICENSE), [SDK agreement](https://raw.githubusercontent.com/bitwarden/sdk-internal/main/LICENSE_SDK.txt) | GPL-eligible code may be usable in a compliant derivative. The alternative SDK license is not a general commercial embedding license. |
| **Bitwarden server** | AGPLv3 by default, with separately licensed commercial modules. [Server license](https://raw.githubusercontent.com/bitwarden/server/main/LICENSE.txt) | Server reuse adds server obligations. It supplies neither client redistribution rights nor a browser integration API. |
| **Vaultwarden** | AGPLv3; an independent implementation of the Bitwarden server API. [Repository](https://github.com/dani-garcia/vaultwarden), [license](https://raw.githubusercontent.com/dani-garcia/vaultwarden/main/LICENSE.txt) | Useful as a user-selected server. It is not a browser password manager. Bundled Bitwarden clients retain their own licenses. |
| **KeePassXC / KeePassXC-Browser** | KeePassXC permits GPL version 2 or version 3; dependencies retain their respective licenses. Browser extension: GPLv3. [COPYING](https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/COPYING), [extension license](https://raw.githubusercontent.com/keepassxreboot/keepassxc-browser/develop/LICENSE) | A separate-app adapter avoids importing the vault implementation into Dunton. Bundling or embedding still needs compliance and branding review. |
| **Proton Pass** | WebClients states GPLv3-or-later; Pass package manifests identify GPL-3.0. Check the chosen artifact and file notices. [Repository](https://github.com/ProtonMail/WebClients), [extension manifest](https://github.com/ProtonMail/WebClients/blob/main/applications/pass-extension/package.json) | Commercial OSS redistribution can be possible. Service access and trademark rights are separate. **UNVERIFIED:** a supported native provider interface or branded redistribution agreement for Dunton. |
| **Passbolt** | Browser extension and server use AGPLv3. The extension expressly excludes trademark permission. [Extension](https://github.com/passbolt/passbolt_browser_extension#license), [server license](https://raw.githubusercontent.com/passbolt/passbolt_api/master/LICENSE.txt) | Viable as an independently deployed manager. Embedding brings substantial product and licensing scope. |
| **Chromium / Helium** | Chromium’s root license is BSD-style, alongside many third-party licenses. Helium’s original and modified code uses GPLv3. [Chromium license](https://chromium.googlesource.com/chromium/src/+/main/LICENSE), [Helium licensing](https://github.com/imputnet/helium#license) | Restoring Chromium functionality does not remove Dunton’s Helium-derived GPL posture. |

Bitwarden explicitly describes its internal password-manager SDK as unsupported for public use and unstable. That is a maintenance concern even where the selected code can legally be reused. Its separate **Agent Access** project is Apache-2.0 and early preview; it does not relicense the clients or authorize Dunton agents to receive credentials. [Internal SDK](https://github.com/bitwarden/sdk-internal), [Agent Access](https://github.com/bitwarden/agent-access)

Bitwarden trademark permission is also separate from source licensing. A branded bundled fork must not imply upstream endorsement or support. [Trademark guidelines](https://github.com/bitwarden/server/blob/main/TRADEMARK_GUIDELINES.md)

### How browsers integrate managers today

These are documented routes, not hands-on compatibility results. “No documented native integration found” is an evidence limit, not proof of absence.

| Browser/product | Documented approach |
|---|---|
| **Chrome desktop** | Google Password Manager owns its store. Passkeys also use platform authenticators, security keys, and other devices. No general desktop third-party password-store replacement API was verified. [Passwords](https://support.google.com/chrome/answer/95606), [passkeys](https://support.google.com/chrome/answer/13168025) |
| **Chrome Android** | Users can select another autofill service through Android. This is shipped OS-mediated provider integration, below the extension layer. [Google documentation](https://support.google.com/chrome/answer/142893?co=GENIE.Platform%3DAndroid&hl=en) |
| **Edge** | Microsoft Password Manager plus extensions. Microsoft’s manager can also participate in Windows’ native passkey-provider system. [Microsoft announcement](https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-11-expands-passkey-manager-support/4467572) |
| **Brave** | Own password manager plus Chrome extensions. No documented direct vault substitution found. [Brave features](https://brave.com/features/) |
| **Vivaldi** | Own password manager; its documentation directs third-party-manager users to extensions. [Vivaldi documentation](https://help.vivaldi.com/desktop/privacy/password-management/) |
| **Opera** | Own save/update/fill interface; third-party managers such as Proton support it through Chromium extensions. [Opera documentation](https://help.opera.com/en/latest/Web-preferences/), [Proton support](https://proton.me/support/pass-browser-extension) |
| **Arc** | Own local password manager and extensions. Arc Sync excludes saved passwords. 1Password’s desktop connection still uses its extension. [Arc Sync](https://resources.arc.net/hc/en-us/articles/20272860828823-Arc-Sync), [1Password browsers](https://support.1password.com/additional-browsers/) |
| **Firefox** | Own password store and extensions. Firefox Password Manager does not itself store passkeys. [Password manager](https://support.mozilla.org/en-US/kb/password-manager-remember-delete-edit-logins), [passkey distinction](https://support.mozilla.org/dsb/kb/usernames-and-passwords-are-not-saved) |
| **Safari** | Apple Passwords plus system credential-provider extensions and browser extensions. These system extensions are distinct from WebExtensions. [Apple security guide](https://support.apple.com/guide/security/credential-provider-extensions-sec6319ac7b9/1/web/1) |
| **Orion** | Own Keychain-backed store, an Apple password-picker route, and manager extensions. Its documented 1Password integration requires the extension. A native Bitwarden integration remains **UNVERIFIED**. [Password management](https://help.kagi.com/orion/features/password-management.html), [1Password](https://help.kagi.com/orion/browser-extensions/1password.html) |
| **Helium** | Deliberately disables its built-in password manager and recommends external managers. Current code forces password-service and passkey-saving preferences off. This does not establish that all external WebAuthn authentication is disabled. [Maintainer response](https://github.com/imputnet/helium/issues/1115), [current patch](https://github.com/imputnet/helium/blob/main/patches/helium/core/disable-password-manager.patch) |
| **DuckDuckGo Mac + Bitwarden** | A genuine native third-party integration. The browser connects to the installed, unlocked Bitwarden desktop app after approval. It supports fill, create, and update. The Mac App Store browser build excludes it. [Bitwarden setup](https://bitwarden.com/help/duckduckgo-macos-browser-integration/), [distribution restriction](https://duckduckgo.com/duckduckgo-help-pages/get-duckduckgo/get-duckduckgo-browser-on-mac/) |

**DuckDuckGo is the closest desktop precedent for Dunton’s proposed shape.** It demonstrates browser-owned interaction with an external vault. It does not establish that Bitwarden offers the same supported integration to any browser.

**1Password has several separate integration paths.** Its custom-browser support still requires a browser extension. It also offers native macOS AutoFill and a Windows passkey provider. None should be described as a universal extension-free desktop password SDK. [Custom browsers](https://support.1password.com/additional-browsers/), [macOS AutoFill](https://support.1password.com/macos-autofill/), [Windows passkeys](https://support.1password.com/save-use-passkeys-windows/)

**Proton’s verified browser-side product is Pass extensions**, including documented biometric unlock on supported macOS Chromium configurations. A shipped Proton browser or native Dunton-style provider interface is **UNVERIFIED**. [Browser support](https://proton.me/support/pass-browser-extension), [biometrics](https://proton.me/support/biometric-unlock-desktop)

### Platform hooks and their limits

**Chromium provides useful internal seams, not a ready-made provider standard.**

`PasswordManagerClient` connects the embedder to settings, stores, security decisions, and UI. `PasswordManager` and `PasswordFormManager` coordinate form recognition and save/fill behavior. Frame drivers connect this logic to `PasswordAutofillAgent` in the renderer. `PasswordStoreInterface` provides asynchronous lookup and mutation operations. [Architecture](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/password_manager/README.md), [store interface](https://github.com/chromium/chromium/blob/main/components/password_manager/core/browser/password_store/password_store_interface.h)

A provider adapter can reuse those mechanisms. However, pretending every vault is a complete Chromium database would impose unsupported enumeration, mutation, and synchronization behavior. A narrower service around suggestions, selection, filling, and optional saving is the better starting point. **This is an engineering inference.**

**Native filling still delivers the password to the destination page.** Removing extension content scripts does not prevent that page from reading a filled password. Browser-owned UI can resist page-controlled overlays, but cannot make password authentication behave like passkeys. Chromium also applies specific frame and origin restrictions that an adapter must preserve. [Chromium architecture](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/password_manager/README.md), [autofill security policy](https://chromium.googlesource.com/chromium/src/+/main/docs/security/autofill-across-iframes.md)

**Passkeys use a separate WebAuthn path.** They are not ordinary password-store records. Chromium’s `PasskeyModel` explicitly excludes some platform credentials, including Windows Hello and iCloud Keychain credentials. Chrome’s `webAuthenticationProxy` API targets remote-desktop forwarding; it is not a general password-provider API. [Passkey model](https://github.com/chromium/chromium/blob/main/components/webauthn/core/browser/passkey_model.h), [proxy API](https://developer.chrome.com/docs/extensions/reference/api/webAuthenticationProxy)

| Platform mechanism | What is verified | Limit for Dunton |
|---|---|---|
| **Apple credential-provider extensions** | Managers can supply passwords, passkeys, and OTPs through system AutoFill. [Provider API](https://developer.apple.com/documentation/authenticationservices/ascredentialproviderviewcontroller) | A manager’s provider entitlement does not give arbitrary browsers a universal password-enumeration API. |
| **Apple browser passkeys** | Alternate browser engines can use `ASAuthorizationController` and `ASAuthorizationWebBrowserPublicKeyCredentialManager` with system and third-party passkeys. The browser entitlement requires Apple approval. [Browser guide](https://developer.apple.com/documentation/authenticationservices/passkey-use-in-web-browsers), [entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.web-browser.public-key-credential) | Signed Dunton entitlement approval and end-to-end operation are **UNVERIFIED**. OS/provider confirmation remains part of the ceremony. |
| **Apple native password saving** | `ASCredentialDataManager` documents saving/updating through the preferred manager, with associated-domain or browser-entitlement requirements. [Save API](https://developer.apple.com/documentation/authenticationservices/ascredentialdatamanager/save%28password%3Afor%3Atitle%3Aanchor%3A%29) | Exact macOS method availability is **UNVERIFIED**. General password-provider lookup is also **UNVERIFIED**. Check actual SDK declarations before basing the design on it. |
| **Windows passkey plugins** | Windows 11 support became generally available with the November 2025 security update. Microsoft provides a plugin implementation sample. [Announcement](https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-11-expands-passkey-manager-support/4467572), [sample](https://github.com/microsoft/Windows-classic-samples/tree/main/Samples/PasskeyManager) | This is passkey support, not general password autofill. Provider readiness varies; stable Bitwarden native-plugin availability remains **UNVERIFIED** in this review. |
| **Native Messaging** | Chrome connects extensions to registered native hosts using exact extension-origin allowlists. Bitwarden uses a desktop bridge for biometric unlock. [Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging), [Bitwarden](https://contributing.bitwarden.com/getting-started/clients/browser/biometric/) | A biometric bridge is not evidence of a supported third-party vault API. Browser identity, host discovery, and installation channels need testing. |
| **KeePassXC protocol** | Documents pairing, encrypted messages, URL-matched retrieval, updates, lock notifications, TOTP, and passkey operations. `get-logins` returns passwords for matching entries. [Protocol](https://github.com/keepassxreboot/keepassxc-browser/blob/develop/keepassxc-protocol.md) | The adapter may receive several matching secrets before selection. A metadata-only Dunton UI does not mean a metadata-only upstream protocol. |

**CXP/CXF are migration tools.** FIDO currently lists CXF 1.0 as a Proposed Standard, with March 2026 errata, and CXP as a Working Draft. Participating products already ship exchange flows, including Bitwarden on iOS 26 and documented Dashlane flows on additional platforms. This does not provide live autofill, continuous sync, or universal transfer of every credential. [FIDO index](https://fidoalliance.org/download-credential-exchange-specifications/), [Bitwarden import](https://bitwarden.com/help/import-from-safari/), [Dashlane exchange](https://support.dashlane.com/hc/en-us/articles/32779418812050-Import-your-data-to-Dashlane-using-the-Credential-Exchange-Protocol-CXP)

### What first-class integration buys, ranked

The ranking is a product judgment.

| Rank | Benefit | What browser integration adds |
|---|---|---|
| **1** | Keep the existing vault | No forced migration, duplicate store, or new Dunton password account. |
| **2** | Clear account and Profile choice | Show the Profile, provider, account, and destination together before filling. |
| **3** | Trusted fill and unlock surfaces | Browser-owned controls cannot be restyled by page CSS. OS/provider unlock avoids teaching users to enter a vault password into page content. |
| **4** | One coherent fill/save flow | Reduce overlapping prompts; explain locked, unavailable, disconnected, and unsupported states. |
| **5** | Native passkey access | Use supported OS providers without making the vault part of the browser. |
| **6** | Better lock and cancellation behavior | Revoke Profile-specific access when a Profile locks or a target navigates away. |
| **7** | TOTP convenience | Fill an explicitly selected code without clipboard use. Existing extensions already provide much of this. |
| **8** | Breach checks, password changes, sharing | Useful features, but mostly provider capabilities. They do not justify a vault fork by themselves. |

The trusted-surface benefit has evidence behind it: USENIX research demonstrated phishing of extension unlock interfaces that users confused with website content. It supports reducing ambiguity, not a claim that native UI eliminates phishing. [USENIX Security 2025](https://www.usenix.org/conference/usenixsecurity25/presentation/anliker)

## 3. Options compared

Costs below are **unmeasured planning estimates**, not delivery commitments. They assume an existing signed browser foundation and experienced Chromium/native engineers. They exclude provider negotiations, external security review, and rebuilding the browser release pipeline.

| Option | User value | Security | Licensing | Initial size | Main risk |
|---|---|---|---|---|---|
| **A1. Bundle official Bitwarden extension/app** | Convenient setup; existing vault | Existing manager architecture, plus Dunton distribution responsibility | Artifact and branding permission must be checked | Roughly 2–6 engineer-weeks | Bundling alone does not create native integration |
| **A2. Embed or fork Bitwarden** | Deep integration for Bitwarden users | Dunton inherits more secret-handling and update responsibility | Mixed licenses; eligible GPL code and restricted modules must be separated | Roughly 6–12+ engineer-months | Unsupported SDK, upstream divergence, security-fix lag |
| **B1. Embed KeePassXC, Proton Pass, or Passbolt** | Strong experience for one ecosystem | Adds vault code and provider-specific assumptions | Copyleft obligations and artifact-specific review | Roughly 6–12+ engineer-months | Becoming a password-manager maintainer |
| **B2. Restore and harden Chromium’s manager** | Works without another installed manager | Existing browser mechanisms, but Dunton owns storage, recovery, and release quality | Chromium licenses within Helium’s GPL posture | Roughly 3–6+ engineer-months for a limited local version | Reverses Helium policy; sync, recovery, sharing, and portability remain separate work |
| **B3. Ship Vaultwarden server** | Self-hosting option | Adds service operations and recovery exposure | AGPL plus separate client obligations | Not comparable to a browser client | Solves the server problem, not native browser integration |
| **C. Universal provider interface immediately** | Broadest promise | Large adapter and policy attack surface | Each provider still needs review | 12+ engineer-months, with external dependencies | No universal API or guaranteed vendor participation |
| **C, staged — recommended** | Existing-vault continuity, then native benefits | Narrow browser seam; isolated adapters; provider retains vault | Dunton-owned interface plus reviewed integrations | Roughly 4–8 engineer-months for one production platform/provider | Provider quirks and Chromium rebase burden |

For staged C, budget an initial **0.5–1 engineer of ongoing capacity**, plus release QA and security review. This is also an estimate. Rebase effort must be measured across actual Chromium/Helium updates.

A fork needs two continuing security intake paths: browser changes and manager changes. An external adapter reduces vault maintenance, but does not remove compatibility or incident-response work.

## 4. Recommended design

### Components and ownership

```mermaid
flowchart LR
    H[Person] --> UI[Trusted browser credential UI]
    UI --> BC[Browser Core: Profile and live target checks]
    BC --> CB[Isolated credential broker]
    CB --> P[External password manager]
    CB --> OS[OS credential and passkey services]
    BC --> F[Chromium frame fill machinery]
    F --> W[Selected website]
    R[Runtime: future Run policy and receipts] -. scoped authorization .-> BC
```

| Component | Location | Responsibility |
|---|---|---|
| Credential chooser and save prompts | Small Chromium/Helium patch layer | Show destination, Profile, provider, and account. Own cancellation and duplicate-prompt handling. |
| Target validation and filling | Browser Core | Resolve actual frame/document identity; preserve Chromium security checks; perform the selected fill. |
| Provider adapters | Isolated native broker process | Authenticate IPC, pair providers, constrain requests, handle secrets briefly, and normalize outcomes. |
| Vault and synchronization | Existing provider | Encryption, storage, account recovery, sharing, and provider sync. |
| OS integration | Platform adapter | Protect pairing material and invoke supported unlock/passkey services. |
| Future Run authorization | Dunton Runtime | Validate grants and record redacted receipts. Receive no plaintext credentials. |
| Dunton for Chrome | Existing extension | Remain a Project companion. Add no password-reading permissions or manager interception. |

The existing extension contract explicitly excludes password and form-value collection and persistent page scripts. Native browser research should not widen it. [Chrome MVP:89](/Users/afurculita/Developer/dunton/docs/product/08-dunton-for-chrome-mvp.md:89)

**Custody needs an explicit ADR interpretation.** The proposed broker mediates Dunton’s access while an approved external manager retains its encrypted vault. OS-protected pairing keys alone do not constitute a security boundary. The ADR must name permitted plaintext recipients: provider, broker, browser fill machinery, and selected website. Projects, models, and general Runtime messages are excluded.

### Provider seam

Start with a private, versioned contract. Freeze a public interface only after two real providers expose its mistakes.

| Operation | Intended behavior |
|---|---|
| `capabilities` | Declare supported credential types, saving, update, private use, unlock, and cancellation behavior. |
| `connect` / `disconnect` | Explicit pairing scoped to one Profile configuration. |
| `suggest` | Return bounded display metadata and temporary handles for one validated target. |
| `use` | Redeem one selected handle through a privileged channel after fresh target validation. |
| `save` / `update` | Optional, separately confirmed operation with explicit destination and conflict handling. |
| `cancel` / `invalidate` | Cancel pending work and revoke handles after navigation, locking, disconnect, or expiry. |

No bulk-export operation belongs in the fill interface. Migration is a separate, user-invoked flow.

The metadata boundary applies to browser UI and ordinary messages. KeePassXC’s current lookup can return matching passwords to the adapter. The broker must contain that exposure, avoid broad searches, discard unused values promptly, and never claim that the provider only returned handles.

Do not substitute an external vault wholesale for `PasswordStore`. Reuse Chromium parsing and frame handling while intercepting the narrow suggestion, selection, fill, and save decisions. Helium’s disabling patches must be examined at the selected revision and changed selectively.

### Profile, vault, and unlock rules

Use **one preferred provider per Profile initially**, with an explicitly selected provider account and vault scope where the provider supports it.

Do not require one physical vault per Profile. People may intentionally use a shared family vault from several Profiles. Make that shared custody visible.

Enforce the selected scope in the trusted adapter or provider. A UI preference alone does not restrict a provider account, extension, or CLI session.

Profile unlock and provider unlock are separate conditions. Unlocking a Profile may offer to unlock its provider; it must not bypass provider authentication. Locking the Profile cancels pending operations and revokes its handles. It must not silently lock a shared external application used by another Profile.

OS credential choosers may expose device-wide accounts. In that case, the Profile controls permission to invoke the chooser; Dunton must not promise that it partitions the OS vault.

### Private windows and extensions

Private windows may offer credentials only after explicit use. For the initial native design:

- Do not create save/update prompts or durable usage history.
- Destroy browser-side temporary handles with the private session.
- Explain that the provider or website may retain external records.
- Offer no inherited credentials in Guest.
- Keep agent credential use unavailable in both.

Ordinary password-manager extensions remain independently controlled integrations. Dunton cannot claim its native broker governs their every operation. Protected Profile support must prove extension quiescence separately.

### Capabilities to defer

Keep TOTP generation in the provider. Retrieve a code only when selected; never expose its seed through the browser interface.

Keep breach checks, sharing, and recovery in provider-owned flows initially. Provider network activity must be disclosed separately from local filling.

Treat password changes as a later transaction workflow. Successful form submission and successful vault update can diverge. Do not introduce model-driven password changing as part of this feature.

### Threat model

The relevant attackers are malicious pages, compromised renderers, unauthorized local processes, malicious or compromised provider updates, and prompt-injected Runs.

| Attack surface | Required control |
|---|---|
| Page overlays and fake unlock prompts | Browser-owned entry point; OS/provider authentication; no vault master-password prompt in webpage content |
| Wrong-origin or stale-target fill | Validate top-level origin, frame origin, live document, and field immediately before delivery; deny invalid TLS, opaque origins, hidden targets, and unsupported cross-origin cases |
| IPC impersonation or replay | Authenticated peers, constrained endpoints, OS access controls, bounded messages, request correlation, and atomic handle consumption |
| Provider compromise | Keep adapters outside the browser process; minimize accessible data and operations; disclose that the provider already owns its vault |
| Update or dependency compromise | Signed updates, pinned dependencies, license inventory, supported-version matrix, and a way to disable a broken integration without erasing the vault |
| Secret leakage through diagnostics | Exclude values from logs, crash attachments, telemetry, clipboard, Project capture, screenshots, and generic tool results |
| Save/update ambiguity | Explicit destination, conflict detection where supported, and honest “outcome unknown” recovery instead of blind retry |

Never bypass browser-signature checks, impersonate another browser, scrape vault databases, expose a generic `getSecret` tool, or broaden Dunton’s Chrome extension permissions to make an integration work.

## 5. Agent Runs

**Keep `credential.use` disabled today.** A password manager’s availability does not grant a Run access to it.

A later design should begin with **human-approved passkey sign-in**, preserving WebAuthn origin/RP validation and provider user verification. Signing is still authority: a successful assertion can create a powerful authenticated session. The Run needs separate permission for what it does afterward. [WebAuthn specification](https://www.w3.org/TR/webauthn-3/)

A proposed future flow:

1. The Run requests authentication for one already leased target. It cannot enumerate the vault.
2. The Runtime validates the Run Grant, applicable Binding Use Grant, Browser Lease, policy, and AI switches.
3. Browser Core derives the actual Profile, origin, frame, document, and WebAuthn request.
4. Trusted chrome shows the person the account, destination, Run purpose, and requested effect.
5. The person approves. The provider performs its own unlock or user verification.
6. A one-redemption authorization binds the operation to the exact target, selected credential, expiry, and grant revision.
7. The result travels directly through the privileged browser authentication path.
8. The agent receives a bounded status. Local receipts record approval, operation, denial, cancellation, and outcome without secrets or reusable authentication artifacts.

“Single use” describes the broker authorization. It cannot make a password delivered to JavaScript non-replayable.

**Password/TOTP automation has a harder problem.** Once filled, a malicious site can echo or encode the secret into later text, titles, URLs, images, network responses, or downloads. Redacting password fields—or pausing observation only during insertion—does not uphold an absolute “model never receives the secret” promise.

Therefore:

- Keep password and TOTP `credential.use` disabled under the present contract.
- Offer a human sign-in handoff.
- Do not resume general agent observation on the assumption that clearing the password field solved disclosure.
- Reconsider only through a later ADR that defines and proves the downstream observation boundary.

Authentication must never silently authorize purchases, messages, password changes, account recovery, exports, or other consequential actions. Those remain separately scoped effects.

## 6. Open decisions for the founder

These are choices for a later decision record.

| Decision | Labelled options |
|---|---|
| Product shape | **A:** bundle one manager. **B:** own a built-in vault. **C: recommended —** support existing managers, then native provider adapters. |
| First native provider | **A: recommended —** KeePassXC for the technical proof. **B:** pursue a supported Bitwarden partnership first. **C:** restrict initial work to OS passkeys. |
| Profile configuration | **A: recommended —** one preferred provider, selected account/vault scope. **B:** several simultaneous providers. **C:** require separate physical vaults per Profile. |
| Built-in fallback | **A: recommended initially —** no new Dunton vault. **B:** restore a local Chromium store as a separate feature. **C:** operate a synchronized Dunton password service. |
| Broker interpretation | **A: recommended —** explicitly permit approved external vault custody behind Dunton’s broker. **B:** require OS-native stores only. **C:** defer native integrations until the constitution is clarified. |
| Agent authentication | **A: recommended —** human handoff now; later passkey-only proposal. **B:** research constrained password use. **C:** permanently exclude all agent-triggered credential operations. |

## 7. First spike

**Question:** Can Dunton provide native human-controlled filling from an existing vault without importing vault implementation code or weakening Profile boundaries?

**Scope:** macOS Apple Silicon, one pinned Helium/platform pair, KeePassXC, synthetic credentials, two Profiles, and a small local HTTPS fixture set. No real accounts, cloud service, agent, bundled manager, or production built-in store.

**Timebox:** approximately ten working days after a reproducible browser build exists. Build restoration and entitlement approval are separate dependencies.

The spike should:

1. Record exact revisions and inspect Helium’s password-disablement patches.
2. Establish extension compatibility as a baseline, including native-host pairing and unlock behavior.
3. Implement one browser-owned chooser backed by an isolated KeePassXC adapter.
4. Fill one selected credential through Chromium’s frame machinery.
5. Exercise wrong Profile, wrong origin, cross-origin iframe, hidden field, navigation during unlock, replay, provider lock, disconnect, and browser restart.
6. Inspect logs and captured artifacts for synthetic-secret leakage.
7. Rebase the narrow patch onto another compatible upstream revision and record manual repair time.
8. Separately check current Apple SDK declarations and signed-browser passkey entitlement requirements.

**Pass criteria**

- The selected credential reaches only the intended live target.
- Profile A’s pending operation cannot complete in Profile B.
- Navigation, revocation, and locking prevent late delivery.
- The page cannot modify the real chooser.
- No secret reaches Project storage, ordinary UI messages, logs, or agent-facing interfaces.
- Unsupported provider behavior produces an explicit failure.
- Patch size and rebase repair effort are recorded.
- Passwords’ visibility to the destination page is demonstrated and documented.

**Stop criteria**

Stop native integration if it requires bypassing provider trust checks, importing an unsupported vault SDK, exposing secrets through general Runtime APIs, or maintaining broad Chromium changes. Retain extension compatibility while reconsidering the adapter.

Before calling the design provider-neutral, repeat the core flow with a second real provider. A synthetic test provider is useful for conformance, but does not prove interoperability.

*Delivery note: the workspace is read-only. This report is delivered here; no report file or `TRACKER.md` update was written.*