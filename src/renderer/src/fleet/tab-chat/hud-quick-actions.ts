// Forca fork: the floating chat's "/" menu: one-tap questions that fit each kind of tab.
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'

export type QuickAction = {
  id: string
  /** i18n key and English fallback for the menu label. */
  label: readonly [string, string]
  /** What is asked; the tab's content goes with it as usual. */
  prompt: string
}

const SELECTION: QuickAction = {
  id: 'explain-selection',
  label: ['fleet.tabChat.actions.explainSelection', 'Explain the selection'],
  prompt: 'Explain the selected part in plain words.'
}

const ACTIONS: Record<TabChatKind, readonly QuickAction[]> = {
  page: [
    {
      id: 'summarize',
      label: ['fleet.tabChat.actions.summarize', 'Summarize'],
      prompt: 'Summarize this page in 3 to 5 short bullet points.'
    },
    {
      id: 'key-facts',
      label: ['fleet.tabChat.actions.keyFacts', 'Key facts and numbers'],
      prompt: 'List the key facts, numbers and dates on this page.'
    },
    SELECTION,
    {
      id: 'translate',
      label: ['fleet.tabChat.actions.translate', 'Translate to English'],
      prompt: 'Translate the main text of this page to English.'
    }
  ],
  terminal: [
    {
      id: 'last-error',
      label: ['fleet.tabChat.actions.lastError', 'Explain the last error'],
      prompt: 'Explain the last error in this terminal and how to fix it.'
    },
    {
      id: 'what-happened',
      label: ['fleet.tabChat.actions.whatHappened', 'What just happened?'],
      prompt: 'Explain what the last commands did and what their output means.'
    },
    {
      id: 'next-command',
      label: ['fleet.tabChat.actions.nextCommand', 'Suggest the next command'],
      prompt: 'Suggest the next command to run here, with one line on why.'
    }
  ],
  file: [
    {
      id: 'explain-file',
      label: ['fleet.tabChat.actions.explainFile', 'Explain this file'],
      prompt: 'Explain what this file does and how its parts fit together.'
    },
    {
      id: 'find-bugs',
      label: ['fleet.tabChat.actions.findBugs', 'Look for bugs'],
      prompt: 'Look for bugs or risky code in this file. Name the lines.'
    },
    SELECTION
  ],
  diff: [
    {
      id: 'review',
      label: ['fleet.tabChat.actions.review', 'Review these changes'],
      prompt: 'Review these changes: bugs, risks and anything missing. Name the lines.'
    },
    {
      id: 'commit-message',
      label: ['fleet.tabChat.actions.commitMessage', 'Write a commit message'],
      prompt: 'Write a short commit message for these changes.'
    },
    SELECTION
  ]
}

/** The actions for a tab; "Explain the selection" only when something is selected. */
export function quickActionsFor(kind: TabChatKind, hasSelection: boolean): readonly QuickAction[] {
  return ACTIONS[kind].filter((action) => action.id !== SELECTION.id || hasSelection)
}
