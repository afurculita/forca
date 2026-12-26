// Forca fork (FOR-546): the plan file a goal's description names ("Plan: fleet/plans/x.md") and its
// sibling mockups folder, opened in the workspace's editor (local, remote or folder workspace).
import { useEffect, useState } from 'react'
import { appStoreActions } from '@/store/actions'
import { detectLanguage } from '../../../../../../../shared/editor-language/editor-language-detect'
import { planPathIn } from '../../../../../../../shared/fleet/trackers/phase-start'
import {
  designWorkspacePath,
  readDesignFile,
  resolveDesignWorkspace
} from '../../../../design/design-workspace-files'
import { mockupsPathOf } from './plan-model'

export type PlanFiles = {
  plan: string | null
  /** Set once the mockups page is known to exist. */
  mockups: string | null
  open: (relativePath: string) => void
}

function openInEditor(worktreeId: string, relativePath: string): void {
  const workspace = resolveDesignWorkspace(worktreeId)
  if (!workspace) {
    return
  }
  appStoreActions.openFile(
    {
      filePath: designWorkspacePath(workspace, relativePath),
      relativePath,
      worktreeId,
      language: detectLanguage(relativePath),
      mode: 'edit'
    },
    { preview: false, focusEditor: true }
  )
}

export function usePlanFiles(worktreeId: string, description: string): PlanFiles {
  const plan = planPathIn(description)
  const [mockups, setMockups] = useState<{ for: string; path: string | null } | null>(null)

  useEffect(() => {
    if (!plan) {
      return
    }
    let live = true
    const path = mockupsPathOf(plan)
    const workspace = resolveDesignWorkspace(worktreeId)
    void (workspace ? readDesignFile(workspace, path) : Promise.resolve(null)).then((text) => {
      if (live) {
        setMockups({ for: plan, path: text === null ? null : path })
      }
    })
    return () => {
      live = false
    }
  }, [plan, worktreeId])

  return {
    plan,
    mockups: mockups && mockups.for === plan ? mockups.path : null,
    open: (relativePath) => openInEditor(worktreeId, relativePath)
  }
}
