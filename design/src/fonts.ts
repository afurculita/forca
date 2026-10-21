/**
 * Dunton design system — font CSS variable references.
 *
 * Font faces are loaded via `@fleet/design-systems/dunton/fonts.css`.
 * Apply those variables to Tailwind by importing the theme-bridge.
 *
 * The instrument pairing: Bricolage Grotesque carries display and identity
 * moments (the identity register is Bricolage 300 lowercase — the wordmark,
 * the big tray count, the receipt's `saved`); IBM Plex Sans carries UI
 * prose; IBM Plex Mono carries anything countable, always tabular.
 */

/** UI / body / labels — IBM Plex Sans Variable */
export const sans = { variable: '--font-sans', className: '' } as const;

/** Counts, receipts, meta — IBM Plex Mono (tabular numerals) */
export const mono = { variable: '--font-mono', className: '' } as const;

/** Display, headings, identity moments — Bricolage Grotesque Variable */
export const display = { variable: '--font-display', className: '' } as const;
