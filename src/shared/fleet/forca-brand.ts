import type { PostProcessorModule } from 'i18next'

/**
 * Forca fork: every text shown through translation says Forca, not Orca. The source keeps
 * upstream's wording, so syncs never conflict; the name changes as the text is shown.
 * Only the capitalised word changes: `orca` commands, `orca://` links and paths stay.
 */
const ORCA_WORD = /\bOrca\b/g

/**
 * Off in unit tests, so upstream's tests keep checking upstream's wording (editing them would
 * conflict on every sync). forca-brand.test.ts turns it on with FORCA_BRAND_IN_TESTS=1.
 */
function brandIsOn(): boolean {
  if (typeof process === 'undefined' || !process.env?.VITEST) {
    return true
  }
  return process.env.FORCA_BRAND_IN_TESTS === '1'
}

export function forcaBrandText(text: string): string {
  return text.includes('Orca') ? text.replace(ORCA_WORD, 'Forca') : text
}

/** forcaBrandText where the rename is on (everywhere but unit tests); for text outside translation. */
export function forcaBrandShown(text: string): string {
  return brandIsOn() ? forcaBrandText(text) : text
}

export const FORCA_BRAND_POST_PROCESSOR = 'forcaBrand'

export const forcaBrandPostProcessor: PostProcessorModule = {
  type: 'postProcessor',
  name: FORCA_BRAND_POST_PROCESSOR,
  // i18next types the value as a string; returnObjects results are left as they are.
  process: (value: string) => (typeof value === 'string' ? forcaBrandShown(value) : value)
}
