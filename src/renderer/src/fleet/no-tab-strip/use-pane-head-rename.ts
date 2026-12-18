import { useEffect, useState } from 'react'
import { useAppStore } from '@/store/index'
import {
  RENAME_TERMINAL_TAB_EVENT,
  type RenameTerminalTabDetail
} from '@/components/tab-bar/terminal-tabs/terminal-tab-rename-request'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

/**
 * The id the store renames a tab by, as the strip and ⌘R use it: a terminal's own tab id, a chat's
 * workspace tab id. Pages and files are not renamed here, as in the strip.
 */
export function renameTargetFor(tab: Pick<Tab, 'id' | 'entityId' | 'contentType'>): string | null {
  if (tab.contentType === 'terminal') {
    return tab.entityId
  }
  return tab.contentType === 'agent-session' ? tab.id : null
}

/** What to save, or null to leave the name as it is (empty clears a custom name). */
export function renameResult(
  value: string,
  current: string,
  hasCustomName: boolean
): { title: string | null } | null {
  const trimmed = value.trim()
  // Leaving a shown name untouched must not freeze it as a custom name.
  if (!hasCustomName && trimmed === current.trim()) {
    return null
  }
  return { title: trimmed.length > 0 ? trimmed : null }
}

/**
 * Inline rename in the pane head (no-tab-strip.md, step 2): double-click the title, the menu's
 * Rename…, or ⌘R, which asks the strip's rename by event, so the head answers the same request.
 */
export function usePaneHeadRename(
  tab: Tab | null,
  title: string
): {
  value: string | null
  setValue: (value: string) => void
  start: () => void
  commit: () => void
  cancel: () => void
} {
  const [value, setValue] = useState<string | null>(null)
  const target = tab ? renameTargetFor(tab) : null
  const start = (): void => {
    if (target) {
      setValue(title)
    }
  }
  useEffect(() => {
    if (!target) {
      return undefined
    }
    const onRequest = (event: Event): void => {
      const detail = (event as CustomEvent<RenameTerminalTabDetail | undefined>).detail
      if (detail?.tabId === target) {
        setValue(title)
      }
    }
    window.addEventListener(RENAME_TERMINAL_TAB_EVENT, onRequest)
    return () => window.removeEventListener(RENAME_TERMINAL_TAB_EVENT, onRequest)
  }, [target, title])
  const commit = (): void => {
    if (value === null || !target || !tab) {
      return
    }
    const result = renameResult(value, title, tab.customLabel != null)
    setValue(null)
    if (result) {
      useAppStore.getState().setTabCustomTitle(target, result.title)
    }
  }
  return { value, setValue, start, commit, cancel: () => setValue(null) }
}
