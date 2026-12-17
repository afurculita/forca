import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/reading-mode.md, step 3): helpers for the product, paper and news
// shape e2e. A fake `claude` answers each page by its title; no model is called.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

export function makeShapeStub(): { wrapperPath: string; prompts: () => string[] } {
  const root = mkdtempSync(path.join(tmpdir(), 'forca-reading-shapes-'))
  const log = path.join(root, 'claude-reading-plan.jsonl')
  const wrapperPath = path.join(root, 'claude')
  writeFileSync(
    wrapperPath,
    `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
      path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'reading-shapes-stub.cjs')
    )} ${JSON.stringify(log)} "$@"\n`
  )
  chmodSync(wrapperPath, 0o755)
  const prompts = (): string[] =>
    existsSync(log)
      ? readFileSync(log, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((line) => (JSON.parse(line) as { prompt: string }).prompt)
      : []
  return { wrapperPath, prompts }
}

export async function setUpShapes(orca: Page, wrapperPath: string): Promise<void> {
  await waitForSessionReady(orca)
  await orca.evaluate(async (claude) => {
    window.localStorage.removeItem('forca.reading.plans')
    window.localStorage.removeItem('forca.reading.look')
    await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
  }, wrapperPath)
}

export async function openPage(orca: Page, url: string, title: string): Promise<void> {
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
              .some((candidate) => candidate.title === wanted && !candidate.loading),
          title
        ),
      { timeout: 20_000, message: `${title} did not load` }
    )
    .toBe(true)
}

/** Scrolls the page whose address holds `part` to the paragraph starting with `prefix`. */
export function scrollPageTo(orca: Page, part: string, prefix: string): Promise<number> {
  return orca.evaluate(
    async ({ part: wanted, prefix: start }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().endsWith(wanted)
          } catch {
            return false
          }
        }
      )
      if (!webview) {
        throw new Error(`no page at ${wanted}`)
      }
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the script returns a number.
      return (await webview.executeJavaScript(
        `(() => { const p = [...document.querySelectorAll('p')].find((n) => n.textContent.startsWith(${JSON.stringify(start)})); window.scrollTo(0, p.getBoundingClientRect().top + scrollY); return Math.round(scrollY) })()`,
        true
      )) as number
    },
    { part, prefix }
  )
}

/** Where the text block starting with `prefix` sits below the view's top edge, in px. */
export function screenOffset(view: Locator, prefix: string): Promise<number> {
  return view.evaluate((root, start) => {
    const scroller = root.querySelector<HTMLElement>('[data-reading-scroller]')
    const block = Array.from(root.querySelectorAll<HTMLElement>('[data-reading-block]')).find(
      (node) => !node.closest('[data-reading-top]') && node.textContent?.startsWith(start)
    )
    if (!scroller || !block || block.getClientRects().length === 0) {
      return Number.NaN
    }
    return Math.round(block.getBoundingClientRect().top - scroller.getBoundingClientRect().top)
  }, prefix)
}

/** The id of the text block starting with `prefix`. */
export function blockId(view: Locator, prefix: string): Promise<string> {
  return view.evaluate(
    (root, start) =>
      Array.from(root.querySelectorAll<HTMLElement>('[data-reading-block]')).find((node) =>
        node.textContent?.startsWith(start)
      )?.dataset.readingBlock ?? '',
    prefix
  )
}

/** Where block `id` sits below the view's top edge, in px; NaN when it is not drawn. */
export function idOffset(view: Locator, id: string): Promise<number> {
  return view.evaluate((root, wanted) => {
    const scroller = root.querySelector<HTMLElement>('[data-reading-scroller]')
    const block = root.querySelector<HTMLElement>(`[data-reading-block="${wanted}"]`)
    if (!scroller || !block || block.getClientRects().length === 0) {
      return Number.NaN
    }
    return Math.round(block.getBoundingClientRect().top - scroller.getBoundingClientRect().top)
  }, id)
}

export async function toTop(view: Locator): Promise<void> {
  await view
    .locator('[data-reading-scroller]')
    .evaluate((node) => node.scrollTo({ top: 0, behavior: 'instant' }))
}

export async function pickInMenu(orca: Page, view: Locator, look: string): Promise<void> {
  await view.locator('[data-reading-look-button]').click()
  await orca.locator(`[data-reading-look="${look}"]`).click()
  await orca.keyboard.press('Escape')
  await expect(orca.locator('[data-reading-look-menu]')).toHaveCount(0)
  // Closing the menu hands the keys back to the view, so the next Esc leaves it.
  await expect
    .poll(() =>
      orca.evaluate(() => Boolean(document.activeElement?.closest('[data-reading-view]')))
    )
    .toBe(true)
}

export async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.waitForTimeout(400)
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

/** Light and dark screenshots of the view's top. */
export async function shotsLightDark(orca: Page, view: Locator, name: string): Promise<void> {
  await toTop(view)
  await pickInMenu(orca, view, 'theme-light')
  await shot(orca, `${name}-light.png`)
  await pickInMenu(orca, view, 'theme-dark')
  await shot(orca, `${name}-dark.png`)
  await pickInMenu(orca, view, 'theme-light')
}
