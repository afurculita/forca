// Forca fork: the chat composer's task keys: `/task TITLE` makes a task, and `#` typed at a word's
// start opens the task picker, whose pick goes in as `#KEY` (fleet/plans/tasks-redesign.md).
import {
  useEffect,
  useMemo,
  useRef,
  type Dispatch,
  type RefObject,
  type SetStateAction
} from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatResumeCommand } from '@/components/native-chat/composer/pickers/use-native-chat-resume-command'
import {
  writeNativeChatComposerText,
  type NativeChatComposerInput
} from '@/components/native-chat/composer/editor/native-chat-composer-input'
import { chatTaskBar } from './chat-task-bridge'
import { TASK_COMMAND, taskCommandTitle } from './forca-task-command'

type Editor = {
  textareaRef: RefObject<NativeChatComposerInput | null>
  setDraft: (value: string) => void
  setCaret: Dispatch<SetStateAction<number>>
  setActiveSuggestion: Dispatch<SetStateAction<number>>
}

function writer(editor: Editor) {
  return (text: string, caret = text.length): void => {
    editor.setDraft(text)
    editor.setCaret(caret)
    editor.setActiveSuggestion(0)
    const input = editor.textareaRef.current
    if (input) {
      writeNativeChatComposerText(input, text, caret)
    }
  }
}

export function useForcaTaskCommand(
  base: NativeChatResumeCommand,
  args: {
    structuredTransport: { sessionId: string } | undefined
    editor: Editor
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
    const write = writer({ textareaRef, setDraft, setCaret, setActiveSuggestion })
    return {
      matchesDraft: (draft) => taskCommandTitle(draft) !== null || base.matchesDraft(draft),
      consume: (draft) => {
        const title = taskCommandTitle(draft)
        if (title === null) {
          return base.consume(draft)
        }
        if (title === '') {
          setNotice(t('fleet.chatTask.needTitle', 'Type the task’s title after /task.'))
          return true
        }
        const bar = chatTaskBar(sessionId)
        if (!bar) {
          setNotice(t('fleet.chatTask.unavailable', 'Tasks are not available in this chat.'))
          return true
        }
        bar.makeTask(title)
        setNotice(null)
        write('')
        return true
      },
      // Picking the row writes "/task " so the title can be typed after it.
      interceptPick: (pick) => {
        const next = base.interceptPick(pick)
        return (item) => {
          if (item.kind === 'command' && item.name === TASK_COMMAND) {
            write(`/${TASK_COMMAND} `)
            return
          }
          next(item)
        }
      }
    }
  }, [base, sessionId, setActiveSuggestion, setCaret, setDraft, setNotice, t, textareaRef])
}

/** `#` typed at the start of a word opens the chat's task picker. */
export function useForcaTaskHash(args: {
  sessionId: string | undefined
  draft: string
  caret: number
  editor: Editor
}): void {
  const { sessionId, draft, caret } = args
  const { textareaRef, setDraft, setCaret, setActiveSuggestion } = args.editor
  const before = useRef(draft)
  const latest = useRef(draft)
  latest.current = draft
  useEffect(() => {
    const was = before.current
    before.current = draft
    const at = caret - 1
    const typedHash =
      draft.length === was.length + 1 &&
      draft[at] === '#' &&
      draft.slice(0, at) + draft.slice(at + 1) === was &&
      (at === 0 || /\s/.test(draft[at - 1] ?? ''))
    const bar = typedHash ? chatTaskBar(sessionId) : undefined
    if (!bar) {
      return
    }
    const focusAt = (offset: number): void => {
      const input = textareaRef.current
      input?.focus()
      input?.setSelectionRange(offset, offset)
    }
    bar.pickTask(
      (key) => {
        const text = latest.current
        // The `#` moved or went while the picker was open: add the key at the end instead.
        const next =
          text[at] === '#'
            ? `${text.slice(0, at)}#${key} ${text.slice(at + 1)}`
            : `${text}${text && !/\s$/.test(text) ? ' ' : ''}#${key} `
        const end = text[at] === '#' ? at + key.length + 2 : next.length
        writer({ textareaRef, setDraft, setCaret, setActiveSuggestion })(next, end)
      },
      () => focusAt(at + 1)
    )
  }, [caret, draft, sessionId, setActiveSuggestion, setCaret, setDraft, textareaRef])
}
