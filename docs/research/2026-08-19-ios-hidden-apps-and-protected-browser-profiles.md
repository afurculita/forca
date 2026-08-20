---
title: iOS hidden apps and protected browser profiles
type: strategic-research-note
app: dunton
status: graduated-to-rfc-0004
completed: 2026-08-19
tags: [research, browser, privacy, profiles, spaces, authentication, ios]
---

# iOS hidden apps and protected browser profiles

## Executive call

iOS provides a strong interaction model for a browser privacy feature, but not
a ready-made browser architecture. Its useful distinction is:

1. **Lock** an app that remains visible but requires authentication to open.
2. **Hide and lock** an app whose ordinary presence is removed, while a stable
   authenticated **Hidden** destination remains available to the owner.

Dunton should apply that distinction at the **Profile** boundary, not to an
ordinary browsing space or Project. A same-Profile space shares cookies,
history, passwords/passkeys, downloads, extensions, and policy with its
sibling spaces; a PIN overlay would hide UI, not isolate browsing data.

The product hypothesis worth testing first is therefore a **visible Locked
Protected Profile**. It handles the broad shared-device job without making
daily access inconvenient. A **Hidden and locked Protected Profile** is a
later option for situations where the Profile's existence itself should not be
shown, but it is only credible after a browser-wide metadata-redaction audit.

This is research and product input, not a change to the Project Constitution,
accepted ADRs, portable format, permission posture, or implementation queue.
The related proposal,
[RFC-0004: Protected Profiles and Hidden Browsing Spaces](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md),
was accepted through amendments on 2026-08-19.

## Research question

How should Dunton Browser adapt iOS's locked and hidden app model for
persistent browser Profiles, named browsing spaces, and Project-associated
browsing—without confusing organization with a security boundary?

## What iOS actually models

### Lock and hide are different actions

