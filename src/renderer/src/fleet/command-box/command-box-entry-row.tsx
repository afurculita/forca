// Forca fork (fleet/plans/command-box.md, step 2): how a command box row looks in the Start box
// list and what it does when picked. The hook reads the box's switch, the space's web shortcuts
// and the task list, so the tab bar entry needs one call.
import React from 'react'
import {
  Calculator,
  CircleDot,
  Globe,
  Info,
  Lightbulb,
  Link2,
  MessageSquare,
  MessagesSquare,
  SquareTerminal
} from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  mentionedChats,
  stripChatMention,
  type CommandBoxChat,
  type CommandBoxRoomTarget
} from './command-box-target-model'
import { useRoomTarget, useWorkspaceChats } from './command-box-targets'
import { useAppStore } from '@/store/index'
import type { Translate } from '@/i18n/use-translate'
import { copyClipboardText } from '@/lib/clipboard/copy-clipboard-text'
import { persistAgentLaunchTabOrder } from '@/lib/agent-session/launch/pane/launch-agent-tab-order'
import { useShownSpace } from '../spaces/space-data'
import { useLocalTaskList } from '../spaces/space-tasks'
import { openFleetTaskPage } from '../trackers/sidebar/open-in-tasks'
import { useCommandBoxFlag } from './command-box-flag'
import { flatComposerText, useCommandBoxComposer } from './command-box-composer-store'
import { askAgentPresentation } from '../new-tab/ask-agent-rows'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { parseCommandBoxQuery, type CommandBoxQuery } from './command-box-query'
import { taskPrompt, type CommandBoxEntryOption } from './command-box-entry'
import { shortcutsForSpace } from './web-shortcuts'
import { useWebShortcuts } from './web-shortcuts-store'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import type { CommandBoxSolved } from './command-box-solved'
import { solvedBeforeFor, useSolvedBefore } from './command-box-solved-search'
import { openMemoryPage } from '../memory-page/memory-page-open'

export type CommandBoxEntryState = {
  query: CommandBoxQuery
  tasks: readonly FleetTaskSummary[]
  /** The chat input is the box's text field (step 3). */
  composer: boolean
  /** The workspace's open chats, which `@` lists (step 4). */
  chats: readonly CommandBoxChat[]
  /** The chats `@`-mentioned in the message. */
  sendChats: readonly CommandBoxChat[]
  /** The room on screen, for "Ask in this room". */
  room: CommandBoxRoomTarget | null
  /** "Solved before": memory lines for the question typed. */
  solved: readonly CommandBoxSolved[]
}

/**
 * The parsed box text and what it searches, or null while the command box switch is off. With the
 * chat input in the box, its own text (lines and pills) is read instead of the one-line `text`.
 */
export function useCommandBoxEntry(text: string): CommandBoxEntryState | null {
  const on = useCommandBoxFlag((state) => state.on)
  const composer = useCommandBoxComposer((state) => state.active)
  const composerText = useCommandBoxComposer((state) => state.text)
  const pillCount = useCommandBoxComposer((state) => state.pills)
  const all = useWebShortcuts((state) => state.shortcuts)
  const space = useShownSpace()
  const tasks = useLocalTaskList()
  const worktreeId = useAppStoreKey('activeWorktreeId') ?? null
  const chats = useWorkspaceChats(on && composer ? worktreeId : null)
  const room = useRoomTarget(on && composer ? worktreeId : null)
  const solvedText = useSolvedBefore((state) => state.text)
  const solvedRows = useSolvedBefore((state) => state.rows)
  if (!on) {
    return null
  }
  const shortcuts = shortcutsForSpace(all, space)
  const sendChats = composer ? mentionedChats(composerText, chats) : []
  return {
    // A mentioned chat makes the text a message, like any other pill.
    query: composer
      ? parseCommandBoxQuery({
          text: composerText,
          pillCount: pillCount + sendChats.length,
          shortcuts
        })
      : parseCommandBoxQuery({ text, shortcuts }),
    tasks,
    composer,
    chats,
    sendChats,
    room,
    solved: composer ? solvedBeforeFor({ text: solvedText, rows: solvedRows }, composerText) : []
  }
}

const ICON = 'size-4 shrink-0 text-muted-foreground'

