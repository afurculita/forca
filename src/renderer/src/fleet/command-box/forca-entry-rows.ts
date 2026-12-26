// Forca fork: the fork's rows in the tab bar's "+" entry and the Start box, in one call, so the
// upstream entry (TabBarCreateEntry.tsx) stays small: "Ask <agent>" rows from the typed text,
// then the command box's rows for sigils and web keywords (fleet/plans/command-box.md).
import { useEffect } from 'react'
import { translate } from '@/i18n/i18n'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { TabEntryActionClassification } from '@/components/tab-bar/create-entry/tab-create-entry-classifier'
import type { TabCreateMenuOption } from '@/components/tab-bar/create-menu/tab-create-menu-options'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { withAskAgentRows } from '../new-tab/ask-agent-rows'
import { withCommandBoxRows, type CommandBoxEntryOption } from './command-box-entry'
import {
  noteCommandBoxPickerEntries,
  pickCommandBoxModel,
  useCommandBoxModel
} from './command-box-model-pick'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { runCommandBoxOption, useCommandBoxEntry } from './command-box-entry-row'
import type { TabAgentLaunchOption } from '@/components/tab-bar/create-entry/tab-agent-launch-options'
import { clearCommandBoxText, sendCommandBoxMessage } from './command-box-composer-store'
import { askInRoom, sendToChat } from './command-box-targets'
import { stripChatMention } from './command-box-target-model'
import { forcaGoRows, startBoxText } from './command-box-go'
import { goToTypedForcaAddress } from '../forca-url/go/typed-forca-address'
import { closeStartBox } from '../start-box/start-box-store'
import { startTaskChat } from '../trackers/chat-task/start-task-chat'

export function useForcaEntryRows(
  rows: ActiveOption[],
  agentPickerEntries: readonly AgentPickerEntry[] | undefined,
  query: string,
  terminalPending: boolean | undefined,
  firstEntryKind: string | undefined,
  menuOptions: readonly TabCreateMenuOption[]
): ActiveOption[] {
  const commandBox = useCommandBoxEntry(query)
  const pick = useCommandBoxModel((state) => state.pick)
  const defaultAgent = useAppStoreKey('settings', (settings) => settings?.defaultTuiAgent ?? null)
  // The chip's model menu reads the same entries the "Ask" rows were built from.
  useEffect(() => noteCommandBoxPickerEntries(agentPickerEntries), [agentPickerEntries])
  const go = forcaGoRows(startBoxText(query, commandBox?.query ?? null))
  if (go) {
    return go
  }
  const withAsks = withAskAgentRows(
    rows,
    agentPickerEntries,
    query,
    terminalPending,
    firstEntryKind,
    commandBox ? pick : null
  )
  return commandBox
    ? withCommandBoxRows(withAsks, {
        ...commandBox,
        menuOptions,
        agentPickerEntries,
        terminalPending,
        modelPick: pick,
        defaultAgent
      })
    : withAsks
}

/** Closes the box once a send is taken. */
function settle(
  sent: boolean | Promise<boolean>,
  onDidOpenEntry: (() => void) | undefined
): boolean | Promise<boolean> {
  const done = (ok: boolean): boolean => {
    if (ok) {
      onDidOpenEntry?.()
      // The menu's own close can miss a box picked from in its first moments; close it here too.
      closeStartBox()
    }
    return ok
  }
  return sent instanceof Promise ? sent.then(done) : done(sent)
}

/**
 * An "Ask" row from the chat input: the input resolves its message, then the agent launches with
 * it as the first prompt, and the box closes once the launch is taken.
 */
function sendAsk(
  option: TabAgentLaunchOption,
  launchAgent: ((option: TabAgentLaunchOption) => boolean | void | Promise<boolean>) | undefined,
  onDidOpenEntry: (() => void) | undefined
): boolean {
  if (!launchAgent || !option.setup) {
    return false
  }
  const setup = option.setup
  return sendCommandBoxMessage((prompt) => {
    const accepted = launchAgent({ ...option, setup: { ...setup, prompt } })
    const done = (ok: boolean | void): boolean => {
      if (ok !== false) {
        onDidOpenEntry?.()
      }
      return ok !== false
    }
    return accepted instanceof Promise ? accepted.then(done) : done(accepted)
  })
}

/** Runs a picked command box row; false when it had nothing to do (a hint, an unfinished sum). */
export function runForcaRow(
  option: CommandBoxEntryOption,
  entry: {
    worktreeId: string
    groupId: string
    runOpenEntry: (classification?: TabEntryActionClassification) => void
    onDidOpenEntry?: () => void
    onLaunchAgentOption?: (option: TabAgentLaunchOption) => boolean | void | Promise<boolean>
  }
): boolean {
  const { row } = option
  if (row.kind === 'go') {
    if (!row.valid || !goToTypedForcaAddress(row.url, { files: true })) {
      return false
    }
    entry.onDidOpenEntry?.()
    return true
  }
  if (row.kind === 'model') {
    // The box stays open, empty, for the task the model is for.
    pickCommandBoxModel({ agent: row.model.agent, model: row.model.model.id })
    clearCommandBoxText()
    return true
  }
  if (row.kind === 'ask') {
    return sendAsk(row.option, entry.onLaunchAgentOption, entry.onDidOpenEntry)
  }
  if (row.kind === 'task-chat') {
    return startTaskChat(row, entry)
  }
  if (row.kind === 'send-chat' || row.kind === 'ask-room') {
    return sendCommandBoxMessage((prompt) =>
      settle(
        row.kind === 'send-chat'
          ? sendToChat(entry.worktreeId, row.chat, stripChatMention(prompt, row.chat.name))
          : askInRoom(entry.worktreeId, row.target, prompt),
        entry.onDidOpenEntry
      )
    )
  }
  const outcome = runCommandBoxOption(option, entry, translate)
  if (outcome.kind === 'open-url') {
    entry.runOpenEntry({ kind: 'explicit-url', url: outcome.url })
  } else if (outcome.kind === 'done') {
    entry.onDidOpenEntry?.()
  }
  return outcome.kind !== 'none'
}
