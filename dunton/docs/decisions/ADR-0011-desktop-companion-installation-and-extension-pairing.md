# ADR-0011: Use Dunton Desktop to install and pair the external-browser Runtime

- **Status:** Accepted
- **Date:** 2026-08-13

## Context

Dunton for Chrome needs a local Runtime for portable Projects, local files,
local models, agent processes, and capability enforcement. A browser extension
cannot install that Runtime, write a Native Messaging host manifest, or silently
install itself in a consumer browser. Native Messaging deliberately separates
the extension package from the native host and requires an exact allow-list of
extension origins.

Terminal-based setup is appropriate for the MVP, but it is not a credible
consumer product experience. At the same time, an installer must not turn
browser discovery into permission to inspect a user's profiles, cookies,
history, extensions, or credentials.

## Decision

### Dunton Desktop owns native installation

A signed, notarized Dunton Desktop application will own installation, update,
repair, and removal of the local Runtime and its Native Messaging
registrations. The existing command-line installer is the development form of
that same installation logic; it is not the long-term consumer entry point.

On first launch, Dunton Desktop will:

1. detect only recognized installed Chromium browser applications;
2. show the user which browser targets will receive a per-user host
   registration;
3. register the Runtime only for browser targets the user selects;
4. open the appropriate browser-store or managed-install flow for Dunton for
   Chrome; and
5. verify a versioned Runtime health/pairing request after the extension is
   installed.

`auto` means **recognized installed targets**, not every Chromium fork. The
installer must not guess arbitrary profile paths or read profile contents.
Experimental browser locations may be offered only with that status clearly
shown.

### Extension installation remains a browser-approved action

For consumer Chrome, Edge, Arc, or other external Chromium browsers, Dunton
Desktop may guide the user to an extension-store listing or browser-native
install page, but it must not claim it can silently sideload the extension.
Managed deployments may use the organization's extension policy to deploy both
the Desktop companion and extension.

The external-browser setup is therefore one guided onboarding experience, but
it has two deliberate confirmations:

```text
Install Dunton Desktop
        ↓
Install / update local Runtime and selected host registrations
        ↓
Open the browser-approved Dunton extension install flow
        ↓
Extension performs a health check and shows “Connected to Dunton Desktop”
```

### Pairing uses narrow, stable identities

Each host manifest uses an exact `allowed_origins` list. Wildcards are never
used. The unpacked development extension has a pinned public key so its
development ID is stable across supported Chromium browsers. Store-release IDs
can differ by store and must be added explicitly to the allow-list. A migration
may temporarily retain an earlier exact ID; it must never broaden access to
unknown extensions.

The native host authorizes a particular extension origin to make versioned
requests. It does not give an extension ambient access to browser profiles,
cookies, passwords, or the whole desktop. The Runtime continues to enforce its
own Project, capability, egress, and Run policies.

### Dunton Browser is different

Dunton Browser packages the browser UI, Runtime integration, and updater as
one product. It uses typed local IPC rather than a Native Messaging bridge, so
it has no separate companion-pairing step.

An authenticated loopback transport may later carry larger streaming data, but
only after it is negotiated through the installed, authenticated Runtime. It
is not an installation workaround or an unauthenticated substitute for Native
Messaging.

## Consequences

### Positive

- The external-browser experience can feel like one product install without
  weakening browser installation safeguards.
- The Runtime stays outside extension storage and retains a clear update,
  repair, and removal owner.
- Browser discovery is useful without becoming profile surveillance.
- Exact origins and the Runtime capability broker preserve least authority.
- Dunton Browser can later remove external-browser bridge complexity while
  retaining the same Project and Runtime contracts.

### Negative

- Individual users still make a browser-visible extension-install decision.
- Dunton Desktop needs signing, notarization, updates, uninstall, browser
  target maintenance, and clear migration UX.
- Store-specific extension IDs and browser-specific host locations need a
  maintained compatibility matrix.
- A Desktop companion adds an installation step before the extension can use
  privileged local features.

## Revisit when

Browser vendors provide a secure, user-approved standard for an extension to
install a constrained local companion, or when Dunton Browser becomes the
primary surface and external-browser pairing is no longer a central product
path.
