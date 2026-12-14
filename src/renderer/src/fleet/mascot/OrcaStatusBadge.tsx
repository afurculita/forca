import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { OrcaMascot } from './OrcaMascot'

/**
 * Forca fork: a small orca beside a space's name. While chats run it types ("2 working"); once
 * they are all done it jumps through the hoop ("2 done"), until those chats leave Today.
 * Keyed on pose and count, so it moves again whenever either changes and rests in between.
 */
export function OrcaStatusBadge({
  working,
  done
}: {
  working: number
  done: number
}): React.JSX.Element | null {
  const t = useTranslate()
  if (working === 0 && done === 0) {
    return null
  }
  const pose = working > 0 ? 'working' : 'done'
  const count = working > 0 ? working : done
  const label =
    pose === 'working'
      ? t('fleet.spaces.workingCount', '{{count}} working', { count })
      : t('fleet.spaces.doneCount', '{{count}} done', { count })
  return (
    <span
      data-forca-space-status={pose}
      title={label}
      className="ms-auto flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground"
    >
      <OrcaMascot key={`${pose}-${count}`} pose={pose} size={22} />
      <span>{label}</span>
    </span>
  )
}
