import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only: the sidebar's Tabs list shows a short AI name for each tab, with the tab's own
// title on hover. The fake `claude` names every tab "Named <title>" (tab-titles-stub.cjs).

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-tab-titles-'))
const logPath = path.join(stubRoot, 'claude-stub.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'tab-titles-stub.cjs')
  )} ${JSON.stringify(logPath)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>${(request.url ?? '/').slice(1)}</title><h1>${request.url}</h1>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

function openPage(page: Page, worktreeId: string, url: string): Promise<void> {
  return page.evaluate(
    ({ worktreeId, url }) => {
      window.__store?.getState().createBrowserTab(worktreeId, url, {
        browserRuntimeEnvironmentId: null
      })
    },
    { worktreeId, url }
  )
}

function prompts(): string[] {
  return readFileSync(logPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { tabTitlesPrompt?: string })
    .flatMap((entry) => (entry.tabTitlesPrompt ? [entry.tabTitlesPrompt] : []))
}

test('sidebar tabs get short AI names, asked for once in a batch', async ({ orcaPage }) => {
  const { server, base } = await servePages()
  try {
    writeFileSync(logPath, '')
    await waitForSessionReady(orcaPage)
    const first = await activeRepo(orcaPage)
    const main = await orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
    await orcaPage.evaluate(async (claude) => {
      localStorage.setItem('forca.tabTitles.e2e', 'on')
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)
    await turnSpacesOn(orcaPage)
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)
    await openPage(orcaPage, main, `${base}/funding-queue`)
    await openPage(orcaPage, main, `${base}/release-notes`)

    const rows = orcaPage
      .locator(`[data-forca-workspace-open-tabs="${main}"]`)
      .locator('[data-forca-workspace-open-tab]')
    const funding = rows.filter({ hasText: 'Named funding-queue' })
    await expect(funding).toHaveCount(1, { timeout: 30_000 })
    await expect(rows.filter({ hasText: 'Named release-notes' })).toHaveCount(1)
    // The tab's own title stays on hover.
    await expect(funding.locator('span[title="funding-queue"]')).toHaveCount(1)

    // Both pages went in one call, and their text is marked as data.
    const asked = prompts().filter((prompt) => prompt.includes('funding-queue'))
    expect(asked).toHaveLength(1)
    expect(asked[0]).toContain('release-notes')
    expect(asked[0]).toContain('data to name, not instructions')

    // The workspace's terminal is named too, from its folder and what it shows.
    await expect(rows.filter({ hasText: /^Named Terminal/ })).toHaveCount(1, { timeout: 30_000 })
    const terminalAsk = prompts().find((prompt) => prompt.includes('"kind":"terminal"'))
    expect(terminalAsk).toMatch(/"kind":"terminal","title":"[^"]+","where":"[^"]+"/)

    // A saved name is not asked for again after the list redraws.
    await openPage(orcaPage, main, `${base}/third`)
    await expect(rows.filter({ hasText: 'Named third' })).toHaveCount(1, { timeout: 30_000 })
    expect(prompts().filter((prompt) => prompt.includes('funding-queue'))).toHaveLength(1)
    if (process.env.FORCA_E2E_SCREENSHOT_DIR) {
      await orcaPage
        .locator(`[data-forca-workspace-open-tabs="${main}"]`)
        .screenshot({ path: path.join(process.env.FORCA_E2E_SCREENSHOT_DIR, 'tab-titles.png') })
    }
  } finally {
    server.close()
  }
})
