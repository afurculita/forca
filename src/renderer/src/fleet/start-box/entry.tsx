import React, { createContext, useContext } from 'react'
import { toast } from 'sonner'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import type { TabBarCreateEntryProps } from '@/components/tab-bar/create-entry/tab-create-entry-props'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { TabEntryActionClassification } from '@/components/tab-bar/create-entry/tab-create-entry-classifier'
import { EMPTY_MENU_OPTIONS } from '@/components/tab-bar/create-entry/tab-create-entry-empty-options'
import type { RuntimeFileListState } from '@/components/file-actions/quick-open/quick-open-file-list'
import type { CommandBoxEntryOption } from '../command-box/command-box-entry'
import { runForcaRow, useForcaEntryRows } from '../command-box/forca-entry-rows'

export { OmniboxSearchIcon as OmniboxIcon } from '../new-tab/ask-agent-rows'
export { showRoomTabResult } from '../chat-rooms/room-show'

/**
 * Forca fork: the Start box's own rows inside upstream's TabBarCreateEntry ("Ask <agent>", command
 * box sigils, web keywords, go-to rows). The component keeps upstream's code; it only wraps its
 * session in withStartBox, calls useStartBox once, and hands a Start box row to runForca.
 */
const EntryProps = createContext<TabBarCreateEntryProps | null>(null)

export function withStartBox(
  props: TabBarCreateEntryProps,
  session: React.ReactNode
): React.JSX.Element {
  return <EntryProps.Provider value={props}>{session}</EntryProps.Provider>
}

type RunForca = (option: CommandBoxEntryOption) => boolean

export function useStartBox(
  rows: ActiveOption[],
  query: string,
  options: readonly { classification: { kind: string } }[],
  terminalQueryMode: boolean,
  fileList: RuntimeFileListState
): [ActiveOption[], RunForca] {
  const props = useContext(EntryProps)
  const activeOptions = useForcaEntryRows(
    rows,
    terminalQueryMode ? undefined : props?.agentPickerEntries,
    query,
    props?.terminalPending,
    options[0]?.classification.kind,
    props?.menuOptions ?? EMPTY_MENU_OPTIONS
  )
  const runForca: RunForca = (option) => {
    if (!props) {
      return false
    }
    const { worktreeId, groupId, onOpenEntry, onDidOpenEntry, onLaunchAgentOption } = props
    // A row naming a URL opens it the way a typed address opens.
    const runOpenEntry = (classification?: TabEntryActionClassification): void => {
      void onOpenEntry?.({ query, worktreeId, groupId, fileList, classification }).then(
        () => onDidOpenEntry?.(),
        (caught: unknown) => toast.error(readIpcErrorDetail(caught) ?? String(caught))
      )
    }
    return runForcaRow(option, {
      worktreeId,
      groupId,
      runOpenEntry,
      onDidOpenEntry,
      onLaunchAgentOption
    })
  }
  return [activeOptions, runForca]
}
