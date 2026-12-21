// Forca fork: `orca settings`, `orca mcp add|remove`, `orca keybindings reload`, `orca browse` and
// `orca go`.
import { CLI_GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import type { CommandSpec } from '../discovery/command-spec'
import { FLEET_CALLS_ROOT_HELP, FLEET_CALLS_SPECS } from './calls/calls-specs'

export const FLEET_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['settings', 'get'],
    summary: "Show the Orca host's settings, or one setting",
    usage: 'orca settings get [key] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'key'],
    positionalArgs: ['key'],
    notes: [
      'Without a key, lists every setting the host shares with its clients.',
      'Settings the CLI cannot change are marked (read-only).'
    ],
    examples: ['orca settings get', 'orca settings get nativeChatPermissionMode --json']
  },
  {
    path: ['settings', 'set'],
    summary: 'Change one Orca setting on the host; it applies at once',
    usage: 'orca settings set <key> <value> [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'key', 'value'],
    positionalArgs: ['key', 'value'],
    notes: [
      'The value is read as JSON when it parses (true, 42, null, ["a"], {"enabled":false}), else as text.',
      'Unknown keys are refused with the closest matches. `orca settings get` lists the keys.'
    ],
    examples: [
      'orca settings set compactWorktreeCards true',
      'orca settings set nativeChatPermissionMode default',
      `orca settings set hostNotifications '{"terminalBell":false}'`
    ]
  },
  {
    path: ['mcp', 'add'],
    summary: 'Add an MCP server to Orca on the host, for every workspace',
    usage:
      'orca mcp add <name> [--env KEY=VALUE]... -- <command> [args...] | orca mcp add <name> --url <url> [--header "Name: value"]...',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'name', 'url', 'env', 'header'],
    repeatableFlags: ['env', 'header'],
    positionalArgs: ['name'],
    notes: [
      'Everything after `--` is the command that starts the server and its arguments.',
      'A name is letters, digits, - and _. A name already in use is refused.'
    ],
    examples: [
      'orca mcp add files -- npx -y @modelcontextprotocol/server-filesystem /tmp',
      'orca mcp add github --env GITHUB_TOKEN=ghp_xxx -- npx -y @modelcontextprotocol/server-github',
      'orca mcp add docs --url https://mcp.example.com/mcp --header "Authorization: Bearer xxx"'
    ]
  },
  {
    path: ['mcp', 'remove'],
    summary: 'Remove an MCP server from Orca on the host, by name or id',
    usage: 'orca mcp remove <name|id> [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'name'],
    positionalArgs: ['name'],
    destructive: true,
    examples: ['orca mcp remove files']
  },
  {
    path: ['keybindings', 'reload'],
    summary: 'Re-read ~/.orca/keybindings.json and apply it in every window',
    usage: 'orca keybindings reload [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS],
    notes: [
      'Does what Settings > Shortcuts > Reload does. Problems in the file are listed; valid bindings still apply.',
      'Only the desktop app has shortcuts; a headless server refuses this.'
    ],
    examples: ['orca keybindings reload', 'orca keybindings reload --json']
  },
  {
    path: ['go'],
    summary: 'Open a place in Forca by its URL: a page, setting, task, chat, file or web page',
    usage: 'orca go <url> [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'url'],
    positionalArgs: ['url'],
    notes: [
      'Takes forca:// links (forca://settings/appearance, forca://tasks/FOR-12, forca://chat/<session-id>, forca://memory, forca://focus/rules, forca://links, forca://newtab), file:///path#L42 and http(s) pages. See fleet/plans/forca-urls.md.',
      'A URL only goes somewhere: it never runs, sends or changes anything. Something that is gone shows a short note in the app.'
    ],
    examples: ['orca go forca://settings/appearance', 'orca go forca://tasks/FOR-12']
  },
  {
    path: ['browse'],
    summary: 'Hand a browser goal to a lean agent on one page; prints only its answer',
    usage:
      'orca browse --page <browserPageId> <goal> [--model <name>] [--max-turns <n>] [--max-budget-usd <n>] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'page', 'goal', 'model', 'max-turns', 'max-budget-usd'],
    positionalArgs: ['goal'],
    notes: [
      'Runs Claude Code (`claude`) with a short browser prompt and one tool, so each browser step reads about 5k tokens instead of your whole conversation.',
      'That agent can run only page commands on this one tab: no terminals, other tabs, files or settings. It treats page text as data.',
      'Defaults: --model sonnet, --max-turns 40, --max-budget-usd 1. The answer goes to stdout; turns, tokens and cost go to stderr.'
    ],
    examples: [
      'orca browse --page <browserPageId> "Search for oak tables under $300 and list the first five with prices"',
      'orca browse --page <browserPageId> "Log the error shown after submitting the empty form" --model haiku'
    ]
  },
  ...FLEET_CALLS_SPECS
]

const FLAG_HELP: Record<string, Record<string, string>> = {
  'settings get': { key: '--key <key>            Setting to show; also accepted positionally' },
  'settings set': {
    key: '--key <key>            Setting to change; also accepted positionally',
    value: '--value <value>        New value, JSON or text; also accepted positionally'
  },
  'mcp add': {
    name: '--name <name>          Server name; also accepted positionally',
    url: '--url <url>            URL of an HTTP MCP server (instead of `-- <command>`)',
    env: '--env KEY=VALUE        Environment variable for a command server; repeatable',
    header: '--header "Name: value" HTTP header for a URL server; repeatable'
  },
  'mcp remove': { name: '--name <name|id>       Server to remove; also accepted positionally' }
}

/** Help line for a flag of a fleet command, or undefined to fall back to upstream's help. */
export function fleetFlagHelp(command: string, flag: string): string | undefined {
  return FLAG_HELP[command]?.[flag]
}

const ROOT_HELP_SECTION = [
  'Settings and shortcuts (Forca):',
  "  settings get              Show the host's settings, or one setting",
  '  settings set              Change one setting; it applies at once',
  '  keybindings reload        Re-read ~/.orca/keybindings.json in every window',
  '  mcp add                   Add an MCP server (-- <command> or --url)',
  '  mcp remove                Remove an MCP server by name or id',
  ''
]

/** Root help with the fleet commands placed before the Plugins section. */
export function withFleetRootHelp(text: string): string {
  const lines = text.split('\n')
  const at = lines.indexOf('Plugins:')
  if (at === -1) {
    return text
  }
  return [
    ...lines.slice(0, at),
    ...ROOT_HELP_SECTION,
    ...FLEET_CALLS_ROOT_HELP,
    ...lines.slice(at)
  ].join('\n')
}
