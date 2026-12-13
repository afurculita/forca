import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import type { CommandSpec } from '../discovery/command-spec'

const SCOPE_NOTE =
  '--scope you is the person, in every project; --scope project is the repo this folder or chat works in. Without it, show and search read both.'
const QUOTE_NOTE = 'Quote text with spaces; unquoted words are read as command names.'

export const MEMORY_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['memory', 'show'],
    summary: 'Show the shared memory every agent in Orca reads',
    usage: 'orca memory show [--scope you|project|all] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'scope'],
    notes: [
      SCOPE_NOTE,
      'The files live in ~/.orca/memory: you/MEMORY.md and projects/<repo>/MEMORY.md, plus topics/ notes.'
    ]
  },
  {
    path: ['memory', 'add'],
    summary: 'Save one fact to the shared memory',
    usage:
      'orca memory add "<fact>" [--kind rule|prefers|decided|lesson|fact] [--scope you|project] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'fact', 'kind', 'scope'],
    positionalArgs: ['fact'],
    notes: [
      QUOTE_NOTE,
      'One short fact per line; never a secret. Without --scope, rules and preferences go to you, everything else to the project.',
      'Rules, preferences and decisions are saved only when the person typed them in the calling chat; otherwise they wait in the inbox (orca memory inbox).',
      'A fact that repeats or nearly repeats a saved one is refused; use orca memory replace when it changed.'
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
      'orca memory replace "<words of the old line>" --with "<new fact>" [--kind <kind>] [--scope you|project] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'words', 'with', 'kind', 'scope'],
    positionalArgs: ['words'],
    notes: [QUOTE_NOTE, 'The words must match exactly one line.']
  },
  {
    path: ['memory', 'search'],
    summary: 'Search the shared memory, its topic notes and archive',
    usage: 'orca memory search "<words>" [--scope you|project|all] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'query', 'scope'],
    positionalArgs: ['query'],
    notes: [QUOTE_NOTE, SCOPE_NOTE, 'For past conversations of every agent, use orca search.']
  },
  {
    path: ['memory', 'inbox'],
    summary: 'List facts waiting for your yes before they join the memory',
    usage: 'orca memory inbox [--json]',
    allowedFlags: [...GLOBAL_FLAGS]
  },
  {
    path: ['memory', 'keep'],
    summary: 'Save inbox facts to the memory',
    usage: 'orca memory keep <n>[,<n>...]|all [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'numbers'],
    positionalArgs: ['numbers'],
    examples: ['orca memory keep 1,3', 'orca memory keep all']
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
    usage: 'orca memory import claude [--from <claude-config-folder>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'source', 'from'],
    positionalArgs: ['source'],
    notes: [
      "claude reads Claude Code's auto-memory from ~/.claude (or CLAUDE_CONFIG_DIR) and every Claude account Orca manages.",
      'Imported facts wait in the inbox; nothing joins the memory until you keep it.'
    ]
  }
]
