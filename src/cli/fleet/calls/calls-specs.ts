// Forca fork: `orca calls`, call transcripts and where their items go (fleet/plans/calls.md).
import { CLI_GLOBAL_FLAGS } from '../../../shared/cli/cli-argument-boundary'
import type { CommandSpec } from '../../discovery/command-spec'

export const FLEET_CALLS_SPECS: CommandSpec[] = [
  {
    path: ['calls', 'list'],
    summary: 'List calls Forca took in, newest first',
    usage:
      'orca calls list [--project <name|id> | --you | --unassigned] [--state <state>] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'project', 'you', 'unassigned', 'state'],
    notes: [
      'States: new, assigned, extracted, reviewed, applied, ignored.',
      'Krisp calls arrive by themselves from ~/Downloads/Krisp Meetings; `orca calls scan` checks now.'
    ],
    examples: ['orca calls list', 'orca calls list --unassigned', 'orca calls list --project forca']
  },
  {
    path: ['calls', 'show'],
    summary: 'Show one call, with its transcript when asked',
    usage: 'orca calls show <id> [--transcript] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id', 'transcript'],
    positionalArgs: ['id'],
    examples: ['orca calls show 3f2a9c1d0b4e --transcript']
  },
  {
    path: ['calls', 'import'],
    summary: 'Take in a transcript file (.vtt, .srt, .txt or .md)',
    usage: 'orca calls import <file> [--project <name|id> | --you] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'file', 'project', 'you'],
    positionalArgs: ['file'],
    notes: [
      'The file is copied into the calls store (~/.orca/calls), never into a repo.',
      'Importing the same file again does nothing and prints the call it already made.'
    ],
    examples: ['orca calls import ~/Desktop/standup.vtt --project forca']
  },
  {
    path: ['calls', 'assign'],
    summary: 'Say which project a call is about, or that it is yours (--you)',
    usage: 'orca calls assign <id> (--project <name|id> | --you | --none | --guess) [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id', 'project', 'you', 'none', 'guess'],
    positionalArgs: ['id'],
    notes: [
      '--you is for calls not about a project, like recruiter calls. --none sends it back to the inbox.',
      '--guess takes the project Forca guessed (shown by `orca calls list`).',
      'A project whose review is tasks or all pulls out and sends items by itself once assigned.'
    ],
    examples: [
      'orca calls assign 3f2a9c1d0b4e --project forca',
      'orca calls assign 3f2a9c1d0b4e --you'
    ]
  },
  {
    path: ['calls', 'speakers'],
    summary: "List a call's speakers, or give them real names",
    usage: 'orca calls speakers <id> [--set "Speaker 1=Katrina; Speaker 2=Dan"] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id', 'set'],
    positionalArgs: ['id'],
    notes: ['Separate pairs with ; or a new line. An empty name ("Speaker 3=") clears it.'],
    examples: [
      'orca calls speakers 3f2a9c1d0b4e',
      'orca calls speakers 3f2a9c1d0b4e --set "Speaker 1=Katrina"'
    ]
  },
  {
    path: ['calls', 'ignore'],
    summary: 'Hide a call from the inbox (--undo brings it back)',
    usage: 'orca calls ignore <id> [--undo] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id', 'undo'],
    positionalArgs: ['id'],
    examples: ['orca calls ignore 3f2a9c1d0b4e']
  },
  {
    path: ['calls', 'extract'],
    summary: 'Pull tasks, decisions and the rest out of a call with Claude (Sonnet), for review',
    usage: 'orca calls extract <id> [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id'],
    positionalArgs: ['id'],
    notes: [
      'The call needs a project or --you first (`orca calls assign`). Takes a minute or two for a long call.',
      'Nothing is written anywhere until you keep items and run `orca calls apply`.'
    ],
    examples: ['orca calls extract 3f2a9c1d0b4e']
  },
  {
    path: ['calls', 'items'],
    summary: "List a call's pulled-out items, what each will do, and whether it is kept",
    usage: 'orca calls items <id> [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id'],
    positionalArgs: ['id'],
    examples: ['orca calls items 3f2a9c1d0b4e']
  },
  {
    path: ['calls', 'review'],
    summary: 'Keep, drop or reword pulled-out items before Apply',
    usage:
      'orca calls review <id> [--keep <i1,i2|all>] [--drop <i3,i4|all>] [--item <i5> --text <words>] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id', 'keep', 'drop', 'item', 'text'],
    positionalArgs: ['id'],
    notes: ['Item ids come from `orca calls items`. Applied items no longer change.'],
    examples: [
      'orca calls review 3f2a9c1d0b4e --keep all --drop i4',
      'orca calls review 3f2a9c1d0b4e --item i2 --text "Send the migration plan to Dan"'
    ]
  },
  {
    path: ['calls', 'apply'],
    summary: 'Send kept items out: tasks, task comments, decision files and the notes',
    usage: 'orca calls apply <id> [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id'],
    positionalArgs: ['id'],
    notes: [
      'Tasks go to the project\'s Local tracker (label "call"); decision files are written into its knowledge base and never committed.',
      'Each item goes out once. Running it again only sends what is left.'
    ],
    examples: ['orca calls apply 3f2a9c1d0b4e']
  },
  {
    path: ['calls', 'scan'],
    summary: 'Check the Krisp folder for new calls now',
    usage: 'orca calls scan [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS],
    examples: ['orca calls scan']
  },
  {
    path: ['calls', 'config'],
    summary: "Show or change the Krisp folder and a project's call settings",
    usage:
      'orca calls config [--krisp on|off] [--krisp-folder <path>] [--me <name>] [--project <name|id> [--others notes|tasks] [--decisions knowledge-base|none] [--notes calls-store|folder] [--notes-folder <path>] [--review always|tasks|all] [--match-words <a,b>] [--match-domains <a.com,b.com>]] [--json]',
    allowedFlags: [
      ...CLI_GLOBAL_FLAGS,
      'krisp',
      'krisp-folder',
      'me',
      'project',
      'others',
      'decisions',
      'notes',
      'notes-folder',
      'review',
      'match-words',
      'match-domains'
    ],
    notes: [
      "With --project and no change, shows that project's settings. Tasks always go to the project's own tracker for now.",
      'A notes folder must be outside every repo: call notes are never committed.',
      'Review: always (default) waits for you; tasks sends task items by themselves; all sends every item.',
      'Match words and guest domains help Forca guess the project of a new call. An empty value clears them.'
    ],
    examples: [
      'orca calls config',
      'orca calls config --krisp-folder ~/Krisp',
      'orca calls config --project forca --others tasks',
      'orca calls config --project forca --match-words "billing,stripe" --match-domains acme.com'
    ]
  },
  {
    path: ['calls', 'search'],
    summary: 'Find what was said in calls: lines that hold every word',
    usage: 'orca calls search <query> [--project <name|id>] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'query', 'project'],
    positionalArgs: ['query'],
    notes: ['`orca search` shows the top call matches too.'],
    examples: ['orca calls search "pricing page"', 'orca calls search redis --project forca']
  },
  {
    path: ['calls', 'prep'],
    summary: "What is still open from a project's earlier calls, before the next one",
    usage: 'orca calls prep [--project <name|id>] [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'project'],
    notes: [
      'Without --project it reads the next 12 hours of your calendar (a Google account connected in Orca) and preps each event it can place.'
    ],
    examples: ['orca calls prep --project forca', 'orca calls prep']
  }
]

export const FLEET_CALLS_ROOT_HELP = [
  'Calls (Forca):',
  '  calls list                List calls Forca took in (Krisp, imported files)',
  '  calls show                Show a call and its transcript',
  '  calls import              Take in a .vtt, .srt, .txt or .md transcript',
  '  calls assign              Say which project a call is about, or --you',
  '  calls speakers            Give speakers real names',
  '  calls extract             Pull tasks and decisions out of a call',
  '  calls review              Keep, drop or reword pulled-out items',
  '  calls apply               Send kept items to tasks, decisions and notes',
  '  calls search              Find what was said in calls',
  '  calls prep                What is still open before the next call',
  '  calls config              Krisp folder and per-project call settings',
  ''
]
