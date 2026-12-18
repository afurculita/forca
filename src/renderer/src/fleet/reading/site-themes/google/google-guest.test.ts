// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GOOGLE_TOOL_DEFAULTS, type GoogleOptions } from './google-guest-types'
import { googleScript, readGoogleMessage } from './google-script'
import { hiddenSiteList, parseGoogleHiddenSites } from './google-hidden-sites'
import { siteRecipeIdFor } from '../../../../../../shared/fleet/site-themes/site-theme-table'

// A small page shaped like Google's results (made-up content). Google's class names change, so the
// script must work from #search and links that hold a heading.
const result = (href: string, title: string): string =>
  `<div class="MjjYud"><div class="g"><div class="yuRUbf"><a href="${href}"><h3>${title}</h3><cite>${href}</cite></a></div><div class="VwiC3b">Snippet for ${title}.</div></div></div>`

const PAGE = `<textarea name="q">ergonomic keyboard</textarea>
<div id="search"><div id="rso">
${result('https://www.rtings.com/keyboard', 'Best ergonomic keyboards')}
${result('https://contentfarm.example/top-10', 'Top 10 keyboards')}
${result('/url?q=https://en.wikipedia.org/wiki/Ergonomic_keyboard&sa=U', 'Ergonomic keyboard')}
${result('https://www.google.com/search?q=split+keyboard', 'People also search for')}
${result('https://blog.contentfarm.example/more', 'More keyboards')}
${result('https://www.reddit.com/r/keyboards', 'What did you end up with?')}
</div></div>`

const words = {
  hid: 'Hid {{site}}',
  undo: 'Undo',
  hiddenCount: '{{count}} results from hidden sites',
  show: 'Show',
  hideSite: 'Hide {{site}} from results'
}
const options = (patch: Partial<GoogleOptions> = {}): GoogleOptions => ({
  off: false,
  tools: { ...GOOGLE_TOOL_DEFAULTS },
  hidden: [],
  words,
  ...patch
})

function run(script: string): unknown {
  return new Function(`return ${script}`)()
}

function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  Reflect.set(window, '__forcaGoogleRecent', undefined)
  document.body.innerHTML = html
}

const boxes = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('[data-forca-g-result]')
]
const visibleTitles = (): string[] =>
  boxes()
    .filter((box) => !box.hasAttribute('data-forca-g-hidden'))
    .map((box) => box.querySelector('h3')?.textContent ?? '')
const focusedTitle = (): string | null =>
  document.querySelector('[data-forca-g-focus] h3')?.textContent ?? null
const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body
): void => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  )
}

let messages: string[] = []
beforeEach(() => {
  messages = []
  vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
    if (typeof line === 'string' && line.startsWith('forca-google:')) {
      messages.push(line)
    }
  })
  open('https://www.google.com/search?q=ergonomic+keyboard', PAGE)
})
afterEach(() => {
  run(googleScript(options({ off: true })))
  vi.restoreAllMocks()
})

const sent = (): unknown[] => messages.map((line) => readGoogleMessage(line))

