import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { renameWithWindowsRetry } from '../../filesystem/windows-rename-retry'

/** Writes through a temp file and a rename, off the main thread's sync fs path. */
export async function writeFileAtomic(
  target: string,
  contents: string,
  options?: { mode?: number }
): Promise<void> {
  await mkdir(dirname(target), { recursive: true })
  const temporary = `${target}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, contents, { encoding: 'utf8', mode: options?.mode })
    await renameWithWindowsRetry(temporary, target)
  } finally {
    await rm(temporary, { force: true }).catch(() => undefined)
  }
}
