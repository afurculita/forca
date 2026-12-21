// Forca fork: how a call's date, length and owner read on the Calls page.
import { getIntlLocale } from '@/i18n/i18n'
import type { CallMeta } from '../../../../shared/fleet/calls/call-types'
import { CALL_OWNER_YOU, formatCallTime } from '../../../../shared/fleet/calls/call-types'

export function callWhen(meta: CallMeta): string {
  const at = new Date(meta.startedAt ?? meta.importedAt)
  return at.toLocaleString(getIntlLocale(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
}

export function callLength(meta: CallMeta): string | null {
  return meta.durationMs === null ? null : formatCallTime(meta.durationMs)
}

export type OwnerChoice = { id: string; name: string }

export function ownerLabel(
  owner: string | null,
  projects: readonly OwnerChoice[],
  words: { you: string; none: string }
): string {
  if (owner === null) {
    return words.none
  }
  if (owner === CALL_OWNER_YOU) {
    return words.you
  }
  return projects.find((project) => project.id === owner)?.name ?? owner
}
