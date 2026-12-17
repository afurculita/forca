import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  getBrowserTabs,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { closeToasts, makeSecondProject, turnSpacesOn } from './spaces-e2e-setup'
import { moveFromTabMenu, pageTabId, whyHere } from './link-tab-menu-e2e'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/link-routing.md, step 1): a link from another app goes where Forca
// already knows it belongs, and a chip says where, with Undo. Fails when an upstream change
// breaks the outside-link hook.

/**
 * The newest chip. A replaced chip stays in the page for a moment (its removal waits for an
 * animation frame, late in a hidden window); sonner lists the newest toast first.
 */
function shownChip(page: Page, testId: string): Locator {
  return page
    .locator(`[data-sonner-toast]:not([data-removed="true"]) [data-testid="${testId}"]`)
    .first()
}

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Routed page</title><h1>Routed page</h1>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}/report` })
    })
  })
}

test('outside links go to the tab already open, and to the workspace of their repo', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'routed')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  const { server, url } = await servePage()
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)

  try {
    // 1. The page is open in the other workspace: the link goes to that tab, no copy.
    const tabId = await orcaPage.evaluate(
      ({ worktreeId, page }) => window.__store?.getState().createBrowserTab(worktreeId, page).id,
      { worktreeId: other, page: url }
    )
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await closeToasts(orcaPage)

    await sendLink(`${url}#section`)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    expect((await getBrowserTabs(orcaPage, other)).map((tab) => tab.id)).toEqual([tabId])
    const chip = shownChip(orcaPage, 'fleet-link-landing-chip')
    await expect(chip).toContainText('It was already open here')
    // Past the toast's slide-in, so the picture shows the whole chip.
    await chip.evaluate((element) =>
      Promise.all(
        (element.closest('[data-sonner-toast]') ?? element)
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      )
    )
    await orcaPage.screenshot({ path: testInfo.outputPath('already-open-chip.png') })

    // Undo goes back to where you were.
    await chip.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await expect(chip).toHaveCount(0)

    // 2. A GitHub link to the other project's repo opens in its workspace.
    await orcaPage.evaluate((id) => {
      const store = window.__store
      if (!store) {
        return
      }
      store.setState({
        repos: store.getState().repos.map((repo) =>
          repo.id === id
            ? {
                ...repo,
                gitRemoteIdentity: {
                  canonicalKey: 'github.com/forca-e2e/routed',
                  remoteName: 'origin',
                  remoteUrl: 'https://github.com/forca-e2e/routed.git'
                }
              }
            : repo
        )
      })
    }, repoId)
    // A repo that does not exist: GitHub answers 404 and keeps the address.
    const repoLink = 'https://github.com/forca-e2e/routed'
    await sendLink(repoLink)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect.poll(async () => (await getBrowserTabs(orcaPage, other)).length).toBe(2)
    await expect(chip).toContainText('A link to forca-e2e/routed')

    // Move sends the new page back to where you were.
    await chip.getByRole('button', { name: 'Move' }).click()
    await orcaPage.getByRole('menuitem', { name: /^Back to / }).click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await expect
      .poll(async () => (await getBrowserTabs(orcaPage, other)).map((tab) => tab.id))
      .toEqual([tabId])
    await expect
      .poll(async () => (await getBrowserTabs(orcaPage, home)).some((tab) => tab.url === repoLink))
      .toBe(true)

    // 3. A link no clue knows opens on screen, with no chip; its tab menu can still teach.
    await closeToasts(orcaPage)
    await sendLink(`${url}?unknown`)
    await expect
      .poll(async () =>
        (await getBrowserTabs(orcaPage, home)).some((tab) => tab.url === `${url}?unknown`)
      )
      .toBe(true)
    expect(await getActiveWorktreeId(orcaPage)).toBe(home)
    await expect(chip).toHaveCount(0)
  } finally {
    server.close()
  }
})

