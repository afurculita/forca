// Forca fork: `orca fleet-tasks`, the Asana, Local and Custom trackers for agents and scripts.
import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

const TASK_NOTE =
  '<task> is a forca-task:/// link, as `list` and `show` print, or a Local key like LOCAL-12. A key is looked up in --source <projectId>, or else the project the command runs in.'
const EDIT_FLAGS = [
  'title',
  'body',
  'body-file',
  'status',
  'assignee',
  'priority',
  'due',
  'labels',
  'goal',
  'blocked',
  'waits-on',
  'from'
]
const PLANNING_NOTE =
  'Local tasks only: --goal <name|id|none>, --blocked <reason|none>, --waits-on <task> (repeat it; "none" clears), --from <task|none> (the task this one came from). <task> may be a key like LOCAL-12.'

export const FLEET_TASKS_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['fleet-tasks', 'trackers'],
    summary: 'List the Asana, Local and Custom task trackers and whether each works',
    usage: 'orca fleet-tasks trackers [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: ['orca fleet-tasks trackers']
  },
  {
    path: ['fleet-tasks', 'sources'],
    summary: "List a tracker's sources: Asana projects, Local projects, or a script's lists",
    usage: 'orca fleet-tasks sources --tracker <asana|local|custom:id> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'tracker'],
    examples: ['orca fleet-tasks sources --tracker local']
  },
  {
    path: ['fleet-tasks', 'list'],
    summary: 'List or search tasks in one source',
    usage:
      'orca fleet-tasks list --tracker <id> --source <id> [--text <words>] [--all] [--limit <n>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'tracker', 'source', 'text', 'all', 'limit'],
    examples: [
      'orca fleet-tasks list --tracker local --source <repoId>',
      'orca fleet-tasks list --tracker asana --source 1203 --text login --json'
    ],
    notes: ['Done tasks are hidden unless you pass --all.']
  },
  {
    path: ['fleet-tasks', 'show'],
    summary: 'Read one task with its description',
    usage: 'orca fleet-tasks show <task> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    examples: ['orca fleet-tasks show forca-task:///local/<repoId>/3'],
    notes: [TASK_NOTE]
  },
  {
    path: ['fleet-tasks', 'create'],
    summary: 'Create a task',
    usage:
      'orca fleet-tasks create --tracker <id> --source <id> --title <text> [--body <text> | --body-file <path|->] [--status <name>] [--assignee <name>] [--priority <name>] [--due <YYYY-MM-DD>] [--labels <a,b>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'tracker', 'source', ...EDIT_FLAGS],
    repeatableFlags: ['waits-on'],
    examples: [
      'orca fleet-tasks create --tracker local --source <repoId> --title "Fix login"',
      'orca fleet-tasks create --tracker local --source <repoId> --title "Billing" --goal "Launch v2"',
      'orca fleet-tasks create --tracker local --source <repoId> --title "Verify: login on Safari" --labels verify --from LOCAL-4'
    ],
    notes: [PLANNING_NOTE]
  },
  {
    path: ['fleet-tasks', 'update'],
    summary: "Change a task's title, description, status, assignee, priority, due date or labels",
    usage:
      'orca fleet-tasks update <task> [--title <text>] [--body <text> | --body-file <path|->] [--status <name>] [--assignee <name|none>] [--priority <name|none>] [--due <YYYY-MM-DD|none>] [--labels <a,b>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source', ...EDIT_FLAGS],
    repeatableFlags: ['waits-on'],
    positionalArgs: ['task'],
    examples: [
      'orca fleet-tasks update forca-task:///local/<repoId>/3 --status Done',
      'orca fleet-tasks update forca-task:///local/<repoId>/3 --blocked "Needs the API key"',
      'orca fleet-tasks update LOCAL-3 --status "In progress"'
    ],
    notes: [
      TASK_NOTE,
      'Status, assignee and priority match by name or id. --labels "" clears them.',
      PLANNING_NOTE
    ]
  },
  {
    path: ['fleet-tasks', 'comment', 'list'],
    summary: "List a task's comments",
    usage: 'orca fleet-tasks comment list <task> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    notes: [TASK_NOTE]
  },
  {
    path: ['fleet-tasks', 'comment', 'add'],
    summary: 'Add a comment to a task',
    usage: 'orca fleet-tasks comment add <task> (--body <text> | --body-file <path|->) [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source', 'body', 'body-file'],
    positionalArgs: ['task'],
    examples: ['orca fleet-tasks comment add forca-task:///local/<repoId>/3 --body "Done in #42"'],
    notes: [TASK_NOTE]
  },
  {
    path: ['fleet-tasks', 'commits'],
    summary: "List a Local task's commits: those whose message has a `Task: <KEY>` line",
    usage: 'orca fleet-tasks commits <task> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    examples: ['orca fleet-tasks commits LOCAL-12'],
    notes: [
      TASK_NOTE,
      'Commits are found by message, so a rebase keeps them. Put `Task: LOCAL-12` (several keys may share the line) in the body.',
      'Commits on the checked-out branch come first; ones only on other branches name their branch.'
    ]
  },
  {
    path: ['fleet-tasks', 'summarize'],
    summary: 'Write a short AI summary of a task and its comments',
    usage: 'orca fleet-tasks summarize <task> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    notes: [TASK_NOTE, 'Uses the agent and model chosen for branch names in Orca Settings.']
  },
  {
    path: ['fleet-tasks', 'goals', 'list'],
    summary: 'List goals: groups of Local tasks across projects',
    usage: 'orca fleet-tasks goals list [--all] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'all'],
    notes: ['Done goals are hidden unless you pass --all.']
  },
  {
    path: ['fleet-tasks', 'goals', 'create'],
    summary: 'Create a goal',
    usage:
      'orca fleet-tasks goals create --name <text> [--description <text>] [--target <YYYY-MM-DD>] [--color <name>] [--draft] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'name', 'description', 'target', 'color', 'draft'],
    examples: ['orca fleet-tasks goals create --name "Launch v2" --target 2027-01-10'],
    notes: [
      'A goal created from an Orca chat starts as a draft: its phases cannot start until the user approves it in the sidebar. --draft does the same from a terminal.'
    ]
  },
  {
    path: ['fleet-tasks', 'goals', 'update'],
    summary: 'Rename a goal, change its target date or color, approve it, or mark it done',
    usage:
      'orca fleet-tasks goals update <goal> [--name <text>] [--description <text>] [--target <YYYY-MM-DD|none>] [--color <name|none>] [--done|--not-done] [--approve|--draft] [--json]',
    allowedFlags: [
      ...GLOBAL_FLAGS,
      'goal',
      'name',
      'description',
      'target',
      'color',
      'done',
      'not-done',
      'approve',
      'draft'
    ],
    positionalArgs: ['goal'],
    notes: [
      '<goal> is a goal name or id.',
      '--draft puts a sent-back plan up for approval again and clears the note. Only the user approves: agents do not pass --approve.'
    ]
  },
  {
    path: ['fleet-tasks', 'finish'],
    summary: 'Mark a task done and leave a handoff note for the next phase',
    usage: 'orca fleet-tasks finish <task> --handoff <text> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source', 'handoff'],
    positionalArgs: ['task'],
    examples: [
      'orca fleet-tasks finish LOCAL-12 --handoff "Shipped the sidebar rows. Left: the empty state. Watch: the 60 s poll on remote hosts."'
    ],
    notes: [
      TASK_NOTE,
      'Saves the note as a `Handoff: ...` comment. Start on the next phase gives the note to its new chat.'
    ]
  }
]
