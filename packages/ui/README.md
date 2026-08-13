# Dunton shared Project UI

This package will contain host-neutral visual primitives: Project switcher,
Resource cards, Working Set, re-entry brief, Run review, and capability
prompts. It must not implement a browser tab strip, omnibox, profile picker,
or any direct Chromium integration.

The MVP side panel is deliberately standalone HTML/CSS/JS so it can be loaded
without a build tool. Its interaction model is the seed for this package, not a
permanent implementation constraint.