/** A made-up Arc folder: one route to a space named like the test project, one to Arc's last space. */
function writeArcFolder(spaceName: string): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'forca-arc-'))
  const route = (value: string, destination: unknown) => ({
    id: value,
    sourceComponents: [
      { id: `${value}-c`, componentType: { urlMatch: { _0: { contains: {} }, _1: value } } }
    ],
    destination
  })
  writeFileSync(
    path.join(folder, 'StorableLinkRouting.json'),
    JSON.stringify({
      rules: [
        route('acme-docs', { space: { _0: { space: { _0: 'ARC-1' } } } }),
        route('amazonaws.com', { space: { _0: { mostRecent: {} } } })
      ],
      defaultDestination: { littleArc: { _0: { mostRecent: {} } } },
      version: 1
    })
  )
  writeFileSync(
    path.join(folder, 'StorableSidebar.json'),
    JSON.stringify({
      sidebarSyncState: {
        spaceModels: ['ARC-1', { value: { id: 'ARC-1', title: spaceName, containerIDs: [] } }]
      }
    })
  )
  return folder
}

test('Settings › Links imports Arc rules, tries a link, and rules and the rule offer route links', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'acme')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  // The space sidebar: a page's row menu teaches Forca where a link belongs.
  await turnSpacesOn(orcaPage)
  const arcFolder = writeArcFolder('acme')
  await electronApp.evaluate((_electron, folder) => {
    process.env.FORCA_ARC_DATA_DIR = folder
  }, arcFolder)
  const { server, url } = await servePage()
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const savedRules = () =>
    orcaPage.evaluate(() => {
      const saved: unknown = JSON.parse(localStorage.getItem('forca.link-rules.v1') ?? '{}')
      const rules = saved && typeof saved === 'object' && 'rules' in saved ? saved.rules : null
      return Array.isArray(rules) ? rules.length : 0
    })
  const ruleTexts = () => orcaPage.getByTestId('fleet-link-rule').allInnerTexts()

  try {
    // Settings › Links: import the Arc routes.
    await switchToWorktree(orcaPage, home)
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      state?.openSettingsTarget({ pane: 'appearance', repoId: null })
      state?.openSettingsPage()
    })
    await orcaPage
      .locator('[data-settings-sidebar]')
      .getByRole('button', { name: 'Links', exact: true })
      .click()
    await orcaPage.getByRole('button', { name: 'Import from Arc…' }).click()
    const dialog = orcaPage.getByTestId('fleet-arc-import')
    await expect(dialog.getByTestId('fleet-arc-rule')).toHaveCount(2)
    await expect(dialog.getByTestId('fleet-arc-rule').first()).toContainText('Arc space acme')
    await orcaPage.screenshot({ path: testInfo.outputPath('arc-import.png') })
    await dialog.getByRole('button', { name: 'Import 2 rules' }).click()
    await expect(orcaPage.getByTestId('fleet-link-rule')).toHaveCount(2)
    await expect.poll(savedRules).toBe(2)
    // The closing dialog's fading overlay would catch the drag.
    await expect(dialog).toBeHidden()
    await expect(orcaPage.locator('[data-slot="dialog-overlay"]')).toHaveCount(0)

    // Drag the second rule above the first by its handle; the keyboard moves it back.
    const [firstText] = await ruleTexts()
    const handles = orcaPage.getByTestId('fleet-link-rule-drag')
    // The list sits below the switches; the mouse only reaches what is on screen.
    await handles.nth(1).scrollIntoViewIfNeeded()
    const from = await handles.nth(1).boundingBox()
    const to = await handles.nth(0).boundingBox()
    if (!from || !to) {
      throw new Error('rule drag handles are not on screen')
    }
    await orcaPage.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await orcaPage.mouse.down()
    // dnd-kit starts a drag only after the pointer moves a few pixels.
    await orcaPage.mouse.move(from.x + from.width / 2, from.y + from.height / 2 - 10, { steps: 4 })
    await expect(handles.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await orcaPage.mouse.move(to.x + to.width / 2, to.y + to.height / 2 - 4, { steps: 12 })
    await orcaPage.mouse.up()
    await expect.poll(async () => (await ruleTexts())[1]).toBe(firstText)
    await handles.nth(0).focus()
    await orcaPage.keyboard.press('Space')
    await expect(handles.nth(0)).toHaveAttribute('aria-pressed', 'true')
    // The first arrow can land before dnd-kit has measured the rows, so press until it moves.
    await expect(async () => {
      await orcaPage.keyboard.press('ArrowDown')
      await expect(orcaPage.getByTestId('fleet-link-rule').nth(0)).toHaveAttribute(
        'style',
        /translate3d\(0px, [1-9]/,
        { timeout: 500 }
      )
    }).toPass()
    await expect(orcaPage.getByRole('status').filter({ hasText: 'position 2 of 2' })).toHaveCount(1)
    await orcaPage.keyboard.press('Space')
    await expect.poll(async () => (await ruleTexts())[0]).toBe(firstText)

    // Try a link says where a link would go, and why.
    await orcaPage.getByRole('textbox', { name: 'Link to try' }).fill(`${url}/acme-docs`)
    await orcaPage.getByRole('button', { name: 'Try', exact: true }).click()
    const result = orcaPage.getByTestId('fleet-try-link-result')
    await expect(result).toContainText('Goes to acme')
    await expect(result).toContainText('Your rule: contains "acme-docs"')
    await orcaPage.screenshot({ path: testInfo.outputPath('links-settings.png') })
    await orcaPage.evaluate(() => window.__store?.getState().closeSettingsPage())

    // The imported rule routes an outside link to the acme space.
    await closeToasts(orcaPage)
    await sendLink(`${url}/acme-docs`)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    const chip = shownChip(orcaPage, 'fleet-link-landing-chip')
    await expect(chip).toContainText('Your rule: contains "acme-docs"')

    // Moving links of one site to acme twice offers a rule; Yes makes it.
    for (const query of ['a', 'b']) {
      await switchToWorktree(orcaPage, home)
      await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
      // Upstream's "Add a setup script" card sits where the chip shows and keeps moving it.
      await dismissSetupScriptPrompts(orcaPage)
      // A link no clue knows shows no chip: teach Forca from its tab menu.
      await sendLink(`${url}?${query}`)
      await moveFromTabMenu(orcaPage, home, `${url}?${query}`, 'acme · main')
      await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    }
    const offer = shownChip(orcaPage, 'fleet-link-rule-offer')
    await expect(offer).toContainText('Always send 127.0.0.1 to acme?')
    await offer.getByRole('button', { name: 'Yes' }).click()
    await expect.poll(savedRules).toBe(3)

    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await sendLink(`${url}?c`)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect(chip).toContainText('Learned from your moves: 127.0.0.1')
  } finally {
    server.close()
  }
})

