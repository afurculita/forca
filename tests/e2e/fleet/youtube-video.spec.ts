import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { FIXTURE_LINES, youtubeFixture } from './youtube-pages'

// Forca fork only (fleet/plans/youtube.md, steps 1 to 3, with ✦ Ask on a video): the video panel on a page that copies
// YouTube's watch page, with a fake `claude` for the summary. No model and no YouTube are used.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-video-summary-'))
const stubLog = path.join(stubRoot, 'claude-video.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'video-summary-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

function prompts(): string[] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { prompt: string }).prompt)
}

/** Prompts for summaries only ("Find a moment" asks too). */
function summaryPrompts(): string[] {
  return prompts().filter((prompt) => prompt.startsWith('You summarize'))
}

const VIDEOS: Record<string, { title: string; captions: boolean }> = {
  fixture0001: { title: 'Neural Networks Fixture', captions: true },
  nocaption01: { title: 'Silent Fixture', captions: false },
  broken00001: { title: 'Broken Fixture', captions: true }
}

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const id = new URL(request.url ?? '/', 'http://x').searchParams.get('v') ?? ''
    const video = VIDEOS[id]
    response.setHeader('content-type', 'text/html')
    response.end(video ? youtubeFixture({ id, ...video }) : '<!doctype html><title>Plain</title>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

async function openPage(orca: Page, url: string, title: string): Promise<void> {
  await orca.evaluate((target) => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId ?? '', target, {
      browserRuntimeEnvironmentId: null
    })
  }, url)
  await expect
    .poll(
      () =>
        orca.evaluate(
          (wanted) =>
            Object.values(window.__store!.getState().browserPagesByWorkspace)
              .flat()
              .some((candidate) => candidate.title.startsWith(wanted) && !candidate.loading),
          title
        ),
      { timeout: 20_000, message: `${title} did not load` }
    )
    .toBe(true)
}

/** Runs `script` in the page whose address holds `part`. */
function inPage(orca: Page, part: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ part: wanted, script: code }): Promise<unknown> => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().includes(wanted)
          } catch {
            return false
          }
        }
      )
      if (!webview) {
        throw new Error(`no page at ${wanted}`)
      }
      return webview.executeJavaScript(code, true)
    },
    { part, script }
  )
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

// No sponsor lookups leave the machine here; youtube-watch.spec.ts covers them.
test.use({ launchEnv: { FORCA_SPONSORBLOCK_URL: 'http://127.0.0.1:9' } })