export function commandBoxPresentation(
  option: CommandBoxEntryOption,
  t: Translate
): { icon: React.ReactNode; label: string; detail: string; showDetail: boolean } {
  const { row } = option
  switch (row.kind) {
    case 'web': {
      let host = row.url
      try {
        host = new URL(row.url).host
      } catch {
        // Keep the raw address.
      }
      return {
        icon: <Globe className={ICON} aria-hidden="true" />,
        label: row.query
          ? t('fleet.commandBox.row.search', 'Search {{site}} for “{{query}}”', {
              site: row.shortcut.name,
              query: row.query
            })
          : t('fleet.commandBox.row.openSite', 'Open {{site}}', { site: row.shortcut.name }),
        detail: host,
        showDetail: true
      }
    }
    case 'run':
      return {
        icon: <SquareTerminal className={ICON} aria-hidden="true" />,
        label: t('fleet.commandBox.row.run', 'Run “{{command}}”', { command: row.command }),
        detail: t('fleet.commandBox.row.runDetail', 'In a new terminal'),
        showDetail: true
      }
    case 'calc':
      return {
        icon: <Calculator className={ICON} aria-hidden="true" />,
        label: row.value ?? t('fleet.commandBox.row.calcNotYet', 'Not a whole sum yet'),
        detail: row.value
          ? t('fleet.commandBox.row.calcDetail', '{{expression}} · Enter copies it', {
              expression: row.expression
            })
          : row.expression,
        showDetail: true
      }
    case 'task':
      return {
        icon: <CircleDot className={ICON} aria-hidden="true" />,
        label: row.task.key ? `${row.task.key} ${row.task.title}` : row.task.title,
        detail: row.task.status?.label ?? '',
        showDetail: Boolean(row.task.status)
      }
    case 'hint':
      return {
        icon: <Info className={ICON} aria-hidden="true" />,
        label:
          row.hint === 'run-empty'
            ? t('fleet.commandBox.row.runEmpty', 'Type a shell command after !')
            : t('fleet.commandBox.row.calcEmpty', 'Type a sum after =, like 12*7'),
        detail: '',
        showDetail: false
      }
    case 'ask': {
      const ask = askAgentPresentation(row.option)
      return {
        ...ask,
        // Marks the row for ⌘Enter, which sends from the first "Ask" row.
        icon: <span data-command-box-ask="agent">{ask.icon}</span>,
        detail: flatComposerText(useCommandBoxComposer.getState().text.trim()),
        showDetail: true
      }
    }
    case 'task-chat': {
      const ask = askAgentPresentation(row.option)
      return {
        ...ask,
        icon: <span data-command-box-ask="agent">{ask.icon}</span>,
        detail: taskPrompt(row.task),
        showDetail: true
      }
    }
    case 'send-chat':
      return {
        icon: <MessageSquare className={ICON} aria-hidden="true" />,
        label: t('fleet.commandBox.row.sendTo', 'Send to {{name}}', { name: row.chat.name }),
        detail: stripChatMention(
          flatComposerText(useCommandBoxComposer.getState().text),
          row.chat.name
        ),
        showDetail: true
      }
    case 'ask-room':
      return {
        icon: <MessagesSquare className={ICON} aria-hidden="true" />,
        label: t('fleet.commandBox.row.askRoom', 'Ask in this room'),
        detail:
          row.target.kind === 'chat'
            ? row.target.name
            : t('fleet.commandBox.row.askRoomNew', 'A new chat for {{name}}', {
                name: row.target.name
              }),
        showDetail: true
      }
    case 'solved':
      return {
        icon: <Lightbulb className={ICON} aria-hidden="true" />,
        label: row.solved.text,
        detail:
          row.solved.source === 'you'
            ? t('fleet.commandBox.row.solvedYou', 'Solved before · your memory')
            : row.solved.source === 'knowledge'
              ? t('fleet.commandBox.row.solvedKnowledge', 'Solved before · knowledge')
              : t('fleet.commandBox.row.solvedProject', 'Solved before · project memory'),
        showDetail: true
      }
    case 'model':
      return {
        icon: <AgentIcon agent={row.model.agent} size={16} />,
        label: row.model.model.label,
        detail: row.model.current
          ? t('fleet.commandBox.row.modelCurrent', '{{agent}} · now', {
              agent: row.model.agentLabel
            })
          : t('fleet.commandBox.row.modelPick', '{{agent}} · for this task', {
              agent: row.model.agentLabel
            }),
        showDetail: true
      }
    case 'go':
      return row.valid
        ? {
            icon: <Link2 className={ICON} aria-hidden="true" />,
            label: t('fleet.forcaUrl.goRow', 'Go to {{url}}', { url: row.url }),
            detail: t('fleet.forcaUrl.goRowDetail', 'In Forca'),
            showDetail: true
          }
        : {
            icon: <Info className={ICON} aria-hidden="true" />,
            label: t('fleet.forcaUrl.invalid', 'This link doesn’t go anywhere in Forca'),
            detail: row.url,
            showDetail: true
          }
    case 'send':
    case 'start-task':
      // Messages and "start on a task" use the entry's own Ask rows; these never reach the list.
      return { icon: null, label: '', detail: '', showDetail: false }
  }
}

export type CommandBoxRunOutcome =
  | { kind: 'open-url'; url: string }
  | { kind: 'done' }
  | { kind: 'none' }

/**
 * Does what a picked row asks. A new terminal goes through the store like any new tab, so the
 * Start box places it (under the view, a new room with ⌥, behind the view with ⇧).
 */
export function runCommandBoxOption(
  option: CommandBoxEntryOption,
  target: { worktreeId: string; groupId: string },
  t: Translate
): CommandBoxRunOutcome {
  const { row } = option
  switch (row.kind) {
    case 'web':
      return { kind: 'open-url', url: row.url }
    case 'run': {
      const state = useAppStore.getState()
      const tab = state.createTab(target.worktreeId, target.groupId, undefined, {
        pendingStartup: { command: row.command },
        quickCommandLabel: row.command
      })
      state.setActiveTabType('terminal', target.worktreeId)
      persistAgentLaunchTabOrder(target.worktreeId, tab.id)
      return { kind: 'done' }
    }
    case 'calc':
      if (!row.value) {
        return { kind: 'none' }
      }
      void copyClipboardText({
        text: row.value,
        failureMessage: t('fleet.commandBox.copyFailed', 'Could not copy the answer'),
        successMessage: t('fleet.commandBox.copied', 'Copied {{value}}', { value: row.value })
      })
      return { kind: 'done' }
    case 'task':
      openFleetTaskPage(row.task.ref)
      return { kind: 'done' }
    case 'solved':
      openMemoryPage({ workspaceId: target.worktreeId })
      return { kind: 'done' }
    default:
      return { kind: 'none' }
  }
}