test('links from the same Slack channel, moved twice, teach a channel rule; a move against it turns it off', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'acme')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  // The space sidebar: a page's row menu teaches Forca where a link belongs.
  await turnSpacesOn(orcaPage)
  // Main reads this instead of the app in front (fleet/link/link-sender.ts).
  const sentFrom = (title: string) =>
    electronApp.evaluate(
      (_electron, sender) => {
        process.env.FORCA_LINK_SENDER = sender
      },
      JSON.stringify({ name: 'Slack', bundleId: 'com.tinyspeck.slackmacgap', title })
    )
  const { server, url } = await servePage()
  const port = new URL(url).port
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const chip = shownChip(orcaPage, 'fleet-link-landing-chip')

  try {
    // Two links from #payments, on two different sites, both moved to acme.
    await sentFrom('payments (Channel) - Acme - Slack')
    for (const link of [`${url}?a`, `http://localhost:${port}/report?b`]) {
      await switchToWorktree(orcaPage, home)
      await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
      await dismissSetupScriptPrompts(orcaPage)
      await sendLink(link)
      await moveFromTabMenu(orcaPage, home, link, 'acme · main')
      await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    }
    // A channel is narrow, so Forca learns it by itself and shows a receipt.
    const learned = shownChip(orcaPage, 'fleet-link-learned-chip')
    await expect(learned).toHaveAttribute('data-kind', 'learned')
    await expect(learned).toContainText('Learned: payments (Channel) in Slack → acme')

    // A link from another channel stays on screen.
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await sentFrom('general (Channel) - Acme - Slack')
    await sendLink(`${url}?c`)
    await expect.poll(() => pageTabId(orcaPage, home, `${url}?c`)).not.toBeNull()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)

    // A link from #payments goes to acme by the new rule.
    await sentFrom('payments (Channel) - Acme - Slack')
    await sendLink(`${url}?d`)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect(chip).toContainText(
      'Learned from your moves: from Slack, window has "payments (Channel)"'
    )

    // Moving it back home once turns the learned rule off.
    const why = await whyHere(orcaPage, other, `${url}?d`)
    await why.getByRole('button', { name: 'Move' }).click()
    await orcaPage.getByRole('menuitem').first().click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    const off = shownChip(orcaPage, 'fleet-link-learned-chip')
    await expect(off).toHaveAttribute('data-kind', 'turned-off')
    await expect(off).toContainText('Turned off:')

    // The next #payments link stays on screen.
    await sendLink(`${url}?e`)
    await expect.poll(() => pageTabId(orcaPage, home, `${url}?e`)).not.toBeNull()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
  } finally {
    server.close()
  }
})

