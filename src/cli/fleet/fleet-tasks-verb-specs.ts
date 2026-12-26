// Forca fork: help for the short `orca fleet-tasks` verbs (fleet/plans/task-keys-features.md, 4).
import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

export const CHAT_TASK_NOTE =
  "Leave out <task> inside an Orca chat to use the chat's task: the one in progress that the chat was started on or last moved, else ORCA_TASK=<KEY> from the environment (set for chats started on a task)."
const NEW_TASK_NOTE =
  "Makes a Local task in the project the command runs in (or --source <projectId>). In a chat it comes from the chat's task and joins its goal, unless --from or --goal says otherwise (--from none, --goal none)."
const PLACE_FLAGS = ['source', 'from', 'goal', 'waits-on', 'body']

const FINISH_TASK_NOTE = '<task> is a key like FOR-12 or a forca-task:/// link.'

export const FLEET_TASK_VERB_SPECS: CommandSpec[] = [
  {
    path: ['fleet-tasks', 'finish'],
    summary: 'Mark a task done and leave a handoff note for the next phase',
    usage: 'orca fleet-tasks finish [<task>] --handoff <text> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source', 'handoff'],
    positionalArgs: ['task'],
    examples: [
      'orca fleet-tasks finish FOR-12 --handoff "Shipped the sidebar rows. Left: the empty state. Watch: the 60 s poll on remote hosts."'
    ],
    notes: [
      FINISH_TASK_NOTE,
      CHAT_TASK_NOTE,
      'Saves the note as a `Handoff: ...` comment. Start on the next phase gives the note to its new chat.'
    ]
  },
  {
    path: ['fleet-tasks', 'ask'],
    summary: 'Ask the person to decide: a Decide task with options they answer with one click',
    usage:
      'orca fleet-tasks ask <question> [--option <text> ...] [--recommend <n>] [--body <text>] [--from <task|none>] [--goal <goal|none>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'question', 'option', 'recommend', ...PLACE_FLAGS],
    repeatableFlags: ['option', 'waits-on'],
    positionalArgs: ['question'],
    examples: [
      'orca fleet-tasks ask "Rename Goal to Plan?" --option "Rename in shown text" --option "Keep Goal" --recommend 1'
    ],
    notes: [
      NEW_TASK_NOTE,
      'The title gets "Decide: " and the label decision. Ask in chat as well; the answer comes back as a message starting "Answer to <KEY>".'
    ]
  },
  {
    path: ['fleet-tasks', 'check'],
    summary: 'Leave something for the person to check by hand: a Verify task',
    usage:
      'orca fleet-tasks check <what> [--steps <text>] [--body <text>] [--from <task|none>] [--goal <goal|none>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'what', 'steps', ...PLACE_FLAGS],
    repeatableFlags: ['waits-on'],
    positionalArgs: ['what'],
    examples: [
      'orca fleet-tasks check "Login on Safari" --steps "1. Open the app in Safari 2. Sign in with Google"'
    ],
    notes: [NEW_TASK_NOTE, 'The title gets "Verify: " and the label verify.']
  },
  {
    path: ['fleet-tasks', 'check-result'],
    summary: 'Record how a Verify task went and close it',
    usage: 'orca fleet-tasks check-result [<task>] (--passed | --failed) [--note <text>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'passed', 'failed', 'note'],
    booleanFlags: ['passed', 'failed'],
    positionalArgs: ['task'],
    examples: ['orca fleet-tasks check-result FOR-12 --failed --note "Safari shows a blank page"'],
    notes: [
      FINISH_TASK_NOTE,
      CHAT_TASK_NOTE,
      'Saves the result on the task and in its history, leaves a "Check passed" or "Check failed" comment, and marks the task done.'
    ]
  },
  {
    path: ['fleet-tasks', 'follow'],
    summary: 'Note side work found along the way: a follow-up task',
    usage:
      'orca fleet-tasks follow <title> [--body <text>] [--from <task|none>] [--goal <goal|none>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'title', ...PLACE_FLAGS],
    repeatableFlags: ['waits-on'],
    positionalArgs: ['title'],
    examples: ['orca fleet-tasks follow "The empty state flickers on slow hosts"'],
    notes: [NEW_TASK_NOTE, 'The task gets the label follow-up.']
  },
  {
    path: ['fleet-tasks', 'next'],
    summary: "Print the next ready task in the chat's plan, or in the project",
    usage: 'orca fleet-tasks next [--source <projectId>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'source'],
    notes: [
      "Ready means To do, not waiting on another task, and not a question or check for the person. Oldest first. In a chat with a task, only that task's goal counts."
    ]
  }
]
