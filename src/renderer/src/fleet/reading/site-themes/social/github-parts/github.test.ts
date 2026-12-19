// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { siteRecipeIdFor } from '../../../../../../../shared/fleet/site-themes/site-theme-table'
import { readSocialMessage, socialScript } from '../social-script'
import { EMPTY_X_DATA, SOCIAL_TOOL_DEFAULTS, type SocialOptions } from '../social-types'
import { githubRepoList } from '../github-repos'

// Small pages shaped like GitHub's markup on 2026-12-19 (made-up content).
const words = {
  ad: 'Sponsored',
  suggested: 'Suggested',
  reels: 'Reels',
  open: 'Open',
  threadLine: '{{count}}-post thread',
  readThread: 'Read as one article',
  paidReply: 'Paid-boost reply',
  shortReply: 'Short reply',
  muted: 'Muted: {{entry}}',
  caughtUp: 'You’re caught up · seen at {{time}}',
  replies: '{{count}} replies',
  oneReply: '1 reply',
  trackerBlocked: 'Read receipt blocked',
  inboxWaits: 'Your inbox waits until your Focus break',
  showInbox: 'Show inbox',
  ghOpen: 'Open in Forca',
  ghReview: 'Review in Forca',
  ghWork: 'Work on it in Forca',
  ghClone: 'Clone to Forca',
  ghOpenFile: 'Open file in Forca',
  ghEvents: '{{count}} events',
  ghOneEvent: '1 event',
  ghBots: '{{count}} bot comments',
  ghOneBot: '1 bot comment',
  newReplies: '{{count}} new',
  newSince: '{{count}} new since {{time}}'
}
const options = (patch: Partial<SocialOptions> = {}): SocialOptions => ({
  off: false,
  site: 'github',
  // The tree fetches; only its own test turns it on (with a fake fetch).
  tools: { ...SOCIAL_TOOL_DEFAULTS, fileTree: false },
  showFolded: false,
  words,
  x: EMPTY_X_DATA,
  github: { repos: ['acme/app'] },
  ...patch
})

const logs: string[] = []
function run(opts: SocialOptions): void {
  new Function(`return ${socialScript(opts)}`)()
}

function open(path: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, `https://github.com${path}`)
  }
  for (const name of ['__forcaSocialUndo', '__forcaGithubChecks', '__forcaGithubTree']) {
    const undo: unknown = Reflect.get(window, name)
    if (name === '__forcaSocialUndo' && typeof undo === 'function') {
      undo()
    }
    Reflect.set(window, name, undefined)
  }
  document.body.innerHTML = html
}

function messages(): unknown[] {
  return logs.map((line) => readSocialMessage(line)).filter(Boolean)
}

const HOME = `<div id="repos-split-pane-content"><ul data-testid="repo-header-actions"><li><button>Watch</button></li><li><button>Star</button></li></ul>
<div id="folders-and-files"><table><tr><td>src</td></tr></table></div></div>`
const PR = `<div class="prc-PageHeader-PageHeader-x"><div class="prc-PageHeader-TitleArea-x"><h1>Fix tab focus #812</h1></div><div class="prc-PageHeader-Actions-x"><button>Code</button></div></div>
<section data-testid="mini-status">Checks 1 failing check<span data-testid="checks-progress-failure"></span></section>
<div class="timeline">
<div data-testid="timeline-item"><div data-testid="comment-header">ana</div>The description</div>
<div data-testid="timeline-item">dan added the bug label</div>
<div data-testid="timeline-item">dan requested a review from eve</div>
<div data-testid="timeline-item"><div data-testid="comment-header"><a>ci-bot</a><span>Bot</span></div>Coverage 81%</div>
<div data-testid="timeline-item"><div data-testid="comment-header"><a>eve</a></div>Looks good, see <div class="markdown-body"><a href="https://github.com/acme/app/blob/main/src/tab.ts#L10-L20">tab.ts</a></div></div>
<div data-testid="timeline-item">eve approved these changes</div>
</div>`

afterEach(() => {
  logs.length = 0
  vi.restoreAllMocks()
})

