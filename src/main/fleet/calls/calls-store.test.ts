import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'

const home = vi.hoisted(() => ({ dir: '' }))
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})

const { importCall, listCalls, readCall, readCallsConfig, updateCall, updateCallsConfig } =
  await import('./calls-store')
const { scanKrispFolder } = await import('./krisp-scan')

const KRISP = `Slack meeting - December 15, 2026 7-04-36 PM
December 15, 2026 7:04:36 PM
37m 34s

Speaker 1
0:17 - We drop Redis.
Speaker 2
0:26 - Agreed.
`

let root = ''
let krisp = ''

beforeEach(async () => {
  home.dir = await mkdtemp(join(tmpdir(), 'calls-home-'))
  root = join(home.dir, '.orca', 'calls')
  krisp = join(home.dir, 'Downloads', 'Krisp Meetings')
})

afterEach(async () => {
  await rm(home.dir, { recursive: true, force: true })
})

async function addKrispCall(name: string, text = KRISP): Promise<void> {
  await mkdir(join(krisp, name), { recursive: true })
  await writeFile(join(krisp, name, 'transcript.txt'), text)
}

describe('scanKrispFolder', () => {
  it('takes in each call once and keeps the original file', async () => {
    await addKrispCall('Slack meeting - December 15, 2026 7-04-36 PM')
    await mkdir(join(krisp, 'still writing'), { recursive: true })

    const first = await scanKrispFolder(root, krisp)
    expect(first).toMatchObject({ found: true, skipped: 0 })
    expect(first.added).toHaveLength(1)

    const again = await scanKrispFolder(root, krisp)
    expect(again).toMatchObject({ added: [], skipped: 1 })

    const [call] = await listCalls(root)
    expect(call).toMatchObject({
      source: 'krisp',
      title: 'Slack meeting - December 15, 2026 7-04-36 PM',
      durationMs: 2_254_000,
      owner: null,
      state: 'new'
    })
    const { transcript } = await readCall(root, call.id)
    expect(transcript.segments).toHaveLength(2)
    const kept = await readFile(join(root, call.id, 'source', 'transcript.txt'), 'utf8')
    expect(kept).toBe(KRISP)
  })

  it('reports a missing folder', async () => {
    expect(await scanKrispFolder(root, join(home.dir, 'nope'))).toMatchObject({ found: false })
  })
})

describe('updateCall', () => {
  it('moves the state with the owner and names speakers', async () => {
    await addKrispCall('a')
    const [{ id }] = (await scanKrispFolder(root, krisp)).added.map((callId) => ({ id: callId }))

    expect(await updateCall(root, id, { owner: 'repo-1' })).toMatchObject({
      owner: 'repo-1',
      state: 'assigned'
    })
    expect(await updateCall(root, id, { owner: null })).toMatchObject({ owner: null, state: 'new' })

    await updateCall(root, id, { speakerNames: { 'Speaker 1': ' Katrina ', 'Speaker 2': 'Dan' } })
    const named = await updateCall(root, id, { speakerNames: { 'Speaker 2': '' } })
    expect(named.speakerNames).toEqual({ 'Speaker 1': 'Katrina' })

    expect(await updateCall(root, id, { state: 'ignored', owner: 'you' })).toMatchObject({
      state: 'ignored',
      owner: 'you'
    })
  })

  it('refuses ids that are not call ids', async () => {
    await expect(readCall(root, '../etc')).rejects.toThrow('No call with id')
  })
})

describe('importCall', () => {
  it('does not import the same source twice', async () => {
    const input = {
      source: 'file' as const,
      sourceKey: 'standup.vtt:10',
      parsed: {
        title: null,
        startedAt: null,
        durationMs: null,
        transcript: { segments: [{ speaker: '', startMs: null, text: 'hi' }] }
      },
      fallbackTitle: 'standup.vtt',
      owner: 'you',
      original: { name: 'standup.vtt', text: 'WEBVTT' }
    }
    const first = await importCall(root, input)
    expect(first).toMatchObject({ added: true, meta: { title: 'standup.vtt', state: 'assigned' } })
    expect((await importCall(root, input)).added).toBe(false)
    expect(await listCalls(root)).toHaveLength(1)
  })
})

describe('calls config', () => {
  it('defaults to the Krisp folder in Downloads and keeps project choices', async () => {
    expect((await readCallsConfig(root)).krisp).toEqual({ enabled: true, folder: krisp })
    await updateCallsConfig(root, { repoId: 'repo-1', project: { othersItems: 'tasks' } })
    const config = await updateCallsConfig(root, { krispEnabled: false })
    expect(config).toMatchObject({
      krisp: { enabled: false },
      projects: { 'repo-1': { othersItems: 'tasks' } }
    })
  })
})
