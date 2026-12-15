# Browser containers

Goal: `Browser containers` (Tasks page). Idea from ardia-browser/ardia#8160 (tab containers).

## What

Each local browser profile can have named containers. Personal, Work, Banking and Shopping are
offered until the profile has its own. Each container keeps its own cookies, site storage and cache,
apart from its profile and from the other containers. Two tabs on the same site in different
containers never share a sign-in.

- Right-click a browser tab: **Open in container** (a new tab with the same address) or **Move to
  container** (this tab reloads in the other jar; "No container" moves it back).
- Container tabs show their color as a line under the tab, a tint over it, or a dot (Settings).
- Settings › Browser › a profile's **Containers** button: add, edit, **Clear data…** and delete, each
  destructive action asking first. Deleting a profile deletes its containers; their tabs move off.

## How

A container is a hidden **isolated profile** in upstream's `browserSessionRegistry` (its own
`persist:…-browser-session-<uuid>` partition). The tab stores the container's id and partition as
its `sessionProfileId` / `sessionPartition`, so admission, links, popups, duplicates and restore
work unchanged. Fork main code keeps the list (`id`, parent profile, name, color, icon) in
`forca-browser-containers.json` and drops containers whose parent profile is gone. The renderer
hides container ids from the profile lists (Settings, toolbar submenu, Forca picker).

## Phases

| Phase | What                                              | Status        |
| ----- | ------------------------------------------------- | ------------- |
| 1     | Containers in local profiles: menu, tab, Settings | see LOCAL-234 |

## Left for later

- SSH and paired-host workspaces: the menu shows only for local workspaces.
- Extensions and site permissions are the container's own, not its profile's (upstream keys them by
  profile id). Sharing them needs the route-profile mapping upstream uses for SSH pages.
- Upstream lists that still show containers as "<name> container" profiles: site permissions,
  cookie import target, the CLI's `browser profile list`.
- Mobile shows container tabs with no color.
