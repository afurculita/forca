import type { TypographyRoster } from '@fleet/design-systems/typography';

/**
 * Dunton is an instrument: a characterful display grotesque over a highly
 * legible body face. The roster surfaces distinctive grotesque options for
 * the heading/display face; body is always IBM Plex Sans and is not
 * user-swappable.
 *
 * Default is Bricolage Grotesque (the ratified identity face — its 300
 * lowercase cut IS the wordmark register). Alternates are catalog-available
 * grotesques with real character; "Plex" is the quiet option that collapses
 * display into the body family. Instrument Sans/Serif are banned by the
 * brief (AI-default typefaces) and are not offered.
 */
export const duntonTypography: TypographyRoster = {
  default: 'bricolage',
  variants: [
    {
      id: 'bricolage',
      label: 'Bricolage',
      fontFamily: "'Bricolage Grotesque Variable', 'IBM Plex Sans Variable', sans-serif",
    },
    {
      id: 'space-grotesk',
      label: 'Space Grotesk',
      fontFamily: "'Space Grotesk Variable', 'Bricolage Grotesque Variable', sans-serif",
    },
    {
      id: 'geist',
      label: 'Geist',
      fontFamily: "'Geist Variable', 'Bricolage Grotesque Variable', sans-serif",
    },
    {
      id: 'plex',
      label: 'Plex',
      fontFamily: "'IBM Plex Sans Variable', system-ui, sans-serif",
    },
  ],
};
