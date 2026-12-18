import { createServer, type Server, type ServerResponse } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { makeShapeStub, openPage, setUpShapes, shot } from './reading-shapes-e2e-setup'

// Forca fork only (fleet/plans/wikipedia.md, steps 1 to 5): a wiki article reads with its infobox
// as a card, its contents pinned, footnotes and "citation needed" drawn small, and a peek card for
// article links; the plan adds an AI summary, top questions and a timeline. A local page stands in
// for Wikipedia; its summary API is local too. A fake `claude` gives the plan.

const TITLE = 'Ada Lovelace - Wikipedia'

const para = (n: number, topic: string): string =>
  `<p>${topic} ${n}. This paragraph gives the article real length to scroll through, and it keeps ` +
  `to one calm idea per sentence so a reader can follow it without effort, as part ${n}.</p>`

const many = (count: number, topic: string): string =>
  Array.from({ length: count }, (_, index) => para(index + 1, topic)).join('\n')

const heading = (id: string, text: string): string =>
  `<div class="mw-heading mw-heading2"><h2 id="${id}">${text}</h2><span class="mw-editsection">[<a href="/w/index.php?title=Ada&action=edit">edit</a>]</span></div>`

const PORTRAIT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="280"><rect width="220" height="280" fill="#c9b18f"/><circle cx="110" cy="110" r="60" fill="#8a6f4d"/></svg>'

const ADA = `<!doctype html><html lang="en"><head><title>${TITLE}</title><meta charset="utf-8">
<style>body{font:15px/1.5 sans-serif;margin:0 auto;max-width:960px;padding:24px 24px 1600px}
.infobox{float:right;border:1px solid #aaa;margin-left:16px}.navbox{border:1px solid #aaa;padding:8px}</style></head>
<body><div id="p-lang"><a class="interlanguage-link-target" hreflang="en-simple" lang="en-simple" href="https://simple.wikipedia.org/wiki/Ada_Lovelace">Simple English</a><a class="interlanguage-link-target" hreflang="fr" lang="fr" title="Ada Lovelace – French" href="https://fr.wikipedia.org/wiki/Ada_Lovelace">Français</a><a class="interlanguage-link-target" hreflang="ro" lang="ro" title="Ada Lovelace – Romanian" href="https://ro.wikipedia.org/wiki/Ada_Lovelace">Română</a></div><div id="mw-navigation">Main page · Contents · Current events · Random article NAVTEXT</div>
<h1 id="firstHeading">Ada Lovelace</h1>
<div id="mw-content-text"><div class="mw-parser-output">
<div class="shortdescription nomobile noexcerpt">English mathematician (1815–1852)</div>
<div role="note" class="hatnote">For the programming language, see Ada (programming language).</div>
<table class="infobox vcard"><tbody>
<tr><td colspan="2" class="infobox-image"><img src="/img/ada.svg" alt="Portrait" width="220" height="280"><div class="infobox-caption">Portrait, 1840</div></td></tr>
<tr><th scope="row" class="infobox-label">Born</th><td class="infobox-data">10 December 1815<sup class="reference"><a href="#cite_note-born-1">[1]</a></sup></td></tr>
<tr><th scope="row" class="infobox-label">Died</th><td class="infobox-data">27 November 1852 (aged 36)</td></tr>
<tr><th scope="row" class="infobox-label">Known for</th><td class="infobox-data">Analytical Engine</td></tr>
</tbody></table>
<p>Augusta Ada King was an <a href="/wiki/Mathematician">English mathematician</a> and writer, chiefly known for her work on <a href="/wiki/Charles_Babbage">Charles Babbage</a>'s machine.<sup class="reference"><a href="#cite_note-born-1">[1]</a></sup></p>
<p>She was the first to see that the machine had uses beyond calculation.<sup class="noprint Inline-Template Template-Fact">[<i><a href="/wiki/Wikipedia:Citation_needed">citation needed</a></i>]</sup> <a href="/wiki/File:Ada.jpg">Her portrait</a> hangs in London.</p>
${heading('Early_life', 'Early life')}
${many(8, 'Early life')}
${heading('Work', 'Work')}
${many(8, 'Work')}<p>The notes ran longer than the paper they described.<sup class="reference"><a href="#cite_note-2">[2]</a></sup></p>
${heading('Legacy', 'Legacy')}
${many(6, 'Legacy')}
${heading('References', 'References')}
<div class="reflist"><ol class="references">
<li id="cite_note-born-1"><span class="mw-cite-backlink">^ <a href="#cite_ref-born_1-0">a</a> <a href="#cite_ref-born_1-1">b</a></span> <span class="reference-text">Toole, Betty. Ada, the Enchantress of Numbers. 1998.</span></li>
<li id="cite_note-2"><span class="mw-cite-backlink"><a href="#cite_ref-2">^</a></span> <span class="reference-text"><a class="external text" href="/source/genius">Essinger, James. A Female Genius</a>. 2014.</span></li>
</ol></div>
${heading('External_links', 'External links')}
<ul><li>EXTLINKTEXT official site</li></ul>
<div class="navbox">Computing pioneers NAVBOXTEXT</div>
</div></div><div id="footer">FOOTERTEXT</div></body></html>`