In iOS, a locked app remains visible but requires Face ID, Touch ID, or the
device passcode to open. Apple says its content is suppressed from several
ambient surfaces, including notification previews, Search, Siri suggestions,
CarPlay, and call history. After leaving it, the app re-locks. [Apple's iPhone
guide](https://support.apple.com/en-ae/guide/iphone/iph00f208d05/ios)

Hiding is additive: the user chooses **Hide and Require Face ID** after the
lock action, and the app moves out of the Home Screen into the authenticated
Hidden folder in App Library. The owner has one stable access route—App
Library, then Hidden, then authentication—rather than a secret gesture.
[Apple's iPhone guide](https://support.apple.com/en-ae/guide/iphone/iph00f208d05/ios)

Apple's stated job is avoiding accidental disclosure when a person lends a
device or shows someone their screen. That is the right primary framing for a
browser feature: it is local, casual-exposure protection rather than a claim
of undetectability. [Apple privacy announcement](https://www.apple.com/newsroom/2024/06/apple-extends-its-privacy-leadership-with-new-updates-across-its-platforms/)

### Hidden is not invisible

Apple explicitly documents traces that can remain, such as a hidden app's name
in Screen Time, Battery usage, and App Store purchase history. The lock/hide
choice is device-local and does not automatically sync through iCloud.
[Apple's iPhone guide](https://support.apple.com/en-ae/guide/iphone/iph00f208d05/ios)

The browser analogue is larger: tab/window previews, history, autocomplete,
tab search, recently closed tabs, bookmarks, download names, notifications,
sharing suggestions, crash/session restore, route rules, extensions, browser
diagnostics, Project Thread capture receipts, and cross-device sync can all
reveal the existence or activity of a supposedly hidden area. A browser must
treat hiding as a whole-surface redaction policy, not merely remove one
sidebar row.

### Safari supplies a browser-specific re-lock precedent

Safari's Locked Private Browsing keeps private tabs open but locks them with
device authentication after Safari leaves the foreground, the device locks, or
the person exits Private Browsing. On macOS, Safari additionally offers
**Lock All Private Windows**. It is a useful lifecycle model—fast re-entry,
automatic re-lock, and a manual lock action—but it is an ephemeral private
session rather than a durable project/profile. [Apple Support: Locked Private
Browsing](https://support.apple.com/en-us/105028)

## Browser comparators and the product gap

### Existing profiles separate data, not local access

Safari Profiles separate browsing history, cookies/site data, extensions, tab
groups, and favorites, while sharing some account-level features such as
passwords and AutoFill. They are a useful example of a visible, familiar
identity boundary, but are not a lockable privacy vault. [Apple Support:
Safari profiles](https://support.apple.com/en-gb/105100)

Chrome Profiles similarly keep bookmarks, history, passwords, and settings
separate, but Chrome states that people who have access to the device can
switch profiles and view browsing activity. In other words, conventional
profiles provide organization and identity separation, not local
authentication. [Google Chrome Help: Manage multiple profiles](https://support.google.com/chrome/answer/2364824?hl=en)

That leaves a product gap: no mainstream browser combines all three of the
following in a durable browser area:

1. persistent data and identity separation;
2. local authentication before access; and
3. reduced discoverability across ordinary browser surfaces.

### Private browsing does not fill the gap

Private/off-the-record modes reduce what remains in local browser history after
the session ends. They are useful, but do not create a durable, locally
authenticated project workspace. They should remain a separate concept from a
Protected Profile.

## Dunton implications

### Preserve the existing object model

Dunton's accepted contract is explicit:

| Object | Job | Security/storage boundary |
| --- | --- | --- |
| Profile | Browser identity | Cookies, sessions, passwords/passkeys, extensions, history, downloads, permissions, and policy. |
| Project | Durable portable work | Resources, decisions, files, tasks, artifacts, and reviewable history; never browser credentials or authentication state. |
| Named browsing space | Spatial and routing organization | A local persistent Profile-backed Browser Context; it inherits its Profile and does not partition it. |
| View | Current visual place | Tabs, panes, splits, and window geometry. |

This means a **hidden Project** and a **hidden browser Profile** are different
problems. A Protected Profile can conceal browser identity and browsing
metadata from ordinary browser surfaces; it must not imply that the Project's
portable files, Resources, or identity are hidden. Whole-Project visibility is
a separate future question.

Relevant current contracts:

- [Dunton Project Constitution](../DUNTON.md)
- [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md)
- [ADR-0012: Profile-bound Browser Contexts and safe link handoff](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0024: Central Project Threads and tiered conversation authority](../decisions/ADR-0024-central-project-threads.md)
- [Per-Profile isolation](../sitemap/browser/43-per-profile-isolation.md)

### Recommended modes

| Mode | Discoverability before authentication | Protection goal | Best fit |
| --- | --- | --- | --- |
| Normal Profile | Fully visible | None beyond ordinary OS/browser protection | Everyday work. |
| Locked Protected Profile | Profile/space label visible; content and previews redacted | Prevent accidental or opportunistic opening | Shared household computer, presentation machine, guest/child handoff, frequent personal use. |
| Hidden and locked Protected Profile | Only a neutral **Hidden spaces** entry is visible | Reduce casual discovery of the browsing area itself | Sensitive personal research, finance/health/legal browsing, confidential client or hiring work. |
| Private browsing | Session-local | Reduce retained local history after close | One-off or non-persistent use. |

The visible lock is probably more useful than hiding. It communicates a clear
boundary without making the owner remember an obscure route. The user need not
conceal the existence of a personal, client, or banking space in order to
prevent a guest from casually opening it.

### Fast access without disclosure

The best browser translation of iOS's access pattern is a generic **Hidden
spaces** entry at the end of the Profile/space launcher:

- it is present on every installation, whether or not anything is hidden, so
  its presence discloses nothing;
- it discloses no profile/space name, count, icon, Project association, recent
  use, or preview;
- it authenticates before rendering the hidden picker;
- a desktop shortcut and mobile long-press/Profile-menu action can open the
  same neutral prompt;
- an explicit **Lock protected spaces now** action immediately hides all
  protected windows and returns to a safe visible context;
- browser restart, device lock/sleep, and an inactivity timeout must trigger
  re-lock; and
- backgrounding and space switch should be configurable with a grace period
  on desktop, where a protected Window commonly sits beside normal Windows —
  immediate re-lock on focus loss is an iOS assumption, not a desktop one.

Secret tap patterns, fake folders, and disguised controls should not be
security mechanisms. They are hard to discover, harm accessibility, and tend
to overpromise concealment.

### Authentication and threat model

Use platform biometrics/device authentication by default, and let it release
a real key: wrap the Profile's encryption key in a Secure Enclave / TPM-backed
keychain item whose access policy requires user presence or biometry. Without
that, a device-authenticated lock is only an interaction gate — any process
running as the same OS user can read the Profile directory, as with Chrome
profiles today. A separate PIN/passphrase is useful only if it derives an
independent Profile encryption key and the threat model includes someone who
may legitimately unlock the device but should not enter the Profile. It needs
rate limiting, an explicit recovery contract, and candid explanation that
recovery may reduce the strength of the boundary.

The experience should say plainly that it helps against casual use of an
unlocked device or browser. It does not protect against someone who can satisfy
the authentication method, the OS or device administrator, malware, forensic
extraction, enterprise monitoring, websites, search providers, or network
observers. Open content remains visible to anyone who can see the screen until
the person locks it.

## Product and validation implications

1. Start with a **Locked Protected Profile** prototype, not hidden spaces.
2. Require a true Profile/storage boundary and verify that every protected
   Window locks together.
3. Audit each browser-owned leak surface before promising hiding, especially
   history/autocomplete, tab search, previews, session recovery, downloads,
   notifications, extensions, sync, and diagnostics.
4. Keep lock/hidden state and any authentication/key material device-local.
   Never make them portable Project state or automatic account sync.
5. Preserve normal safe routing: an external link must never silently unlock
   or route into a protected Profile.
6. Treat browser-private and Project-private as separate claims in UI and
   documentation.
7. State at capture time that content captured from a protected space into a
   Project Thread becomes ordinary Project content; redact only the capture's
   browser-side provenance while the Profile is locked.

The related RFC, accepted through amendments on 2026-08-19, carries these
constraints into the product contract and ADR-0012:
[RFC-0004](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md).

## Source confidence and revalidation

The Apple and Chrome behavior above was checked against the linked first-party
documentation on 2026-08-19. Browser privacy behavior, operating-system
authentication APIs, profile storage, and sync rules can change materially.
Before implementation, revalidate the cited product documentation and validate
the exact Chromium host behavior through tests—not through competitor claims
alone. This follows Dunton's [research revalidation policy](REVALIDATION.md).