test('links are cleaned before routing, and Zoom and Slack links open in their apps', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  // Main fakes the apps (fleet/link/link-apps.ts): nothing launches, app links are written down.
  await electronApp.evaluate(() => {
    process.env.FORCA_LINK_APPS_FAKE = '1'
    process.env.FORCA_SLACK_TEAMS = JSON.stringify({ acme: 'T0ACME' })
    process.env.FORCA_LINK_APPS_OPENED = ''
  })
  const opened = () =>
    electronApp.evaluate(() => process.env.FORCA_LINK_APPS_OPENED?.trim().split('\n') ?? [])
  const { server, url } = await servePage()
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const safeLink = (inner: string) =>
    `https://nam02.safelinks.protection.outlook.com/?url=${encodeURIComponent(inner)}&reserved=0`
  const chip = shownChip(orcaPage, 'fleet-link-handoff-chip')

  try {
    await dismissSetupScriptPrompts(orcaPage)
    // A Safe Link around a page with tracking opens the clean page.
    await sendLink(safeLink(`${url}?id=7&utm_source=mail&fbclid=abc`))
    await expect
      .poll(async () => (await getBrowserTabs(orcaPage, home)).map((tab) => tab.url))
      .toContain(`${url}?id=7`)

    // A wrapped Zoom invite goes to the Zoom app, passcode kept and tracking dropped.
    await sendLink(safeLink('https://acme.zoom.us/j/81234567890?pwd=abc.1&utm_source=calendar'))
    await expect
      .poll(opened)
      .toEqual(['zoommtg://acme.zoom.us/join?action=join&confno=81234567890&pwd=abc.1'])
    await expect(chip).toContainText('Opened in Zoom')
    await expect(chip).toContainText('Zoom links open in the Zoom app')

    // A Slack message link of a known workspace goes to the Slack app.
    await sendLink('https://acme.slack.com/archives/C0123/p1700000000123456')
    await expect
      .poll(opened)
      .toContain('slack://channel?team=T0ACME&id=C0123&message=1700000000.123456')
    await expect(chip).toContainText('Opened in Slack')
    const tabsBefore = (await getBrowserTabs(orcaPage, home)).length
    await chip.getByRole('button', { name: 'Open here instead' }).click()
    await expect
      .poll(async () => (await getBrowserTabs(orcaPage, home)).length)
      .toBe(tabsBefore + 1)
    expect(await getActiveWorktreeId(orcaPage)).toBe(home)
  } finally {
    server.close()
  }
})
