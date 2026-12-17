// Forca fork: the floating chat's "/" menu: one-tap questions that fit each kind of tab.
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'

export type QuickAction = {
  id: string
  /** i18n key for the menu label. */
  labelKey: string
  /** English fallback for the menu label. */
  labelDefault: string
  /** What is asked; the tab's content goes with it as usual. */
  prompt: string
}

const SELECTION: QuickAction = {
  id: 'explain-selection',
  labelKey: 'fleet.tabChat.actions.explainSelection',
  labelDefault: 'Explain the selection',
  prompt: 'Explain the selected part in plain words.'
}

const ACTIONS: Record<TabChatKind, readonly QuickAction[]> = {
  page: [
    {
      id: 'summarize',
      labelKey: 'fleet.tabChat.actions.summarize',
      labelDefault: 'Summarize',
      prompt: 'Summarize this page in 3 to 5 short bullet points.'
    },
    {
      id: 'key-facts',
      labelKey: 'fleet.tabChat.actions.keyFacts',
      labelDefault: 'Key facts and numbers',
      prompt: 'List the key facts, numbers and dates on this page.'
    },
    SELECTION,
    {
      id: 'translate',
      labelKey: 'fleet.tabChat.actions.translate',
      labelDefault: 'Translate to English',
      prompt: 'Translate the main text of this page to English.'
    }
  ],
  terminal: [
    {
      id: 'last-error',
      labelKey: 'fleet.tabChat.actions.lastError',
      labelDefault: 'Explain the last error',
      prompt: 'Explain the last error in this terminal and how to fix it.'
    },
    {
      id: 'what-happened',
      labelKey: 'fleet.tabChat.actions.whatHappened',
      labelDefault: 'What just happened?',
      prompt: 'Explain what the last commands did and what their output means.'
    },
    {
      id: 'next-command',
      labelKey: 'fleet.tabChat.actions.nextCommand',
      labelDefault: 'Suggest the next command',
      prompt: 'Suggest the next command to run here, with one line on why.'
    }
  ],
  file: [
    {
      id: 'explain-file',
      labelKey: 'fleet.tabChat.actions.explainFile',
      labelDefault: 'Explain this file',
      prompt: 'Explain what this file does and how its parts fit together.'
    },
    {
      id: 'find-bugs',
      labelKey: 'fleet.tabChat.actions.findBugs',
      labelDefault: 'Look for bugs',
      prompt: 'Look for bugs or risky code in this file. Name the lines.'
    },
    SELECTION
  ],
  diff: [
    {
      id: 'review',
      labelKey: 'fleet.tabChat.actions.review',
      labelDefault: 'Review these changes',
      prompt: 'Review these changes: bugs, risks and anything missing. Name the lines.'
    },
    {
      id: 'commit-message',
      labelKey: 'fleet.tabChat.actions.commitMessage',
      labelDefault: 'Write a commit message',
      prompt: 'Write a short commit message for these changes.'
    },
    SELECTION
  ]
}

/** The actions for a tab; "Explain the selection" only when something is selected. */
export function quickActionsFor(kind: TabChatKind, hasSelection: boolean): readonly QuickAction[] {
  return ACTIONS[kind].filter((action) => action.id !== SELECTION.id || hasSelection)
}
