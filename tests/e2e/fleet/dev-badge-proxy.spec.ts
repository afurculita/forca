import { spawn, type ChildProcess } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openTab } from './tab-network-pages'

// Forca fork only (LOCAL-255): a page that a local nginx serves (its listener runs as root, so the
// port scan cannot see it) shows the app server the nginx config forwards to, marked "via nginx".
// e2e cannot run a root nginx, so main reads a config folder made here instead of Homebrew's.

const APP_PORT = 51_891
// Nobody listens here: only the config says this port goes to the app.
const PAGE_PORT = 51_892

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${APP_PORT}/`)).ok
  } catch {
    return false
  }
}

test('dev badge: a page behind nginx shows the app server, via nginx', async ({
  orcaPage,
  electronApp
}) => {
  // Why: the badge waits for a port scan that sees the app server.
  test.setTimeout(90_000)
  const dir = await mkdtemp(join(tmpdir(), 'forca-proxy-e2e-'))
  await mkdir(join(dir, 'servers'))
  await writeFile(join(dir, 'nginx.conf'), 'http {\n  include servers/*.conf;\n}\n')
  await writeFile(
    join(dir, 'servers', 'app.conf'),
    [
      'server {',
      `  listen ${PAGE_PORT};`,
      '  server_name proxied.localhost;',
      '  location / {',
      `    proxy_pass http://127.0.0.1:${APP_PORT};`,
      '  }',
      '}'
    ].join('\n')
  )
  const server: ChildProcess = spawn(
    'python3',
    ['-m', 'http.server', String(APP_PORT), '--bind', '127.0.0.1'],
    { cwd: dir, stdio: 'ignore' }
  )
  try {
    await waitForSessionReady(orcaPage)
    await electronApp.evaluate(
      (_electron, nginx) => {
        Reflect.set(globalThis, '__forcaProxyConfigFiles', { nginx })
      },
      [join(dir, 'nginx.conf')]
    )
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)

    expect(await openTab(orcaPage, `http://proxied.localhost:${PAGE_PORT}/`)).not.toBe('')
    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    await expect(badge).toHaveText(`:${APP_PORT} · python http · via nginx`, { timeout: 45_000 })

    await badge.click()
    await expect(orcaPage.locator('[data-forca-dev-badge-proxy]:visible')).toHaveText(
      `Through nginx on :${PAGE_PORT} (app.conf)`
    )
    if (process.env.FORCA_E2E_SCREENSHOT_DIR) {
      await orcaPage.screenshot({
        path: `${process.env.FORCA_E2E_SCREENSHOT_DIR}/dev-badge-proxy.png`
      })
    }
  } finally {
    server.kill()
    await electronApp.evaluate(() => {
      Reflect.set(globalThis, '__forcaProxyConfigFiles', undefined)
    })
    await rm(dir, { recursive: true, force: true })
  }
})
