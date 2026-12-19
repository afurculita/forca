// Forca fork: the Gmail pack's parts (fleet/plans/essential-sites.md, step 6, FOR-400), run in
// this order on every page change.
import type { SocialPart } from '../social-types'
import { gmailFocusInbox } from './gmail-focus-inbox'
import { gmailLinks } from './gmail-links'
import { gmailTrackers } from './gmail-trackers'
import { gmailUnread } from './gmail-unread'

export const GMAIL_PARTS: SocialPart[] = [gmailTrackers, gmailUnread, gmailLinks, gmailFocusInbox]
