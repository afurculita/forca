// Forca fork: auto-apply per project (fleet/plans/calls.md, phase 3). When a call is given to a
// project whose review is "tasks" or "all", Forca pulls out the items and sends the allowed kinds
// at once. The rest stays pending for review, as with review "always".
import type { Repo } from '../../../shared/repository/repo-types'
import { type CallItem, callItemTarget } from '../../../shared/fleet/calls/call-items'
import { callProjectSettings } from '../../../shared/fleet/calls/calls-config'
import { readCall, readCallsConfig } from './calls-store'
import { reviewCallItems } from './calls-extract-store'
import { extractCall, type CallExtractHost } from './call-extract-run'
import { applyCall, type CallApplyResult } from './call-apply'
import { repoOf } from './call-project-context'

const running = new Set<string>()

/** Starts auto-apply when the call's project asks for it. Returns false when it does not. */
export async function shouldAutoApply(root: string, id: string, repos: Repo[]): Promise<boolean> {
  const { meta } = await readCall(root, id)
  const repo = repoOf(repos, meta.owner)
  if (!repo || meta.state !== 'assigned') {
    return false
  }
  const settings = callProjectSettings(await readCallsConfig(root), repo.id)
  return settings.review !== 'always'
}

export async function autoApplyCall(
  host: CallExtractHost,
  root: string,
  id: string
): Promise<CallApplyResult | null> {
  if (running.has(id)) {
    return null
  }
  running.add(id)
  try {
    const { meta } = await readCall(root, id)
    const repo = repoOf(host.listRepos(), meta.owner)
    if (!repo) {
      return null
    }
    const settings = callProjectSettings(await readCallsConfig(root), repo.id)
    if (settings.review === 'always') {
      return null
    }
    const extract = await extractCall(host, root, id)
    const context = {
      forProject: true,
      othersAsTasks: settings.othersItems === 'tasks',
      decisionsToKnowledgeBase: settings.decisions === 'knowledge-base'
    }
    const allowed = (item: CallItem): boolean => {
      const target = callItemTarget(item, context)
      return settings.review === 'all' || target === 'task' || target === 'comment'
    }
    const keep = extract.items.filter(allowed)
    if (keep.length === 0) {
      return null
    }
    await reviewCallItems(
      root,
      id,
      keep.map((item) => ({ itemId: item.id, patch: { review: 'kept' as const } }))
    )
    return await applyCall(root, id, host.listRepos)
  } finally {
    running.delete(id)
  }
}
