# Forca: settings, MCP servers, shortcuts and links

Change the host's settings, MCP servers and shortcuts from the CLI. Each change applies at once; no
file edits and no restart.

```text
ORCA settings get --json
ORCA settings get nativeChatPermissionMode
ORCA settings set compactWorktreeCards true
ORCA settings set hostNotifications '{"terminalBell":false}'
ORCA mcp add files -- npx -y @modelcontextprotocol/server-filesystem /tmp
ORCA mcp add github --env GITHUB_TOKEN=xxx -- npx -y @modelcontextprotocol/server-github
ORCA mcp add docs --url https://mcp.example.com/mcp --header "Authorization: Bearer xxx"
ORCA mcp remove files
ORCA keybindings reload
```

- `settings set` reads the value as JSON when it parses, else as text. An unknown key fails with the closest matches; `settings get` lists the keys, marking those the CLI cannot change as read-only. Some settings refuse agents and say to change them in Orca Settings: tell the user, do not work around it.
- `mcp add` takes everything after `--` as the server's command and arguments. A name already in use is refused; `mcp remove` takes a name or an id from `mcp list`.
- `keybindings reload` re-reads `~/.orca/keybindings.json` after you edit it, like Settings > Shortcuts > Reload, and lists any problems in the file.

## Links to places in Forca

Everything in Forca has a link. Put them in replies, notes and task text as Markdown links, like
`[FOR-12](forca://tasks/FOR-12)`: a bare `forca://` address is not clickable. `ORCA go <url>` opens
one. A link only goes somewhere; it never runs or changes anything.

```text
forca://settings/appearance#font-size   a Settings page, and a section on it
forca://tasks/FOR-12                    a task by its key (forca://tasks for the Tasks page)
forca://chat/<orca-session-id>          a chat (#item-<id> for one message)
forca://memory/<project>/knowledge      project memory (memory or knowledge tab)
forca://focus/rules                     the Focus page (now, rules or time)
forca://links                           a page: links, skills, automations, activity, plugins
forca://workspace/<workspace-id>        a workspace
forca://terminal/<terminal-id>          an open terminal
forca://newtab                          the new tab page
file:///abs/path/App.tsx#L42            a file at a line
ORCA go forca://tasks/FOR-12
```
