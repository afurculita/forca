import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import type { CommandSpec } from '../discovery/command-spec'

const SCOPE_NOTE =
  '--scope you is the person, in every project; --scope project is the repo this folder or chat works in. Without it, show and search read both.'
const QUOTE_NOTE = 'Quote text with spaces; unquoted words are read as command names.'

export const MEMORY_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['memory', 'show'],
    summary: 'Show the shared memory every agent in Orca reads',
    usage: 'orca memory show [--topic <topic>] [--scope you|project|all] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'scope', 'topic'],
    notes: [
      SCOPE_NOTE,
      'Sessions skip topics read only by search (career, life, health…) and list them instead. --topic <topic> shows one topic in full, loaded or not; a project takes conventions, lessons, facts or decisions.',
      "The files live in ~/.orca/memory (you/MEMORY.md, topics/ notes), except a project's MEMORY.md, which lives in its repo (docs/knowledge/MEMORY.md by default) when the repo is on this machine."
    ]
  },
  {
    path: ['memory', 'add'],
    summary: 'Save one fact to the shared memory',
    usage:
      'orca memory add "<fact>" [--kind rule|prefers|decided|lesson|fact] [--scope you|project] [--topic <topic>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'fact', 'kind', 'scope', 'topic'],
    positionalArgs: ['fact'],
    notes: [
      QUOTE_NOTE,
      'One short fact per line; never a secret. Without --scope, rules and preferences go to you, everything else to the project.',
      'Rules, preferences and decisions are saved only when the person typed them in the calling chat; otherwise they wait in the inbox (orca memory inbox).',
      'A fact that repeats or nearly repeats a saved one is refused; use orca memory replace when it changed.',
      'You facts belong to a topic (orca memory topics lists them). Pick the one that fits; name a new topic only when none does.'
    ],
    examples: [
      'orca memory add "Answers in simple English, short sentences" --kind prefers',
      'orca memory add "The API retries 429s itself; do not wrap calls in retry" --kind lesson'
    ]
  },
  {
    path: ['memory', 'forget'],
    summary: 'Remove one fact from the shared memory',
    usage: 'orca memory forget "<words of the line>" [--scope you|project] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'words', 'scope'],
    positionalArgs: ['words'],
    notes: [
      QUOTE_NOTE,
      'The words must match exactly one line; when several match, they are listed.'
    ]
  },
  {
    path: ['memory', 'replace'],
    summary: 'Replace one fact in the shared memory with a new one',
    usage:
      'orca memory replace "<words of the old line>" --with "<new fact>" [--kind <kind>] [--topic <topic>] [--scope you|project] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'words', 'with', 'kind', 'topic', 'scope'],
    positionalArgs: ['words'],
    notes: [
      QUOTE_NOTE,
      'The words must match exactly one line.',
      'Without --topic the fact stays in its topic; with it, the fact moves.'
    ]
  },
  {
    path: ['memory', 'search'],
    summary: 'Search the shared memory, its topic notes and archive',
    usage: 'orca memory search "<words>" [--scope you|project|all] [--sessions] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'query', 'scope', 'sessions'],
    positionalArgs: ['query'],
    notes: [
      QUOTE_NOTE,
      SCOPE_NOTE,
      'Words match their other forms ("deploying" finds "deploy"). Facts that stopped being true show as past facts, with the day they ended and what replaced them.',
      '--sessions also searches past conversations with every agent (as orca search does).'
    ]
  },
  {
    path: ['memory', 'inbox'],
    summary: 'List facts waiting for your yes before they join the memory',
    usage: 'orca memory inbox [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      "Only the person keeps inbox facts, in Settings → Memory → Inbox: Orca can't tell their terminal from an agent's."
    ]
  },
  {
    path: ['memory', 'drop'],
    summary: 'Drop inbox facts',
    usage: 'orca memory drop <n>[,<n>...]|all [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'numbers'],
    positionalArgs: ['numbers']
  },
  {
    path: ['memory', 'import'],
    summary: "Bring another tool's memory into the inbox",
    usage:
      'orca memory import claude|codex|gemini|remember|bots|all [--from <claude-config-folder>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'source', 'from'],
    positionalArgs: ['source'],
    notes: [
      "claude reads Claude Code's auto-memory from ~/.claude (or CLAUDE_CONFIG_DIR) and every Claude account Orca manages.",
      'codex reads ~/.codex/memories/MEMORY.md (or CODEX_HOME); gemini reads the Added Memories in ~/.gemini/GEMINI.md and ~/.qwen/QWEN.md.',
      "remember reads each repo's .remember/core-memories.md; bots reads the rules, preferences, decisions and lessons in Orca bots' memory.",
      'all reads every one of them.',
      'Imported facts wait in the inbox; nothing joins the memory until you keep it in Settings → Memory.'
    ]
  },
  {
    path: ['memory', 'mcp'],
    summary: 'Serve the shared memory as an MCP server over stdio, for apps outside Orca',
    usage: 'orca memory mcp',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      "Add it to an app's MCP config as the command `orca` with the arguments `memory mcp`, for example in Claude Desktop.",
      'Tools: memory_show, memory_search, memory_add, memory_replace, memory_forget. They pass the same checks as the orca memory commands; rules, preferences and decisions wait in the inbox.',
      'Orca must be running on this computer.'
    ]
  },
  {
    path: ['memory', 'topics'],
    summary: 'List the topics your personal memory is sorted into',
    usage: 'orca memory topics [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      'Topics read only by search (career, life and sensitive ones by default) never load into a session; find them with orca memory search.',
      'Only the person renames a topic or changes when it loads, on the Memory page.'
    ]
  },
  {
    path: ['memory', 'sync'],
    summary: 'Sync the memory with your other machines through a private git repo',
    usage: 'orca memory sync [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      'Syncs now. Orca also syncs a few seconds after each change, and while nothing changes every 5 minutes to an hour.',
      'Only the person sets the repo or picks the machine that runs the nightly review, in Settings → Memory.'
    ]
  },
  {
    path: ['memory', 'reflect'],
    summary: 'Review the conversations since the last review and update the memory now',
    usage: 'orca memory reflect [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      'Orca runs this every night after 3 AM. It reads Claude, Codex and Gemini conversations on this computer, terminals and chats alike, with your default text agent and no tools.',
      'Lessons and facts are saved with Undo; rules, preferences and decisions wait in the inbox; repeated lines merge and stale ones retire, into archive.md.'
    ]
  },
  {
    path: ['memory', 'layers'],
    summary: 'List the outside memory layers (Mem0, Graphiti and others) this computer connects',
    usage: 'orca memory layers [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      '`orca memory search` also asks each layer with Recall on, for two seconds at most; its answers are quoted data, never memory.',
      'Only the person connects a layer and turns on Mirror (send every fact to it) or Learn (put what it holds into the inbox), in Settings → Memory.'
    ]
  }
]