describe('GitHub', () => {
  it('is its own site', () => {
    expect(siteRecipeIdFor('github.com')).toBe('github')
  })

  it('puts "Open in Forca" in a known repo’s header, and sends the repo', () => {
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    open('/acme/app', HOME)
    run(options())
    const button = document.querySelector<HTMLButtonElement>('[data-forca-gh-button]')
    expect(button?.textContent).toBe('Open in Forca')
    expect(button?.closest('ul')?.firstElementChild?.contains(button)).toBe(true)
    button?.click()
    expect(messages()).toContainEqual(
      expect.objectContaining({ type: 'github-open', kind: 'repo', owner: 'acme', repo: 'app' })
    )
  })

  it('offers to clone a repo Forca does not have', () => {
    open('/other/thing', HOME)
    run(options())
    expect(document.querySelector('[data-forca-gh-button]')?.textContent).toBe('Clone to Forca')
  })

  it('offers a review on a pull request, with its number and title', () => {
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    open('/acme/app/pull/812', PR)
    run(options())
    const button = document.querySelector<HTMLButtonElement>('[data-forca-gh-button]')
    expect(button?.textContent).toBe('Review in Forca')
    button?.click()
    expect(messages()).toContainEqual(
      expect.objectContaining({ kind: 'pr', number: 812, title: 'Fix tab focus #812' })
    )
  })

  it('reads passed checks as passed (every part is named checks-progress-…)', () => {
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    open(
      '/acme/app/pull/9',
      `<section data-testid="mini-status">Checks 25/25 1 successful check 24 skipped checks<span data-testid="checks-progress-success"></span><span data-testid="checks-progress-skipped"></span></section>`
    )
    run(options())
    expect(messages()).toContainEqual({ type: 'checks', state: 'ok' })
  })

  it('sends the checks state, and none off a pull request', () => {
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    open('/acme/app/pull/812', PR)
    run(options())
    expect(messages()).toContainEqual({ type: 'checks', state: 'bad' })
    logs.length = 0
    open('/acme/app', HOME)
    run(options())
    expect(messages()).toContainEqual({ type: 'checks', state: 'none' })
  })

  it('folds runs of events and bot comments, never the description', () => {
    open('/acme/app/pull/812', PR)
    run(options())
    const items = Array.from(document.querySelectorAll('[data-testid="timeline-item"]'))
    expect(items.map((item) => item.hasAttribute('data-forca-gh-noise'))).toEqual([
      false,
      true,
      true,
      true,
      false,
      false
    ])
    const lines = document.querySelectorAll('[data-forca-s-line="gh-noise"]')
    expect(lines).toHaveLength(1)
    expect(lines[0].textContent).toBe('▸ 2 events · 1 bot comment · Open')
    lines[0].querySelector('button')?.click()
    expect(items[1].hasAttribute('data-forca-gh-open')).toBe(true)
    expect(document.querySelector('[data-forca-s-line="gh-noise"]')).toBeNull()
  })

  it('opens a code link of a known repo in Forca, at its lines', () => {
    vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line))
    open('/acme/app/pull/812', PR)
    run(options())
    const link = document.querySelector<HTMLAnchorElement>('.markdown-body a')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    link?.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    expect(messages()).toContainEqual(
      expect.objectContaining({ kind: 'file', path: 'src/tab.ts', line: 10, end: 20 })
    )
  })

  it('leaves the page as it was when turned off', () => {
    open('/acme/app/pull/812', PR)
    run(options())
    run(options({ off: true }))
    expect(document.querySelector('[data-forca-gh-button], [data-forca-s-line]')).toBeNull()
    expect(document.querySelector('[data-forca-gh-noise]')).toBeNull()
  })

  it('adds a file tree on a repo’s home page only', () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          payload: {
            codeViewTreeRoute: {
              tree: {
                items: [
                  { name: 'src', path: 'src', contentType: 'directory' },
                  { name: 'README.md', path: 'README.md', contentType: 'file' }
                ]
              }
            }
          }
        })
      )
    )
    const tools = { ...SOCIAL_TOOL_DEFAULTS, fileTree: true }
    open('/acme/app', HOME)
    run(options({ tools }))
    expect(document.querySelector('nav[data-forca-gh-tree="acme/app"]')).not.toBeNull()
    expect(document.documentElement.hasAttribute('data-forca-gh-tree')).toBe(true)
    open('/acme/app/pull/812', PR)
    run(options({ tools }))
    expect(document.querySelector('nav[data-forca-gh-tree]')).toBeNull()
  })

  it('reads a GitHub open message and refuses paths that leave the repo', () => {
    const line = (value: object): string => `forca-social:${JSON.stringify(value)}`
    const base = {
      type: 'github-open',
      kind: 'file',
      owner: 'acme',
      repo: 'app',
      number: 0,
      line: 3,
      end: 0,
      title: ''
    }
    expect(readSocialMessage(line({ ...base, path: 'src/a.ts' }))).toEqual({
      ...base,
      path: 'src/a.ts',
      end: 3
    })
    expect(readSocialMessage(line({ ...base, path: '../secrets' }))).toBeNull()
    expect(readSocialMessage(line({ ...base, path: '/etc/passwd' }))).toBeNull()
    expect(readSocialMessage(line({ ...base, owner: 'a b', path: 'x' }))).toBeNull()
    expect(readSocialMessage(line({ ...base, kind: 'pr', number: 0, path: '' }))).toBeNull()
  })

  it('lists the github.com repos on this computer, with fork parents', () => {
    expect(
      githubRepoList([
        { gitRemoteIdentity: { canonicalKey: 'github.com/Acme/App' } },
        {
          gitRemoteIdentity: { canonicalKey: 'github.com/me/orca' },
          upstream: { owner: 'stablyai', repo: 'orca' }
        },
        { gitRemoteIdentity: { canonicalKey: 'gitlab.com/x/y' } }
      ])
    ).toBe('acme/app\nme/orca\nstablyai/orca')
  })
})
