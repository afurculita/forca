// Forca fork: reads a live tab (page, terminal, file, diff) into the floating tab chat's context
// (fleet/plans/tab-chat.md, step 1). Every reader gives up quietly: a tab it cannot read still
// sends its title and location.
import type * as Monaco from 'monaco-editor'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { editorModelRegistry } from '@/lib/editor/monaco/editor-model-registry'
import { readTerminalContextText } from '@/lib/agent-session/context/terminal-context-text'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TabChatContext, TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { readingContextText, readingSelection } from '../reading/reading-context-text'
import { useReading } from '../reading/reading-store'
import { readVideoAskContext } from '../video/video-ask-read'
import { getTabChatTerminal } from './tab-chat-terminal-registry'
import { PDF_BYTES_SCRIPT, cachedPdfText, pdfTextFromDataUrl } from './tab-page-pdf-text'
import {
  diffContext,
  fileContext,
  pageContext,
  terminalContext,
  unifiedDiffFromLineChanges
} from './tab-context-build'

const READ_TIMEOUT_MS = 3000
/** A PDF is downloaded and read before the chat can answer: give it longer. */
const PDF_READ_TIMEOUT_MS = 20_000

/** The chat kind of a tab, or null for tabs the floating chat does not cover (chats, rooms…). */
export function tabChatKind(
  tab: Pick<Tab, 'contentType' | 'viewMode'> | null | undefined
): TabChatKind | null {
  switch (tab?.contentType) {
    case 'browser':
      return 'page'
    case 'terminal':
      return tab.viewMode === 'chat' ? null : 'terminal'
    case 'editor':
      return 'file'
    case 'diff':
      return 'diff'
    default:
      return null
  }
}

export function tabTitle(tab: Tab): string {
  return tab.customLabel ?? tab.generatedLabel ?? tab.label
}

function withTimeout<T>(promise: Promise<T>, fallback: T, ms = READ_TIMEOUT_MS): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))
  ])
}

/** A PDF shown in Chromium's viewer has no page text: read the file itself. '' when not a PDF. */
async function readPdfText(webview: Electron.WebviewTag, url: string): Promise<string> {
  const cached = cachedPdfText(url)
  if (cached !== undefined) {
    return cached
  }
  return withTimeout(
    (async () => {
      const dataUrl: unknown = await webview.executeJavaScript(PDF_BYTES_SCRIPT)
      return typeof dataUrl === 'string' ? pdfTextFromDataUrl(url, dataUrl) : ''
    })(),
    '',
    PDF_READ_TIMEOUT_MS
  )
}

const PAGE_SCRIPT = `(() => ({
  text: document.body ? document.body.innerText : '',
  selection: String(window.getSelection ? window.getSelection() : '')
}))()`

/** The page a browser tab shows, or null. */
export function tabActivePageId(state: AppState, tab: Tab): string | null {
  const workspace = (state.browserTabsByWorktree[tab.worktreeId] ?? []).find(
    (candidate) => candidate.id === tab.entityId
  )
  return workspace?.activePageId ?? null
}

async function readPage(state: AppState, tab: Tab): Promise<TabChatContext> {
  const workspace = (state.browserTabsByWorktree[tab.worktreeId] ?? []).find(
    (candidate) => candidate.id === tab.entityId
  )
  const pageId = tabActivePageId(state, tab)
  const page = pageId
    ? (state.browserPagesByWorkspace[tab.entityId] ?? []).find(
        (candidate) => candidate.id === pageId
      )
    : undefined
  const url = page?.url ?? workspace?.url ?? ''
  const title = page?.title ?? workspace?.title ?? tabTitle(tab)
  // A video: its transcript with times, not the page's text (fleet/plans/youtube.md, step 3).
  const video = pageId ? await readVideoAskContext(pageId, url) : null
  if (video) {
    return video
  }
  // An open reading view is the clean article: the chat reads that, not the page's chrome.
  const reading = pageId ? useReading.getState().open[pageId] : undefined
  if (reading && pageId) {
    return pageContext({
      title,
      url,
      text: readingContextText(reading),
      selection: readingSelection(pageId)
    })
  }
  const webview = pageId ? webviewRegistry.get(pageId) : undefined
  const read = webview
    ? await withTimeout(
        webview.executeJavaScript(PAGE_SCRIPT) as Promise<{ text?: unknown; selection?: unknown }>,
        null
      )
    : null
  const text = typeof read?.text === 'string' ? read.text : ''
  return pageContext({
    title,
    url,
    text: !text.trim() && webview && url ? await readPdfText(webview, url) : text,
    selection: typeof read?.selection === 'string' ? read.selection : null
  })
}

