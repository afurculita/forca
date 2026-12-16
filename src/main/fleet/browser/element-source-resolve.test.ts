import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { resolveElementSourceFile } from './element-source-resolve'

const root = mkdtempSync(join(tmpdir(), 'forca-element-source-'))
mkdirSync(join(root, 'src'))
mkdirSync(join(root, 'apps', 'web', 'src'), { recursive: true })
writeFileSync(join(root, 'src', 'Root.tsx'), 'x')
writeFileSync(join(root, 'apps', 'web', 'src', 'App.tsx'), 'x')

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('resolveElementSourceFile', () => {
  it('finds a file from the worktree root', async () => {
    expect(await resolveElementSourceFile(root, 'http://localhost:5173/src/Root.tsx?t=1')).toBe(
      `${root}/src/Root.tsx`
    )
  })

  it('finds a file under an app folder (a Vite root in apps/web)', async () => {
    expect(await resolveElementSourceFile(root, '/src/App.tsx')).toBe(
      `${root}/apps/web/src/App.tsx`
    )
  })

  it('returns null when no file matches', async () => {
    expect(await resolveElementSourceFile(root, 'src/Missing.tsx')).toBeNull()
    expect(await resolveElementSourceFile('relative/root', 'src/Root.tsx')).toBeNull()
  })
})
