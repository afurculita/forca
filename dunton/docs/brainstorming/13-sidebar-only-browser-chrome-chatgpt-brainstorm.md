---
surface: browser
status: exploratory
provenance: ChatGPT conversation
created: 2026-08-20
---

# Sidebar-only browser chrome — ChatGPT brainstorm

> **Created with ChatGPT (OpenAI) on 20 August 2026.**
>
> This is a preserved product-ideation note, not an accepted Dunton decision,
> product contract, implementation plan, or replacement for existing browser
> architecture. It records a user-directed exploration: maximize the vertical
> space available to web content, make the sidebar the only navigation frame,
> and explore moving the URL experience out of the viewing pane.

## Prompt held constant

Vertical real estate in a browser is the most important constraint. Dunton
should support only sidebar mode and should attempt to move the URL bar out of
the page-viewing window and into the sidebar or another non-top-chrome
placement.

## Core proposition: the Dunton Spine

Treat the browser frame as a **Sidebar Spine**, not as a conventional top
toolbar moved left.

- The web page owns the full top edge of the viewing pane: no horizontal tab
  strip, toolbar row, or resting URL row above it.
- Every persistent browser affordance lives in a sidebar. This is one shell
  with two densities, not an option to revert to a top-chrome layout.
- **Pillar** is a narrow, always-visible rail (roughly 52–64 px) for spaces,
  tabs, saved items, and essential status.
- **Deck** is the expanded sidebar (roughly 260–320 px) for browsing,
  research, and Project work. It may overlay the page when transient or be
  pinned open when a person wants the room.
- The active page gets a small, trustworthy **Page Passport**: favicon,
  registrable domain, title, loading state, and access to page actions.
- The former URL bar becomes a temporary **Navigation Lens**: an editable
  sidebar field that appears on command, rather than permanent browser chrome.

~~~text
[ Pillar ] [ Deck — expanded on demand          ] | Web page
 spaces       Navigate / search / deterministic    | begins at the
 tabs         route input                          | very top of its
 saved        active Page Passport                 | viewing pane
              history / page actions / workbench   |
              github.com · current page            |
~~~

This changes the product feeling from “a browser whose controls were shifted
left” to “a calm web canvas with a purposeful navigation spine.”

## Recommended resting and invoked behavior

### Resting state

The Pillar remains visible. The viewing pane has no top browser chrome. The
Deck may be closed, leaving only a compact active-page identity treatment in
the sidebar. The person can still identify the page’s real domain, current
named browsing space, and backing Profile without opening an overlay.

### Navigation state

Pressing the platform location shortcut, clicking the active Page Passport, or
starting a deliberate navigation opens the Navigation Lens in the Deck. It
focuses an ordinary horizontal input—URLs should not be rotated vertically—and
offers:

- direct URL navigation;
- ordinary web search;
- tabs, bookmarks, and history candidates;
- deterministic Dunton navigation shortcuts such as a future Route syntax;
- back, forward, reload/stop, copy canonical URL, share, and page actions;
- a clear preview before a route leaves Dunton for an external destination.

Escape collapses the Lens and returns focus predictably to the invoking page or
control. Opening the Lens should overlay rather than consume vertical page
space.

### Route and command distinction

The Navigation Lens can be a browser-navigation front door, but it must not
turn into an ambient Project assistant. The existing command-box boundary still
applies: Project Knowledge lookup, a typed Project change, and a model-backed
Ask each require an explicit labelled mode, Project, scope, and the normal
review/Grant flow. A deterministic web Route is not permission to search page
contents, history, Profile data, or Project Knowledge.

## Location concepts to explore

| Concept | Placement and interaction | Why it is interesting | Principal risk |
| --- | --- | --- | --- |
| **Sidebar OmniDock** | A Navigation Lens at the top of the expanded Deck; current page, tabs, and actions sit below. | Familiar enough for a first browser release while removing all page-top chrome. | Can become a generic mini toolbar unless the resting state stays quiet. |
| **Address Shelf** | A compact Page Passport at the bottom of the sidebar expands into URL, permissions, copy/share, reload, and history. | Feels more like a contextual dock than browser furniture. | Less conventional for desktop users. |
| **Tab-as-address** | The active vertical tab row becomes editable when clicked; no standalone global URL field. | Makes the tab itself the current page’s control surface. | A new-page action and universal search must remain obvious. |
| **Command Compass** | The location shortcut opens a sidebar command surface that can navigate, search, switch a tab, reopen history, or invoke a clearly separate Project mode. | Gives one fast, keyboard-first front door without a horizontal omnibox. | Needs a discoverable mouse entry point and strict mode clarity. |
| **Origin Passport** | At rest, show a human-readable page trail plus the real domain; reveal the canonical URL and site details on interaction. | Reduces URL noise without hiding identity. | Breadcrumbs cannot replace a real, inspectable origin. |
| **History Stream** | The sidebar becomes a task- or site-grouped timeline; selecting a point is a visible form of back/forward. | Makes browsing memory usable as context, rather than a stack of invisible steps. | Ambitious and less immediately familiar than browser buttons. |
| **Edge Navigator** | Back, forward, reload, and the Lens appear when the person approaches the sidebar edge or invokes a shortcut. | Produces a notably calm, full-canvas experience. | Hidden controls must never be the only way to complete a normal action. |

