// Forca fork: a "since you left" recap saved as a row in the chat itself. The row's text stays
// readable (find, copy and older clients show it as is), and the recap card reads it back.

export const SESSION_RECAP_CHAT_PRESENTATION = 'fleet-session-recap'
/** Row ids start with this and the chat's session id, so a saved recap row is easy to find. */
export const SESSION_RECAP_CHAT_ID_PREFIX = 'fleet-session-recap'

const TITLE = 'Recap since you left'
const STATS = /^Files: (\d+) \(\+(\d+) −(\d+)\) · Subagents: (\d+) · Prompts: (\d+) · Since: (\S+)$/

export type SessionRecapChatRow = {
  /** Null when no model wrote one (summaries off or failed): the card shows the facts only. */
  headline: string | null
  done: string[]
  files: number
  added: number
  removed: number
  agents: number
  prompts: number
  /** When you left. */
  since: number
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

export function sessionRecapChatText(row: SessionRecapChatRow): string {
  const headline = row.headline ? oneLine(row.headline) : ''
  const done = row.done.map(oneLine).filter(Boolean)
  return [
    TITLE,
    ...(headline ? [headline] : []),
    ...done.map((item) => `- ${item}`),
    `Files: ${row.files} (+${row.added} −${row.removed}) · Subagents: ${row.agents} · Prompts: ${row.prompts} · Since: ${new Date(row.since).toISOString()}`
  ].join('\n')
}

export function parseSessionRecapChatText(text: string): SessionRecapChatRow | null {
  const lines = text.split('\n')
  const stats = STATS.exec(lines.at(-1) ?? '')
  const since = stats ? Date.parse(stats[6]) : Number.NaN
  if (lines[0] !== TITLE || !stats || !Number.isFinite(since)) {
    return null
  }
  const body = lines.slice(1, -1)
  const first = body[0]
  const headline = first !== undefined && !first.startsWith('- ') ? first : null
  return {
    headline,
    done: body.filter((line) => line.startsWith('- ')).map((line) => line.slice(2)),
    files: Number(stats[1]),
    added: Number(stats[2]),
    removed: Number(stats[3]),
    agents: Number(stats[4]),
    prompts: Number(stats[5]),
    since
  }
}
