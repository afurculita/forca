// Forca fork: fold timeline noise on GitHub (fleet/plans/essential-sites.md, step 7, FOR-401). On
// a pull request or an issue, runs of events (labels, review requests, force-pushes, links) and
// bots' comments fold into one line: "6 events · 2 bot comments" with Open. Markup read from the
// live site on 2026-12-19: pull request items `[data-testid="timeline-item"]`, issue rows
// `[data-testid^="timeline-row-border-"]`; a comment has `[data-testid="comment-header"]`, a bot's
// shows the label "Bot", commits are `[data-testid="timeline-commit-group"]`. A pull request's
// first item is its description and never folds. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const githubNoise: SocialPart = (doc, kit) => {
  const options = kit.options
  if (!options.tools.quietTimeline || options.showFolded) {
    return
  }
  const pr = /^\/[^/]+\/[^/]+\/pull\/\d+\/?$/.test(doc.defaultView?.location.pathname ?? '')
  const items = Array.from(
    doc.querySelectorAll<HTMLElement>(
      pr ? '[data-testid="timeline-item"]' : '[data-testid^="timeline-row-border-"]'
    )
  )
  const isBot = (item: HTMLElement): boolean => {
    const header = item.querySelector('[data-testid="comment-header"]')
    return Array.from(header?.querySelectorAll('span') ?? []).some(
      (span) => span.textContent?.trim() === 'Bot'
    )
  }
  const isEvent = (item: HTMLElement): boolean =>
    !item.querySelector('[data-testid="comment-header"], [data-testid="timeline-commit-group"]')
  // Runs of noise next to each other in the timeline.
  const runs: { items: HTMLElement[]; events: number; bots: number }[] = []
  let run: (typeof runs)[number] | null = null
  items.forEach((item, index) => {
    const bot = isBot(item)
    const noise = !(pr && index === 0) && (bot || isEvent(item))
    if (!noise || item.hasAttribute('data-forca-gh-open')) {
      run = null
      return
    }
    if (!run) {
      run = { items: [], events: 0, bots: 0 }
      runs.push(run)
    }
    run.items.push(item)
    if (bot) {
      run.bots++
    } else {
      run.events++
    }
  })
  const kept = new Set<Element>()
  for (const found of runs) {
    // One short event takes no more room than its line would.
    if (found.bots === 0 && found.events < 2) {
      continue
    }
    const first = found.items[0]
    const say = (count: number, one: string, many: string): string =>
      count === 0 ? '' : count === 1 ? one : many.replace('{{count}}', String(count))
    const text = [
      say(found.events, options.words.ghOneEvent, options.words.ghEvents),
      say(found.bots, options.words.ghOneBot, options.words.ghBots)
    ]
      .filter(Boolean)
      .join(' · ')
    for (const item of found.items) {
      if (!item.hasAttribute('data-forca-gh-noise')) {
        kit.mark(item, 'data-forca-gh-noise')
      }
    }
    const before = first.previousElementSibling
    if (before?.getAttribute('data-forca-s-line') === 'gh-noise') {
      kept.add(before)
      const span = before.querySelector('span')
      if (span && span.textContent !== `▸ ${text} · `) {
        span.textContent = `▸ ${text} · `
      }
      continue
    }
    const el = kit.line('gh-noise')
    const what = doc.createElement('span')
    what.textContent = `▸ ${text} · `
    const open = doc.createElement('button')
    open.type = 'button'
    open.textContent = options.words.open
    open.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      for (const item of found.items) {
        kit.mark(item, 'data-forca-gh-open')
      }
      el.remove()
    })
    el.append(what, open)
    first.before(el)
    kept.add(el)
  }
  // Lines whose run is gone (opened, or GitHub drew the timeline again).
  for (const el of doc.querySelectorAll('[data-forca-s-line="gh-noise"]')) {
    if (!kept.has(el)) {
      el.remove()
    }
  }
}
