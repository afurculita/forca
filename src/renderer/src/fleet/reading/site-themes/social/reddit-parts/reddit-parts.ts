// Forca fork: the Reddit pack's parts (fleet/plans/essential-sites.md, step 5, FOR-399), run in
// this order on every page change.
import type { SocialPart } from '../social-types'
import { redditAddress } from './reddit-address'
import { redditKeys } from './reddit-keys'
import { redditMedia } from './reddit-media'
import { redditNewMarks } from './reddit-new-marks'
import { redditTopFirst } from './reddit-top-first'

// New marks first, so a folded reply line can count the new replies in it.
export const REDDIT_PARTS: SocialPart[] = [
  redditAddress,
  redditNewMarks,
  redditTopFirst,
  redditMedia,
  redditKeys
]
