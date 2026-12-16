// Forca fork: the reading view's colors and fonts (fleet/plans/reading-mode.md, step 1).
import type { ReadingFont, ReadingTheme } from './reading-look'

type ThemeColors = {
  bg: string
  fg: string
  muted: string
  rule: string
  link: string
  codeBg: string
}

export const READING_THEMES: Record<ReadingTheme, ThemeColors> = {
  light: {
    bg: '#fdfcfa',
    fg: '#1f1f21',
    muted: '#6f6f74',
    rule: 'rgba(0, 0, 0, 0.09)',
    link: '#1a5fb4',
    codeBg: 'rgba(0, 0, 0, 0.045)'
  },
  sepia: {
    bg: '#f6eedd',
    fg: '#3a2e22',
    muted: '#7d6c58',
    rule: 'rgba(58, 46, 34, 0.14)',
    link: '#8f4a12',
    codeBg: 'rgba(58, 46, 34, 0.07)'
  },
  dark: {
    bg: '#1c1c1e',
    fg: '#dddcd8',
    muted: '#8f8f94',
    rule: 'rgba(255, 255, 255, 0.1)',
    link: '#86b7ff',
    codeBg: 'rgba(255, 255, 255, 0.06)'
  }
}

export const READING_FONTS: Record<ReadingFont, string> = {
  serif: "'Iowan Old Style', 'Charter', 'Palatino Linotype', Palatino, Georgia, serif",
  sans: "-apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif"
}

export const READING_SANS = READING_FONTS.sans
export const READING_MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace"

/** CSS variables the view's parts read their colors from. */
export function readingThemeVars(
  theme: ReadingTheme
): React.CSSProperties & Record<`--${string}`, string> {
  const colors = READING_THEMES[theme]
  return {
    '--rd-bg': colors.bg,
    '--rd-fg': colors.fg,
    '--rd-muted': colors.muted,
    '--rd-rule': colors.rule,
    '--rd-link': colors.link,
    '--rd-code-bg': colors.codeBg,
    background: colors.bg,
    color: colors.fg,
    colorScheme: theme === 'dark' ? 'dark' : 'light'
  }
}
