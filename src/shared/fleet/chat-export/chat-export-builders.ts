import {
  CHAT_EXPORT_EXTENSIONS,
  type ChatExportDocument,
  type ChatExportFormat,
  type ChatExportItem,
  type ChatExportJson
} from './chat-export-types'
import { sliceAtCodeUnitLimit } from '../../text/surrogate-safe-text-slice'

type Chunk = { list: boolean; text: string }

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function statusNote(status: string): string {
  return status === 'completed' || status === 'resolved' ? '' : ` (${status})`
}

function itemChunk(item: ChatExportItem): Chunk {
  switch (item.type) {
    case 'message':
      return { list: false, text: item.text }
    case 'tool': {
      const summary = oneLine(item.summary)
      return {
        list: true,
        text: `- Tool \`${item.name}\`${summary ? `: ${summary}` : ''}${statusNote(item.status)}`
      }
    }
    case 'files-changed':
      return { list: true, text: `- Changed ${item.paths.map((path) => `\`${path}\``).join(', ')}` }
    case 'approval':
      return {
        list: false,
        text: `**Approval:** ${oneLine(item.title)}\n**Answer:** ${item.answer ?? item.status}`
      }
    case 'question':
      return {
        list: false,
        text: `**Question:** ${item.question.trim()}\n**Answer:** ${item.answer ?? item.status}`
      }
  }
}

function speakerOf(item: ChatExportItem, agent: string): string {
  if (item.type === 'message' && item.role === 'user') {
    return item.from ?? 'You'
  }
  return agent
}

/** The chat as Markdown: a title, the agent and date, then a section for each speaker in turn. */
export function buildChatExportMarkdown(doc: ChatExportDocument): string {
  const out: string[] = [
    `# ${oneLine(doc.title) || 'Chat'}`,
    '',
    `- Agent: ${doc.agent}`,
    `- Exported: ${new Date(doc.exportedAt).toISOString()}`
  ]
  let speaker: string | null = null
  let previous: Chunk | null = null
  for (const item of doc.items) {
    const next = speakerOf(item, doc.agent)
    // A person's message always opens a new section, even right after another of theirs.
    if (next !== speaker || (item.type === 'message' && item.role === 'user')) {
      out.push('', `## ${next}`)
      speaker = next
      previous = null
    }
    const chunk = itemChunk(item)
    out.push(previous?.list && chunk.list ? chunk.text : `\n${chunk.text}`)
    previous = chunk
  }
  return `${out.join('\n')}\n`
}

/** The chat as version 1 JSON: times as ISO strings, rows in the order they happened. */
export function buildChatExportJson(doc: ChatExportDocument): string {
  const json: ChatExportJson = {
    version: 1,
    title: doc.title,
    agent: doc.agent,
    exportedAt: new Date(doc.exportedAt).toISOString(),
    items: doc.items.map((item) => ({ ...item, at: new Date(item.at).toISOString() }))
  }
  return `${JSON.stringify(json, null, 2)}\n`
}

/** A file name from the chat title, without characters Windows or macOS refuse. */
export function chatExportFileName(title: string, format: ChatExportFormat): string {
  const safe = sliceAtCodeUnitLimit(title.replace(/[/\\:*?"<>|\p{Cc}]/gu, '_').trim(), 100)
  return `${safe || 'chat'}.${CHAT_EXPORT_EXTENSIONS[format]}`
}
