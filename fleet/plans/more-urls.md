# More URLs: projects, tasks, threads, chats

Status: tracked as a goal in Forca Tasks (see the goal "More URLs").
Follows [forca-urls.md](forca-urls.md) ("Everything has a URL", done Dec 22).

## Why

Tasks and chats already have addresses (`forca://tasks/FOR-12`, `forca://chat/<session-id>`), but
most of the rows that show them have no way to copy the link. Projects and threads have no address at
all. The founder wants all four linkable from wherever they show.

## What exists today (Dec 23)

- **Tasks:** no task row has a menu (Tasks page list, sidebar Work, Overview, a chat's goal list).
  The only ways to get a task's link are the Tasks tab's address and ⌘J "Copy Link to This", and the
  ⌘J way gives `forca://tasks` instead of `forca://tasks/FOR-12`.
- **Chats:** tab rows and sidebar chat rows have Copy Link. These do not: the chat's own right-click
  menu, the chat history list (`AiVaultSessionRow.tsx`), and Activity's thread menu. A closed chat
  opens again from its link.
- **Projects:** a project is a repo (`Repo.id`). There is no project page. A space is usually one
  project. The project header menu and the space menu have no Copy Link.
- **Threads:** a thread is one agent's row: either a chat or a terminal agent. A chat thread is the
  same as its chat. A terminal thread has no address; its saved key (`thread-record.ts`) is
  `[host, workspace, 'terminal', agent, providerSessionId]`, and upstream can reopen it by resuming
  the agent's session (`reopen-thread.ts`). Upstream's `ThreadMenu` has only Move to Done and Delete.

## The new addresses

| Thing             | URL                                                        | Opens                                                                             |
| ----------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A project         | `forca://project/<slug>`                                   | Its space and the workspace last used there (spaces off: its last-used workspace) |
| A chat thread     | `forca://chat/<session-id>` (unchanged)                    | The chat, also when closed                                                        |
| A terminal thread | `forca://thread/<workspace-id>/<agent>/<agent-session-id>` | The live agent pane, or resumes the agent session when it was closed              |

The project slug is the same one Memory uses (`forca-url-memory-project.ts`): a slug, repo id or
display name all resolve. A thread link names no profile or host: it works on the machine that has
the workspace, and says "This thread is not on this machine" otherwise.

## Phases

1. **Tasks:** Copy Link on every task row (Tasks list, sidebar Work, Overview, chat goal list) and
   on decision rows. ⌘J "Copy Link to This" on a task gives `forca://tasks/<KEY>`.
2. **Chats:** Copy Link in the chat's own right-click menu, the chat history list and Activity's
   thread menu.
3. **Projects:** `forca://project/<slug>` (parse, format, open). Copy Link in the space menu and the
   project header menu. The Start box and address bar take it like other forca:// links.
4. **Threads:** `forca://thread/...` for terminal agent threads, opening a live pane or resuming a
   closed one. Copy Link in the Threads sections (the fork's space section and upstream's, one seam
   in `ThreadMenu.tsx`); chat threads copy their chat link.
5. **End-to-end:** the round-trip spec (`tests/e2e/fleet/forca-url-round-trip.spec.ts`) covers a
   project, a task copied from its row, a chat from its own menu, and a terminal thread, also after
   a restart.

## Not in this plan

- A project page of its own. `forca://project/<slug>` lands in the project's space.
- Thread links that work across profiles or on a paired server.
