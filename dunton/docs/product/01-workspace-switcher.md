---
surface: platform
---

# Project switcher

## Goals

- switch in under one perceptual beat;
- preserve spatial memory through stable icon, color, and position;
- show attention without becoming a notification rail;
- support keyboard, pointer, gesture, and command bar;
- work consistently in the extension and browser.

## Project icon states

```text
○ quiet
◔ monitoring
● working
! decision required
✓ result ready
```

These are the only Project attention icons. Their normative meaning, evidence,
and recovery rules live in
[Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md).
A blocked or unavailable source renders its concrete reason and last verified
time within `! decision required`—`unverified since <time>` where applicable—
not as a sixth state. `✓ result ready` requires a Runtime-confirmed terminal
Run outcome and an addressable Change Set or Artifact with a receipt validated
against the expected revision; an agent completion claim does not qualify.

Badges should aggregate rather than show noisy counts unless expanded.

## Switching behavior

### Dunton Browser

- direct native sidebar switch;
- previous View restored immediately;
- the resolved local Browser Context activated; a Profile change is named and
  visible, and happens without a confirmation only for an existing explicit
  user binding;
- background Project Runs continue;
- relevant command/history context changes with the Project.

### Dunton for Chrome

Possible mappings:

- dedicated window per Project;
- tab group per Project;
- hybrid: active Project as a group in the current work window, dormant Projects stored in Dunton state;
- HUD overlay, extension side panel, and new-tab Project selector.

The MVP should test which mapping best balances speed, clutter, and Chrome limitations.

## Dormant re-entry

Show the brief only when:

- inactivity exceeds a threshold;
- meaningful changes occurred;
- a Run or external event requires attention;
- Dunton is uncertain about the correct Working Set.

The brief should never become a mandatory dashboard.

## Quick switch commands

```text
Switch to Dunton Browser
Return to previous Project
Show Projects needing attention
Open Scratch Project
Move current resource to…
Bind this domain to…
```
