import type { PaletteLabels } from '@fleet/design-systems/palette-labels';

/**
 * Labels for the three @arki/ui/theme modes.
 *
 * Dunton ships a third, signature theme — the deeper warm sepia reading
 * theme ("Paper") — which is not one of the three standard modes and
 * therefore is not expressible here. It is documented in this system's
 * README and surfaced as an explicit theme choice at the app layer (the
 * HUD's Tweaks panel). See apps/dunton/DESIGN.md › Base System Inheritance.
 */
export const duntonPaletteLabels: PaletteLabels = {
  light: 'Cream',
  system: 'Auto',
  dark: 'Ink',
};
