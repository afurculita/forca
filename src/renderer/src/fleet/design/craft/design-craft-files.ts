import antiAiSlop from './anti-ai-slop.md?raw'
import color from './color.md?raw'
import typography from './typography.md?raw'
import typographyHierarchy from './typography-hierarchy.md?raw'
import accessibilityBaseline from './accessibility-baseline.md?raw'
import stateCoverage from './state-coverage.md?raw'
import lawsOfUx from './laws-of-ux.md?raw'
import animationDiscipline from './animation-discipline.md?raw'
import notice from './NOTICE.md?raw'

export type DesignCraftFile = { name: string; use: string; content: string }

/** Written to `design/.forca/craft/` so every agent reads the same rules from its workspace. */
export const DESIGN_CRAFT_FILES: readonly DesignCraftFile[] = [
  { name: 'anti-ai-slop.md', use: 'hard rules; always', content: antiAiSlop },
  { name: 'color.md', use: 'palette and contrast', content: color },
  { name: 'typography.md', use: 'type choice and pairing', content: typography },
  { name: 'typography-hierarchy.md', use: 'size and weight ramp', content: typographyHierarchy },
  {
    name: 'accessibility-baseline.md',
    use: 'the floor every design clears',
    content: accessibilityBaseline
  },
  { name: 'state-coverage.md', use: 'empty, loading, error states', content: stateCoverage },
  { name: 'laws-of-ux.md', use: 'when laying out flows', content: lawsOfUx },
  { name: 'animation-discipline.md', use: 'only if the design moves', content: animationDiscipline }
]

export const DESIGN_CRAFT_NOTICE = notice
