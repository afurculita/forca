# Dunton applications

| Directory | Role | Authority boundary |
| --- | --- | --- |
| `extension/` | Dunton for Chrome MV3 surface | Chrome APIs plus a versioned local Runtime bridge; its pinned development ID lets recognized Chromium hosts allow it explicitly |
| `runtime/` | local native-messaging host and installation tooling | portable Project folders and local policy |
| `browser/` | future Chromium browser host | profiles, tabs, navigation, permissions, downloads, and browser contexts |

The browser UI and Project UI are shared in concept but host chrome is never
shared by pretending that an extension can own Chrome's tab strip or omnibox.
