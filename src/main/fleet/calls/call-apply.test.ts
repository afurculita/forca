import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'
import type { Repo } from '../../../shared/repository/repo-types'
import type { CallExtract } from '../../../shared/fleet/calls/call-items'

const home = vi.hoisted(() => ({ dir: '' }))
type Fake = {
  created: { sourceId: string; title: string; due?: string; labels?: string[] }[]
  comments: { sourceId: string; id: string; body: string }[]
  decisions: { title: string; text: string; date: string }[]
  failOn: string | null
}
const fake = vi.hoisted(() => {
  const state: Fake = { created: [], comments: [], decisions: [], failOn: null }
  return state
})
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})
vi.mock('../trackers/tracker-service', () => ({
  trackerAdapter: async () => ({
    create: async (task: { sourceId: string; title: string; due?: string; labels?: string[] }) => {
      if (fake.failOn && task.title.includes(fake.failOn)) {
        throw new Error('tracker down')
      }
      fake.created.push(task)
      return { key: `FOR-${100 + fake.created.length}` }
    },
    addComment: async (sourceId: string, id: string, body: string) => {
      fake.comments.push({ sourceId, id, body })
      return {}
    }
  })
}))
vi.mock('../../agent-memory/agent-memory-runtime', () => ({
  agentMemoryProjectKnowledge: () => ({
    saveDecision: async (_scope: unknown, input: { title: string; text: string; date: string }) => {
      fake.decisions.push(input)
      return `docs/knowledge/decisions/${input.date}-x.md`
    }
  })
}))
vi.mock('./call-project-context', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  knowledgeScopeOf: () => ({ kind: 'project', key: 'project:x', folder: '/tmp/x' })
}))

const { importCall, readCall, updateCallsConfig } = await import('./calls-store')
const { readCallExtract, reviewCallItems, writeCallExtract } = await import('./calls-extract-store')
const { applyCall } = await import('./call-apply')

const REPO: Repo = {
  id: 'repo-1',
  path: '/tmp/repo-1',
  displayName: 'forca',
  badgeColor: 'blue',
  addedAt: 0
}
const listRepos = () => [REPO]
let root = ''
let callId = ''

function item(id: string, kind: CallExtract['items'][number]['kind'], text: string, extra = {}) {
  return {
    id,
    kind,
    text,
    owner: null,
    due: null,
    taskKey: null,
    quote: 'said so',
    startMs: 17_000,
    speaker: 'Katrina',
    review: 'pending' as const,
    applied: null,
    ...extra
  }
}

beforeEach(async () => {
  home.dir = await mkdtemp(join(tmpdir(), 'calls-apply-'))
  root = join(home.dir, '.orca', 'calls')
  fake.created = []
  fake.comments = []
  fake.decisions = []
  fake.failOn = null
  const { meta } = await importCall(root, {
    source: 'file',
    sourceKey: 'a',
    parsed: {
      title: 'Weekly sync',
      startedAt: '2026-12-15T17:00:00.000Z',
      durationMs: 60_000,
      transcript: { segments: [{ speaker: 'Speaker 1', startMs: 17_000, text: 'hi' }] }
    },
    fallbackTitle: 'x',
    owner: 'repo-1',
    original: { name: 'a.txt', text: 'hi' }
  })
  callId = meta.id
  await writeCallExtract(root, callId, {
    summary: 'Cache talk.',
    model: 'claude sonnet',
    extractedAt: '2026-12-15T20:00:00.000Z',
    items: [
      item('i1', 'my-action', 'Write the plan', { due: '2026-12-18' }),
      item('i2', 'task-update', 'Cache work is blocked', { taskKey: 'FOR-12' }),
      item('i3', 'decision', 'We drop Redis'),
      item('i4', 'others-action', 'Dan checks invoices', { owner: 'Dan' }),
      item('i5', 'question', 'Who owns billing?')
    ]
  })
})

afterEach(async () => {
  await rm(home.dir, { recursive: true, force: true })
})

