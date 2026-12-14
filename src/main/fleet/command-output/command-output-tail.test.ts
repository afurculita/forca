import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { findCommandOutputFile, readCommandOutputTail } from './command-output-tail'

let root: string | null = null

async function seed(taskId: string, text: string): Promise<string> {
  root = await mkdtemp(path.join(os.tmpdir(), 'forca-command-output-'))
  const dir = path.join(root, '-Users-me-project', 'session-1', 'tasks')
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, `${taskId}.output`), text)
  return root
}

afterEach(async () => {
  if (root) {
    await rm(root, { recursive: true, force: true })
    root = null
  }
})

describe('command output tail', () => {
  it('finds a task output in any session folder and reads its end', async () => {
    const base = await seed('task1', 'line one\nline two\n')
    expect(await findCommandOutputFile('task1', [base])).toContain(
      path.join('session-1', 'tasks', 'task1.output')
    )
    expect(await readCommandOutputTail({ taskId: 'task1' }, [base])).toEqual({
      text: 'line one\nline two',
      size: 18,
      cut: false
    })
  })

  it('reads only the last bytes asked for and drops the cut line', async () => {
    const base = await seed('task2', 'aaaa\nbbbb\ncccc\n')
    expect(await readCommandOutputTail({ taskId: 'task2', bytes: 8 }, [base])).toEqual({
      text: 'cccc',
      size: 15,
      cut: true
    })
  })

  it('refuses ids that could name another path, and says null when missing', async () => {
    const base = await seed('task3', 'x')
    expect(await readCommandOutputTail({ taskId: '../task3' }, [base])).toBeNull()
    expect(await readCommandOutputTail({ taskId: 'nothere' }, [base])).toBeNull()
  })
})
