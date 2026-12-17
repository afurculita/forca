import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  blockId,
  idOffset,
  makeShapeStub,
  openPage,
  pickInMenu,
  screenOffset,
  scrollPageTo,
  setUpShapes,
  shot,
  shotsLightDark,
  toTop
} from './reading-shapes-e2e-setup'
import { NEWS_TITLE, PAPER_TITLE, serveShapePages } from './reading-shapes-pages'

// Forca fork only (fleet/plans/reading-mode.md, step 3): a paper reads with its abstract, key
// result, figures and an AI glossary; a news story with AI key facts, a timeline and pull quotes.
// A fake `claude` answers each page by its title.

const { wrapperPath, prompts } = makeShapeStub()

test('a paper shows its abstract, key result, figures and glossary', async ({ orcaPage }) => {
  const { server, base } = await serveShapePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/paper`, PAPER_TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await shot(orcaPage, 'paper-site.png')
    expect(await scrollPageTo(orcaPage, '/paper', 'R12.')).toBeGreaterThan(500)
    await button.click()
    await expect(view).toBeVisible()
    const before = await screenOffset(view, 'R12.')
    expect(before).toBeGreaterThanOrEqual(0)
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'paper')
    expect(Math.abs((await screenOffset(view, 'R12.')) - before)).toBeLessThanOrEqual(2)

    // The abstract in its box, once; the key result shown again and still in the text.
    const abstract = view.locator('[data-reading-abstract]')
    await expect(abstract).toContainText('Long-form reading on screens')
    await expect(abstract.locator('h2')).toHaveCount(0)
    await expect(
      view.locator('[data-reading-block]', { hasText: 'Long-form reading' })
    ).toHaveCount(1)
    const key = view.locator('[data-reading-key-result]')
    await expect(key).toContainText('finished 31% more pages')
    await expect(key.locator('[data-reading-block]')).toHaveCount(0)
    await toTop(view)
    await key.locator('[data-reading-in-context]').click()
    await expect
      .poll(() => screenOffset(view, 'Readers in the calm'), { timeout: 5000 })
      .toBeLessThan(60)

    // Figures: a strip whose captions go to each figure, which stays in place in the text, and
    // whose pictures open the full-screen viewer there.
    const tiles = view.locator('[data-reading-figure-tile]')
    await expect(tiles).toHaveCount(3)
    await expect(tiles.nth(2)).toContainText('Figure 3: Self-reported fatigue')
    const third = (await tiles.nth(2).getAttribute('data-reading-figure-tile')) ?? ''
    await toTop(view)
    await tiles.nth(2).locator('[data-reading-figure-caption]').click()
    await expect.poll(() => idOffset(view, third), { timeout: 5000 }).toBeLessThan(60)
    await toTop(view)
    await tiles.nth(1).locator('[data-reading-figure-view]').click()
    const viewer = orcaPage.locator('[data-reading-lightbox]')
    await expect(viewer.locator('[data-reading-lightbox-count]')).toHaveText('2 of 3')
    await expect(viewer.locator('[data-reading-lightbox-caption]')).toContainText('Figure 2')
    await orcaPage.keyboard.press('Escape')
    await expect(viewer).toHaveCount(0)
    await expect(view).toBeVisible()
    await expect(view.locator('figure[data-reading-block] img')).toHaveCount(3)

    // The glossary has a plain label (no AI mark); each term goes to where it is first used.
    await toTop(view)
    const glossary = view.locator('[data-reading-glossary]')
    await expect(glossary.locator('[data-reading-ai]')).toContainText('Glossary')
    await expect(glossary.locator('[data-reading-ai]')).not.toContainText('AI')
    await glossary.locator('summary').click()
    const terms = glossary.locator('[data-reading-term]')
    await expect(terms).toHaveCount(2)
    await expect(terms.nth(1)).toContainText('Reading speed')
    await shotsLightDark(orcaPage, view, 'paper-top')
    const speed = await blockId(view, 'We measure reading speed')
    await expect(terms.nth(1).locator('[data-reading-from]')).toHaveAttribute(
      'data-reading-from',
      speed
    )
    await terms.nth(1).locator('button').click()
    await expect.poll(() => idOffset(view, speed), { timeout: 5000 }).toBeLessThan(60)

    // References (the plan) and the appendix (the page's own heading) fold; the outline is pinned.
    await expect(view.locator('[data-reading-fold]', { hasText: 'References' })).toHaveCount(1)
    await expect(
      view.locator('[data-reading-fold]', { hasText: 'Appendix A: Materials' })
    ).toHaveCount(1)
    await expect(view.locator('[data-reading-fold] ol')).toBeHidden()
    await expect(view.locator('[data-reading-pinned]:visible')).toHaveCount(1)

    // Show as news: no plan parts for news, the local layout only.
    await pickInMenu(orcaPage, view, 'shape-news')
    await expect(view).toHaveAttribute('data-reading-shape', 'news')
    await expect(view.locator('[data-reading-abstract]')).toHaveCount(0)
    await pickInMenu(orcaPage, view, 'shape-paper')
    await expect(view.locator('[data-reading-abstract]')).toHaveCount(1)
    expect(prompts().filter((text) => text.includes(PAPER_TITLE))).toHaveLength(1)
  } finally {
    server.close()
  }
})

test('a news story shows key facts, a timeline and pull quotes', async ({ orcaPage }) => {
  const { server, base } = await serveShapePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/news`, NEWS_TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await shot(orcaPage, 'news-site.png')
    expect(await scrollPageTo(orcaPage, '/news', 'N2.')).toBeGreaterThan(200)
    await button.click()
    await expect(view).toBeVisible()
    // Before the plan the view is plain: no pull quotes yet.
    await expect(view.locator('[data-reading-pull]')).toHaveCount(0)
    const before = await screenOffset(view, 'N2.')
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'news')
    expect(Math.abs((await screenOffset(view, 'N2.')) - before)).toBeLessThanOrEqual(2)

    // Key facts: model text, marked AI, each going to its block.
    const facts = view.locator('[data-reading-facts]')
    await expect(facts.locator('[data-reading-ai]')).toContainText('Key facts')
    await expect(facts.locator('[data-reading-fact]')).toHaveCount(4)
    const closing = await blockId(view, 'The bridge will stay closed')
    await expect(facts.locator('[data-reading-fact]').nth(3)).toHaveAttribute(
      'data-reading-from',
      closing
    )
    await expect(view.locator('[data-reading-summary]')).toHaveCount(0)

    // The timeline, in time order; a click goes to where the event is told.
    const events = view.locator('[data-reading-event]')
    await expect(view.locator('[data-reading-timeline] [data-reading-ai]')).toContainText(
      'Timeline'
    )
    await expect(events.locator('[data-reading-event-date]')).toHaveText([
      'Sat, Mar 1',
      'Sun, Mar 2',
      'Mon, Mar 3, 6 a.m.',
      'Apr 15'
    ])
    // A date with no words shows the start of its block.
    await expect(events.nth(3).locator('[data-reading-event-text]')).toContainText(
      'The bridge will stay'
    )
    await shotsLightDark(orcaPage, view, 'news-top')
    const police = (await events.nth(2).getAttribute('data-reading-event')) ?? ''
    await events.nth(2).click()
    await expect.poll(() => idOffset(view, police), { timeout: 5000 }).toBeLessThan(60)

    // The mayor's words as a pull quote where they are; chrome and ads hidden.
    const pull = view.locator('[data-reading-pull]')
    await expect(pull).toHaveCount(1)
    await expect(pull).toContainText('We will not take any risks')
    await pull.scrollIntoViewIfNeeded()
    await shot(orcaPage, 'news-pull-quote.png')
    for (const clutter of [
      'Share this story',
      'LIVE: Follow',
      'Related: Five',
      'Read more:',
      'Advertisement'
    ]) {
      await expect(view).not.toContainText(clutter)
    }

    // Show as article: the facts and timeline go; the page's text stays.
    await pickInMenu(orcaPage, view, 'shape-article')
    await expect(view.locator('[data-reading-top]')).toHaveCount(0)
    await expect(view).toContainText('We will not take any risks')
    await pickInMenu(orcaPage, view, 'shape-news')
    await expect(view.locator('[data-reading-timeline]')).toHaveCount(1)
  } finally {
    server.close()
  }
})
