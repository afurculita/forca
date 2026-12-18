// Forca fork: `orca fleet-tasks`, the Asana, Local and Custom trackers for agents and scripts.
import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import { CHAT_TASK_NOTE, FLEET_TASK_VERB_SPECS } from './fleet-tasks-verb-specs'

const TASK_NOTE =
  '<task> is a forca-task:/// link, as `list` and `show` print, or a Local key like FOR-12. Each project has its own key prefix (see `store`), so a key finds its project from any folder. LOCAL-12, the old form, is looked up in --source <projectId>, or else the project the command runs in.'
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
  'from',
  'done-at'
]
const TIME_NOTE =
  "Local tasks only: --done-at <time|none> sets when the task was closed; on an open task it also marks it Done. Moving a task to Done or Won't do without it stamps the current time. A time is a day like 2025-03-14 or an ISO time like 2025-03-14T09:30:00Z (no zone means UTC)."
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
      'orca fleet-tasks list [--tracker <id>] [--source <id>] [--text <words>] [--status <name>] [--goal <goal|none>] [--label <name>] [--all] [--limit <n>] [--json]',
    allowedFlags: [
      ...GLOBAL_FLAGS,
      'tracker',
      'source',
      'text',
      'status',
      'goal',
      'label',
      'all',
      'limit'
    ],
    examples: [
      'orca fleet-tasks list --tracker local --source <repoId>',
      'orca fleet-tasks list --tracker asana --source 1203 --text login --json'
    ],
    notes: [
      'Done tasks are hidden unless you pass --all or --status.',
      '--tracker defaults to local, and --source to the project the command runs in. --goal is Local only.'
    ]
  },
  {
    path: ['fleet-tasks', 'show'],
    summary: 'Read one task with its description',
    usage: 'orca fleet-tasks show [<task>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    examples: ['orca fleet-tasks show forca-task:///local/<repoId>/3'],
    notes: [TASK_NOTE, CHAT_TASK_NOTE]
  },
  {
    path: ['fleet-tasks', 'create'],
    summary: 'Create a task',
    usage:
      'orca fleet-tasks create [--tracker <id>] [--source <id>] --title <text> [--body <text> | --body-file <path|->] [--status <name>] [--assignee <name>] [--priority <name>] [--due <YYYY-MM-DD>] [--labels <a,b>] [--created <time>] [--done-at <time>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'tracker', 'source', ...EDIT_FLAGS, 'created'],
    repeatableFlags: ['waits-on'],
    examples: [
      'orca fleet-tasks create --tracker local --source <repoId> --title "Fix login"',
      'orca fleet-tasks create --tracker local --source <repoId> --title "Billing" --goal "Launch v2"',
      'orca fleet-tasks create --tracker local --source <repoId> --title "Verify: login on Safari" --labels verify --from FOR-4',
      'orca fleet-tasks create --tracker local --source <repoId> --title "Old bug" --created 2025-03-14 --status "Won\'t do" --done-at 2025-04-02'
    ],
    notes: [
      PLANNING_NOTE,
      "--tracker defaults to local, and --source to the project the command runs in. In a chat, a new Local task comes from the chat's task and joins its goal unless --from or --goal says otherwise.",
      "Local tasks only: --created <time> keeps the date the task was first made in another tool; the task's last change becomes its latest date, so lists sort by its history.",
      TIME_NOTE
    ]
  },
  {
    path: ['fleet-tasks', 'update'],
    summary: "Change a task's title, description, status, assignee, priority, due date or labels",
    usage:
      'orca fleet-tasks update <task> [--title <text>] [--body <text> | --body-file <path|->] [--status <name>] [--assignee <name|none>] [--priority <name|none>] [--due <YYYY-MM-DD|none>] [--labels <a,b>] [--done-at <time|none>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source', ...EDIT_FLAGS],
    repeatableFlags: ['waits-on'],
    positionalArgs: ['task'],
    examples: [
      'orca fleet-tasks update forca-task:///local/<repoId>/3 --status Done',
      'orca fleet-tasks update forca-task:///local/<repoId>/3 --blocked "Needs the API key"',
      'orca fleet-tasks update FOR-3 --status "In progress"'
    ],
    notes: [
      TASK_NOTE,
      'Status, assignee and priority match by name or id. --labels "" clears them.',
      PLANNING_NOTE,
      TIME_NOTE
    ]
  },
  {
    path: ['fleet-tasks', 'comment', 'list'],
    summary: "List a task's comments",
    usage: 'orca fleet-tasks comment list [<task>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    notes: [TASK_NOTE, CHAT_TASK_NOTE]
  },
  {
    path: ['fleet-tasks', 'comment', 'add'],
    summary: 'Add a comment to a task',
    usage:
      'orca fleet-tasks comment add [<task>] (--body <text> | --body-file <path|->) [--at <time>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source', 'body', 'body-file', 'at'],
    positionalArgs: ['task'],
    examples: [
      'orca fleet-tasks comment add forca-task:///local/<repoId>/3 --body "Done in #42"',
      'orca fleet-tasks comment add FOR-3 --body "Worked 2h on the parser" --at 2025-03-15T16:00:00Z'
    ],
    notes: [
      TASK_NOTE,
      CHAT_TASK_NOTE,
      'Local tasks only: --at <time> keeps when the comment was first written; comments stay in time order. A time is a day like 2025-03-14 or an ISO time.'
    ]
  },
  {
    path: ['fleet-tasks', 'delete'],
    summary: 'Delete Local tasks for good',
    usage: 'orca fleet-tasks delete <task> [<task>...] [--source <projectId>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    variadicPositional: true,
    repeatableFlags: ['task'],
    examples: [
      'orca fleet-tasks delete FOR-12',
      'orca fleet-tasks delete $(seq -f "FOR-%g" 100 560)'
    ],
    notes: [
      TASK_NOTE,
      'All the tasks must be in one project. All or nothing: if one is not found, none is deleted. There is no undo; a project that keeps its tasks in a folder (see `store`) can get files back from git.'
    ]
  },
  {
    path: ['fleet-tasks', 'store'],
    summary: 'Show or change where a project keeps its Local tasks, and its task key prefix',
    usage:
      'orca fleet-tasks store --source <projectId> [--folder <path|none>] [--prefix <letters>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'source', 'folder', 'prefix'],
    examples: [
      'orca fleet-tasks store --source <repoId>',
      'orca fleet-tasks store --source <repoId> --folder docs/tasks',
      'orca fleet-tasks store --source <repoId> --folder ~/notes/avocabo-tasks',
      'orca fleet-tasks store --source <repoId> --folder none',
      'orca fleet-tasks store --source <repoId> --prefix AVO'
    ],
    notes: [
      'By default a project on this host keeps its tasks as Markdown files in its own .orca/tasks folder, ready to commit; a project that already had tasks in the app data folder stays there until you change it.',
      'With --folder, tasks become Markdown files in that folder, one per task, ready to commit. A relative path is from where the command runs; inside the project it is saved relative to the project. --folder none goes back to the app data folder.',
      "The project's tasks move to the new place when it has none. When it already has tasks (a folder cloned with the repo), both sets stay where they are and switching back shows the old ones.",
      'A folder holding other numbered Markdown files (01-intro.md), or used by another project, is refused. Only a project on this host can use a folder.',
      "--prefix sets the letters in the project's task keys (AVO in AVO-12): 2 to 6 letters, not used by another project. Keys with the old prefix, and LOCAL-12, keep working. A project in a folder also keeps its prefix in the folder's project.json, so clones show the same keys."
    ]
  },
  {
    path: ['fleet-tasks', 'import'],
    summary: 'Make many Local tasks from a JSON file, with their dates and comments',
    usage:
      'orca fleet-tasks import --tracker local --source <projectId> --file <path|-> [--dry-run] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'tracker', 'source', 'file', 'dry-run'],
    examples: [
      'orca fleet-tasks import --tracker local --source <repoId> --file tasks.json --dry-run',
      'orca fleet-tasks import --tracker local --source <repoId> --file tasks.json'
    ],
    notes: [
      'The file may be {"tasks": [...], "features": [{"key": "f1", "name": "Search", "description": "..."}]}. A task\'s "feature" names one of them by key, or a feature already in the project by name. A feature with the same name as one in the project is reused, so running a file twice makes no copies. Features are made only when the whole file is fine.',
      'The file is a JSON list of tasks (or {"tasks": [...]}). Each task: {"title" (required), "key", "body", "status", "assignee", "labels": [...], "priority", "due": "YYYY-MM-DD", "goal", "blocked", "from", "waitsOn": [...], "createdAt", "doneAt", "updatedAt", "comments": [{"body", "at", "author"}]}.',
      'Status, priority and goal match by name or id. "key" is your own id for the item; "from" and "waitsOn" take another item\'s key, a task key like FOR-12, or a forca-task:/// link.',
      'Times are a day like 2025-03-14 or an ISO time. Without "updatedAt", a task with "createdAt" gets its latest date (created, closed or last comment) as its last change.',
      'All or nothing: every item is checked first and one bad item saves none. --dry-run checks the file and shows the keys the tasks would get, without saving.',
      'One file can be up to about 1 MB. Split a bigger one; a later file can point at earlier tasks with keys like FOR-12.'
    ]
  },
  {
    path: ['fleet-tasks', 'commits'],
    summary: "List a Local task's commits: those whose message has a `Task: <KEY>` line",
    usage: 'orca fleet-tasks commits [<task>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'task', 'source'],
    positionalArgs: ['task'],
    examples: ['orca fleet-tasks commits FOR-12'],
    notes: [
      TASK_NOTE,
      CHAT_TASK_NOTE,
      'Commits are found by message, so a rebase keeps them. Put `Task: FOR-12` (several keys may share the line) in the body. Commits that name an older key (LOCAL-12) still count.',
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
    summary: "List a project's goals: plans, and the features they build",
    usage:
      'orca fleet-tasks goals list [--project <id|all>] [--kind plan|feature] [--all] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'all', 'project', 'kind'],
    notes: [
      'Shows the goals of the project the command runs in (or --project), plus goals for every project. --project all shows every goal.',
      'Plans are listed under the feature they build. Done goals are hidden unless you pass --all.'
    ]
  },
  {
    path: ['fleet-tasks', 'goals', 'create'],
    summary: 'Create a goal',
    usage:
      'orca fleet-tasks goals create --name <text> [--kind plan|feature] [--in <feature>] [--project <id|all>] [--description <text>] [--target <YYYY-MM-DD>] [--color <name>] [--draft] [--json]',
    allowedFlags: [
      ...GLOBAL_FLAGS,
      'name',
      'description',
      'target',
      'color',
      'draft',
      'kind',
      'in',
      'project'
    ],
    examples: [
      'orca fleet-tasks goals create --name "Launch v2" --target 2027-01-10',
      'orca fleet-tasks goals create --name "Search" --kind feature',
      'orca fleet-tasks goals create --name "Search, round two" --in "Search"'
    ],
    notes: [
      'A plan (the default) is one run of work with phases and approval. A feature (--kind feature) is a lasting part of the project; plans and tasks belong to it, and it never waits for approval.',
      'The goal belongs to the project the command runs in, or --project; --project all makes it a goal for every project. --in puts a plan in a feature of its project.',
      'A plan created from an Orca chat starts as a draft: its phases cannot start until the user approves it in the sidebar. --draft does the same from a terminal.'
    ]
  },
  {
    path: ['fleet-tasks', 'goals', 'update'],
    summary:
      'Rename a goal, move it to a feature or project, change its target date or color, or mark it done',
    usage:
      'orca fleet-tasks goals update <goal> [--name <text>] [--kind plan|feature] [--in <feature|none>] [--project <id|all>] [--description <text>] [--target <YYYY-MM-DD|none>] [--color <name|none>] [--done|--not-done] [--draft] [--json]',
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
      'draft',
      'kind',
      'in',
      'project'
    ],
    positionalArgs: ['goal'],
    notes: [
      '<goal> is a goal name or id.',
      '--draft puts a sent-back plan up for approval again and clears the note. Only the person approves a plan, in the app: --approve from a shell is refused while the plan is a draft.'
    ]
  },
  ...FLEET_TASK_VERB_SPECS
]
