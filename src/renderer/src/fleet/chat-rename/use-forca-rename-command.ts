// Forca fork: runs `/rename NAME` typed in a chat's composer (see forca-rename-command.ts).
import { useMemo, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import type { NativeChatResumeCommand } from '@/components/native-chat/composer/pickers/use-native-chat-resume-command'
import {
  writeNativeChatComposerText,
  type NativeChatComposerInput
} from '@/components/native-chat/composer/editor/native-chat-composer-input'
import { RENAME_COMMAND, renameCommandName } from './forca-rename-command'

const RENAME_TEXT = `/${RENAME_COMMAND} `

/** The chat's tab id, as the store's rename action takes it. */
function chatTabId(sessionId: string): string | null {
  for (const tabs of Object.values(useAppStore.getState().unifiedTabsByWorktree)) {
    const tab = tabs.find(
      (entry) => entry.contentType === 'agent-session' && entry.entityId === sessionId
    )
    if (tab) {
      return tab.id
    }
  }
  return null
}

export function useForcaRenameCommand(
  base: NativeChatResumeCommand,
  args: {
    structuredTransport: { sessionId: string } | undefined
    editor: {
      textareaRef: RefObject<NativeChatComposerInput | null>
      setDraft: (value: string) => void
      setCaret: Dispatch<SetStateAction<number>>
      setActiveSuggestion: Dispatch<SetStateAction<number>>
    }
    setNotice: (notice: string | null) => void
  }
): NativeChatResumeCommand {
  const t = useTranslate()
  const { setNotice } = args
  const sessionId = args.structuredTransport?.sessionId
  const { textareaRef, setDraft, setCaret, setActiveSuggestion } = args.editor
  return useMemo((): NativeChatResumeCommand => {
    if (sessionId === undefined) {
      return base
    }
    const write = (text: string): void => {
      setDraft(text)
      setCaret(text.length)
      setActiveSuggestion(0)
      const input = textareaRef.current
      if (input) {
        writeNativeChatComposerText(input, text, text.length)
      }
    }
    return {
      matchesDraft: (draft) => renameCommandName(draft) !== null || base.matchesDraft(draft),
      consume: (draft) => {
        const name = renameCommandName(draft)
        if (name === null) {
          return base.consume(draft)
        }
        if (name === '') {
          setNotice(t('fleet.chatRename.needName', 'Type the new name after /rename.'))
          return true
        }
        const tabId = chatTabId(sessionId)
        if (tabId === null) {
          setNotice(t('fleet.chatRename.noTab', "Couldn't find this chat's tab to rename it."))
          return true
        }
        useAppStore.getState().setTabCustomTitle(tabId, name)
        setNotice(null)
        write('')
        return true
      },
      // Picking the row writes "/rename " so the name can be typed after it.
      interceptPick: (pick) => {
        const next = base.interceptPick(pick)
        return (item) => {
          if (item.kind === 'command' && item.name === RENAME_COMMAND) {
            write(RENAME_TEXT)
            return
          }
          next(item)
        }
      }
    }
  }, [base, sessionId, setActiveSuggestion, setCaret, setDraft, setNotice, t, textareaRef])
}