const SUMMARIES: Record<string, object> = {
  Mathematician: {
    type: 'standard',
    title: 'Mathematician',
    description: 'Person with an extensive knowledge of mathematics',
    extract:
      'A mathematician is someone who uses an extensive knowledge of mathematics in their work.'
  },
  Charles_Babbage: {
    type: 'standard',
    title: 'Charles Babbage',
    description: 'English mathematician and engineer (1791–1871)',
    extract:
      'Charles Babbage was an English polymath, considered by some to be the father of the computer.'
  }
}

// Step 4: Wikipedia's search and text API, and the page a footnote cites, served here too.
const WIKI_PORT = 20_000 + Math.floor(Math.random() * 20_000)
test.use({ orcaAppExtraEnv: { FORCA_E2E_WIKI_API: `http://127.0.0.1:${WIKI_PORT}/w/api.php` } })

const ADA_TEXT =
  'Ada Lovelace was the first to see that the machine had uses beyond calculation. She was born in London in 1815.'

const SOURCE_PAGE = `<!doctype html><html><head><title>A Female Genius</title><style>p{color:red}</style></head>
<body><nav>Menu Shop Login</nav><article><p>The notes ran longer than the paper they described, as James Essinger tells it.</p>
<p>They were published in 1843.</p></article></body></html>`

function wikiApi(url: URL, response: ServerResponse, asked: string[]): void {
  response.setHeader('content-type', 'application/json')
  const query = url.searchParams.get('srsearch') ?? ''
  // Read next (step 5): articles like this one, the article itself among them.
  if (query.startsWith('morelike:')) {
    asked.push(`search:${query}`)
    const titles = ['Ada Lovelace', 'Charles Babbage', 'Mathematician', 'Analytical Engine']
    response.end(JSON.stringify({ query: { search: titles.map((title) => ({ title })) } }))
    return
  }
  if (url.searchParams.get('list') === 'search') {
    asked.push(`search:${query}`)
    response.end(JSON.stringify({ query: { search: [{ title: 'Ada Lovelace' }] } }))
    return
  }
  // A link peek's fallback (intro only) for an article with no summary: none here either.
  if (url.searchParams.get('exintro')) {
    response.end(JSON.stringify({ query: { pages: { '-1': { missing: '' } } } }))
    return
  }
  asked.push(`text:${url.searchParams.get('titles')}`)
  response.end(JSON.stringify({ query: { pages: [{ title: 'Ada Lovelace', extract: ADA_TEXT }] } }))
}

