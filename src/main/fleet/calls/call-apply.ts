// Forca fork: sends a call's kept items where the project's settings say (fleet/plans/calls.md,
// phase 2): tasks to the project's Local tracker, comments on the tasks it talked about, decision
// files into the project's knowledge base (written, never committed) and the rest to the notes.
// Each item is applied once; running Apply again only does what is left.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { Repo } from '../../../shared/repository/repo-types'
import {
  type CallExtract,
  type CallItem,
  type CallItemApplied,
  callItemTarget
} from '../../../shared/fleet/calls/call-items'
import { buildCallNotes, callLink, callNotesFileName } from '../../../shared/fleet/calls/call-notes'
import { type CallMeta, formatCallTime } from '../../../shared/fleet/calls/call-types'
import { callProjectSettings } from '../../../shared/fleet/calls/calls-config'
import {
  decisionFileText,
  decisionTitle
} from '../../../shared/agent-memory/agent-memory-project-knowledge'
import { parseTaskKey } from '../../../shared/fleet/trackers/task-keys'
import { agentMemoryProjectKnowledge } from '../../agent-memory/agent-memory-runtime'
import { writeFileAtomic } from '../trackers/atomic-write'
import { trackerAdapter } from '../trackers/tracker-service'
import { noteFleetTasksChanged } from '../trackers/task-change-notify'
import { CallUserError, readCall, readCallsConfig, updateCall } from './calls-store'
import { callNotesPath, readCallExtract, writeCallExtract } from './calls-extract-store'
import { CALL_TASK_TRACKER, knowledgeScopeOf, repoOf } from './call-project-context'
import { logCallOnGoals } from './call-goal-log'

export type CallApplyResult = {
  extract: CallExtract
  applied: number
  notesPath: string
  /** Goals that got a log line about this call. */
  goalsLogged: number
}

function sourceLine(meta: CallMeta, item: CallItem): string {
  const at = item.startMs === null ? '' : ` at ${formatCallTime(item.startMs)}`
  const quote = item.quote ? `\n\n> ${item.quote.replace(/\n/g, ' ')}` : ''
  return `From the call [${meta.title}](${callLink(meta.id, item.startMs)})${at}.${quote}`
}

async function applyItem(
  item: CallItem,
  target: ReturnType<typeof callItemTarget>,
  meta: CallMeta,
  repo: Repo | null,
  listRepos: () => Repo[]
): Promise<CallItemApplied | null> {
  const at = new Date().toISOString()
  if (target === 'notes' || !repo) {
    return null
  }
  if (target === 'decision') {
    const title = decisionTitle(item.text)
    const day = (meta.startedAt ?? meta.importedAt).slice(0, 10)
    const path = await agentMemoryProjectKnowledge().saveDecision(knowledgeScopeOf(repo), {
      title,
      date: day,
      text: decisionFileText({
        title,
        date: day,
        text: `${item.text}\n\n${sourceLine(meta, item)}`,
        source: callLink(meta.id, item.startMs)
      })
    })
    return { target: 'decision', ref: path, at }
  }
  const adapter = await trackerAdapter(CALL_TASK_TRACKER, listRepos)
  if (target === 'comment' && item.taskKey) {
    const key = parseTaskKey(item.taskKey)
    if (!key || !adapter.addComment) {
      return null
    }
    await adapter.addComment(repo.id, key.id, `${item.text}\n\n${sourceLine(meta, item)}`)
    return { target: 'comment', ref: item.taskKey, at }
  }
  if (!adapter.create) {
    return null
  }
  const owner = item.kind === 'others-action' && item.owner ? `Owner: ${item.owner}\n\n` : ''
  const task = await adapter.create({
    sourceId: repo.id,
    title: item.text.length > 200 ? `${item.text.slice(0, 197)}…` : item.text,
    descriptionMarkdown: `${owner}${sourceLine(meta, item)}`,
    statusId: 'todo',
    labels: ['call'],
    ...(item.due ? { due: item.due } : {})
  })
  return { target: 'task', ref: task.key, at }
}

export async function applyCall(
  root: string,
  id: string,
  listRepos: () => Repo[]
): Promise<CallApplyResult> {
  const { meta } = await readCall(root, id)
  const extract = await readCallExtract(root, id)
  if (!extract) {
    throw new CallUserError('Pull out the items first.')
  }
  const kept = extract.items.filter((item) => item.review === 'kept')
  if (kept.length === 0) {
    throw new CallUserError('Keep at least one item first.')
  }
  const repo = repoOf(listRepos(), meta.owner)
  const config = await readCallsConfig(root)
  const settings = repo ? callProjectSettings(config, repo.id) : null
  const context = {
    forProject: repo !== null,
    othersAsTasks: settings?.othersItems === 'tasks',
    decisionsToKnowledgeBase: settings?.decisions === 'knowledge-base'
  }

  let applied = 0
  let tasksChanged = false
  const sent: CallItem[] = []
  const items: CallItem[] = []
  // One at a time and saved after each: a failure part way keeps what already went out.
  for (const item of extract.items) {
    if (item.review !== 'kept' || item.applied) {
      items.push(item)
      continue
    }
    const target = callItemTarget(item, context)
    const done = await applyItem(item, target, meta, repo, listRepos).catch((cause: unknown) => {
      throw new CallUserError(
        `Stopped at "${item.text.slice(0, 60)}": ${cause instanceof Error ? cause.message : String(cause)}`
      )
    })
    const next = {
      ...item,
      applied: done ?? { target: 'notes' as const, ref: '', at: new Date().toISOString() }
    }
    items.push(next)
    sent.push(next)
    applied += 1
    tasksChanged ||= done?.target === 'task' || done?.target === 'comment'
    await writeCallExtract(root, id, {
      ...extract,
      items: [...items, ...extract.items.slice(items.length)]
    })
  }
  const next: CallExtract = { ...extract, items }

  const notes = buildCallNotes(meta, next)
  let notesPath = callNotesPath(root, id)
  if (settings?.notes === 'folder' && settings.notesFolder) {
    await mkdir(settings.notesFolder, { recursive: true })
    notesPath = join(settings.notesFolder, callNotesFileName(meta))
  }
  await writeFileAtomic(notesPath, notes)
  const finalExtract: CallExtract = {
    ...next,
    items: next.items.map((item) =>
      item.applied?.target === 'notes'
        ? { ...item, applied: { ...item.applied, ref: notesPath } }
        : item
    )
  }
  await writeCallExtract(root, id, finalExtract)
  await updateCall(root, id, { state: 'applied' })
  const goalsLogged = repo ? await logCallOnGoals(meta, sent, repo, listRepos) : 0
  if (tasksChanged || goalsLogged > 0) {
    noteFleetTasksChanged(null)
  }
  return { extract: finalExtract, applied, notesPath, goalsLogged }
}
