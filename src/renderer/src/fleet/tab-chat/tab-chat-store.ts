// Forca fork: the floating tab chat's state (fleet/plans/tab-chat.md, step 2). The window belongs
// to a pane (tab group) and talks about whatever tab is active in it; each tab keeps its own
// short thread until the app quits.
import { create } from 'zustand'
import type { TabChatContext } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import {
  DEFAULT_TAB_CHAT_CHOICE,
  readTabChatChoice,
  type TabChatChoice
} from '../../../../shared/fleet/tab-chat/tab-chat-choice'
import type { TabChatThreadTurn } from './tab-chat-attachments'
import type { ChatKey } from '../chat-rooms/tab-owner-model'

export type TabChatPane = { worktreeId: string; groupId: string }
/** The chat open on one tab: it shows only while that tab is on screen in its pane. */
export type TabChatOpen = TabChatPane & { tabId: string }

export type TabChatThread = {
  turns: TabChatThreadTurn[]
  busy: boolean
  error: string | null
  /** What the last read of the tab found; null until the first read. */
  context: TabChatContext | null
  /** The person took the tab's content off (× on its chip). */
  contextOff: boolean
  /** The person took the selection off (× on its chip). */
  selectionOff: boolean
}

export type TabChatMode = 'quick' | 'agent'

/** Floating glass window, or a full-height sheet on the pane's right edge. */
export type TabChatLayout = 'float' | 'sheet'

const PREFS_KEY = 'forca.tabChat.prefs.v1'
/** Settings → Chat UI → Tab chat, kept in this window's local storage. */
export type TabChatPrefs = {
  layout: TabChatLayout
  /** Agent, model, effort, Fast and Ultracode, picked with the chat page's picker. */
  choice: TabChatChoice
  /** ✦ Ask and ⌥Space over tabs; a folded room keeps its window either way. */
  enabled: boolean
  /** Enter on an English line in a terminal asks for a command. */
  englishLine: boolean
  /** The user's own risky words: a command holding one needs Enter twice. */
  risky: string[]
}

const DEFAULT_PREFS: TabChatPrefs = {
  layout: 'float',
  choice: DEFAULT_TAB_CHAT_CHOICE,
  enabled: true,
  englishLine: true,
  risky: []
}

/** Saved prefs, with the old `model: 'haiku' | 'sonnet' | 'opus'` moved into the choice. */
export function parseTabChatPrefs(saved: unknown): TabChatPrefs {
  if (!saved || typeof saved !== 'object') {
    return DEFAULT_PREFS
  }
  const { layout, choice, model, enabled, englishLine, risky } = saved as Record<string, unknown>
  return {
    layout: layout === 'sheet' ? 'sheet' : 'float',
    choice: readTabChatChoice(choice, model),
    enabled: enabled !== false,
    englishLine: englishLine !== false,
    risky: Array.isArray(risky)
      ? risky.filter((word): word is string => typeof word === 'string')
      : []
  }
}

function readPrefs(): TabChatPrefs {
  try {
    return parseTabChatPrefs(JSON.parse(globalThis.localStorage?.getItem(PREFS_KEY) ?? 'null'))
  } catch {
    return DEFAULT_PREFS
  }
}

function savePrefs(prefs: TabChatPrefs): void {
  try {
    globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Private or full storage: the choice lasts until the app quits.
  }
}

/** Distance from the pane's bottom-right corner, in px. */
export type TabChatOffset = { right: number; bottom: number }

export const DEFAULT_TAB_CHAT_OFFSET: TabChatOffset = { right: 16, bottom: 16 }
const EMPTY_THREAD: TabChatThread = {
  turns: [],
  busy: false,
  error: null,
  context: null,
  contextOff: false,
  selectionOff: false
}

type TabChatState = TabChatPrefs & {
  open: TabChatOpen | null
  threads: Record<string, TabChatThread>
  offsets: Record<string, TabChatOffset>
  /** Room chats folded into the floating window (step 3): their pane is left out of the layout. */
  floating: Partial<Record<ChatKey, boolean>>
  /** Per workspace: a folded room chat shrunk to its pill. */
  collapsed: Record<string, boolean>
  /** Per workspace: which side of the window shows in a folded room. */
  mode: Record<string, TabChatMode>
  openFor: (open: TabChatOpen) => void
  close: () => void
  patchThread: (tabId: string, patch: Partial<TabChatThread>) => void
  setOffset: (worktreeId: string, offset: TabChatOffset) => void
  clearThread: (tabId: string) => void
  setFloating: (chat: ChatKey, on: boolean) => void
  setCollapsed: (worktreeId: string, on: boolean) => void
  setMode: (worktreeId: string, mode: TabChatMode) => void
  setPrefs: (patch: Partial<TabChatPrefs>) => void
  setLayout: (layout: TabChatLayout) => void
  setChoice: (choice: TabChatChoice) => void
}

function pickPrefs(state: TabChatPrefs): TabChatPrefs {
  const { layout, choice, enabled, englishLine, risky } = state
  return { layout, choice, enabled, englishLine, risky }
}

export const useTabChat = create<TabChatState>((set) => ({
  open: null,
  threads: {},
  offsets: {},
  floating: {},
  collapsed: {},
  mode: {},
  ...readPrefs(),
  openFor: (open) => set({ open }),
  close: () => set({ open: null }),
  patchThread: (tabId, patch) =>
    set((state) => ({
      threads: {
        ...state.threads,
        [tabId]: { ...(state.threads[tabId] ?? EMPTY_THREAD), ...patch }
      }
    })),
  setOffset: (worktreeId, offset) =>
    set((state) => ({ offsets: { ...state.offsets, [worktreeId]: offset } })),
  setFloating: (chat, on) => set((state) => ({ floating: { ...state.floating, [chat]: on } })),
  setCollapsed: (worktreeId, on) =>
    set((state) => ({ collapsed: { ...state.collapsed, [worktreeId]: on } })),
  setMode: (worktreeId, mode) => set((state) => ({ mode: { ...state.mode, [worktreeId]: mode } })),
  setPrefs: (patch) =>
    set((state) => {
      const next = { ...pickPrefs(state), ...patch }
      savePrefs(next)
      // Turning the chat off closes an open window too.
      return next.enabled ? next : { ...next, open: null }
    }),
  setLayout: (layout) => useTabChat.getState().setPrefs({ layout }),
  setChoice: (choice) => useTabChat.getState().setPrefs({ choice }),
  clearThread: (tabId) =>
    set((state) => {
      const { [tabId]: _gone, ...threads } = state.threads
      return { threads }
    })
}))

export function getTabChatThread(tabId: string): TabChatThread {
  return useTabChat.getState().threads[tabId] ?? EMPTY_THREAD
}

export function useTabChatThread(tabId: string | null): TabChatThread {
  return useTabChat((state) => (tabId ? state.threads[tabId] : undefined) ?? EMPTY_THREAD)
}
