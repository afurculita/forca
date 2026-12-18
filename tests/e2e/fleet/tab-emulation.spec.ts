import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-279): the page menu's "Page toggles" set dark or light, reduced motion,
// high contrast and language for one tab; the address bar shows them; other tabs keep theirs.

const PAGE_STATE = `JSON.stringify({
  dark: matchMedia('(prefers-color-scheme: dark)').matches,
  light: matchMedia('(prefers-color-scheme: light)').matches,
  motion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  contrast: matchMedia('(forced-colors: active)').matches,
  language: navigator.language,
  languages: navigator.languages.join(','),
  intl: Intl.DateTimeFormat().resolvedOptions().locale,
  header: document.body.dataset.lang
})`

type PageState = {
  dark: boolean
  light: boolean
  motion: boolean
  contrast: boolean
  language: string
  languages: string
  intl: string
  header: string
}

async function openToggles(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Browser menu' }).locator('visible=true').click()
  await page.locator('[data-forca-tab-emulation-menu]:visible').click()
}

async function pick(page: Page, selector: string): Promise<void> {
  await openToggles(page)
  await page.locator(`${selector}:visible`).click()
}

test('page toggles: scheme, motion, contrast and language for one tab', async ({
  orcaPage,
  electronApp
}) => {
  // Why: two tabs load, and the language change reloads one of them.
  test.setTimeout(120_000)
  const site = await listen((request, response) => {
    const lang = String(request.headers['accept-language'] ?? '').replace(/"/g, '')
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end(`<!doctype html><title>Toggles</title><body data-lang="${lang}"></body>`)
  })
  const other = `http://127.0.0.1:${site.port}/?tab=other`
  const mine = `http://127.0.0.1:${site.port}/?tab=mine`
  const state = async (url: string): Promise<PageState | null> => {
    const raw = await runIn(electronApp, url, PAGE_STATE).catch(() => null)
    return typeof raw === 'string' ? JSON.parse(raw) : null
  }
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, other)).not.toBe('')
    await expect.poll(() => state(other), { timeout: 30_000 }).not.toBeNull()
    expect(await openTab(orcaPage, mine)).not.toBe('')
    await expect.poll(() => state(mine), { timeout: 30_000 }).not.toBeNull()
    const before = await state(other)

    await pick(orcaPage, '[data-forca-tab-scheme-option="light"]')
    await expect.poll(async () => (await state(mine))?.light).toBe(true)
    await pick(orcaPage, '[data-forca-tab-scheme-option="dark"]')
    await expect.poll(async () => (await state(mine))?.dark).toBe(true)
    const chip = orcaPage.locator('[data-forca-tab-emulation]:visible')
    await expect(chip).toContainText('Dark')

    await pick(orcaPage, '[data-forca-tab-reduced-motion]')
    await pick(orcaPage, '[data-forca-tab-forced-colors]')
    await expect.poll(async () => (await state(mine))?.motion).toBe(true)
    await expect.poll(async () => (await state(mine))?.contrast).toBe(true)
    // Dark stays on: each media call carries the whole list.
    expect((await state(mine))?.dark).toBe(true)
    await expect(chip).toContainText('reduced motion')

    // The language reloads the page: header, navigator and Intl all say German.
    await pick(orcaPage, '[data-forca-tab-locale-option="de-DE"]')
    await expect
      .poll(async () => (await state(mine))?.header, { timeout: 30_000 })
      .toBe('de-DE,de;q=0.9')
    const german = await state(mine)
    expect(german?.language).toBe('de-DE')
    expect(german?.languages).toBe('de-DE,de')
    expect(german?.intl).toBe('de-DE')
    // The toggles outlive the reload.
    expect(german?.dark).toBe(true)
    expect(german?.motion).toBe(true)
    await expect(chip).toContainText('de-DE')

    // The other tab is untouched.
    expect(await state(other)).toEqual(before)

    // The token's ✕ turns everything off and the page is back to how it started.
    await orcaPage.locator('[data-forca-pill-undo="toggles"]:visible').click()
    await expect(chip).toHaveCount(0)
    await expect
      .poll(async () => (await state(mine))?.header, { timeout: 30_000 })
      .toBe(before?.header)
    expect(await state(mine)).toEqual(before)
  } finally {
    site.server.close()
  }
})
