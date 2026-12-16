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

A container runs its profile's extensions (enabled list and pins are the profile's; each extension's
own storage is the container's) and uses its profile's site permissions and zoom.
`container-owners.ts` keeps a sync map from container to parent that upstream's extension source
lookup and per-site store ask. SSH workspace pages key their jar by the tab's profile id, so a
container gets its own jar on each SSH host; Clear data clears those too.

## Phases

| Phase | What                                              | Status        |
| ----- | ------------------------------------------------- | ------------- |
| 1     | Containers in local profiles: menu, tab, Settings | see LOCAL-234 |
| 2     | Checks: restart, links, Tint and Dot              | see LOCAL-235 |
| 3     | SSH workspaces                                    | see LOCAL-236 |
| 4     | Profile's extensions and site settings            | see LOCAL-237 |

## Left for later

- Paired-host pages: their profiles live on the server, so the menu stays hidden there.
- SSH pages in a container are not tested against a real SSH host (unit test only).
- Upstream lists that still show containers as "<name> container" profiles: site permissions,
  cookie import target, the CLI's `browser profile list`.
- Mobile shows container tabs with no color.
