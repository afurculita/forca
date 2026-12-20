// Forca fork (fleet/plans/command-box.md, FOR-468): picking `/model` in the command box's "/" menu
// writes "/model " into the box, so the list below shows the agent's models to pick from.
import { useMemo, type Dispatch, type RefObject, type SetStateAction } from 'react'
import type { NativeChatResumeCommand } from '@/components/native-chat/composer/pickers/use-native-chat-resume-command'
import {
  writeNativeChatComposerText,
  type NativeChatComposerInput
} from '@/components/native-chat/composer/editor/native-chat-composer-input'
import { isCommandBoxSession, MODEL_COMMAND } from './command-box-model-command'

const MODEL_TEXT = `/${MODEL_COMMAND} `

export function useForcaModelCommand(
  base: NativeChatResumeCommand,
  args: {
    structuredTransport: { sessionId: string } | undefined
    editor: {
      textareaRef: RefObject<NativeChatComposerInput | null>
      setDraft: (value: string) => void
      setCaret: Dispatch<SetStateAction<number>>
      setActiveSuggestion: Dispatch<SetStateAction<number>>
    }
  }
): NativeChatResumeCommand {
  const commandBox = isCommandBoxSession(args.structuredTransport)
  const { textareaRef, setDraft, setCaret, setActiveSuggestion } = args.editor
  return useMemo((): NativeChatResumeCommand => {
    if (!commandBox) {
      return base
    }
    return {
      matchesDraft: base.matchesDraft,
      consume: base.consume,
      interceptPick: (pick) => {
        const next = base.interceptPick(pick)
        return (item) => {
          if (item.kind !== 'command' || item.name !== MODEL_COMMAND) {
            next(item)
            return
          }
          setDraft(MODEL_TEXT)
          setCaret(MODEL_TEXT.length)
          setActiveSuggestion(0)
          const input = textareaRef.current
          if (input) {
            writeNativeChatComposerText(input, MODEL_TEXT, MODEL_TEXT.length)
          }
        }
      }
    }
  }, [base, commandBox, setActiveSuggestion, setCaret, setDraft, textareaRef])
}
