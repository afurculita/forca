import { defineFixture } from '../../component-fixtures/component-fixture'
import type { HostedTerminalQuickCommand } from '@/lib/terminal/quick-commands/use-terminal-quick-command-hosts'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { CommandRun, CommandRunState } from './command-runs-model'
import { SidebarCommandSheet } from './SidebarCommandSheet'
import { SidebarRunBar } from './SidebarRunBar'
import { SidebarRunCards } from './SidebarRunCards'

const hostId = 'local' as ExecutionHostId

function shell(
  key: string,
  label: string,
  command: string,
  global = false
): HostedTerminalQuickCommand {
  return {
    key,
    hostId,
    hostLabel: 'This Mac',
    command: {
      id: key,
      label,
      command,
      appendEnter: true,
      scope: global ? { type: 'global' } : { type: 'repo', repoId: 'forca' }
    }
  }
}

const build = shell('build', 'Build', 'pnpm build:fleet')
const repoCommands: HostedTerminalQuickCommand[] = [
  build,
  shell('dev', 'Dev server', 'pnpm dev'),
  shell('test', 'Test', 'pnpm test'),
  shell('lint', 'Lint', 'pnpm lint'),
  {
    key: 'review',
    hostId,
    hostLabel: 'This Mac',
    command: {
      id: 'review',
      label: 'Review my diff',
      action: 'agent-prompt',
      agent: 'claude',
      prompt: 'Review the uncommitted diff for bugs.',
      scope: { type: 'repo', repoId: 'forca' }
    }
  }
]
const globalCommands = [shell('deps', 'Update deps', 'pnpm up --latest', true)]
const lastState = new Map<string, CommandRunState>([
  ['build', 'passed'],
  ['dev', 'running'],
  ['test', 'failed']
])

const now = Date.now()
function run(change: Partial<CommandRun>): CommandRun {
  return {
    tabId: 'tab',
    worktreeId: 'w',
    commandKey: 'k',
    label: '',
    command: '',
    startedAt: now - 252_000,
    endedAt: null,
    exitCode: null,
    stopped: false,
    lastLine: '',
    localUrl: null,
    dismissed: false,
    ...change
  }
}
const runs: CommandRun[] = [
  run({
    tabId: 'dev',
    commandKey: 'dev',
    label: 'Dev server',
    command: 'pnpm dev',
    lastLine: '➜  Local:   http://localhost:5173/',
    localUrl: 'http://localhost:5173/'
  }),
  run({
    tabId: 'test',
    commandKey: 'test',
    label: 'Test',
    command: 'pnpm test',
    startedAt: now - 61_000,
    endedAt: now - 3_000,
    exitCode: 1,
    lastLine: '✗ tab-titles.spec.ts › renames tab'
  })
]

const noop = (): void => {}

function Sidebar(props: { children: React.ReactNode }) {
  return (
    <div className="flex h-[560px] w-[264px] flex-col overflow-hidden rounded-xl border border-border bg-sidebar text-sidebar-foreground">
      <div className="flex-1 px-3 pt-3 text-[11px] uppercase tracking-wider text-muted-foreground">
        Chats…
      </div>
      {props.children}
    </div>
  )
}

export const closed = defineFixture({
  width: 300,
  render: () => (
    <Sidebar>
      <SidebarRunCards runs={runs} worktreeId="w1" devAppsToStart={1} onStartDevApps={noop} />
      <SidebarRunBar
        mostRecent={build}
        lastState="passed"
        shortcut={{ keys: ['⌘', '⇧', 'R'] }}
        sheetOpen={false}
        onRun={noop}
        onAdd={noop}
        onToggleSheet={noop}
      />
    </Sidebar>
  )
})

export const sheet = defineFixture({
  width: 300,
  render: () => (
    <Sidebar>
      <div className="mx-1.5 mb-1.5 rounded-xl border border-border bg-popover p-2 shadow-2xl">
        <SidebarCommandSheet
          repoCommands={repoCommands}
          globalCommands={globalCommands}
          hosts={[{ hostId, label: 'This Mac', commands: [] }]}
          hostLoadFailed={false}
          lastState={lastState}
          devAppKeys={[repoCommands[0].key]}
          devAppsToStart={1}
          onToggleDevApp={noop}
          onStartDevApps={noop}
          onRun={noop}
          onEdit={noop}
          onDelete={noop}
          onAdd={noop}
        />
      </div>
      <SidebarRunBar
        mostRecent={build}
        lastState="passed"
        shortcut={{ keys: ['⌘', '⇧', 'R'] }}
        sheetOpen
        onRun={noop}
        onAdd={noop}
        onToggleSheet={noop}
      />
    </Sidebar>
  )
})

export const empty = defineFixture({
  width: 300,
  render: () => (
    <Sidebar>
      <SidebarRunBar
        mostRecent={null}
        lastState={undefined}
        shortcut={undefined}
        sheetOpen={false}
        onRun={noop}
        onAdd={noop}
        onToggleSheet={noop}
      />
    </Sidebar>
  )
})
