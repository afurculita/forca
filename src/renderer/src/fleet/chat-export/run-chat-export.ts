import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { structuredAgentSessionTargetForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { readStructuredChatTabName } from '@/runtime/native-chat/naming/structured-chat-tab-name'
import { formatAgentTypeLabel } from '../../../../shared/agent-status/presentation/agent-type-label'
import type { AgentType } from '../../../../shared/agent-status/contracts/agent-status-types'
import { chatExportItemsFromJournal } from '../../../../shared/fleet/chat-export/chat-export-items'
import {
  buildChatExportJson,
  buildChatExportMarkdown
} from '../../../../shared/fleet/chat-export/chat-export-builders'
import type { ChatExportFormat } from '../../../../shared/fleet/chat-export/chat-export-types'
import { readWholeChatJournal } from './chat-export-journal-read'

export type ChatExportSubject = {
  worktreeId: string
  unifiedTabId: string
  sessionId: string
  agent: AgentType | undefined
}

function chatExportApi() {
  return window.api?.fleet?.chatExport
}

export function canExportChat(): boolean {
  return chatExportApi() !== undefined
}

/** Asks where to save, then reads the whole chat from its host and writes it there. */
export async function runChatExport(
  subject: ChatExportSubject,
  format: ChatExportFormat
): Promise<void> {
  const api = chatExportApi()
  const state = useAppStore.getState()
  const tab = state.unifiedTabsByWorktree[subject.worktreeId]?.find(
    (entry) => entry.id === subject.unifiedTabId
  )
  const target = tab ? structuredAgentSessionTargetForTab(state, tab) : null
  if (!api || !tab || !target) {
    toast.error('This chat cannot be exported.')
    return
  }
  const title = readStructuredChatTabName(tab, state)
  const choice = await api.chooseFile({ title, format })
  if (!choice) {
    return
  }
  const progress = toast.loading('Exporting chat…')
  try {
    const journal = await readWholeChatJournal(target, subject.sessionId)
    const doc = {
      title,
      agent: formatAgentTypeLabel(subject.agent),
      exportedAt: Date.now(),
      items: chatExportItemsFromJournal(journal)
    }
    const content = format === 'json' ? buildChatExportJson(doc) : buildChatExportMarkdown(doc)
    const result = await api.write(choice.token, content)
    if (result.ok) {
      toast.success('Chat exported', { id: progress, description: result.filePath })
    } else {
      toast.error('Could not export the chat', { id: progress, description: result.error })
    }
  } catch (error) {
    toast.error('Could not export the chat', {
      id: progress,
      description: error instanceof Error ? error.message : undefined
    })
  }
}
