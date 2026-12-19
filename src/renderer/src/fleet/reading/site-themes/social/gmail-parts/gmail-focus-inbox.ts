// Forca fork: Gmail's inbox waits during Focus (fleet/plans/essential-sites.md, step 6, FOR-400),
// like "Inbox When Ready": during the focus time of a session the mail list is covered by a line
// with "Show inbox". Search, writing a mail and an open mail still work. The break lifts it.
// Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

type InboxWindow = Window & { __forcaGmailInboxShown?: boolean }

export const gmailFocusInbox: SocialPart = (doc, kit) => {
  const win: InboxWindow | null = doc.defaultView
  if (!win) {
    return
  }
  const focus = kit.options.gmail?.focus === true && kit.options.tools.focusInbox
  if (!focus) {
    win.__forcaGmailInboxShown = false
  }
  // Only the inbox list (and its tabs), not an open mail, a label or a search.
  const hash = win.location.hash
  const list = hash === '' || /^#(inbox|category\/[a-z]+)$/.test(hash)
  const main = doc.querySelector('div[role="main"]')
  const line = doc.querySelector('[data-forca-s-line="inbox-waits"]')
  if (!focus || !list || win.__forcaGmailInboxShown || !main) {
    line?.remove()
    doc.querySelector('[data-forca-g-wait]')?.removeAttribute('data-forca-g-wait')
    return
  }
  if (!main.hasAttribute('data-forca-g-wait')) {
    kit.mark(main, 'data-forca-g-wait')
  }
  if (line?.parentElement === main) {
    return
  }
  line?.remove()
  const el = kit.line('inbox-waits')
  const text = doc.createElement('span')
  text.textContent = kit.options.words.inboxWaits
  const show = doc.createElement('button')
  show.type = 'button'
  show.textContent = kit.options.words.showInbox
  show.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    win.__forcaGmailInboxShown = true
    main.removeAttribute('data-forca-g-wait')
    el.remove()
  })
  el.append(text, show)
  main.prepend(el)
}
