import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { basename } from '@/lib/path'
import { readNativeChatVisualFile } from '@/components/native-chat/media/visuals/native-chat-visual-read-client'
import type { NativeChatVisualOwner } from '@/components/native-chat/media/visuals/native-chat-visual-owner'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import type { DesignKind } from '../../../../../shared/fleet/design/design-artifact'
import { createDesign, openDesignTab } from '../design-actions'

function reportFailure(error: unknown, fallback: string): void {
  toast.error(error instanceof Error && error.message ? error.message : fallback)
}

/** A new, empty design in the active workspace; it opens on the brief composer. */
export async function newDesignInActiveWorkspace(kind: DesignKind = 'prototype'): Promise<void> {
  const worktreeId = useAppStore.getState().activeWorktreeId
  if (!worktreeId) {
    toast.error('Open a workspace first.')
    return
  }
  try {
    const { workspace, slug } = await createDesign({
      worktreeId,
      title: 'Untitled design',
      kind,
      source: { type: 'brief' }
    })
    openDesignTab(workspace, slug)
  } catch (error) {
    reportFailure(error, 'Could not create the design.')
  }
}

function titleFromVisual(title: string | null, file: string): string {
  if (title?.trim()) {
    return title.trim()
  }
  return basename(file)
    .replace(/\.html?$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b[0-9a-f]{3,}\b/gi, '')
    .trim()
}

/** Copies a chat visual into the chat's workspace as a design artifact and opens it. */
export async function openChatVisualAsDesign(
  owner: NativeChatVisualOwner,
  file: string,
  title: string | null
): Promise<void> {
  try {
    const outcome = await readNativeChatVisualFile({
      target: owner.target,
      sessionId: owner.sessionId,
      file
    })
    if (!outcome.ok) {
      toast.error('Could not read this visual.')
      return
    }
    const { workspace, slug } = await createDesign({
      worktreeId: owner.worktreeId,
      runtimeEnvironmentId: runtimeTargetEnvironmentId(owner.target),
      title: titleFromVisual(title, file) || 'Design from chat',
      kind: 'prototype',
      source: { type: 'chat-visual', file },
      html: outcome.document.html
    })
    openDesignTab(workspace, slug)
    toast.success(`Saved as design/${slug}/ in this workspace.`)
  } catch (error) {
    reportFailure(error, 'Could not turn this visual into a design.')
  }
}
