# Plan: Forca Artifacts that beat Claude and Codex

Status: approved 2026-12-21 (written 2026-12-20). Step 1 is FOR-470 (our own server at `share.fork.works`, see
`forca-cloud.md`), already in progress. One open decision: who pays for AI inside a page (step 9).

Goal: a page an agent makes in Forca can do more than a Claude artifact or an OpenAI Site. It can
show live data from your own machine, refresh itself on a schedule, and take comments that go back
to the agent that made it. Any agent can make one: Claude, Codex, Gemini.

## What Forca has today

- Pages upload to Orca's server `share.onorca.dev` (`src/main/artifacts/artifact-cloud-config.ts`).
  FOR-470 moves them to our server.
- HTML and Markdown only. A page's own images and files are not uploaded (`references/artifacts.md`).
  The CLI sends at most 800 KiB; the server takes 10 MiB.
- Public link only, and it expires after about 30 days. You can't pick another expiry.
- An update replaces the page. There are no versions, comments, remix, saved data or AI calls.
- `update` and `unshare` need the same local file path and profile that first shared the page.
- Good already: inline chat visuals (`orca-chat-visuals`), the Design tab (`design/<slug>/`), a
  Share button in the editor, browser, doc preview and chat visual toolbars, a mobile viewer, and
  the `orca artifacts` CLI.

## What the others have (December 2026)

| Capability            | Claude                                    | OpenAI                                            | Forca after this plan                          |
| --------------------- | ----------------------------------------- | ------------------------------------------------- | ---------------------------------------------- |
| Formats               | HTML pages, docs, slides, sheets, designs | Sites (full apps); Codex previews HTML, PDF, docs | Folders with files, React, Mermaid, PDF        |
| Sharing               | Private, people, org, public link; roles  | Sites: owner, people, workspace, public           | Private, password, secret link, public; expiry |
| Versions              | Yes, with undo                            | Sites: save then deploy                           | Every update kept, diff, restore               |
| Comments              | Yes; Claude Code answers them             | Space pages only                                  | Go to the agent that made the page             |
| Remix                 | Duplicate                                 | Sites, inside the workspace                       | "Open in Forca" makes a Design folder          |
| Saved data            | 100 MB per page                           | Sites: database and files                         | Shared and per-viewer storage                  |
| AI inside the page    | Yes, viewer pays and must sign in         | Not documented                                    | Yes, owner pays with a cap (to decide)         |
| Live data             | Cloud connectors only, no local MCP       | Sites "connect apps"                              | Your files, commands and local MCP, via Relay  |
| Refresh on a schedule | No                                        | No                                                | Yes, through Automations                       |
| Network and libraries | Strict list of 6 CDNs, no own APIs        | HTTP and WebSockets                               | Owner picks allowed hosts per page             |

Notes: OpenAI removed Canvas in May 2026. Claude pages can't reach local MCP servers or your own
APIs. Sources: support.claude.com article 9487310, code.claude.com/docs/en/artifacts,
learn.chatgpt.com/docs/sites and /docs/artifacts-viewer.

## Steps

Each step is one task in Forca Tasks, in the plan "Artifacts beyond Claude and Codex" (`g-ccd649d4`, label `artifacts`). Each task waits on the one before it.

1. **Our own server (FOR-470).** `fleet/artifacts-server/` on Coolify at `share.fork.works`, sign-in
   through `forca-relay-auth`. Everything below needs it.
2. **Any agent can publish (FOR-473).** An MCP tool (`artifact_publish`, `artifact_update`) next to the CLI, so
   Codex and Gemini publish the same way Claude does. `update` and `unshare` work by artifact id, not
   only by the first local file path. Publish button in the Design tab.
3. **Folders and more formats (FOR-474).** Upload a folder with its images, CSS and JS (fixes "relative assets
   not uploaded"). Build React pages with esbuild when publishing. Render Mermaid. Show PDF and images.
   Raise the CLI limit by uploading in parts.
4. **Versions (FOR-475).** Every update keeps the old copy. The Artifacts page shows the history, a diff
   between two versions, and Restore. A link can point to one fixed version.
5. **Sharing choices (FOR-476).** Private (owner only), password, secret link, or public. Expiry: 7 days,
   30 days or never. View count per page. The Share button shows the current choice.
6. **Comments go back to the agent (FOR-477).** A viewer comments on the page, pinned to a spot. The comment
   reaches the chat that made the page (through Relay when the Mac is online, queued when not). The
   agent changes the page, which makes a new version, and answers. "Make a task" turns a comment
   into a Forca task.
7. **Remix into Forca (FOR-478).** "Open in Forca" on any shared page copies it into `design/<slug>/` in a
   workspace and starts an agent there. "Duplicate" makes a new artifact from a version.
8. **Saved data inside the page (FOR-479).** `window.forca.storage` with a shared store (all viewers) and a
   per-viewer store, kept by the server in SQLite. Size caps per page.
9. **AI inside the page (FOR-480).** `window.forca.ask()` runs a model call through the server. Open decision:
   the owner pays with a monthly cap per page (recommended: viewers need no account), or viewers
   sign in and pay like Claude.
10. **Live data from your workspace (FOR-481).** A page names its data sources: a file, a command, or a local
    MCP tool. The owner allows each one once. The Mac answers through Relay while online; the server
    keeps the last answer and shows its time when the Mac is off.
11. **Refresh on a schedule (FOR-482).** An Automation re-runs a prompt or script and updates the page, for
    daily reports and dashboards. Each run makes a version, so a bad run can be undone.

## Later, not in this plan

A public gallery, custom domains, visitor analytics beyond a view count, and live co-editing.

## Safety rules

- Page scripts run in a sandboxed frame on the `share.fork.works` origin, never with the viewer's
  Forca session.
- Live data (step 10) only answers sources the owner allowed by name. A page can't ask for a new
  source on its own.
- AI calls (step 9) stop at the cap and never show the owner's key to the page.
