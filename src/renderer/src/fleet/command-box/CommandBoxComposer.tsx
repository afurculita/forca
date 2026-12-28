// Forca fork (fleet/plans/command-box.md, step 3): the chat's own input as the Start box's text
// field: @ pills, pasted images, skills, the agent's / commands, voice and many lines. The tab
// bar's plain search field stays mounted out of sight; this input types its text into it, so the
// list under the box searches as before, and hands it ↑↓ and Enter. A picked "Ask" row sends the
// message from here (command-box-composer-store.ts).
import { NativeChatPaneFileDropSurface } from '@/components/native-chat/attachments/intake/NativeChatPaneFileDropSurface'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MessageSquare, SquareTerminal, X } from 'lucide-react'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { isMacPlatform } from '@/lib/keyboard/native-chat-shortcut'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { NativeChatComposer } from '@/components/native-chat/composer/NativeChatComposer'
import type { NativeChatComposerRoom } from '@/components/native-chat/composer/native-chat-composer-types'
import type { NativeChatComposerHandle } from '@/store/native-chat/mounted-composers/native-chat-composer-handle'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { nativeChatLaunchPromptDraftScopeKey } from '@/store/native-chat/drafts/native-chat-launch-draft-source'
import {
  readNativeChatComposerDraft,
  subscribeToNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '@/store/native-chat/drafts/native-chat-composer-draft-store'
import { formatNativeChatFileReference } from '../../../../shared/native-chat/input/composer/agent-image-paste'
import type { SessionOptionsSurface } from '../../../../shared/native-chat/input/native-chat-session-options'
import type { AgentType } from '../../../../shared/agent-status/contracts/agent-status-types'
import { readAgentLaunchPreferencesForWorktree } from '@/runtime/agent-launch-settings/use-host-agent-launch-preferences'
import {
  dismissStartBox,
  noteStartBoxPick,
  setStartBoxWide,
  useStartBox
} from '../start-box/start-box-store'
import {
  clickFirstAskRow,
  selectedAgentOptionsButton,
  startBoxSearchField
} from '../start-box/start-box-keys'
import { isChildEnter } from '../start-box/start-box-pick'
import { setStartBoxInChild } from '../start-box/start-box-child'
import { commandBoxComposerKey } from './command-box-composer-keys'
import {
  attachCommandBoxComposer,
  countComposerPills,
  flatComposerText,
  setCommandBoxComposerActive,
  setCommandBoxComposerDraft,
  useCommandBoxComposer,
  takeCommandBoxLaunch
} from './command-box-composer-store'
import { useCommandBoxEntry } from './command-box-entry-row'
import { withTerminalOutput, type CommandBoxTerminalContext } from './command-box-target-model'
import { readTerminalTail, roomTerminal } from './command-box-targets'
import {
  commandBoxHistory,
  commandBoxSuggestion,
  rememberCommandBoxMessage
} from './command-box-history'
import { useSolvedBeforeSearch } from './command-box-solved-search'
import { useCommandBoxReset } from './use-command-box-reset'
import { noteCommandBoxSession } from './command-box-model-command'
import { commandBoxEnter, commandBoxSend, composerMenuOpen } from './command-box-enter'
import {
  caretAtEnd,
  holdFocusInCommandBox,
  listField,
  mirrorIntoList,
  passListFieldFocus,
  reclaimLostFocus,
  submitWhenListReady
} from './command-box-composer-dom'

const NO_OPTIONS_SURFACE: SessionOptionsSurface = {
  getSnapshot: () => [],
  setOption: async () => ({ snapshot: [] }),
  invokeAction: async () => ({ snapshot: [] }),
  subscribe: () => () => {}
}

function useDefaultAgent(worktreeId: string | null): AgentType {
  const chosen = useAppStore((state) =>
    worktreeId ? readAgentLaunchPreferencesForWorktree(state, worktreeId).defaultTuiAgent : null
  )
  return chosen && chosen !== 'blank' ? chosen : 'claude'
}

/** The text and pills now in the input, told to the list. */
function syncDraft(scopeKey: string): void {
  const draft = readNativeChatComposerDraft(scopeKey)
  setCommandBoxComposerDraft(draft.text, countComposerPills(draft.document) + draft.images.length)
  mirrorIntoList(draft.text)
  passListFieldFocus()
}

export function CommandBoxComposer(): React.JSX.Element {
  const t = useTranslate()
  const worktreeId = useAppStoreKey('activeWorktreeId') ?? null
  const agent = useDefaultAgent(worktreeId)
  const scopeKey = nativeChatLaunchPromptDraftScopeKey(worktreeId ?? '', 'forca-command-box')
  const runtimeEnvironmentId = useAppStore((state) =>
    worktreeId ? (runtimeEnvironmentIdOrLocalUnlessTwin(state, worktreeId) ?? null) : null
  )
  const entry = useCommandBoxEntry('')
  const message = entry?.query.mode === 'message'
  const empty = entry?.query.mode === 'empty'
  // A message carries the room's terminal output, shown as a pill until its × is pressed.
  const [contextOff, setContextOff] = useState(false)
  if (contextOff && empty) {
    setContextOff(false)
  }
  const room = entry?.room ?? null
  const typed = useCommandBoxComposer((state) => state.text)
  // A message with no terminal output yet looks again each second: a command run just before the
  // box opened can still be printing.
  const [recheck, setRecheck] = useState(0)
  const terminal = useMemo(
    (): CommandBoxTerminalContext | null =>
      message && worktreeId ? roomTerminal(useAppStore.getState(), worktreeId) : null,
    // Read again as the message is typed: a command can still be printing when the box opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [message, worktreeId, room?.tabId, typed, recheck]
  )
  useEffect(() => {
    if (!message || terminal) {
      return
    }
    const timer = window.setInterval(() => setRecheck((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [message, terminal])
  const attached = terminal && !contextOff ? terminal : null
  // The grey suggestion: a message sent before that starts with what is typed. Tab takes it.
  const pills = useCommandBoxComposer((state) => state.pills)
  const suggestion = commandBoxSuggestion(typed, commandBoxHistory(), pills)
  // "Solved before": memory searched for a question, a moment after typing stops.
  useSolvedBeforeSearch(message && pills === 0 ? typed : '', worktreeId)
  const attachedRef = useRef(attached)
  attachedRef.current = attached
  // `@` lists the workspace's open chats with its files; a picked one becomes "Send to".
  const chats = entry?.chats
  const mentionRoom = useMemo(
    (): NativeChatComposerRoom | undefined =>
      chats?.length
        ? {
            mentions: chats.map((chat) => ({
              name: chat.name,
              recentKey: chat.chat,
              icon: <MessageSquare className="size-3.5 text-muted-foreground" aria-hidden="true" />
            })),
            placeholder: '',
            withFiles: true
          }
        : undefined,
    [chats]
  )
  // Esc clears the text by starting a fresh input on the cleared draft.
  const [generation, setGeneration] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const listSlot = useStartBox((state) => state.listSlot)
  const handleRef = useRef<NativeChatComposerHandle | null>(null)

  // A search left in the box last time starts over; an unsent message stays.
  const [startScope] = useState(() => {
    const left = readNativeChatComposerDraft(scopeKey)
    const keep =
      countComposerPills(left.document) + left.images.length > 0 ||
      left.text.includes('\n') ||
      left.text.trim().split(/\s+/).length >= 4
    if (left.text && !keep) {
      updateNativeChatComposerDraft(scopeKey, { text: '', images: [] }, 'immediate')
    }
    return scopeKey
  })

  useEffect(() => {
    setCommandBoxComposerActive(true)
    syncDraft(scopeKey)
    const stop = subscribeToNativeChatComposerDraft(scopeKey, () => syncDraft(scopeKey))
    // Why also watch the screen: a launch draft moves to a new key on its first write, so the
    // subscription above stops hearing it. Reading the draft follows the move.
    let frame = 0
    const observer = new MutationObserver(() => {
      // Right away: frames keep being put off while the list redraws.
      reclaimLostFocus()
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => syncDraft(scopeKey))
    })
    if (wrapperRef.current) {
      observer.observe(wrapperRef.current, { subtree: true, childList: true, characterData: true })
    }
    // The tab bar's field loads after the box opens, often after the first keys: fill it then.
    if (listSlot) {
      observer.observe(listSlot, { subtree: true, childList: true })
    }
    return () => {
      stop()
      observer.disconnect()
      cancelAnimationFrame(frame)
      setCommandBoxComposerActive(false)
    }
  }, [scopeKey, startScope, listSlot])

  // The hidden field still takes focus when the tab bar or ⇧Enter hands it back: pass it on.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent): void => {
      const field = startBoxSearchField(event.target)
      // Any search field in the list: while the list redraws, an old and a new one can both be there.
      if (field && useStartBox.getState().listSlot?.contains(field)) {
        passListFieldFocus()
        holdFocusInCommandBox()
      }
    }
    document.addEventListener('focusin', onFocusIn, true)
    return () => document.removeEventListener('focusin', onFocusIn, true)
  }, [])

  // Only a new input takes the cursor. The input hands over a new handle whenever its state
  // changes (⌘A selecting the text, say); focusing again then would drop the selection.
  const focusOnAttach = useRef(true)
  const attach = useCallback((handle: NativeChatComposerHandle | null): void => {
    handleRef.current = handle
    attachCommandBoxComposer(handle)
    if (handle && focusOnAttach.current) {
      focusOnAttach.current = false
      handle.focus({ caretAtEnd: true })
    }
  }, [])
  // Empties the input: a new one takes the cursor (Esc with text, a `/model` pick).
  const clearInput = useCallback((): void => {
    updateNativeChatComposerDraft(scopeKey, { text: '', images: [] }, 'immediate')
    handleRef.current = null
    focusOnAttach.current = true
    setGeneration((value) => value + 1)
  }, [scopeKey])
  useCommandBoxReset(clearInput)
  useEffect(() => () => attachCommandBoxComposer(null), [])

  const transport = useMemo((): NativeChatStructuredComposerTransport => {
    noteCommandBoxSession(scopeKey)
    return {
      capturePresentation: () => () => true,
      // Agent commands go to the agent in its first prompt, as typed.
      dispatchCommand: async () => ({ handled: false, accepted: false, error: null }),
      send: (text, _attachments, request) => {
        const launch = takeCommandBoxLaunch()
        if (!launch) {
          return false
        }
        // A launch carries text: picked skills go by their files, as in the agent setup panel.
        const skills = request?.skills ?? []
        const prompt = skills.length
          ? `${text}\n\nUse these selected skill files:\n${skills
              .map(({ name, path }) => `${name}: ${formatNativeChatFileReference(path)}`)
              .join('\n')}`
          : text
        rememberCommandBoxMessage(flatComposerText(text))
        const context = attachedRef.current
        const result = launch(
          context && worktreeId
            ? withTerminalOutput(prompt, context.name, readTerminalTail(worktreeId, context.tabId))
            : prompt
        )
        return result instanceof Promise ? result : result !== false
      },
      optionsSurface: NO_OPTIONS_SURFACE,
      optionSnapshot: [],
      acceptsImages: false,
      ...(worktreeId ? { worktreeId } : {}),
      onError: () => {},
      runtime: runtimeEnvironmentId ? 'remote' : 'local',
      sessionId: scopeKey,
      runtimeEnvironmentId,
      ...(runtimeEnvironmentId ? { sessionPending: true } : {})
    }
  }, [runtimeEnvironmentId, scopeKey, worktreeId])
  const launchPrompt = useMemo(
    () => ({
      onEmptySubmit: () => {},
      placeholder: t('fleet.startBox.placeholder', 'Start a task, open a URL or file…')
    }),
    [t]
  )

  // The text the user last arrowed through the list for; Enter runs the picked row only for it.
  const arrowedFor = useRef<string | null>(null)
  const onKeyDownCapture = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (isImeOwnedKeyboardEvent(event.nativeEvent)) {
      return
    }
    const text = readNativeChatComposerDraft(scopeKey).text
    // ⌃Enter: the text goes to an agent in a new child workspace (fleet/plans/child-workspaces.md),
    // from the first "Ask" row, as from the plain field.
    if (text.trim() && isChildEnter(event, isMacPlatform())) {
      event.preventDefault()
      event.stopPropagation()
      mirrorIntoList(text)
      setStartBoxInChild(true)
      noteStartBoxPick({ newRoom: false })
      if (!clickFirstAskRow(useStartBox.getState().listSlot)) {
        setStartBoxInChild(false)
      }
      return
    }
    // → at the end of the text opens the selected agent's options, as in the plain field.
    if (
      event.key === 'ArrowRight' &&
      !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) &&
      caretAtEnd(wrapperRef.current?.querySelector('[contenteditable="true"]') ?? null)
    ) {
      const slot = useStartBox.getState().listSlot
      const options = slot ? selectedAgentOptionsButton(slot) : null
      if (options && options.getAttribute('aria-expanded') !== 'true') {
        event.preventDefault()
        event.stopPropagation()
        options.click()
        return
      }
    }
    const action = commandBoxComposerKey(event, {
      pickerOpen: composerMenuOpen(wrapperRef.current),
      message,
      text,
      mac: isMacPlatform(),
      wide: useStartBox.getState().wide,
      suggestion: suggestion !== null
    })
    if (action === 'composer') {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const field = listField()
    switch (action) {
      case 'move':
        // An arrow picks a row on purpose: Enter then runs that row, for this text.
        arrowedFor.current = text
        field?.dispatchEvent(
          new KeyboardEvent('keydown', { key: event.key, bubbles: true, cancelable: true })
        )
        return
      case 'submit':
        // Enter never does nothing: a message starts a new chat even before the list is ready.
        mirrorIntoList(text)
        noteStartBoxPick({ newRoom: event.altKey, background: false })
        commandBoxEnter({ text, message, arrowed: arrowedFor.current === text })
        return
      case 'background':
        mirrorIntoList(text)
        noteStartBoxPick({ newRoom: event.altKey, background: true })
        submitWhenListReady()
        return
      case 'send':
        // The first "Ask" row sends the text, whatever row is selected; else a new chat.
        mirrorIntoList(text)
        noteStartBoxPick({ newRoom: false })
        commandBoxSend(text)
        return
      case 'clear':
        clearInput()
        return
      case 'dismiss':
        dismissStartBox()
        return
      case 'narrow':
        setStartBoxWide(false)
        return
      case 'accept': {
        // The rest of the suggestion goes in at the caret, which sits at the end while typing.
        const now = commandBoxSuggestion(text, commandBoxHistory(), pills)
        if (now) {
          handleRef.current?.insertTypedText(now.slice(text.length))
        }
      }
    }
  }

  return (
    <div
      ref={wrapperRef}
      data-testid="command-box-composer"
      // Its @ and / menus open below it: there's no room above the top of the sidebar.
      // min-w-24: the always-there image row is full width, so the text must wrap below it, not shrink to 0.
      data-composer-menus-below=""
      className="shrink-0 px-1.5 pt-1.5 [&_.native-chat-composer]:max-w-none [&_.group\/suggestion]:min-w-24"
      onKeyDownCapture={onKeyDownCapture}
    >
      {/* A file dropped on the box attaches to its message, as in a chat (the input alone has no drop target). */}
      <NativeChatPaneFileDropSurface className="relative">
        <NativeChatComposer
          key={generation}
          ref={attach}
          terminalTabId={scopeKey}
          paneKey={scopeKey}
          draftScopeKey={scopeKey}
          targetPtyId={null}
          agent={agent}
          canSend
          structuredTransport={transport}
          launchPrompt={launchPrompt}
          room={mentionRoom}
        />
      </NativeChatPaneFileDropSurface>
      {suggestion ? (
        <div
          data-testid="command-box-ghost"
          className="truncate px-1 pt-1 text-[11.5px] text-muted-foreground"
          title={t('fleet.commandBox.ghost', 'Tab fills in a message you sent before')}
        >
          <kbd className="me-1.5 rounded border border-foreground/15 px-1 font-sans text-[10px]">
            ⇥
          </kbd>
          {typed}
          <span className="font-medium text-foreground/70">{suggestion.slice(typed.length)}</span>
        </div>
      ) : null}
      {attached ? (
        <div className="flex px-0.5 pt-1" data-testid="command-box-context">
          <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md border border-foreground/10 bg-foreground/[0.06] py-0.5 ps-1.5 pe-0.5 text-[11px] text-muted-foreground">
            <SquareTerminal className="size-3 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">
              {t('fleet.commandBox.context.terminal', 'Output of {{name}}', {
                name: attached.name
              })}
            </span>
            <button
              type="button"
              className="shrink-0 rounded p-0.5 hover:bg-foreground/10 hover:text-foreground"
              aria-label={t('fleet.commandBox.context.remove', 'Leave out the terminal output')}
              title={t('fleet.commandBox.context.remove', 'Leave out the terminal output')}
              // A click keeps the caret in the message; Tab still reaches the button.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setContextOff(true)
                handleRef.current?.focus({ caretAtEnd: true })
              }}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        </div>
      ) : null}
    </div>
  )
}
