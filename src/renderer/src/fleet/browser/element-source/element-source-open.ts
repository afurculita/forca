import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { scheduleEditorLineReveal } from '@/store/slices/editor/focus/editor-focus-reveal'
import { detectLanguage } from '../../../../../shared/editor-language/editor-language-detect'
import { relativePathInsideRoot } from '../../../../../shared/file-access/cross-platform-path'
import type {
  FleetElementSourceLocation,
  FleetElementSourcePickedEvent
} from '../../../../../shared/fleet/element-source'

// Forca fork (LOCAL-267): main tells this window the person Option+clicked an element on a
// local page (src/main/fleet/browser/element-source.ts). Open the file that made it, at its line,
// in the page's own workspace; when the page gives no source, say so and name the component.

function findPage(browserPageId: string): { worktreeId: string } | null {
  for (const pages of Object.values(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === browserPageId)
    if (page) {
      return page
    }
  }
  return null
}

/** Opens `filePath` (inside the worktree) in the editor and scrolls to the line. */
function openAt(
  worktreeId: string,
  worktreePath: string,
  filePath: string,
  at: FleetElementSourceLocation
): string {
  const store = useAppStore.getState()
  const relativePath = relativePathInsideRoot(worktreePath, filePath) ?? filePath
  const language = detectLanguage(relativePath)
  const opened = store.openFile(
    { filePath, relativePath, worktreeId, language, mode: 'edit' },
    { requireSelectionForResult: true }
  )
  const reveal = (fileId: string | undefined): void => {
    if (!fileId) {
      return
    }
    if (language === 'markdown') {
      store.setMarkdownViewMode(fileId, 'source')
    }
    scheduleEditorLineReveal(useAppStore.getState, filePath, at.line, at.column, fileId)
  }
  if (typeof opened === 'string') {
    reveal(opened)
  } else {
    void opened.then(reveal)
  }
  return relativePath
}

function sayNoSource(component: string | null): void {
  toast(translate('fleet.elementSource.noSource', 'No source found for this element.'), {
    description: component
      ? translate('fleet.elementSource.component', 'Component: {{name}}', { name: component })
      : translate(
          'fleet.elementSource.noSourceHelp',
          'The page did not say which file made it. A dev build of React, Vue or Svelte does.'
        )
  })
}

export async function openPickedElementSource(event: FleetElementSourcePickedEvent): Promise<void> {
  const page = findPage(event.browserPageId)
  if (!page) {
    return
  }
  const { source, component } = event.pick
  const worktree = useAppStore.getState().getKnownWorktreeById(page.worktreeId)
  const api = window.api.fleet?.elementSource
  const filePath =
    source && worktree && api
      ? await api.resolve(worktree.path, source.file).catch(() => null)
      : null
  if (!source || !worktree || !filePath) {
    sayNoSource(component)
    return
  }
  const relativePath = openAt(page.worktreeId, worktree.path, filePath, source)
  toast.success(
    translate('fleet.elementSource.opened', 'Opened {{file}}:{{line}}', {
      file: relativePath,
      line: source.line
    })
  )
}

/** Listens for picks from main. Called once when the window starts. */
export function registerFleetElementSource(): () => void {
  const api = window.api.fleet?.elementSource
  if (!api) {
    return () => {}
  }
  return api.onPicked((event) => void openPickedElementSource(event))
}