test('the video panel reads the video, follows it, and summarizes it', async ({ orcaPage }) => {
  const { server, base } = await servePages()
  const videoButton = orcaPage.locator('[data-video-button]:visible')
  const panel = orcaPage.locator('[data-video-panel]:visible')
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      for (const key of ['forca.video.summaries', 'forca.video.notes', 'forca.video.labelVideos']) {
        window.localStorage.removeItem(key)
      }
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)

    await openPage(orcaPage, `${base}/watch?v=fixture0001`, 'Neural Networks Fixture')
    // ▶︎ takes the book's place on a video page. Privacy: nothing goes to the model yet.
    await expect(videoButton).toHaveCount(1, { timeout: 10_000 })
    await expect(orcaPage.locator('[data-reading-button]:visible')).toHaveCount(0)
    expect(prompts()).toHaveLength(0)
    // On the first videos the button says what it is; no model call for that.
    await expect(orcaPage.locator('[data-video-button-words]:visible')).toHaveText('Summary')

    await videoButton.click()
    await expect(panel).toBeVisible()
    await expect(panel).toContainText('Neural Networks Fixture')
    // By default the tools cover YouTube's own suggestions column, so the video keeps its size:
    // the panel sits on the right part of the page, inside it.
    await expect(panel).toHaveAttribute('data-video-place', 'youtube')
    const pageBox = await orcaPage.locator('webview:visible').first().boundingBox()
    const panelBox = await panel.boundingBox()
    expect(panelBox && pageBox && panelBox.x).toBeGreaterThan(
      (pageBox?.x ?? 0) + (pageBox?.width ?? 0) / 2
    )
    expect(panelBox && panelBox.x + panelBox.width).toBeLessThanOrEqual(
      (pageBox?.x ?? 0) + (pageBox?.width ?? 0) + 1
    )
    // The words on the URL-field button are gone while the panel is open.
    await expect(orcaPage.locator('[data-video-button-words]')).toHaveCount(0)
    // Chapters show at once from the page, the summary is on its way.
    await expect(panel.locator('[data-video-chapter]')).toHaveCount(3)
    await expect(panel.locator('[data-video-summary-wait]')).toBeVisible()
    await shot(orcaPage, 'video-summary-wait.png')

    // The summary lands: honest title, short text, key points in range only.
    await expect(panel.locator('[data-video-summary]')).toBeVisible({ timeout: 30_000 })
    await expect(panel.locator('[data-video-honest-title]')).toContainText('HONEST')
    await expect(panel).toContainText('SHORTTEXT')
    await expect(panel.locator('[data-video-point]')).toHaveCount(2)
    expect(summaryPrompts()).toHaveLength(1)
    const [prompt = ''] = summaryPrompts()
    // The summary is written in the app's language (English in tests).
    expect(prompt).toContain('- Write in English, even when the video is in another language.')
    expect(prompt).toContain('[0:04] This is a 3, sloppily written at a low resolution.')
    expect(prompt).toContain('0:00 The puzzle')
    // YouTube's own transcript panel was opened off screen and closed again.
    expect(await inPage(orcaPage, 'fixture0001', 'window.__forcaPanelLeft')).toBeLessThan(-1000)
    expect(
      await inPage(
        orcaPage,
        'fixture0001',
        `document.getElementById('transcript-panel').getAttribute('visibility')`
      )
    ).toBe('ENGAGEMENT_PANEL_VISIBILITY_HIDDEN')
    await shot(orcaPage, 'video-summary.png')

    // A key point's time jumps the video; the chapter playing is marked.
    await panel.locator('[data-video-point] [data-video-time]').nth(1).click()
    expect(await inPage(orcaPage, 'fixture0001', 'window.__forcaSeeks')).toEqual([141])
    await expect(panel.locator('[data-video-chapter][data-now]')).toHaveText(/Weights and biases/)
    // A click on the words of an outline row jumps there too.
    await panel
      .locator('[data-video-point]')
      .nth(1)
      .getByText(/Weights pick/)
      .click()
    expect(await inPage(orcaPage, 'fixture0001', 'window.__forcaSeeks')).toEqual([141, 141])
    await panel.locator('[data-video-detail="detailed"]').click()
    await expect(panel.locator('[data-video-section]')).toHaveCount(2)

    // Transcript: read as paragraphs under the chapters (one sentence per fixture line), the
    // sentence being said is marked, clicking a sentence jumps there.
    await panel.locator('[data-video-tab="transcript"]').click()
    await expect(panel.locator('[data-video-sentence]')).toHaveCount(FIXTURE_LINES.length)
    await expect(panel.locator('h3')).toHaveText(['The puzzle', 'Layers', 'Weights and biases'])
    await expect(panel.locator('[data-video-sentence][data-now]')).toContainText('weighted sum')
    await panel.locator('[data-video-search]').fill('weights')
    await expect(panel.locator('[data-video-hits]')).toHaveText('1 of 1')
    await panel.locator('[data-video-search]').fill('neuron')
    await expect(panel.locator('[data-video-hits]')).toHaveText('1 of 4')
    await expect(panel.locator('mark')).toHaveCount(4)
    await shot(orcaPage, 'video-transcript.png')

    // Find a moment: no word matches a question, so the ✦ button offers to ask the model.
    await panel.locator('[data-video-search]').fill('where is the bias explained')
    await expect(panel.locator('[data-video-hits]')).toHaveCount(0)
    await panel.locator('[data-video-find-moment]').click()
    await expect(panel.locator('[data-video-moments="asking"]')).toBeVisible()
    await expect(panel.locator('[data-video-moments="done"]')).toBeVisible({ timeout: 20_000 })
    await expect(panel.locator('[data-video-moments-answer]')).toContainText('ANSWER')
    await expect(panel.locator('[data-video-moment]')).toHaveText([
      /2:41.*bias itself/,
      /2:20.*weighted sum/
    ])
    await expect(panel.locator('mark')).toHaveCount(0)
    const asked = prompts().filter((prompt) => prompt.startsWith('You find the moments'))
    expect(asked).toHaveLength(1)
    expect(asked[0]).toContain('Question: where is the bias explained')
    expect(asked[0]).toContain('[2:41] A bias says how high the sum must be before it lights up.')
    await shot(orcaPage, 'video-moments.png')
    await panel.locator('[data-video-moment]').first().click()
    await expect(panel.locator('[data-video-sentence="10"][data-now]')).toHaveCount(1)
    // ⌘Enter asks too; a question the video does not cover says so.
    await panel.locator('[data-video-search]').fill('nothing about cooking')
    await panel.locator('[data-video-search]').press('ControlOrMeta+Enter')
    await expect(panel.locator('[data-video-moments-none]')).toBeVisible({ timeout: 20_000 })
    await panel.locator('[data-video-search]').fill('')
    await expect(panel.locator('[data-video-moments]')).toHaveCount(0)
    await panel.locator('[data-video-sentence="5"]').click()
    await expect(panel.locator('[data-video-sentence="5"][data-now]')).toHaveCount(1)

    // Key points are marked in the text and on the map beside it; a chip narrows to them.
    await expect(panel.locator('[data-video-paragraph]').first()).toBeVisible()
    await expect(panel.locator('[data-video-key]')).toHaveCount(2)
    await expect(panel.locator('[data-video-key]').first()).toContainText('Each neuron holds')
    await expect(panel.locator('[data-video-map-mark="key"]')).toHaveCount(2)
    await panel.locator('[data-video-filter="key"]').click()
    await expect(panel.locator('[data-video-marked="key"]')).toHaveText([
      /1:18.*POINT Each neuron/,
      /2:20.*POINT Weights/
    ])
    await panel.locator('[data-video-filter="all"]').click()
    await expect(panel.locator('[data-video-marked]')).toHaveCount(0)
    await shot(orcaPage, 'video-article.png')

    // Follow: the sentence being said, big, like song lyrics.
    await panel.locator('[data-video-follow-toggle]').click()
    await expect(panel.locator('[data-video-follow] [data-now]')).toContainText('Each neuron holds')
    await shot(orcaPage, 'video-follow.png')
    await panel.locator('[data-video-follow-toggle]').click()
    await expect(panel.locator('[data-video-follow]')).toHaveCount(0)

    // Notes: taken at the moment the video is at, kept per video.
    await panel.locator('[data-video-tab="notes"]').click()
    await panel.locator('[data-video-note-input]').fill('Ten output neurons')
    await panel.locator('[data-video-note-input]').press('Enter')
    await expect(panel.locator('[data-video-note]')).toHaveCount(1)
    await expect(panel.locator('[data-video-note] [data-video-time]')).toHaveText('1:18')
    await expect(panel.locator('[data-video-tab="notes"]')).toHaveText(/^Notes\s*1$/)
    await shot(orcaPage, 'video-notes.png')

    // Select words in the transcript: save them as a note at their moment, or ask about them.
    const selectSentence = async (index: number): Promise<void> => {
      await panel.locator(`[data-video-sentence="${index}"]`).evaluate((node) => {
        const range = document.createRange()
        range.selectNodeContents(node)
        window.getSelection()?.removeAllRanges()
        window.getSelection()?.addRange(range)
        node.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
      })
    }
    await panel.locator('[data-video-tab="transcript"]').click()
    await selectSentence(6)
    await orcaPage.locator('[data-video-selection-bar] [data-video-quote-note]').click()
    await expect(orcaPage.locator('[data-video-selection-done="saved"]')).toBeVisible()
    await expect(panel.locator('[data-video-tab="notes"]')).toHaveText(/^Notes\s*2$/)
    await expect(panel.locator('[data-video-noted]')).toHaveCount(2)
    await expect(panel.locator('[data-video-map-mark="note"]')).toHaveCount(2)
    await panel.locator('[data-video-filter="notes"]').click()
    await expect(panel.locator('[data-video-marked="note"]')).toHaveText([
      /1:18.*Ten output neurons/,
      /1:35.*“The last layer has ten neurons, one for each digit\.”/
    ])
    await panel.locator('[data-video-filter="all"]').click()
    await selectSentence(6)
    await orcaPage.locator('[data-video-selection-bar] [data-video-quote-ask]').click()
    const quoteChat = orcaPage.locator('[data-tab-chat-window="page"]')
    await expect(quoteChat.locator('[data-tab-chat-input]')).toHaveValue(
      'About “The last layer has ten neurons, one for each digit.” (1:35): '
    )
    await quoteChat.locator('[data-tab-chat-input]').press('Escape')
    await expect(quoteChat).toHaveCount(0)

    // Edit a note: click its words, change them, Enter saves (and goes to the video's file).
    await panel.locator('[data-video-tab="notes"]').click()
    await panel.locator('[data-video-note-text]').first().click()
    await panel.locator('[data-video-note-edit]').fill('Ten output neurons, one per digit')
    await panel.locator('[data-video-note-edit]').press('Enter')
    await expect(panel.locator('[data-video-note-text]').first()).toHaveText(
      'Ten output neurons, one per digit'
    )
    // N anywhere in the panel starts a note.
    await panel.locator('[data-video-tab="summary"]').click()
    await panel.locator('[data-video-tab="summary"]').press('n')
    await expect(panel.locator('[data-video-note-input]')).toBeFocused()

    // ✦ Ask about this video: the chat gets the transcript with times, and its [m:ss] jump.
    await panel.locator('[data-video-ask]').click()
    const chat = orcaPage.locator('[data-tab-chat-window="page"]')
    await expect(chat).toBeVisible()
    await expect(chat.locator('[data-tab-chat-chip="on"]').first()).toContainText(
      '▶︎ Fixture Channel · transcript · at 1:18',
      { timeout: 15_000 }
    )
    await chat.locator('[data-tab-chat-input]').fill('Where is the bias explained?')
    await chat.locator('[data-tab-chat-input]').press('Enter')
    const answer = chat.locator('[data-tab-chat-turn="assistant"]')
    await expect(answer).toContainText('ASKED', { timeout: 20_000 })
    const asks = prompts().filter((prompt) => prompt.startsWith('You answer questions inside'))
    expect(asks).toHaveLength(1)
    expect(asks[0]).toContain('[2:41] A bias says how high the sum must be before it lights up.')
    expect(asks[0]).toContain('Playing at: 1:18')
    expect(asks[0]).toContain('0:00 The puzzle')
    const timeLink = answer.locator('a[href*="forca-video-t=161"]')
    await expect(timeLink).toHaveText('2:41')
    await shot(orcaPage, 'video-ask.png')
    await timeLink.click()
    await expect.poll(() => inPage(orcaPage, 'fixture0001', 'window.__forcaSeeks.at(-1)')).toBe(161)
    await chat.locator('[data-tab-chat-input]').press('Escape')
    await expect(chat).toHaveCount(0)

    // Close and open again: the kept summary shows at once, with no new model call.
    await videoButton.click()
    await expect(panel).toHaveCount(0)
    await expect(orcaPage.locator('[data-video-button-words]:visible')).toHaveText('Summary ready')
    await videoButton.click()
    await panel.locator('[data-video-tab="summary"]').click()
    await expect(panel.locator('[data-video-summary]')).toBeVisible()
    await expect(panel.locator('[data-video-summary-wait]')).toHaveCount(0)
    // ast-grep-ignore: test-no-real-time-wait -- proves no new model call starts; there is no event to wait on
    await orcaPage.waitForTimeout(1500)
    expect(summaryPrompts()).toHaveLength(1)

    // Move to › Right sidebar: the tools leave the page for the right sidebar's Video tab, and
    // the page gets its whole width back. The kept summary comes along, with no new model call.
    const pagePanel = orcaPage.locator('[data-video-panel][data-video-place="page"]:visible')
    const inSidebar = orcaPage.locator(
      '[data-right-sidebar-panel] [data-video-panel][data-video-place="sidebar"]'
    )
    await panel.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="sidebar"]').click()
    await expect(inSidebar).toBeVisible()
    await expect(inSidebar).toContainText('Neural Networks Fixture')
    await expect(inSidebar.locator('[data-video-summary]')).toBeVisible()
    await expect(pagePanel).toHaveCount(0)
    await expect(videoButton).toHaveAttribute('aria-pressed', 'true')
    await shot(orcaPage, 'video-sidebar.png')
    // ▶︎ hides and shows the Video tab; its outline still jumps the video.
    await videoButton.click()
    await expect(inSidebar).toBeHidden()
    await expect(videoButton).toHaveAttribute('aria-pressed', 'false')
    await videoButton.click()
    await expect(inSidebar).toBeVisible()
    await inSidebar.locator('[data-video-section]').first().click()
    await expect.poll(() => inPage(orcaPage, 'fixture0001', 'window.__forcaSeeks.at(-1)')).toBe(0)
    // Move to › In the page brings the tools back beside the video.
    await inSidebar.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="page"]').click()
    await expect(pagePanel).toBeVisible()
    await expect(inSidebar).toBeHidden()

    // Below the video: the page leaves room under itself for the tools.
    await pagePanel.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="below"]').click()
    const belowPanel = orcaPage.locator('[data-video-panel][data-video-place="below"]:visible')
    await expect(belowPanel.locator('[data-video-summary]')).toBeVisible()
    await expect(pagePanel).toHaveCount(0)
    await expect
      .poll(async () => {
        const page = await orcaPage.locator('webview:visible').first().boundingBox()
        const tools = await belowPanel.boundingBox()
        return page && tools ? page.y + page.height - tools.y : 999
      })
      .toBeLessThanOrEqual(1)
    // Two columns: Summary (or Notes) on the left, the transcript on the right.
    await expect(
      belowPanel.locator('[data-video-transcript-column] [data-video-sentence]')
    ).toHaveCount(FIXTURE_LINES.length)
    await expect(belowPanel.locator('[data-video-tab="transcript"]')).toHaveCount(0)
    await shot(orcaPage, 'video-below.png')

    // Floating: a card over the page that drags anywhere, folds to a pill and opens again.
    await belowPanel.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="floating"]').click()
    const floating = orcaPage.locator('[data-video-panel][data-video-place="floating"]:visible')
    await expect(floating.locator('[data-video-summary]')).toBeVisible()
    const before = await floating.boundingBox()
    const grip = await floating.locator('[data-video-float-grip]').boundingBox()
    expect(before && grip).toBeTruthy()
    await orcaPage.mouse.move((grip?.x ?? 0) + 20, (grip?.y ?? 0) + 5)
    await orcaPage.mouse.down()
    await orcaPage.mouse.move((grip?.x ?? 0) - 180, (grip?.y ?? 0) - 95, { steps: 6 })
    await orcaPage.mouse.up()
    await expect
      .poll(async () => (await floating.boundingBox())?.x ?? 0)
      .toBeLessThan((before?.x ?? 0) - 100)
    await shot(orcaPage, 'video-floating.png')
    await floating.locator('[data-video-fold]').click()
    await expect(floating.locator('[data-video-float-pill]')).toBeVisible()
    await expect(floating.locator('[data-video-summary]')).toHaveCount(0)
    await floating.locator('[data-video-float-pill]').click()
    await expect(floating.locator('[data-video-summary]')).toBeVisible()
    await floating.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="page"]').click()
    await expect(pagePanel).toBeVisible()

    // YouTube's sidebar: the tools take the place of YouTube's own column, which stays in the page
    // but unseen; a switch shows YouTube's column again.
    const columnSeen = (): Promise<unknown> =>
      inPage(
        orcaPage,
        'fixture0001',
        "getComputedStyle(document.querySelector('#secondary')).visibility"
      )
    await pagePanel.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="youtube"]').click()
    const inYoutube = orcaPage.locator('[data-video-panel][data-video-place="youtube"]:visible')
    await expect(inYoutube.locator('[data-video-summary]')).toBeVisible()
    await expect(pagePanel).toHaveCount(0)
    await expect.poll(columnSeen).toBe('hidden')
    // Over the page's right column, not beside the page.
    const page = await orcaPage.locator('webview:visible').first().boundingBox()
    const tools = await inYoutube.boundingBox()
    expect(page && tools).toBeTruthy()
    expect(tools?.x ?? 0).toBeGreaterThan((page?.x ?? 0) + (page?.width ?? 0) / 2)
    expect((tools?.x ?? 0) + (tools?.width ?? 0)).toBeLessThanOrEqual(
      (page?.x ?? 0) + (page?.width ?? 0) + 1
    )
    await shot(orcaPage, 'video-youtube-side.png')
    await inYoutube.locator('[data-video-side-tab="youtube"]').click()
    await expect(inYoutube).toHaveCount(0)
    await expect.poll(columnSeen).toBe('visible')
    await orcaPage.locator('[data-video-side-tab="tools"]:visible').click()
    await expect(inYoutube.locator('[data-video-summary]')).toBeVisible()
    await expect.poll(columnSeen).toBe('hidden')
    await inYoutube.locator('[data-video-place-menu]').click()
    await orcaPage.locator('[data-video-move="page"]').click()
    await expect(pagePanel).toBeVisible()
    await expect.poll(columnSeen).toBe('visible')
    expect(summaryPrompts()).toHaveLength(1)
    await videoButton.click()

    // A video with no captions: no transcript, no model call, chapters still there.
    await openPage(orcaPage, `${base}/watch?v=nocaption01`, 'Silent Fixture')
    await expect(videoButton).toHaveCount(1, { timeout: 10_000 })
    await videoButton.click()
    await expect(panel.locator('[data-video-chapter]')).toHaveCount(3)
    await panel.locator('[data-video-tab="transcript"]').click()
    await expect(panel.locator('[data-video-transcript-state="none"]')).toBeVisible()
    expect(summaryPrompts()).toHaveLength(1)
    await videoButton.click()

    // A failed model: the local parts stay, and the panel says so plainly with "Try again".
    await openPage(orcaPage, `${base}/watch?v=broken00001`, 'Broken Fixture')
    await expect(videoButton).toHaveCount(1, { timeout: 10_000 })
    await videoButton.click()
    await expect.poll(() => summaryPrompts().length, { timeout: 20_000 }).toBe(2)
    await expect(orcaPage.locator('[data-video-working]')).toHaveCount(0, { timeout: 15_000 })
    await panel.locator('[data-video-tab="summary"]').click()
    await expect(panel.locator('[data-video-summary]')).toHaveCount(0)
    await expect(panel.locator('[data-video-chapter]')).toHaveCount(3)
    await expect(panel.locator('[data-video-summary-failed]')).toContainText(
      'Could not sum this up.'
    )
    const text = ((await panel.textContent()) ?? '').toLowerCase()
    expect(text).not.toContain('error')
    await shot(orcaPage, 'video-failed.png')
    // Try again: one more call, only on the click.
    await panel.locator('[data-video-summary-retry]').click()
    await expect.poll(() => summaryPrompts().length, { timeout: 20_000 }).toBe(3)
    await expect(panel.locator('[data-video-summary-failed]')).toBeVisible({ timeout: 20_000 })
  } finally {
    server.close()
  }
})
