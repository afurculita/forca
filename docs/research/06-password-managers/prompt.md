---
title: Dunton — Password Managers as First-Class Citizens
type: research-prompt
app: dunton
round: "06"
status: active
created: 2026-10-28
tags: [research, browser, passwords, passkeys, autofill, bitwarden, security]
---

# Password managers in Dunton — research brief

## The question

What would it mean for Dunton to make password managers first-class,
deeply integrated citizens? Three candidate shapes, and any better one you find:

- **A. Ship Bitwarden inside Dunton.** Bundle or build in Bitwarden (client,
  SDK, or a fork) so it is the browser's own password manager.
- **B. Ship another open-source manager inside Dunton.** KeePassXC, Proton Pass,
  Passbolt, Vaultwarden-as-server, Chromium's own manager hardened, or other.
- **C. Make any password manager first-class.** A browser-level provider
  interface: Dunton owns the fill UI, the save prompts, passkey ceremonies and
  the security boundary; Bitwarden / 1Password / KeePassXC / Proton Pass /
  Apple Passwords / Chromium's built-in store plug in as providers.

The output must lead to a decision: which shape, in what order, and what we
must prove first.

## What Dunton is (read these, do not guess)

Dunton is a project-native Chromium browser (repo root: this folder). Upstream
is Helium, an ungoogled-Chromium fork (`docs/decisions/ADR-0027-*`). It also
ships as a Chrome extension (`docs/product/08-dunton-for-chrome-mvp.md`,
`docs/product/06-extension-vs-browser-capabilities.md`).

Rules that already bind any answer:

- `docs/DUNTON.md` (lines ~75–110, ~255–270, ~330–335): the **Profile** is the
  identity and security boundary. It owns cookies, logins, autofill,
  passwords/passkeys. A **Project** never carries credentials. Secrets stay in
  an OS credential broker and are used by privileged tools without being shown
  to a model.
- `docs/features/browser-agent-runs/README.md`: agent **Runs** never receive a
  credential. `credential.use` and `browser.fill` stay disabled until a later
  ADR authorizes them. The password manager is explicitly out of scope there —
  this research is the input for that later decision.
- `docs/GLOSSARY.md` § Private window, § Profile, § Connection.
- `docs/decisions/ADR-0034-browser-shape.md` (browser shape, AI switches),
  `ADR-0033` (Run permission modes).

## Questions to answer

1. **Licensing and distribution.** What licenses cover Bitwarden's clients,
   browser extension, `sdk-internal`, server, and Vaultwarden? Can a commercial,
   possibly closed-in-parts browser bundle or fork them? Same for the other
   candidates. Cite the license file or official statement.
2. **How others do it today.** Chrome / Google Password Manager, Edge, Brave,
   Vivaldi, Opera, Arc, Firefox, Safari, Orion, Helium, Proton's and
   1Password's browser-side work. Who integrates a third-party manager below
   the extension layer, and how?
3. **Platform hooks.** Chromium's password manager internals (PasswordStore,
   form parsing, `PasswordManagerClient`, autofill UI) and how hard a
   provider seam would be on top of Helium. Third-party passkey providers:
   Chrome's support, macOS `ASCredentialProviderExtension` / system AutoFill
   for third-party browsers, Windows plugin passkey providers. Native messaging
   (how Bitwarden desktop ↔ extension biometrics and KeePassXC-Browser work).
   FIDO Credential Exchange (CXP/CXF) for import/export.
4. **What "first-class" can actually buy the user.** Things an extension
   cannot do and a browser can: fill UI in browser chrome not in the page
   (phishing and clickjacking resistance), autofill without injecting content
   scripts into every page, per-Profile vault binding, unlock tied to Profile
   unlock, passkeys, TOTP, breach checks, password-change flows, sharing.
   Rank by value.
5. **Fit with Dunton's model.** Profile ↔ vault binding (one vault per Profile?
   per-Profile account?), Private windows, Projects (never carry credentials),
   and agent Runs: what a safe future `credential.use` would look like (the
   browser fills; the model never sees the secret; per-origin, per-Run grant,
   human approval, receipt).
6. **Threat model.** What new attack surface each shape adds (bundled third-
   party code with high privilege, native messaging host, provider IPC, update
   cadence of security fixes, supply chain). What we must never do.
7. **Cost and maintenance.** Engineering size of each shape on a Chromium fork
   that rebases on Helium, plus ongoing rebase cost.

## Output

Write one Markdown report. Structure:

1. **Verdict** (≤10 lines): recommended shape, order, and the first proof.
2. **Facts** with a source for each (URL or file:line). Mark anything you
   could not verify as UNVERIFIED.
3. **Options compared** (table: user value, security, licensing, cost, risk).
4. **Recommended design** sketch: components, where they live (Chromium
   patch, Dunton runtime, extension, OS), and the provider seam's shape.
5. **Agent Runs**: the safe `credential.use` design, or why to never do it.
6. **Open decisions for the founder** as labelled options (A/B/C, one line each).
7. **First spike**: smallest experiment that de-risks the recommendation.

Plain English. Short sentences. No filler. Do not read other files in this
folder except this prompt (other researchers are writing there blind).