async function readTerminal(state: AppState, tab: Tab): Promise<TabChatContext> {
  const terminal = getTabChatTerminal(tab.id)
  const ptyId = state.ptyIdsByTabId[tab.id]?.[0]
  const fallbackCwd = findWorktreeById(state, tab.worktreeId)?.path ?? ''
  const cwd = ptyId ? await withTimeout(window.api.pty.getCwd(ptyId), fallbackCwd) : fallbackCwd
  return terminalContext({
    title: tabTitle(tab),
    cwd: cwd || fallbackCwd,
    text: terminal ? readTerminalContextText(terminal) : '',
    selection: terminal?.getSelection() ?? null
  })
}

/** The group body the tab shows in: editors sit over it (anchored), not inside it. */
function groupBodyRect(groupId: string): DOMRect | null {
  const body = document.querySelector<HTMLElement>(
    `[data-tab-group-body-id="${CSS.escape(groupId)}"]`
  )
  const rect = body?.getBoundingClientRect()
  return rect && rect.width > 0 && rect.height > 0 ? rect : null
}

function showsInside(node: HTMLElement, rect: DOMRect): boolean {
  if (!node.isConnected) {
    return false
  }
  const box = node.getBoundingClientRect()
  if (box.width === 0 || box.height === 0) {
    return false
  }
  const x = box.left + box.width / 2
  const y = box.top + Math.min(box.height, 40) / 2
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

function visibleCodeEditor(groupId: string): Monaco.editor.ICodeEditor | null {
  const registry = editorModelRegistry.get()
  const rect = groupBodyRect(groupId)
  if (!registry || !rect) {
    return null
  }
  const insideDiffs = new Set<Monaco.editor.ICodeEditor>()
  for (const diff of registry.editor.getDiffEditors()) {
    insideDiffs.add(diff.getOriginalEditor())
    insideDiffs.add(diff.getModifiedEditor())
  }
  const candidates = registry.editor
    .getEditors()
    .filter((editor) => !insideDiffs.has(editor) && editor.getModel() !== null)
    .filter((editor) => {
      const node = editor.getContainerDomNode()
      return showsInside(node, rect)
    })
  return candidates.find((editor) => editor.hasTextFocus()) ?? candidates[0] ?? null
}

function visibleDiffEditors(groupId: string): Monaco.editor.IDiffEditor[] {
  const registry = editorModelRegistry.get()
  const rect = groupBodyRect(groupId)
  if (!registry || !rect) {
    return []
  }
  return registry.editor
    .getDiffEditors()
    .filter((diff) => showsInside(diff.getContainerDomNode(), rect))
}

function openFileFor(state: AppState, tab: Tab): AppState['openFiles'][number] | undefined {
  return state.openFiles.find((file) => file.id === tab.entityId)
}

function readFile(state: AppState, tab: Tab): TabChatContext {
  const file = openFileFor(state, tab)
  const editor = visibleCodeEditor(tab.groupId)
  const model = editor?.getModel() ?? null
  const range = editor?.getSelection() ?? null
  const selected = model && range && !range.isEmpty() ? model.getValueInRange(range) : ''
  return fileContext({
    title: tabTitle(tab),
    path: file?.relativePath ?? file?.filePath ?? tab.entityId,
    language: file?.language ?? model?.getLanguageId() ?? '',
    text: model?.getValue() ?? '',
    selection:
      selected && range
        ? { startLine: range.startLineNumber, endLine: range.endLineNumber, text: selected }
        : null
  })
}

function readDiff(state: AppState, tab: Tab): TabChatContext {
  const file = openFileFor(state, tab)
  const diffs = visibleDiffEditors(tab.groupId)
  const parts: string[] = []
  let selection = ''
  for (const diff of diffs) {
    const model = diff.getModel()
    const changes = diff.getLineChanges()
    if (!model || !changes || changes.length === 0) {
      continue
    }
    const text = unifiedDiffFromLineChanges(
      model.original.getValue(),
      model.modified.getValue(),
      changes
    )
    parts.push(diffs.length > 1 ? `--- ${model.modified.uri.path}\n${text}` : text)
    const modified = diff.getModifiedEditor()
    const range = modified.getSelection()
    if (!selection && range && !range.isEmpty()) {
      selection = model.modified.getValueInRange(range)
    }
  }
  return diffContext({
    title: tabTitle(tab),
    path: file?.relativePath ?? file?.filePath ?? tab.entityId,
    diff: parts.join('\n\n'),
    selection
  })
}

/** Reads the tab now. Null for a tab the floating chat does not cover. */
export async function readTabChatContext(tab: Tab): Promise<TabChatContext | null> {
  const state = useAppStore.getState()
  switch (tabChatKind(tab)) {
    case 'page':
      return readPage(state, tab)
    case 'terminal':
      return readTerminal(state, tab)
    case 'file':
      return readFile(state, tab)
    case 'diff':
      return readDiff(state, tab)
    default:
      return null
  }
}