function serveWiki(): Promise<{ server: Server; base: string; asked: string[] }> {
  const asked: string[] = []
  const server = createServer((request, response) => {
    const url = request.url ?? '/'
    if (url.startsWith('/w/api.php')) {
      wikiApi(new URL(url, 'http://127.0.0.1'), response, asked)
      return
    }
    if (url === '/source/genius') {
      asked.push('source')
      response.setHeader('content-type', 'text/html; charset=utf-8')
      response.end(SOURCE_PAGE)
      return
    }
    const summary = /^\/api\/rest_v1\/page\/summary\/([^?]+)$/.exec(url)
    if (summary) {
      const title = decodeURIComponent(summary[1])
      asked.push(title)
      const body = SUMMARIES[title]
      response.statusCode = body ? 200 : 404
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify(body ?? { type: 'not_found' }))
      return
    }
    if (url === '/img/ada.svg') {
      response.setHeader('content-type', 'image/svg+xml')
      response.end(PORTRAIT)
      return
    }
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(ADA)
  })
  return new Promise((resolve) => {
    server.listen(WIKI_PORT, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}`, asked })
    })
  })
}

const { wrapperPath, prompts } = makeShapeStub()

test('a wiki article reads with its infobox, footnotes and link peeks', async ({ orcaPage }) => {
  const { server, base, asked } = await serveWiki()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/wiki/Ada_Lovelace`, TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view).toBeVisible()
    // A wiki at once, before any plan.
    await expect(view).toHaveAttribute('data-reading-shape', 'wiki')

    // The title from the page heading, the short description under it, the hatnote, the card.
    await expect(view.locator('h1')).toHaveText('Ada Lovelace')
    await expect(view.locator('[data-reading-wiki-description]')).toHaveText(
      'English mathematician (1815–1852)'
    )
    await expect(view.locator('[data-reading-hatnote]')).toContainText('Ada (programming language)')
    const facts = view.locator('[data-reading-wiki-facts]')
    // The infobox picture leads the cover above the card (reading-wiki-images.spec.ts).
    await expect(view.locator('[data-reading-cover-image="lead"] img')).toBeVisible()
    await expect(facts.locator('[data-reading-wiki-row]')).toHaveCount(3)
    await expect(facts.locator('[data-reading-wiki-row]').first()).toHaveText(
      /Born\s*10 December 1815$/
    )

    // Only the article: no navigation, navbox, reference list, external links or edit links.
    const text = (await view.locator('article').textContent()) ?? ''
    for (const clutter of [
      'NAVTEXT',
      'NAVBOXTEXT',
      'EXTLINKTEXT',
      'FOOTERTEXT',
      'Toole',
      '[edit]'
    ]) {
      expect(text).not.toContain(clutter)
    }
    // The contents stay on screen with the page's own sections, before any plan.
    const outline = view.locator('[data-reading-outline="rail"]')
    await expect(outline).toContainText('Early life')
    await expect(outline).toContainText('Legacy')
    await expect(outline).not.toContainText('References')

    // "citation needed" is a quiet tag; a file link stays a plain link with no peek.
    await expect(view.locator('[data-reading-citation-needed]')).toHaveText('citation needed')
    await expect(view.locator('a', { hasText: 'Her portrait' })).not.toHaveAttribute(
      'data-reading-wiki-link',
      ''
    )
    await shot(orcaPage, 'wiki-view.png')

    // The plan lands: the summary, top questions and a timeline, all marked AI. The reply named
    // another shape; the page stays a wiki.
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'wiki')
    const [prompt = ''] = prompts()
    expect(prompt).toContain('This page is a wiki article')
    await expect(view.locator('[data-reading-summary]')).toContainText('saw what computers')
    const questions = view.locator('[data-reading-question]')
    await expect(questions).toHaveCount(2)
    await expect(questions.first().locator('p')).toBeHidden()
    await questions.first().locator('summary').click()
    await expect(questions.first().locator('p')).toContainText('more than calculate')
    const events = view.locator('[data-reading-event]')
    await expect(events).toHaveCount(2)
    await expect(events.first()).toContainText('1815')
    await shot(orcaPage, 'wiki-plan.png')
    // An event goes to its place in the article: it scrolls into view (the article's end may stop
    // it short of the top).
    await events.nth(1).click()
    await expect
      .poll(() =>
        view.evaluate((root) => {
          const scroller = root.querySelector<HTMLElement>('[data-reading-scroller]')
          const block = Array.from(root.querySelectorAll<HTMLElement>('[data-reading-block]')).find(
            (node) => node.textContent?.startsWith('The notes ran longer')
          )
          if (!scroller || !block || scroller.scrollTop < 200) {
            return false
          }
          const at = block.getBoundingClientRect().top - scroller.getBoundingClientRect().top
          return at >= 0 && at < scroller.clientHeight - 40
        })
      )
      .toBe(true)
    await view.locator('[data-reading-scroller]').evaluate((node) => node.scrollTo(0, 0))

    // "Simpler", only when asked: the section in plain words above its own text, marked AI. The
    // intro has its own button, next to the Simple English article.
    await expect(view.locator('[data-reading-simple-english]')).toHaveAttribute(
      'href',
      'https://simple.wikipedia.org/wiki/Ada_Lovelace'
    )
    const rewrites = (): number => prompts().filter((text) => text.startsWith('Rewrite ')).length
    expect(rewrites()).toBe(0)
    const earlyHeading = view.locator('h2[data-reading-block]', { hasText: 'Early life' })
    const earlyButton = earlyHeading.locator('[data-reading-simpler-button]')
    await earlyHeading.scrollIntoViewIfNeeded()
    await earlyHeading.hover()
    await expect(earlyButton).toBeVisible()
    await earlyButton.click()
    const box = view.locator('[data-reading-simpler]')
    await expect(box).toHaveCount(1)
    await expect(box).toContainText('In simpler words')
    await expect(box.locator('p').first()).toHaveText(
      'In simple words, Early life tells how Ada grew up.'
    )
    // The box sits right under its heading, and the section's own text is still there after it.
    expect(
      await box.evaluate((node) =>
        node.previousElementSibling?.textContent?.startsWith('Early life')
      )
    ).toBe(true)
    await expect(view.getByText('Early life 1. This paragraph')).toBeVisible()
    expect(prompts().find((text) => text.startsWith('Rewrite '))).toContain(
      'the section "Early life"'
    )
    await shot(orcaPage, 'wiki-simpler.png')
    // Hide, then ask again: the kept answer shows with no new model call.
    await box.locator('[data-reading-simpler-close]').click()
    await expect(box).toHaveCount(0)
    await earlyHeading.hover()
    await earlyButton.click()
    await expect(box.locator('p').first()).toContainText('Early life tells how Ada grew up')
    expect(rewrites()).toBe(1)
    await box.locator('[data-reading-simpler-close]').click()
    await view.locator('[data-reading-scroller]').evaluate((node) => node.scrollTo(0, 0))

    // A footnote mark shows its citation.
    const note = view.locator('[data-reading-note] button').first()
    await expect(note).toHaveText('1')
    await note.hover()
    const notePeek = orcaPage.locator('[data-reading-peek="note"]')
    await expect(notePeek).toContainText('Toole, Betty. Ada, the Enchantress of Numbers. 1998.')
    await orcaPage.mouse.move(5, 5)
    await expect(notePeek).toHaveCount(0)

    // An article link shows the linked article's first lines, asked once from the page's own site.
    const link = view.locator('[data-reading-wiki-link]', { hasText: 'Charles Babbage' })
    await link.hover()
    const peek = orcaPage.locator('[data-reading-peek="article"]')
    await expect(peek).toContainText('father of the computer')
    await expect(peek).toContainText('English mathematician and engineer')
    await shot(orcaPage, 'wiki-peek.png')
    await orcaPage.mouse.move(5, 5)
    await expect(peek).toHaveCount(0)
    await link.hover()
    await expect(peek).toContainText('father of the computer')
    expect(asked.filter((title) => title === 'Charles_Babbage')).toHaveLength(1)

    // Clicking the peek opens that article in the tab.
    await peek.locator('[data-reading-peek-open]').click()
    await expect
      .poll(() =>
        orcaPage.evaluate(() =>
          Object.values(window.__store!.getState().browserPagesByWorkspace)
            .flat()
            .some((page) => page.url.endsWith('/wiki/Charles_Babbage'))
        )
      )
      .toBe(true)
  } finally {
    server.close()
  }
})

