// Forca fork: how a focus mood looks and is named, shared by the pill, the panel and the break card.
import type { CSSProperties } from 'react'
import { translate } from '@/i18n/i18n'
import { FOCUS_MOOD_PRESETS, type FocusMood } from '../../../../shared/fleet/focus/focus-session'

export function moodGradient(mood: FocusMood): CSSProperties {
  const { colors, ink } = FOCUS_MOOD_PRESETS[mood]
  return { background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`, color: ink }
}

/** The colour used for a thin accent (a ring, a border). */
export function moodAccent(mood: FocusMood): string {
  return FOCUS_MOOD_PRESETS[mood].colors[1]
}

export function moodName(mood: FocusMood): string {
  switch (mood) {
    case 'deep':
      return translate('fleet.focus.mood.deep', 'Deep work')
    case 'write':
      return translate('fleet.focus.mood.write', 'Write')
    case 'review':
      return translate('fleet.focus.mood.review', 'Review')
    case 'learn':
      return translate('fleet.focus.mood.learn', 'Learn')
  }
}

export const MOOD_SYMBOL: Record<FocusMood, string> = {
  deep: '◆',
  write: '✎',
  review: '✓',
  learn: '✦'
}
