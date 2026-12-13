import { app, shell } from 'electron'
import { homedir } from 'node:os'
import { spawnProcess } from '@orca/process-host'
import { readLinkStore, updateLinkStore } from './link-store'

const PROBE_URL = 'https://example.com'

export function isForcaDefaultBrowser(): boolean {
  return app.isDefaultProtocolClient('https')
}

/** Remember which browser was the default before Forca, so "system browser" never loops back. */
export async function rememberCurrentDefaultBrowser(): Promise<void> {
  if (process.platform !== 'darwin' || isForcaDefaultBrowser()) {
    return
  }
  try {
    const info = await app.getApplicationInfoForProtocol(PROBE_URL)
    if (info.path && !process.execPath.startsWith(info.path)) {
      await updateLinkStore({ previousBrowser: { name: info.name, path: info.path } })
    }
  } catch {
    // No default browser set: "system browser" falls back to Safari.
  }
}

export async function systemBrowserName(): Promise<string | null> {
  return (await readLinkStore()).previousBrowser?.name ?? null
}

export async function openInSystemBrowser(url: string): Promise<void> {
  if (!isForcaDefaultBrowser()) {
    await shell.openExternal(url)
    return
  }
  // Forca owns http(s) now, so openExternal would loop back here; ask macOS for the old browser by path.
  const target = (await readLinkStore()).previousBrowser?.path ?? 'Safari'
  await new Promise<void>((resolve, reject) => {
    const child = spawnProcess({
      program: 'open',
      args: ['-a', target, url],
      cwd: homedir(),
      env: process.env,
      stdio: 'ignore'
    })
    child.once('error', reject)
    child.once('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`Could not open the link in ${target}.`))
    )
  })
}
