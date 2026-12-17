// Forca fork: `/recap` in the composer of a chat whose agent has no `/recap` of its own (Codex,
// OpenCode and others) writes Forca's recap row into the chat, like the bar's Recap now. It never
// reaches the agent. Claude keeps its own `/recap`.
import { useMemo, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import type { SlashCommandSuggestion } from '../../../../shared/native-chat/input/commands/native-chat-slash-commands'
import type { AgentSessionSlashCommand } from '../../../../shared/agent-session/agent-session-wire'
import type { NativeChatResumeCommand } from '@/components/native-chat/composer/pickers/use-native-chat-resume-command'
import {
  writeNativeChatComposerText,
  type NativeChatComposerInput
} from '@/components/native-chat/composer/editor/native-chat-composer-input'
import { sessionRecapNowFor } from './session-recap-now-registry'

const RECAP = 'recap'
const RECAP_DRAFT = /^\/recap\s*$/i

function agentHasRecap(commands: readonly { name: string }[] | undefined): boolean {
  return commands?.some((command) => command.name === RECAP) === true
}

/** Adds Forca's `/recap` row, unless the agent lists its own. */
export function withForcaRecapRow(
  commands: readonly SlashCommandSuggestion[]
): readonly SlashCommandSuggestion[] {
  if (agentHasRecap(commands)) {
    return commands
  }
  const row: SlashCommandSuggestion = {
    name: RECAP,
    description: translate(
      'fleet.sessionRecap.command',
      'Write a recap of this chat into it, since the last one'
    ),
    orcaOwned: true
  }
  return [row, ...commands]
}

/** Puts `/recap` ahead of the other Orca commands in this chat's composer. */
export function useForcaRecapCommand(
  base: NativeChatResumeCommand,
  args: {
    structuredTransport:
      | { sessionId: string; sessionCommands?: readonly AgentSessionSlashCommand[] }
      | undefined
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
  const { structuredTransport, setNotice } = args
  const { textareaRef, setDraft, setCaret, setActiveSuggestion } = args.editor
  const sessionId = structuredTransport?.sessionId
  const agentOwns = agentHasRecap(structuredTransport?.sessionCommands)
  return useMemo((): NativeChatResumeCommand => {
    const owns = (draft: string): boolean =>
      sessionId !== undefined && !agentOwns && RECAP_DRAFT.test(draft.trim())
    return {
      matchesDraft: (draft) => owns(draft) || base.matchesDraft(draft),
      consume: (draft) => {
        if (!owns(draft) || sessionId === undefined) {
          return base.consume(draft)
        }
        const run = sessionRecapNowFor(sessionId)
        const refused = run
          ? run()
          : t('fleet.sessionRecap.nowNothing', 'Nothing new since the last recap.')
        setNotice(refused)
        if (refused === null) {
          setDraft('')
          setCaret(0)
          setActiveSuggestion(0)
          const input = textareaRef.current
          if (input) {
            writeNativeChatComposerText(input, '', 0)
          }
        }
        return true
      },
      interceptPick: base.interceptPick
    }
  }, [
    agentOwns,
    base,
    sessionId,
    setActiveSuggestion,
    setCaret,
    setDraft,
    setNotice,
    t,
    textareaRef
  ])
}
