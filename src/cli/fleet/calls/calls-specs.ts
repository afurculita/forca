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
    usage: 'orca calls assign <id> (--project <name|id> | --you | --none) [--json]',
    allowedFlags: [...CLI_GLOBAL_FLAGS, 'id', 'project', 'you', 'none'],
    positionalArgs: ['id'],
    notes: [
      '--you is for calls not about a project, like recruiter calls. --none sends it back to the inbox.'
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
      'orca calls config [--krisp on|off] [--krisp-folder <path>] [--project <name|id> [--others notes|tasks] [--decisions knowledge-base|none] [--notes calls-store|folder] [--notes-folder <path>]] [--json]',
    allowedFlags: [
      ...CLI_GLOBAL_FLAGS,
      'krisp',
      'krisp-folder',
      'project',
      'others',
      'decisions',
      'notes',
      'notes-folder'
    ],
    notes: [
      "With --project and no change, shows that project's settings. Tasks always go to the project's own tracker for now.",
      'A notes folder must be outside every repo: call notes are never committed.'
    ],
    examples: [
      'orca calls config',
      'orca calls config --krisp-folder ~/Krisp',
      'orca calls config --project forca --others tasks'
    ]
  }
]

export const FLEET_CALLS_ROOT_HELP = [
  'Calls (Forca):',
  '  calls list                List calls Forca took in (Krisp, imported files)',
  '  calls show                Show a call and its transcript',
  '  calls import              Take in a .vtt, .srt, .txt or .md transcript',
  '  calls assign              Say which project a call is about, or --you',
  '  calls speakers            Give speakers real names',
  '  calls config              Krisp folder and per-project call settings',
  ''
]
