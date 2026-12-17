import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { openPage } from './reading-shapes-e2e-setup'

// Forca fork only (fleet/plans/site-themes.md, LOCAL-341): the Discourse recipe is offered on common
// forum hosts but restyles only pages that name Discourse as their generator. The browser's session
// answers two forum hosts with small local pages (not real content): one Discourse, one not.

const DISCOURSE = 'https://meta.discourse.org/t/a-topic/1'
const OTHER = 'https://forum.example.org/thread/1'

/** Runs `script` in the page whose address starts with `prefix`. */
function inPage(orca: Page, prefix: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ wanted, source }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().startsWith(wanted)
          } catch {
            return false
          }
        }
      )
      return webview ? webview.executeJavaScript(source) : null
    },
    { wanted: prefix, source: script }
  )
}

const postSize = (orca: Page, prefix: string): Promise<unknown> =>
  inPage(orca, prefix, `getComputedStyle(document.querySelector('.cooked')).fontSize`)

test('the Discourse recipe restyles Discourse pages and leaves other forums alone', async ({
  orcaPage,
  electronApp
}) => {
  // Builds and starts the app, then loads two pages: longer than the default.
  test.setTimeout(180_000)
  await electronApp.evaluate(({ session }) => {
    const page = (title: string, generator: string): string =>
      `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>${generator}
<style>body{font:14px/1.4 sans-serif}</style></head><body>
<div class="topic-post"><div class="cooked"><p>A post written on the forum.</p></div></div>
</body></html>`
    session.fromPartition('persist:orca-browser').protocol.handle('https', (request) => {
      const { host } = new URL(request.url)
      const body =
        host === 'meta.discourse.org'
          ? page('Discourse topic', '<meta name="generator" content="Discourse 2026.12.0">')
          : host === 'forum.example.org'
            ? page('Other forum', '')
            : 'not here'
      return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8' } })
    })
  })

  await openPage(orcaPage, DISCOURSE, 'Discourse topic')
  // The recipe's default size, from the theme put in at document start.
  await expect.poll(() => postSize(orcaPage, DISCOURSE), { timeout: 20_000 }).toBe('17px')

  // The theme goes in at document start, so a loaded page already shows whether it has one.
  await openPage(orcaPage, OTHER, 'Other forum')
  await expect.poll(() => postSize(orcaPage, OTHER), { timeout: 20_000 }).toBe('14px')
})
