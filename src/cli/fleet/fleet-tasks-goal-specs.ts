// Forca fork: help for `orca fleet-tasks goals ...`: plans and features, and their logs
// (fleet/plans/task-projects.md, fleet/plans/task-keys-features.md).
import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

export const FLEET_GOAL_SPECS: CommandSpec[] = [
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
    booleanFlags: ['draft'],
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
      'orca fleet-tasks goals update <goal> [--name <text>] [--kind plan|feature] [--in <feature|none>] [--project <id|all>] [--description <text>] [--target <YYYY-MM-DD|none>] [--color <name|none>] [--done|--not-done] [--draft] [--horizon now|next|later|auto] [--order <n>] [--json]',
    booleanFlags: ['done', 'not-done', 'approve', 'draft'],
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
      'project',
      'horizon',
      'order'
    ],
    positionalArgs: ['goal'],
    examples: ['orca fleet-tasks goals update "Search, round two" --horizon next --order 2'],
    notes: [
      '<goal> is a goal name or id.',
      "--horizon puts a plan in the Roadmap's Now, Next or Later column; auto goes back to the column its tasks give (a task in progress: Now; approved, none started: Next; draft: Later). --order <n> places it among the others there, lowest first; none clears it.",
      '--draft puts a sent-back plan up for approval again and clears the note. Only the person approves a plan, in the app: --approve from a shell is refused while the plan is a draft.'
    ]
  },
  {
    path: ['fleet-tasks', 'goals', 'log', 'list'],
    summary: "Show a plan's or feature's log: dated notes on how it went",
    usage: 'orca fleet-tasks goals log list <goal> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'goal'],
    positionalArgs: ['goal'],
    examples: ['orca fleet-tasks goals log list "Search"'],
    notes: ['<goal> is a goal name or id. Notes show oldest first.']
  },
  {
    path: ['fleet-tasks', 'goals', 'log', 'add'],
    summary: "Add a dated note to a plan's or feature's log",
    usage:
      'orca fleet-tasks goals log add <goal> (--body <text> | --body-file <path|->) [--at <time>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'goal', 'body', 'body-file', 'at'],
    positionalArgs: ['goal'],
    examples: [
      'orca fleet-tasks goals log add "Search" --body "Moved ranking to the server"',
      'orca fleet-tasks goals log add "Search" --body "First version live" --at 2025-03-14'
    ],
    notes: [
      '<goal> is a goal name or id.',
      '--at <time> keeps when the note was first written; notes stay in time order. A time is a day like 2025-03-14 or an ISO time.',
      "An import file can bring a feature's log too: see `orca fleet-tasks import --help`."
    ]
  }
]