describe('Google Search page script', () => {
  it('finds results that leave Google, unwrapping /url?q=, and skips Google links', () => {
    expect(run(googleScript(options()))).toBe(5)
    expect(visibleTitles()).toEqual([
      'Best ergonomic keyboards',
      'Top 10 keyboards',
      'Ergonomic keyboard',
      'More keyboards',
      'What did you end up with?'
    ])
  })

  it('reads the site of sealed /goto results from the address line, site: link or picture', () => {
    // Shaped like Google's 2026 markup: the link holds only a sealed token Google redirects.
    const sealed = (token: string, title: string, extra: string): string =>
      `<div class="MjjYud"><div><span><a href="/goto?url=${token}"><h3>${title}</h3></a></span>${extra}</div></div>`
    open(
      'https://www.google.com/search?q=keyboard',
      `<div id="search">
${sealed('CAESdQHE', 'Best keyboards', '<cite>https://www.rtings.com<span> › Keyboard</span></cite>')}
${sealed('CAESowEB', 'What did you buy?', '<cite>50+ comments</cite><a href="/search?q=keyboard+site:www.reddit.com">More</a>')}
${sealed('CAESjQEB', 'My keyboard story', '<cite>8 likes</cite><img alt="keyboard from medium.com">')}
${sealed('CAESdwHE', 'No site shown', '<cite>2 days ago</cite>')}
</div>`
    )
    expect(run(googleScript(options({ hidden: ['reddit.com'] })))).toBe(4)
    expect(
      boxes().map((box) => box.querySelector('[data-forca-g-x]')?.getAttribute('title') ?? null)
    ).toEqual(['Hide rtings.com from results', null, 'Hide medium.com from results', null])
    expect(visibleTitles()).toEqual(['Best keyboards', 'My keyboard story', 'No site shown'])
    press('j')
    press('Enter', { metaKey: true })
    expect(sent()).toEqual([
      { type: 'background', url: 'https://www.google.com/goto?url=CAESdQHE' }
    ])
  })

  it('does nothing off the results page', () => {
    open('https://www.google.com/maps', PAGE)
    expect(run(googleScript(options()))).toBe(0)
    expect(boxes()).toHaveLength(0)
  })

  it('hides a site with its ×, shows Undo in place, and Undo brings it back', () => {
    run(googleScript(options()))
    const x = boxes()[1].querySelector<HTMLButtonElement>('[data-forca-g-x]')
    expect(x?.getAttribute('aria-label')).toBe('Hide contentfarm.example from results')
    x?.click()
    expect(visibleTitles()).toEqual([
      'Best ergonomic keyboards',
      'Ergonomic keyboard',
      'What did you end up with?'
    ])
    expect(document.querySelector('[data-forca-g-line]')?.textContent).toBe(
      'Hid contentfarm.example · Undo'
    )
    expect(sent()).toEqual([{ type: 'hide', site: 'contentfarm.example' }])
    document.querySelector<HTMLButtonElement>('[data-forca-g-undo]')?.click()
    expect(visibleTitles()).toHaveLength(5)
    expect(sent()[1]).toEqual({ type: 'unhide', site: 'contentfarm.example' })
  })

  it('keeps the Undo line when Forca runs the script again with the new list', () => {
    run(googleScript(options()))
    boxes()[1].querySelector<HTMLButtonElement>('[data-forca-g-x]')?.click()
    run(googleScript(options({ hidden: ['contentfarm.example'] })))
    expect(document.querySelector('[data-forca-g-undo]')).not.toBeNull()
  })

  it('gathers results from sites hidden before at the end, with Show', () => {
    run(googleScript(options({ hidden: ['contentfarm.example'] })))
    expect(visibleTitles()).toHaveLength(3)
    const line = document.querySelector('#search > [data-forca-g-line]')
    expect(line?.textContent).toBe('2 results from hidden sites · Show')
    line?.querySelector('button')?.click()
    expect(document.getElementById('search')?.hasAttribute('data-forca-g-show-hidden')).toBe(true)
  })

  it('moves with j and k, opens with Enter, and sends Cmd+Enter to a background tab', () => {
    run(googleScript(options()))
    press('j')
    expect(focusedTitle()).toBe('Best ergonomic keyboards')
    press('j')
    press('ArrowDown')
    expect(focusedTitle()).toBe('Ergonomic keyboard')
    press('k')
    expect(focusedTitle()).toBe('Top 10 keyboards')
    press('Enter', { metaKey: true })
    expect(sent()).toEqual([{ type: 'background', url: 'https://contentfarm.example/top-10' }])
    const link = boxes()[1].querySelector('a')
    const click = vi.fn((event: Event) => event.preventDefault())
    link?.addEventListener('click', click)
    press('Enter')
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('leaves the arrows to the page until a result is picked, and keys alone while typing', () => {
    run(googleScript(options()))
    press('ArrowDown')
    expect(focusedTitle()).toBeNull()
    press('j', {}, document.querySelector('textarea') ?? document.body)
    expect(focusedTitle()).toBeNull()
  })

  it('hides the picked result’s site with x and moves on', () => {
    run(googleScript(options()))
    press('j')
    press('j')
    press('x')
    expect(sent()).toEqual([{ type: 'hide', site: 'contentfarm.example' }])
    expect(visibleTitles()).not.toContain('Top 10 keyboards')
  })

  it('peeks with space, follows j while peeking, keeps with Enter and closes with Escape', () => {
    run(googleScript(options()))
    press('j')
    press(' ')
    press('j')
    press('Escape')
    press(' ')
    press('Enter')
    expect(sent()).toEqual([
      { type: 'peek', url: 'https://www.rtings.com/keyboard' },
      { type: 'peek', url: 'https://contentfarm.example/top-10' },
      { type: 'peek-close' },
      { type: 'peek', url: 'https://contentfarm.example/top-10' },
      { type: 'peek-keep' }
    ])
  })

  it('peeks with an Option-click instead of downloading the link', () => {
    run(googleScript(options()))
    const title = boxes()[2].querySelector('h3') ?? document.body
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, altKey: true })
    title.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(sent()).toEqual([
      { type: 'peek', url: 'https://en.wikipedia.org/wiki/Ergonomic_keyboard' }
    ])
  })

  it('honors switched-off tools and undoes everything when off', () => {
    run(googleScript(options({ tools: { keys: false, hideSites: false, peek: true } })))
    expect(document.querySelector('[data-forca-g-x]')).toBeNull()
    press('j')
    expect(focusedTitle()).toBeNull()
    run(googleScript(options({ off: true })))
    expect(boxes()).toHaveLength(0)
  })
})

describe('readGoogleMessage', () => {
  it('reads only well-formed messages', () => {
    expect(readGoogleMessage('forca-google:{"type":"peek","url":"https://a.example/"}')).toEqual({
      type: 'peek',
      url: 'https://a.example/'
    })
    expect(readGoogleMessage('forca-google:{"type":"peek","url":"javascript:alert(1)"}')).toBeNull()
    expect(readGoogleMessage('forca-google:{"type":"hide","site":"<b>"}')).toBeNull()
    expect(readGoogleMessage('forca-google:{"type":"nope"}')).toBeNull()
    expect(readGoogleMessage('forca-google:not json')).toBeNull()
    expect(readGoogleMessage('hello')).toBeNull()
  })
})

describe('hidden sites', () => {
  it('keeps valid sites, oldest first', () => {
    const parsed = parseGoogleHiddenSites({
      sites: { 'b.example': 2, 'a.example': 1, '<x>': 3, 'c.example': 'x' }
    })
    expect(hiddenSiteList(parsed.sites)).toEqual(['a.example', 'b.example'])
    expect(parseGoogleHiddenSites(null)).toEqual({ sites: {} })
  })
})

describe('Google recipe', () => {
  it('matches Google Search on any country domain, and nothing else', () => {
    for (const host of ['google.com', 'www.google.com', 'google.ro', 'google.co.uk']) {
      expect(siteRecipeIdFor(host)).toBe('google')
    }
    for (const host of ['mail.google.com', 'google.example.com', 'notgoogle.com']) {
      expect(siteRecipeIdFor(host)).not.toBe('google')
    }
  })
})
