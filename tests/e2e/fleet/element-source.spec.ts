import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { join } from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-267): Option+click an element on a local page opens the file that made
// it in Forca's editor. The page sets Svelte's and Vue's dev metadata by hand, so no framework
// is installed for the test.

const SVELTE_FILE = 'src/forca-source-widget.svelte'
const VUE_FILE = 'src/ForcaSourceCard.vue'

const PAGE = `<!doctype html><title>Source</title>
<button id="svelte" style="font-size:24px">Svelte thing</button>
<div id="vue"><span id="vue-child" style="font-size:24px">Vue thing</span></div>
<p id="plain" style="font-size:24px">Plain thing</p>
<script>
  document.getElementById('svelte').__svelte_meta = {
    loc: { file: ${JSON.stringify(SVELTE_FILE)}, line: 4, column: 2 }
  }
  document.getElementById('vue').__vueParentComponent = {
    type: { __file: '/somewhere/else/${VUE_FILE}', __name: 'ForcaSourceCard' }
  }
</script>`

async function startServer(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    if (request.url === '/source') {
      response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE)
    } else {
      response.writeHead(404).end('not found')
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('test server has no port')
  }
  return { server, base: `http://127.0.0.1:${address.port}` }
}

function activeWorktree(page: Page): Promise<{ id: string; path: string }> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const id = state?.activeWorktreeId ?? ''
    return { id, path: state?.getKnownWorktreeById(id)?.path ?? '' }
  })
}

/** True once the page's isolated-world click watcher is in. */
function watcherReady(app: ElectronApplication, url: string): Promise<boolean> {
  return app.evaluate(async ({ webContents }, url) => {
    const guest = webContents.getAllWebContents().find((wc) => wc.getURL() === url)
    if (!guest) {
      return false
    }
    const ready: unknown = await guest
      .executeJavaScriptInIsolatedWorld(4722, [
        { code: 'Boolean(window.__forcaElementSourceWatch)' }
      ])
      .catch(() => false)
    return ready === true
  }, url)
}

/** A real Option+click (Alt) in the middle of the element. */
async function optionClick(app: ElectronApplication, url: string, id: string): Promise<void> {
  await app.evaluate(
    async ({ webContents }, { url, id }) => {
      const guest = webContents.getAllWebContents().find((wc) => wc.getURL() === url)
      if (!guest) {
        throw new Error('no guest page')
      }
      const box: { x: number; y: number } = await guest.executeJavaScript(`(() => {
        const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect()
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
      })()`)
      for (const type of ['mouseDown', 'mouseUp'] as const) {
        guest.sendInputEvent({
          type,
          x: box.x,
          y: box.y,
          button: 'left',
          clickCount: 1,
          modifiers: ['alt']
        })
      }
    },
    { url, id }
  )
}

/** The opened file takes the pane; bring the page back for the next click. */
async function showPage(page: Page, tabId: string, worktreeId: string): Promise<void> {
  await page.evaluate(
    ({ tabId, worktreeId }) => window.__store?.getState().setActiveBrowserTab(tabId, worktreeId),
    { tabId, worktreeId }
  )
}

function openFilePaths(page: Page): Promise<string[]> {
  return page.evaluate(
    () => window.__store?.getState().openFiles.map((file) => file.filePath) ?? []
  )
}

test('element source: Option+click on a local page opens the file at its line', async ({
  electronApp,
  orcaPage
}) => {
  // Why: the guest page must load and get its click watcher before each click is sent.
  test.setTimeout(90_000)
  const { server, base } = await startServer()
  try {
    await waitForSessionReady(orcaPage)
    const worktree = await activeWorktree(orcaPage)
    expect(worktree.path).not.toBe('')
    mkdirSync(join(worktree.path, 'src'), { recursive: true })
    writeFileSync(join(worktree.path, SVELTE_FILE), '<script>\n</script>\n\n<button>hi</button>\n')
    writeFileSync(join(worktree.path, VUE_FILE), '<template>\n  <div>card</div>\n</template>\n')

    const url = `${base}/source`
    const tabId = await orcaPage.evaluate(
      ({ worktreeId, url }) =>
        window.__store
          ?.getState()
          .createBrowserTab(worktreeId, url, { browserRuntimeEnvironmentId: null })?.id ?? '',
      { worktreeId: worktree.id, url }
    )
    expect(tabId).not.toBe('')
    await expect.poll(() => watcherReady(electronApp, url), { timeout: 30_000 }).toBe(true)

    // Svelte: the file at the line the page gives.
    await optionClick(electronApp, url, 'svelte')
    await expect
      .poll(() => openFilePaths(orcaPage), { timeout: 15_000 })
      .toContain(join(worktree.path, SVELTE_FILE))
    await expect(orcaPage.getByText(`Opened ${SVELTE_FILE}:4`)).toBeVisible()

    // Vue: a parent's component file, from another checkout, maps into this worktree.
    await showPage(orcaPage, tabId, worktree.id)
    await optionClick(electronApp, url, 'vue-child')
    await expect
      .poll(() => openFilePaths(orcaPage), { timeout: 15_000 })
      .toContain(join(worktree.path, VUE_FILE))

    // No metadata: say so plainly.
    await showPage(orcaPage, tabId, worktree.id)
    await optionClick(electronApp, url, 'plain')
    await expect(orcaPage.getByText('No source found for this element.')).toBeVisible()
  } finally {
    server.close()
  }
})
