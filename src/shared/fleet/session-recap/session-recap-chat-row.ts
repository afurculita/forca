// Forca fork: a recap saved as a row in the chat itself: "since you left", or one you asked for. The row's text stays
// readable (find, copy and older clients show it as is), and the recap card reads it back.

export const SESSION_RECAP_CHAT_PRESENTATION = 'fleet-session-recap'
/** Row ids start with this and the chat's session id, so a saved recap row is easy to find. */
export const SESSION_RECAP_CHAT_ID_PREFIX = 'fleet-session-recap'

const TITLE = 'Recap since you left'
const TITLE_ASKED = 'Recap you asked for'
const GOAL = 'Goal: '
const DONE = '- '
const PROBLEM = '! '
const STATS =
  /^Files: (\d+) \(\+(\d+) \u2212(\d+)\) \u00b7 Subagents: (\d+) \u00b7 Prompts: (\d+) \u00b7 Since: (\S+)$/

export type SessionRecapChatRow = {
  /** Null when no model wrote one (summaries off or failed): the card shows the facts only. */
  headline: string | null
  goal?: string | null
  done: string[]
  problems?: string[]
  files: number
  added: number
  removed: number
  agents: number
  prompts: number
  /** When you left, or where an asked-for recap starts. */
  since: number
  /** You asked for it (Recap now or a Forca `/recap`), rather than coming back to the chat. */
  asked?: true
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

export function sessionRecapChatText(row: SessionRecapChatRow): string {
  const headline = row.headline ? oneLine(row.headline) : ''
  const goal = row.goal ? oneLine(row.goal) : ''
  const done = row.done.map(oneLine).filter(Boolean)
  const problems = (row.problems ?? []).map(oneLine).filter(Boolean)
  return [
    row.asked ? TITLE_ASKED : TITLE,
    ...(headline ? [headline] : []),
    ...(goal ? [`${GOAL}${goal}`] : []),
    ...done.map((item) => `${DONE}${item}`),
    ...problems.map((item) => `${PROBLEM}${item}`),
    `Files: ${row.files} (+${row.added} −${row.removed}) · Subagents: ${row.agents} · Prompts: ${row.prompts} · Since: ${new Date(row.since).toISOString()}`
  ].join('\n')
}

export function parseSessionRecapChatText(text: string): SessionRecapChatRow | null {
  const lines = text.split('\n')
  const stats = STATS.exec(lines.at(-1) ?? '')
  const since = stats ? Date.parse(stats[6]) : Number.NaN
  const asked = lines[0] === TITLE_ASKED
  if ((lines[0] !== TITLE && !asked) || !stats || !Number.isFinite(since)) {
    return null
  }
  const body = lines.slice(1, -1)
  const first = body[0]
  const marked = (line: string) => [GOAL, DONE, PROBLEM].some((mark) => line.startsWith(mark))
  const headline = first !== undefined && !marked(first) ? first : null
  const items = (mark: string) =>
    body.filter((line) => line.startsWith(mark)).map((line) => line.slice(mark.length))
  return {
    headline,
    goal: items(GOAL)[0] ?? null,
    done: items(DONE),
    problems: items(PROBLEM),
    files: Number(stats[1]),
    added: Number(stats[2]),
    removed: Number(stats[3]),
    agents: Number(stats[4]),
    prompts: Number(stats[5]),
    since,
    ...(asked ? { asked: true as const } : {})
  }
}