test('claims are checked on Wikipedia and against a footnote source; ✦ Ask links sections', async ({
  orcaPage
}) => {
  const { server, base, asked } = await serveWiki()
  const view = orcaPage.locator('[data-reading-view]')
  const checks = (): string[] => prompts().filter((prompt) => prompt.startsWith('Check one claim'))
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/wiki/Ada_Lovelace`, TITLE)
    await orcaPage.locator('[data-reading-button]:visible').click()
    await expect(view).toHaveAttribute('data-reading-shape', 'wiki')

    // Select a sentence: a chip offers the check; the card shows the verdict, quote and source.
    // The view may still redraw the paragraph just after it opens, which drops a selection made
    // by script; select again until the chip shows.
    const chip = orcaPage.locator('[data-reading-claim-chip]')
    await expect(async () => {
      await view.locator('p', { hasText: 'She was the first to see' }).evaluate((paragraph) => {
        const sentence = 'She was the first to see that the machine had uses beyond calculation.'
        const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT)
        let text = walker.nextNode()
        while (text && !text.textContent?.includes(sentence)) {
          text = walker.nextNode()
        }
        if (!text?.textContent) {
          throw new Error('no text')
        }
        const at = text.textContent.indexOf(sentence)
        const range = document.createRange()
        range.setStart(text, at)
        range.setEnd(text, at + sentence.length)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      })
      await expect(chip).toHaveText('Check on Wikipedia', { timeout: 2000 })
    }).toPass({ timeout: 15_000 })
    await chip.click()
    const card = orcaPage.locator('[data-reading-claim]')
    await expect(card).toHaveAttribute('data-reading-claim', 'done', { timeout: 15_000 })
    await expect(card.locator('[data-reading-claim-text]')).toHaveText(
      'She was the first to see that the machine had uses beyond calculation.'
    )
    await expect(card.locator('[data-reading-claim-verdict="supported"]')).toHaveText(
      'Wikipedia supports this'
    )
    await expect(card.locator('[data-reading-claim-quote] blockquote')).toHaveText(
      'Ada Lovelace was the first to see that the machine had uses beyond calculation.'
    )
    await expect(card.locator('[data-reading-claim-quote] button')).toHaveText(
      'From Ada Lovelace ↗'
    )
    // The bar stays away while the card is open, though the text is still selected.
    await expect(chip).toHaveCount(0)
    await shot(orcaPage, 'wiki-claim.png')
    expect(
      asked.some((entry) => entry.startsWith('search:') && entry.includes('calculation'))
    ).toBe(true)
    expect(asked).toContain('text:Ada Lovelace')
    expect(checks()).toHaveLength(1)
    expect(checks()[0]).toContain('Source 1: Ada Lovelace')

    // Escape closes the card, not the reading view.
    await orcaPage.keyboard.press('Escape')
    await expect(card).toHaveCount(0)
    await expect(view).toBeVisible()

    // A footnote whose citation links its source: "Does the source say this?" reads that page.
    await orcaPage.evaluate(() => window.getSelection()?.removeAllRanges())
    const note = view.locator('[data-reading-note] button', { hasText: /^2$/ })
    await note.scrollIntoViewIfNeeded()
    await note.hover()
    const notePeek = orcaPage.locator('[data-reading-peek="note"]')
    await expect(notePeek).toContainText('Essinger, James. A Female Genius. 2014.')
    await notePeek.locator('[data-reading-peek-check]').click()
    await expect(card).toHaveAttribute('data-reading-claim', 'done', { timeout: 15_000 })
    await expect(card.locator('[data-reading-claim-text]')).toHaveText(
      'The notes ran longer than the paper they described.'
    )
    await expect(card.locator('[data-reading-claim-verdict="supported"]')).toHaveText(
      'The source supports this'
    )
    await expect(card.locator('[data-reading-claim-quote] blockquote')).toHaveText(
      'The notes ran longer than the paper they described, as James Essinger tells it.'
    )
    await expect(card.locator('[data-reading-claim-quote] button')).toHaveText('From 127.0.0.1 ↗')
    await shot(orcaPage, 'wiki-claim-source.png')
    expect(asked).toContain('source')
    expect(checks()).toHaveLength(2)
    // Only the page's visible text reaches the model: no menu, no styles.
    expect(checks()[1]).not.toContain('Menu Shop Login')
    expect(checks()[1]).not.toContain('color:red')
    await card.locator('[data-reading-claim-head] button').click()
    await expect(card).toHaveCount(0)

    // ✦ Ask: the answer's section mark is a link that scrolls the view to that section.
    const scroller = view.locator('[data-reading-scroller]')
    await scroller.evaluate((node) => node.scrollTo(0, 0))
    await orcaPage.locator('[data-tab-chat-button]:visible').first().click()
    const input = orcaPage.locator('[data-tab-chat-input]')
    await input.fill('Where is her legacy?')
    await input.press('Enter')
    const answer = orcaPage.locator('[data-tab-chat-turn="assistant"]')
    const sectionLink = answer.locator('a', { hasText: '§ Legacy' })
    await expect(sectionLink).toBeVisible({ timeout: 15_000 })
    await sectionLink.click()
    const legacy = view.locator('h2', { hasText: 'Legacy' })
    await expect(legacy).toBeInViewport()
    await expect.poll(() => scroller.evaluate((node) => node.scrollTop)).toBeGreaterThan(200)
    await shot(orcaPage, 'wiki-ask-section.png')
  } finally {
    server.close()
  }
})

test('Test me asks a few questions at the end; an answer says why and leads back to its section', async ({
  orcaPage
}) => {
  const { server, base } = await serveWiki()
  const view = orcaPage.locator('[data-reading-view]')
  const quizzes = (): string[] =>
    prompts().filter((prompt) => prompt.includes('multiple-choice questions'))
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/wiki/Ada_Lovelace`, TITLE)
    await orcaPage.locator('[data-reading-button]:visible').click()
    await expect(view).toHaveAttribute('data-reading-shape', 'wiki')

    // A quiet card at the end; nothing is asked until the reader clicks "Test me".
    const quiz = view.locator('[data-reading-quiz]')
    await expect(quiz).toHaveAttribute('data-reading-quiz', 'idle')
    expect(quizzes()).toHaveLength(0)
    await quiz.scrollIntoViewIfNeeded()
    await quiz.locator('[data-reading-quiz-ask]').click()
    await expect(quiz).toHaveAttribute('data-reading-quiz', 'ready', { timeout: 15_000 })
    expect(quizzes()).toHaveLength(1)
    expect(quizzes()[0]).toContain('] Legacy\n')
    const questions = quiz.locator('[data-reading-quiz-question]')
    await expect(questions).toHaveCount(2)

    // A wrong answer is marked, the right one shown, with why and a way back to its section.
    const first = questions.nth(0)
    await expect(first.locator('[data-reading-quiz-q]')).toHaveText(
      'What did Ada see in the machine?'
    )
    await first.locator('[data-reading-quiz-option]', { hasText: 'Only faster sums' }).click()
    await expect(first.locator('[data-mark="wrong"]')).toContainText('Only faster sums')
    await expect(first.locator('[data-mark="right"]')).toContainText('Uses beyond calculation')
    await expect(first.locator('[data-reading-quiz-result="wrong"]')).toContainText(
      'she saw uses beyond calculation'
    )
    await expect(first.locator('[data-reading-quiz-option]').first()).toBeDisabled()
    await shot(orcaPage, 'wiki-quiz.png')
    await first.locator('[data-reading-quiz-reread]').click()
    await expect(view.locator('h2', { hasText: 'Legacy' })).toBeInViewport()

    // The right answer to the other; then the score, and new questions on a click.
    const second = questions.nth(1)
    await second.scrollIntoViewIfNeeded()
    await second.locator('[data-reading-quiz-option]', { hasText: 'Charles Babbage' }).click()
    await expect(second.locator('[data-reading-quiz-result="right"]')).toBeVisible()
    await expect(second.locator('[data-reading-quiz-reread]')).toHaveText(
      /Read the introduction again/
    )
    await expect(quiz.locator('[data-reading-quiz-score]')).toContainText('1 of 2 right')
    await quiz.locator('[data-reading-quiz-score] [data-reading-quiz-ask]').click()
    await expect(quiz.locator('[data-answered]')).toHaveCount(0, { timeout: 15_000 })
    await expect(questions).toHaveCount(2)
    expect(quizzes()).toHaveLength(2)
    await quiz.locator('[data-reading-quiz-close]').click()
    await expect(quiz).toHaveAttribute('data-reading-quiz', 'idle')
  } finally {
    server.close()
  }
})

