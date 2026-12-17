// Forca fork: context on a Hacker News thread (fleet/plans/hacker-news.md, step 4). Hovering a
// "parent", "root", "prev" or "next" link shows that comment in a card; hovering a name shows the
// user's karma, age and about text, read from their profile page on the same site, and a box for
// your own tag on them. Goes to the page as source text: self-contained.
import type { HnCtx } from './hn-guest-types'

type HnUserCard = { karma: string; created: string; about: string }

export function hnHover(ctx: HnCtx): void {
  const { comments, doc, win } = ctx
  if ((!ctx.tools.parents && !ctx.tools.users) || comments.length === 0) {
    return
  }
  const tags: Record<string, string> = {}
  const stored = ctx.load('tags')
  if (stored !== null && typeof stored === 'object') {
    for (const [name, tag] of Object.entries(stored)) {
      if (typeof tag === 'string') {
        tags[name] = tag
      }
    }
  }
  if (ctx.tools.users) {
    for (const comment of comments) {
      const tag = tags[comment.user]
      if (tag && comment.userLink) {
        comment.userLink.after(ctx.make('span', { 'data-forca-tag': '' }, tag))
      }
    }
  }
  // Card contents go with the card: no undo step each time it fills.
  const el = (tag: string, attrs: Record<string, string> = {}, text = ''): HTMLElement => {
    const node = doc.createElement(tag)
    for (const [name, value] of Object.entries(attrs)) {
      node.setAttribute(name, value)
    }
    node.textContent = text
    return node
  }
  const card = ctx.make('div', { 'data-forca-hn-pop': '' })
  card.hidden = true
  doc.body.appendChild(card)
  let timer = 0
  let owner: Element | null = null
  const hide = (): void => {
    win.clearTimeout(timer)
    timer = win.setTimeout(() => {
      card.hidden = true
      owner = null
    }, 250)
  }
  const show = (near: Element): void => {
    win.clearTimeout(timer)
    const box = near.getBoundingClientRect()
    card.hidden = false
    card.style.left = `${Math.max(8, Math.min(box.left, win.innerWidth - 540)) + win.scrollX}px`
    card.style.top = `${box.bottom + 6 + win.scrollY}px`
  }
  ctx.later(() => win.clearTimeout(timer))
  card.addEventListener('mouseenter', () => win.clearTimeout(timer))
  card.addEventListener('mouseleave', hide)

  const showComment = (link: Element, index: number): void => {
    const comment = comments[index]
    card.replaceChildren()
    card.appendChild(el('div', { 'data-forca-pop-head': '' }, comment.user))
    const body = comment.body?.cloneNode(true)
    if (body) {
      card.appendChild(body)
    }
    show(link)
  }
  const users: Record<string, HnUserCard | 'loading'> = {}
  const showUser = (link: Element, name: string): void => {
    const known = users[name]
    card.replaceChildren()
    card.appendChild(el('div', { 'data-forca-pop-head': '' }, name))
    if (known && known !== 'loading') {
      const facts = el(
        'div',
        { 'data-forca-pop-facts': '' },
        ctx.say('userFacts', { karma: known.karma, created: known.created })
      )
      card.appendChild(facts)
      if (known.about) {
        card.appendChild(el('div', { 'data-forca-pop-about': '' }, known.about))
      }
    } else {
      card.appendChild(el('div', { 'data-forca-pop-facts': '' }, ctx.say('loading')))
    }
    const input = el('input', {
      'data-forca-tag-input': '',
      placeholder: ctx.say('tagPlaceholder'),
      value: tags[name] ?? ''
    })
    input.addEventListener('keydown', (event) => {
      if (
        event instanceof KeyboardEvent &&
        // A word still being composed (Chinese, Japanese, Korean input) is not a save.
        !event.isComposing &&
        event.keyCode !== 229 &&
        event.key === 'Enter' &&
        input instanceof HTMLInputElement
      ) {
        const value = input.value.trim().slice(0, 40)
        if (value) {
          tags[name] = value
        } else {
          delete tags[name]
        }
        ctx.save('tags', tags)
        card.hidden = true
        ctx.again()
      }
    })
    card.appendChild(input)
    show(link)
    if (known) {
      return
    }
    users[name] = 'loading'
    void win
      .fetch(`/user?id=${encodeURIComponent(name)}`, { credentials: 'same-origin' })
      .then((response) => response.text())
      .then((html) => {
        const page = new DOMParser().parseFromString(html, 'text/html')
        const facts: Record<string, string> = {}
        for (const row of Array.from(page.querySelectorAll('tr'))) {
          const cells = row.querySelectorAll('td')
          const label = (cells[0]?.textContent ?? '').trim().replace(/:$/, '')
          if (cells.length === 2 && /^[a-z]+$/.test(label)) {
            facts[label] = (cells[1].textContent ?? '').replace(/\s+/g, ' ').trim()
          }
        }
        users[name] = {
          karma: facts.karma ?? '?',
          created: facts.created ?? '?',
          about: (facts.about ?? '').slice(0, 600)
        }
        if (owner === link && !card.hidden) {
          showUser(link, name)
        }
      })
      .catch(() => {
        delete users[name]
      })
  }
  ctx.on(doc, 'mouseover', (event) => {
    const target = event.target instanceof Element ? event.target : null
    const link = target?.closest('a')
    if (!link || link === owner) {
      return
    }
    const href = link.getAttribute('href') ?? ''
    if (ctx.tools.parents && href.startsWith('#') && link.closest('.navs, .commtext')) {
      const index = comments.findIndex((comment) => comment.id === href.slice(1))
      if (index !== -1) {
        owner = link
        timer = win.setTimeout(() => showComment(link, index), 150)
      }
      return
    }
    const isUser =
      link.classList.contains('hnuser') ||
      (href.startsWith('user?id=') && link.closest('.comhead, .subline') !== null)
    if (ctx.tools.users && isUser) {
      owner = link
      const name = (link.textContent ?? '').trim()
      win.clearTimeout(timer)
      timer = win.setTimeout(() => showUser(link, name), 350)
    }
  })
  ctx.on(doc, 'mouseout', (event) => {
    const target = event.target instanceof Element ? event.target : null
    if (owner && target?.closest('a') === owner) {
      hide()
    }
  })
}
