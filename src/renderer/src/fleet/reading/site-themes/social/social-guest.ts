// Forca fork: the Facebook, Instagram and X tools in the page (fleet/plans/essential-sites.md,
// step 4, LOCAL-398). The site file (`read`) says what is on the page; this folds ads and
// suggestions to one faded line with Open, puts "9-post thread · Read as one article" over a long X
// thread, and opens home on Following. These feeds load posts as you scroll, so it looks again
// after the page changes. Goes to the page as source text: self-contained, no imports or outside
// names.
import type { SocialOptions, SocialPage } from './social-types'

type SocialWindow = Window & {
  __forcaSocialUndo?: () => void
  /** The home visit "Following first" already handled, so a later For you click stays. */
  __forcaSocialHomeDone?: boolean
}

export function socialInGuest(
  doc: Document,
  options: SocialOptions,
  read: (doc: Document) => SocialPage
): number {
  const win: SocialWindow | null = doc.defaultView
  if (!win) {
    return 0
  }
  win.__forcaSocialUndo?.()
  win.__forcaSocialUndo = undefined
  if (options.off) {
    return 0
  }
  const send = (message: Record<string, string | number>): void => {
    console.log(`forca-social:${JSON.stringify(message)}`)
  }
  const marked = new Set<Element>()
  const lines = new Set<Element>()
  const mark = (el: Element, name: string, value = ''): void => {
    el.setAttribute(name, value)
    marked.add(el)
  }
  const line = (attr: string): HTMLElement => {
    const el = doc.createElement('div')
    el.setAttribute('data-forca-s-line', attr)
    lines.add(el)
    return el
  }
  const kindWord = {
    ad: options.words.ad,
    suggested: options.words.suggested,
    reels: options.words.reels
  }
  const foldOn = {
    ad: options.tools.hideAds,
    suggested: options.tools.hideSuggested,
    reels: options.tools.hideSuggested
  }
  let groups = 0
  let lastFolded = -1
  let lastThread = 0

  const apply = (): void => {
    const page = read(doc)
    let folded = 0
    if (!options.showFolded) {
      for (const fold of page.folds) {
        const box = fold.box
        if (!foldOn[fold.kind] || box.hasAttribute('data-forca-s-open')) {
          continue
        }
        folded++
        if (!box.hasAttribute('data-forca-s-fold')) {
          // Rows in a row of the same kind ("Who to follow", its people) share one line.
          const prev = box.previousElementSibling
          const group =
            prev?.getAttribute('data-forca-s-fold') === fold.kind &&
            !prev.hasAttribute('data-forca-s-open')
              ? (prev.getAttribute('data-forca-s-group') ?? '')
              : ''
          mark(box, 'data-forca-s-fold', fold.kind)
          mark(box, 'data-forca-s-group', group || String(++groups))
          if (group) {
            mark(box, 'data-forca-s-joined')
          }
        }
        // The line sits inside the post, so the site's own list keeps its rows (X measures them).
        if (
          !box.hasAttribute('data-forca-s-joined') &&
          !box.querySelector(':scope > [data-forca-s-line]')
        ) {
          const el = line('fold')
          const who = doc.createElement('b')
          who.textContent = fold.name
          const what = doc.createElement('span')
          what.textContent = fold.name ? ` · ${kindWord[fold.kind]}` : kindWord[fold.kind]
          const open = doc.createElement('button')
          open.type = 'button'
          open.textContent = options.words.open
          const id = box.getAttribute('data-forca-s-group')
          open.addEventListener('click', (event) => {
            event.preventDefault()
            event.stopPropagation()
            for (const member of doc.querySelectorAll(`[data-forca-s-group="${id}"]`)) {
              mark(member, 'data-forca-s-open')
            }
            el.remove()
          })
          el.append(who, what, open)
          box.prepend(el)
        }
      }
    }
    if (folded !== lastFolded) {
      lastFolded = folded
      send({ type: 'folded', count: folded })
    }

    // A long thread by its author: the line on top, and marks the reading view reads.
    const thread = options.site === 'x' && page.thread.length >= 4 ? page.thread : []
    if (thread.length > 0) {
      thread.forEach((post, index) => {
        if (post.getAttribute('data-forca-x-thread-post') !== String(index)) {
          mark(post, 'data-forca-x-thread-post', String(index))
        }
      })
      mark(doc.documentElement, 'data-forca-x-thread', String(thread.length))
      const first = thread[0]
      if (first.previousElementSibling?.getAttribute('data-forca-s-line') !== 'thread') {
        doc.querySelector('[data-forca-s-line="thread"]')?.remove()
        const el = line('thread')
        const count = doc.createElement('span')
        count.textContent = `${options.words.threadLine.replace('{{count}}', String(thread.length))} · `
        const go = doc.createElement('button')
        go.type = 'button'
        go.textContent = options.words.readThread
        go.addEventListener('click', (event) => {
          event.preventDefault()
          event.stopPropagation()
          send({ type: 'read-thread' })
        })
        el.append(count, go)
        first.before(el)
      }
    } else if (lastThread > 0) {
      doc.querySelector('[data-forca-s-line="thread"]')?.remove()
      doc.documentElement.removeAttribute('data-forca-x-thread')
      for (const post of doc.querySelectorAll('[data-forca-x-thread-post]')) {
        post.removeAttribute('data-forca-x-thread-post')
      }
    }
    if (thread.length !== lastThread) {
      lastThread = thread.length
      if (thread.length > 0) {
        send({ type: 'thread', count: thread.length })
      }
    }

    // Following first, once per visit to home: a later click on For you stays.
    if (!page.home) {
      win.__forcaSocialHomeDone = false
    } else if (options.tools.followingFirst && !win.__forcaSocialHomeDone && page.following) {
      win.__forcaSocialHomeDone = true
      const following = page.following
      if (following !== 'on' && 'click' in following) {
        following.click.click()
      } else if (following !== 'on') {
        win.history.replaceState(win.history.state, '', following.url)
        win.dispatchEvent(new PopStateEvent('popstate', { state: win.history.state }))
      }
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const observer = new MutationObserver(() => {
    if (timer === undefined) {
      timer = setTimeout(() => {
        timer = undefined
        apply()
      }, 250)
    }
  })
  apply()
  observer.observe(doc.body, { childList: true, subtree: true })
  win.__forcaSocialUndo = () => {
    observer.disconnect()
    clearTimeout(timer)
    for (const el of lines) {
      el.remove()
    }
    for (const el of marked) {
      for (const name of [
        'data-forca-s-fold',
        'data-forca-s-group',
        'data-forca-s-joined',
        'data-forca-s-open',
        'data-forca-x-thread-post',
        'data-forca-x-thread'
      ]) {
        el.removeAttribute(name)
      }
    }
  }
  return Math.max(lastFolded, 0)
}