test('other languages, Read next and their switches in Settings', async ({ orcaPage }) => {
  const { server, base, asked } = await serveWiki()
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/wiki/Ada_Lovelace`, TITLE)
    await orcaPage.locator('[data-reading-button]:visible').click()
    await expect(view).toHaveAttribute('data-reading-shape', 'wiki')

    // Other languages: the page's own links, Simple English left out (it has its own link).
    const langs = view.locator('[data-reading-wiki-langs-button]')
    await expect(langs).toHaveText('Other languages (2)')
    await langs.click()
    const list = view.locator('[data-reading-wiki-langs-list] a')
    // The reader's own languages come first, so the order depends on this computer's languages.
    await expect(list).toHaveCount(2)
    await expect(list.filter({ hasText: 'Română' })).toHaveCount(1)
    await expect(list.filter({ hasText: 'Français' })).toHaveAttribute(
      'href',
      'https://fr.wikipedia.org/wiki/Ada_Lovelace'
    )
    await shot(orcaPage, 'wiki-languages.png')
    await orcaPage.keyboard.press('Escape')
    await expect(list).toHaveCount(0)
    await expect(view).toBeVisible()

    // Read next: asked when the end comes near; three other articles with their summaries.
    expect(asked.some((entry) => entry.startsWith('search:morelike:'))).toBe(false)
    const scroller = view.locator('[data-reading-scroller]')
    await scroller.evaluate((node) => node.scrollTo(0, node.scrollHeight))
    const next = view.locator('[data-reading-wiki-next] li')
    await expect(next).toHaveCount(3)
    await expect(next.locator('[data-reading-wiki-next-title]')).toHaveText([
      'Charles Babbage',
      'Mathematician',
      'Analytical Engine'
    ])
    await expect(next.first()).toContainText('English mathematician and engineer')
    expect(asked).toContain('search:morelike:Ada Lovelace')
    await shot(orcaPage, 'wiki-read-next.png')

    // Settings › Reading view: Read next off takes it away; previews off still lets a click show
    // a footnote.
    await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      state.openSettingsTarget({ pane: 'browser', repoId: null })
      state.openSettingsPage()
    })
    await orcaPage.locator('#reading-read-next').scrollIntoViewIfNeeded()
    await orcaPage.locator('#reading-read-next').getByRole('switch').click()
    await orcaPage.locator('#reading-wiki-peeks').getByRole('switch').click()
    await expect(orcaPage.locator('#reading-wiki-peeks').getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false'
    )
    await orcaPage.evaluate(() => window.__store!.getState().closeSettingsPage())
    await expect(view).toBeVisible()
    await expect(view.locator('[data-reading-wiki-next]')).toHaveCount(0)
    await scroller.evaluate((node) => node.scrollTo(0, 0))
    const note = view.locator('[data-reading-note] button').first()
    await note.click()
    await expect(orcaPage.locator('[data-reading-peek="note"]')).toContainText('Toole, Betty')

    // Clicking a Read next card opens that article in the tab (switch back on first).
    await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      state.openSettingsTarget({ pane: 'browser', repoId: null })
      state.openSettingsPage()
    })
    await orcaPage.locator('#reading-read-next').scrollIntoViewIfNeeded()
    await orcaPage.locator('#reading-read-next').getByRole('switch').click()
    await orcaPage.locator('#reading-wiki-peeks').getByRole('switch').click()
    await orcaPage.evaluate(() => window.__store!.getState().closeSettingsPage())
    await scroller.evaluate((node) => node.scrollTo(0, node.scrollHeight))
    await next.first().locator('button').click()
    await expect
      .poll(() =>
        orcaPage.evaluate(() =>
          Object.values(window.__store!.getState().browserPagesByWorkspace)
            .flat()
            .some((page) => page.url.endsWith('/wiki/Charles_Babbage'))
        )
      )
      .toBe(true)
  } finally {
    server.close()
  }
})