describe('reviewCallItems', () => {
  it('keeps, drops and rewords, and refuses unknown items', async () => {
    const next = await reviewCallItems(root, callId, [
      { itemId: 'i1', patch: { review: 'kept', text: ' Write the migration plan ' } },
      { itemId: 'i5', patch: { review: 'dropped' } }
    ])
    expect(next.items[0]).toMatchObject({ review: 'kept', text: 'Write the migration plan' })
    expect(next.items[4].review).toBe('dropped')
    await expect(
      reviewCallItems(root, callId, [{ itemId: 'i9', patch: { review: 'kept' } }])
    ).rejects.toThrow('No item "i9"')
  })
})

describe('applyCall', () => {
  it('sends each kept item where it belongs, once, and writes the notes', async () => {
    await expect(applyCall(root, callId, listRepos)).rejects.toThrow('Keep at least one item')
    await reviewCallItems(
      root,
      callId,
      ['i1', 'i2', 'i3', 'i4'].map((itemId) => ({ itemId, patch: { review: 'kept' as const } }))
    )

    const result = await applyCall(root, callId, listRepos)
    expect(result.applied).toBe(4)
    expect(fake.created).toEqual([
      expect.objectContaining({
        sourceId: 'repo-1',
        title: 'Write the plan',
        due: '2026-12-18',
        labels: ['call']
      })
    ])
    expect(fake.comments).toEqual([expect.objectContaining({ sourceId: 'repo-1', id: '12' })])
    expect(fake.comments[0].body).toContain(`forca://call/${callId}#t-17`)
    expect(fake.decisions).toEqual([
      expect.objectContaining({ title: 'We drop Redis', date: '2026-12-15' })
    ])
    expect(fake.decisions[0].text).toContain('status: current')

    const applied = Object.fromEntries(
      result.extract.items.map((entry) => [entry.id, entry.applied?.target ?? null])
    )
    expect(applied).toEqual({ i1: 'task', i2: 'comment', i3: 'decision', i4: 'notes', i5: null })
    const notes = await readFile(result.notesPath, 'utf8')
    expect(notes).toContain('Dan checks invoices (Dan)')
    expect(notes).toContain('→ FOR-101')
    expect((await readCall(root, callId)).meta.state).toBe('applied')

    // Again: nothing new goes out.
    await expect(applyCall(root, callId, listRepos)).resolves.toMatchObject({ applied: 0 })
    expect(fake.created).toHaveLength(1)
  })

  it("makes tasks of others' items when the project says so", async () => {
    await updateCallsConfig(root, { repoId: 'repo-1', project: { othersItems: 'tasks' } })
    await reviewCallItems(root, callId, [{ itemId: 'i4', patch: { review: 'kept' } }])
    await applyCall(root, callId, listRepos)
    expect(fake.created[0]).toMatchObject({ title: 'Dan checks invoices' })
  })

  it('keeps what went out when a later item fails', async () => {
    fake.failOn = 'Dan'
    await updateCallsConfig(root, { repoId: 'repo-1', project: { othersItems: 'tasks' } })
    await reviewCallItems(
      root,
      callId,
      ['i1', 'i4'].map((itemId) => ({ itemId, patch: { review: 'kept' as const } }))
    )
    await expect(applyCall(root, callId, listRepos)).rejects.toThrow('tracker down')
    const saved = await readCallExtract(root, callId)
    expect(saved?.items[0].applied?.ref).toBe('FOR-101')
    expect(saved?.items[3].applied).toBeNull()
  })

  it('puts everything in the notes for a call that is yours', async () => {
    const { updateCall } = await import('./calls-store')
    await updateCall(root, callId, { owner: 'you' })
    await reviewCallItems(root, callId, [{ itemId: 'i1', patch: { review: 'kept' } }])
    const result = await applyCall(root, callId, listRepos)
    expect(fake.created).toHaveLength(0)
    expect(result.extract.items[0].applied?.target).toBe('notes')
  })
})
