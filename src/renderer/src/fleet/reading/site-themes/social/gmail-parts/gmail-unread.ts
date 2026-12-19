// Forca fork: Gmail's unread count for Forca's sidebar (fleet/plans/essential-sites.md, step 6,
// FOR-400): the number next to Inbox in Gmail's own menu, sent when it changes (0 with the switch
// off). Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

type UnreadWindow = Window & { __forcaGmailUnread?: number }

export const gmailUnread: SocialPart = (doc, kit) => {
  const win: UnreadWindow | null = doc.defaultView
  if (!win) {
    return
  }
  const link = doc.querySelector('div[role="navigation"] a[href$="#inbox"]')
  const text = (link?.closest('.aim') ?? link?.parentElement)?.querySelector('.bsU')?.textContent
  const count = kit.options.tools.unreadCount ? Number((text ?? '').replace(/\D/g, '')) || 0 : 0
  if (win.__forcaGmailUnread !== count) {
    win.__forcaGmailUnread = count
    kit.send({ type: 'unread', count })
  }
}