The leading candidate is a combination: **Sidebar OmniDock + Page Passport +
Navigation Lens**, with History Stream and Tab-as-address explored as later
variants.

## Safety and clarity rules

Hiding a conventional address bar must not weaken the browser’s identity and
permission signals.

- The actual registrable domain remains readable in the resting sidebar; a
  favicon or page title alone is not enough.
- The full URL is always one clear action away, copyable, and visible during
  editing and destination preview.
- A cross-origin navigation briefly makes the old and new origins legible.
- The named browsing space and backing Profile remain separate, persistent
  facts. They are not merged into the Page Passport or relabelled as one
  “workspace.”
- A vertical tab list contains Views from this Window’s one named browsing
  space only. Other spaces remain separate Window/focus targets, never tabs
  mixed into one rail.
- Permission prompts, downloads, credential use, route rationale, and an
  active browser lease retain their existing browser-chrome visibility
  requirements.
- Familiar keyboard navigation and direct controls remain available. Gesture,
  hover, or edge-reveal behavior is optional acceleration, never the sole
  interaction.
- The sidebar has no authority merely because it is native chrome. Browser Core
  still owns navigation and identity-sensitive browser actions; Project/Runtimes
  retain their existing authority and review boundaries.

## Product fit

This direction deliberately picks up the existing live design questions rather
than silently resolving their safety boundaries:

- It is a strong candidate for **B1 — Navigation shell geometry**, specifically
  the vertical-sidebar-shell family. The user direction proposes that this
  become the sole shell; that remains a founder decision, not a conclusion
  already adopted by this note.
- It must be paired with a real **B2 — Space/Profile identity indicator**;
  Page Passport describes web-page origin and cannot substitute for
  space/Profile identity.
- It is compatible with **B3 — Command surface** only if browser navigation
  stays distinct from explicit Project Knowledge and Ask flows.
- It must survive the ordinary-browser proof: normal navigation, pop-ups,
  downloads, history, permissions, errors, and session restore must remain
  immediately recognizable.

Relevant current contracts:

- [Browser chrome anatomy](../sitemap/browser/02-browser-chrome-anatomy.md)
- [Cross-cutting browser design questions](../sitemap/browser/_challenges.md)
- [Ordinary browsing quality](../sitemap/browser/04-ordinary-browsing-quality.md)
- [Knowledge-aware command box](../sitemap/browser/07-knowledge-aware-command-box.md)
- [Browser-first platform boundary](../architecture/07-browser-first-platform.md)

## Surface boundary

This is a **Dunton Browser** idea. A first-party browser controls its own
omnibox, tab/View presentation, sidebar, link routing, and browser chrome, so
it can genuinely remove top-page chrome.

Dunton for Chrome cannot relocate or remove Chrome’s native address bar. Its
side panel must not imitate a tab strip or omnibox. It can share Project
semantics and explicit, user-invoked workflows, but this visual shell is not an
extension feature.

## Deliberately unresolved questions

1. Should the full Deck overlay the page by default, or permanently reserve
   width for people who favor spatial navigation?
2. Is the Navigation Lens best at the Deck’s top, bottom as an Address Shelf,
   or inside the active tab row?
3. Should back/forward remain visible at rest, live in Page Passport, or become
   both keyboard-native and history-stream driven?
4. How can the narrowest Pillar keep the page domain, named space, and Profile
   legible without collapsing them into one ambiguous badge?
5. How should the operating-system titlebar/window controls be integrated so
   the web page still feels vertically unconstrained?
6. Can a first-time browser user find a second tab, reopen history, and inspect
   the URL without training?
7. Which elements remain visible when a lease, route rationale, or degraded
   Runtime state needs priority over ordinary navigation?
8. Can a History Stream remain explicitly Profile-scoped and optional, without
   inferring Project membership or aggregating history across Profiles?

## Suggested design validation

Render the Sidebar Spine at real density and compare it against the existing
shell options. Test these non-negotiable states:

- 12+ Views in one named browsing space, with long titles;
- a narrow window, where space and Profile identity remain name-and-icon
  visible;
- direct URL entry, ordinary search, history traversal, copy URL, and a
  cross-origin redirect;
- a resolver-selected route with its rationale and undo;
- an active browser lease, degraded Runtime, download, permission prompt,
  certificate error, and session restore;
- an explicitly invoked Project command mode, proving that it is not a hidden
  global chat field.

Success is not simply a page with more vertical pixels. The shell should make
ordinary browsing feel calmer and more direct while preserving browser
familiarity, visible identity, and the person’s control.
