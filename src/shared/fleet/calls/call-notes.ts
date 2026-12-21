// Calls phase 2: the call's notes file. Summary, then every kept item grouped by kind, each with
// where it went and the moment in the call it came from.
import {
  CALL_ITEM_KIND_ORDER,
  type CallExtract,
  type CallItem,
  type CallItemKind
} from './call-items'
import { type CallMeta, formatCallTime } from './call-types'

const KIND_HEADINGS: Record<CallItemKind, string> = {
  'my-action': 'My action items',
  'follow-up': 'Follow-ups',
  'task-update': 'Task updates',
  decision: 'Decisions',
  'others-action': "Others' action items",
  question: 'Open questions',
  person: 'People'
}

export function callLink(callId: string, startMs: number | null): string {
  return startMs === null
    ? `forca://call/${callId}`
    : `forca://call/${callId}#t-${Math.floor(startMs / 1000)}`
}

function itemLine(meta: CallMeta, item: CallItem): string {
  const parts = [item.text]
  if (item.owner) {
    parts.push(`(${item.owner})`)
  }
  if (item.due) {
    parts.push(`due ${item.due}`)
  }
  if (item.applied?.target === 'task') {
    parts.push(`→ ${item.applied.ref}`)
  } else if (item.applied?.target === 'comment') {
    parts.push(`→ comment on ${item.applied.ref}`)
  } else if (item.applied?.target === 'decision') {
    parts.push(`→ ${item.applied.ref}`)
  }
  const time = item.startMs === null ? 'call' : formatCallTime(item.startMs)
  return `- ${parts.join(' ')} [${time}](${callLink(meta.id, item.startMs)})`
}

export function buildCallNotes(meta: CallMeta, extract: CallExtract): string {
  const day = (meta.startedAt ?? meta.importedAt).slice(0, 10)
  const kept = extract.items.filter((item) => item.review === 'kept')
  const sections = CALL_ITEM_KIND_ORDER.flatMap((kind) => {
    const items = kept.filter((item) => item.kind === kind)
    return items.length === 0
      ? []
      : [`## ${KIND_HEADINGS[kind]}`, '', ...items.map((item) => itemLine(meta, item)), '']
  })
  return [
    `# ${meta.title}`,
    '',
    `${day} · [open the call](${callLink(meta.id, null)})`,
    '',
    '## Summary',
    '',
    extract.summary || '(none)',
    '',
    ...sections
  ].join('\n')
}

/** A file name for the notes in a chosen folder: "2026-12-15-slack-meeting.md". */
export function callNotesFileName(meta: CallMeta): string {
  const day = (meta.startedAt ?? meta.importedAt).slice(0, 10)
  const slug = meta.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${day}-${slug || meta.id}.md`
}
