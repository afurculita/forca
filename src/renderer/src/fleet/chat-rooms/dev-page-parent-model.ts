import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatKeyForTab } from './tab-owner-resolve'
import type { ChatKey } from './tab-owner-model'

/** The terminal tab of `chat` that runs `ptyId`, or null. The chat's own terminal is not one. */
export function roomTerminalForPty(input: {
  ptyId: string
  chat: ChatKey
  tabs: readonly Pick<Tab, 'id' | 'entityId' | 'contentType'>[]
  ptyIdsByTabId: Readonly<Record<string, readonly string[] | undefined>>
  links: Readonly<Record<string, { chat: ChatKey } | undefined>>
}): string | null {
  const { ptyId, chat, ptyIdsByTabId } = input
  const tab = input.tabs.find(
    (entry) =>
      entry.contentType === 'terminal' &&
      (ptyIdsByTabId[entry.entityId] ?? ptyIdsByTabId[entry.id])?.includes(ptyId)
  )
  if (!tab || chatKeyForTab(tab) === chat || input.links[tab.id]?.chat !== chat) {
    return null
  }
  return tab.id
}
