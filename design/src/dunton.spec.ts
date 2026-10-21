import { describe, expect, it } from 'vitest';

import { paletteLabelsSchema } from '@fleet/design-systems/palette-labels';
import { parseTypographyRoster } from '@fleet/design-systems/typography';
import { duntonPaletteLabels } from './palette-labels';
import { duntonTypography } from './typography';

describe('duntonTypography', () => {
  it('parses as a valid TypographyRoster', () => {
    expect(() => parseTypographyRoster(duntonTypography)).not.toThrow();
  });

  it('declares at least 3 variants', () => {
    expect(duntonTypography.variants.length).toBeGreaterThanOrEqual(3);
  });

  it('default is "bricolage" (the ratified identity face)', () => {
    expect(duntonTypography.default).toBe('bricolage');
  });

  it('does not offer Instrument Sans/Serif (AI-default ban in the brief)', () => {
    const families = duntonTypography.variants.map((v) => v.fontFamily.toLowerCase());
    expect(families.some((f) => f.includes('instrument'))).toBe(false);
  });
});

describe('duntonPaletteLabels', () => {
  it('parses as valid PaletteLabels', () => {
    expect(() => paletteLabelsSchema.parse(duntonPaletteLabels)).not.toThrow();
  });

  it('uses the survey idiom (Cream / Auto / Ink)', () => {
    expect(duntonPaletteLabels).toEqual({
      light: 'Cream',
      system: 'Auto',
      dark: 'Ink',
    });
  });
});
