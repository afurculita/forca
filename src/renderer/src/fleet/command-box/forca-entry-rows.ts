// Forca fork: the fork's rows in the tab bar's "+" entry and the Start box, in one call, so the
// upstream entry (TabBarCreateEntry.tsx) stays small: "Ask <agent>" rows from the typed text,
// then the command box's rows for sigils and web keywords (fleet/plans/command-box.md).
import { translate } from '@/i18n/i18n'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { TabEntryActionClassification } from '@/components/tab-bar/create-entry/tab-create-entry-classifier'
import type { TabCreateMenuOption } from '@/components/tab-bar/create-menu/tab-create-menu-options'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { withAskAgentRows } from '../new-tab/ask-agent-rows'
import { withCommandBoxRows, type CommandBoxEntryOption } from './command-box-entry'
import { runCommandBoxOption, useCommandBoxEntry } from './command-box-entry-row'

export function useForcaEntryRows(
  rows: ActiveOption[],
  agentPickerEntries: readonly AgentPickerEntry[] | undefined,
  query: string,
  terminalPending: boolean | undefined,
  firstEntryKind: string | undefined,
  menuOptions: readonly TabCreateMenuOption[]
): ActiveOption[] {
  const commandBox = useCommandBoxEntry(query)
  const withAsks = withAskAgentRows(
    rows,
    agentPickerEntries,
    query,
    terminalPending,
    firstEntryKind
  )
  return commandBox
    ? withCommandBoxRows(withAsks, {
        ...commandBox,
        menuOptions,
        agentPickerEntries,
        terminalPending
      })
    : withAsks
}

/** Runs a picked command box row; false when it had nothing to do (a hint, an unfinished sum). */
export function runForcaRow(
  option: CommandBoxEntryOption,
  entry: {
    worktreeId: string
    groupId: string
    runOpenEntry: (classification?: TabEntryActionClassification) => void
    onDidOpenEntry?: () => void
  }
): boolean {
  const outcome = runCommandBoxOption(option, entry, translate)
  if (outcome.kind === 'open-url') {
    entry.runOpenEntry({ kind: 'explicit-url', url: outcome.url })
  } else if (outcome.kind === 'done') {
    entry.onDidOpenEntry?.()
  }
  return outcome.kind !== 'none'
}
