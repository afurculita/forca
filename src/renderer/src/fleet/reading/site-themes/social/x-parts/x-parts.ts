// Forca fork: X's reading tools as page parts (fleet/plans/essential-sites.md, "X reading
// tools"). Each part is its own file, self-contained (it goes to the page as source text), and
// runs on every page change through the social engine's kit (`SocialKit`). Add a part here.
import type { SocialPart } from '../social-types'
import { xCaughtUp } from './x-caught-up'
import { xConversation } from './x-conversation'
import { xFollowing } from './x-following'
import { xLinksBeside } from './x-links-beside'
import { xMedia } from './x-media'
import { xMute } from './x-mute'
import { xQuietReplies } from './x-quiet-replies'
import { xWholePost } from './x-whole-post'

// Whole posts first, so mute and quiet replies read the full text.
export const X_PARTS: SocialPart[] = [
  xWholePost,
  xMute,
  xQuietReplies,
  xMedia,
  xConversation,
  xLinksBeside,
  xCaughtUp,
  xFollowing
]
