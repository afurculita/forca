// Forca fork: the GitHub pack's parts (fleet/plans/essential-sites.md, step 7, FOR-401), run in this
// order on every page change.
import type { SocialPart } from '../social-types'
import { githubChecks } from './github-checks'
import { githubLinks } from './github-links'
import { githubNoise } from './github-noise'
import { githubOpen } from './github-open'
import { githubTree } from './github-tree'

export const GITHUB_PARTS: SocialPart[] = [
  githubOpen,
  githubLinks,
  githubTree,
  githubChecks,
  githubNoise
]
