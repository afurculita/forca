/** Copied from @fleet/design-systems (workspace monorepo) when Dunton left it on 2026-10-27. */
import { z } from 'zod';

/**
 * Per-system display labels for the @arki/ui/theme modes: light, system and dark.
 */
export const paletteLabelsSchema = z.object({
  light: z.string().min(1),
  system: z.string().min(1),
  dark: z.string().min(1),
});

export type PaletteLabels = z.infer<typeof paletteLabelsSchema>;
