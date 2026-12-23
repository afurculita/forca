# Space sidebar sections

Status: tracked as a goal in Forca Tasks (see the goal "Space sidebar sections").

## Why

In spaces mode the left sidebar shows one space. Until Dec 23 we drew it by wrapping upstream's
`WorktreeList` (inside upstream's Projects section) and patching upstream's header, nav, Bots and
intro code from the inside. Upstream then rebuilt its sidebar around sections (Projects, Bots,
Threads) that the user can show, hide, reorder and resize, plus a one-time "Make the sidebar yours"
intro. Our patches stopped working:

- upstream's Bots section showed above the space head, though Bots live on the rail;
- the intro card covered the space dock;
- with Threads on, upstream's Threads section would sit beside the space.

Upstream's section model knows exactly three sections (`'bots' | 'projects' | 'threads'`, order kept
in two settings). Adding ours to it would touch 6-8 upstream files that upstream is still changing.

## Decision (Dec 23)

- One switch: in spaces mode, upstream's `sidebar/index.tsx` draws `ForcaSidebarBody` in place of
  its own nav and sections. Upstream's sections, their settings and their intro are not used there.
  Activity (`sidebarBody === 'agents'`) stays upstream's.
- Our own section list: Favorites, Links, Needs you, Work, Tabs, Chats, Threads, Child workspaces,
  Folders. Each has an on/off switch and an up/down order, saved in the fork's spaces store and set
  in Settings > Workspaces.
- Chats stays as it is: the chats open in this space.
- A new Threads section shows only this space's threads (all its workspaces): upstream's thread
  rows, statuses and "Move to Done", reused through their exports, never edited.
- Upstream code is a library here: we call its components and hooks; we do not patch them.

## Spaces on the app rail (Dec 23)

- Spaces is its own app rail button, above upstream's Workspaces button, and it is what the rail
  opens on at every launch. Spaces shows `ForcaSidebarBody`; Workspaces shows upstream's own
  project list, untouched. So upstream can change its list freely without meeting ours.
- The choice lives in a window-only store in `src/renderer/src/fleet/spaces/spaces-rail.tsx`.
  Clicking the button already in front folds the column, like upstream's Workspaces.
- With spaces mode off there is no Spaces button and nothing changes from upstream.

## Rules for future syncs

- The only upstream seams are the switch in `sidebar/index.tsx`, the intro gate in
  `SidebarSectionsIntroHost.tsx` and the Spaces rail button hooks in `AppRail.tsx` and `AppRailButton.tsx`. Everything else lives under `src/renderer/src/fleet/spaces/`.
- Read reactive values with hooks and pass them in. The React compiler caches pure calls by their
  arguments, so a store read inside a plain function goes stale.
- `tests/e2e/fleet/space-sidebar-contract.spec.ts` checks that spaces mode shows only our sections:
  no upstream Bots or Threads section, no intro card. A sync that breaks this fails that spec.

## Phases

1. Takeover: the switch, the intro gate, the banners we keep (terminal daemon, Git toolchain), the
   contract spec. Remove the older inside patches that the switch makes dead.
2. Section list: ids, on/off and order in the spaces store; Settings > Workspaces rows with a switch
   and move up/down; the sidebar draws sections in that order.
3. Threads section: this space's threads with upstream's rows, To do and Done, and "New thread" that
   starts in this space.
