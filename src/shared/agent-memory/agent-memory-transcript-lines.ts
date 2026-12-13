// What the person and the agent said in a session file, for the nightly reflect: Claude Code and
// Codex JSONL records, and Gemini's session JSON. Tool calls, tool output, system text and
// Orca's own injected notes are left out; the reflect learns from the conversation only.

export type ReflectSaid = { by: 'person' | 'agent'; text: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// Injected context: system reminders, slash-command echoes, Codex's AGENTS.md and environment
// blocks, and Orca's own memory notices. None of it is the person speaking.
const INJECTED = /^(<[a-z_-]+[\s>]|# AGENTS\.md instructions|## Shared memory)/i

function spoken(text: string): string | null {
  const cleaned = text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim()
  return cleaned === '' || INJECTED.test(cleaned) ? null : cleaned
}

function textBlocks(content: unknown, types: readonly string[]): string[] {
  if (typeof content === 'string') {
    return [content]
  }
  if (!Array.isArray(content)) {
    return []
  }
  return content.flatMap((block) =>
    isRecord(block) && types.includes(String(block.type)) && typeof block.text === 'string'
      ? [block.text]
      : []
  )
}

function said(by: ReflectSaid['by'], texts: readonly string[]): ReflectSaid | null {
  const text = texts
    .map(spoken)
    .filter((part): part is string => part !== null)
    .join('\n')
  return text ? { by, text } : null
}

/** One Claude Code JSONL record. Tool results arrive as user records; they are not the person. */
export function claudeRecordSaid(record: unknown): ReflectSaid | null {
  if (!isRecord(record) || record.isMeta === true || !isRecord(record.message)) {
    return null
  }
  if (record.type === 'user') {
    return said('person', textBlocks(record.message.content, ['text']))
  }
  return record.type === 'assistant'
    ? said('agent', textBlocks(record.message.content, ['text']))
    : null
}

/** One Codex rollout JSONL record: only `response_item` messages from the user or assistant. */
export function codexRecordSaid(record: unknown): ReflectSaid | null {
  const payload = isRecord(record) && record.type === 'response_item' ? record.payload : null
  if (!isRecord(payload) || payload.type !== 'message') {
    return null
  }
  if (payload.role === 'user') {
    return said('person', textBlocks(payload.content, ['input_text']))
  }
  return payload.role === 'assistant'
    ? said('agent', textBlocks(payload.content, ['output_text']))
    : null
}

/** A Gemini CLI session file: `{ messages: [{ type: 'user' | 'gemini', content }] }`. */
export function geminiSessionSaid(document: unknown): ReflectSaid[] {
  const messages = isRecord(document) && Array.isArray(document.messages) ? document.messages : []
  return messages.flatMap((message) => {
    if (!isRecord(message) || typeof message.content !== 'string') {
      return []
    }
    const by = message.type === 'user' ? 'person' : message.type === 'gemini' ? 'agent' : null
    const found = by ? said(by, [message.content]) : null
    return found ? [found] : []
  })
}
