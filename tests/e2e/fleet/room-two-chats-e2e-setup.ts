import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { turnSpacesOn } from './spaces-e2e-setup'
import { pageTabId, run, wrapperPath } from './room-tree-e2e-setup'
import { startAgentFromStartBox } from './start-box-e2e'

// Forca fork only: the busy two-chat workspace from the blind study (2026-12-18), shared by
// room-two-chats.spec.ts and agent-room-placement.spec.ts.

export const T = { timeout: 30_000 }

export function groupOf(page: Page, worktreeId: string, tabId: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, tabId }) =>
      window.__store!.getState().unifiedTabsByWorktree[worktreeId]?.find((t) => t.id === tabId)
        ?.groupId ?? '',
    { worktreeId, tabId }
  )
}

function chatSessions(page: Page, worktreeId: string): Promise<string[]> {
  return page.evaluate(
    (id) =>
      (window.__store!.getState().unifiedTabsByWorktree[id] ?? [])
        .filter((t) => t.contentType === 'agent-session')
        .map((t) => t.entityId),
    worktreeId
  )
}

/** Starts a Claude chat from the Start box and sends one message; returns its session id. */
export async function startChat(page: Page, worktreeId: string, message: string): Promise<string> {
  const before = await chatSessions(page, worktreeId)
  await startAgentFromStartBox(page)
  const box = page
    .locator('[data-native-chat-root="true"]')
    .filter({ hasNotText: 'Stub reply.' })
    .last()
    .getByRole('textbox')
  // The new chat comes on screen by itself.
  await expect(box).toBeVisible(T)
  await box.click({ force: true })
  await page.keyboard.type(message)
  await page.keyboard.press('Enter')
  await expect(
    page
      .locator('[data-native-chat-root="true"]')
      .filter({ hasText: message })
      .getByText('Stub reply.')
  ).toBeVisible(T)
  let id = ''
  await expect
    .poll(
      async () =>
        (id = (await chatSessions(page, worktreeId)).find((s) => !before.includes(s)) ?? ''),
      T
    )
    .not.toBe('')
  return id
}

/** A local page server, and the CLI calls an agent makes (`orca terminal create`, `tab create`). */
export async function agentTools(electronApp: ElectronApplication, page: Page, wt: string) {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  await page.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await turnSpacesOn(page, { sidebarOnlyTabs: true })
  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
    ORCA_USER_DATA_PATH: userDataPath
  }
  const cli = (args: string[], extra: Record<string, string>) =>
    run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
      env: { ...env, ...extra }
    })
  const where = ['--worktree', `id:${wt}`, '--json']
  const terminal = async (title: string, extra: Record<string, string>) => {
    const made = await cli(['terminal', 'create', '--title', title, ...where], extra)
    return /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
  }
  const openPage = async (name: string, extra: Record<string, string>) => {
    await cli(['tab', 'create', '--url', `${base}/${name}`, ...where], extra)
    let id: string | null = null
    await expect
      .poll(async () => (id = await pageTabId(page, wt, `${base}/${name}`)), T)
      .not.toBeNull()
    return id ?? ''
  }
  return { terminal, openPage, close: () => server.close() }
}
