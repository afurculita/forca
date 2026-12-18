// Forca fork (fleet/plans/command-box.md, step 3): the chat's own input as the Start box's text
// field: @ pills, pasted images, skills, the agent's / commands, voice and many lines. The tab
// bar's plain search field stays mounted out of sight; this input types its text into it, so the
// list under the box searches as before, and hands it ↑↓ and Enter. A picked "Ask" row sends the
// message from here (command-box-composer-store.ts).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { isMacPlatform } from '@/components/native-chat/pane/routing/native-chat-shortcut'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { NativeChatComposer } from '@/components/native-chat/composer/NativeChatComposer'
import type { NativeChatComposerHandle } from '@/components/native-chat/composer/native-chat-composer-types'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { nativeChatLaunchPromptDraftScopeKey } from '@/components/native-chat/drafts/native-chat-launch-draft-source'
import {
  readNativeChatComposerDraft,
  subscribeToNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '@/components/native-chat/drafts/native-chat-composer-draft-store'
import { formatNativeChatFileReference } from '../../../../shared/native-chat/input/composer/agent-image-paste'
import type { SessionOptionsSurface } from '../../../../shared/native-chat/input/native-chat-session-options'
import type { AgentType } from '../../../../shared/agent-status/contracts/agent-status-types'
import { readAgentLaunchPreferencesForWorktree } from '@/runtime/agent-launch-settings/use-host-agent-launch-preferences'
import { dismissStartBox, noteStartBoxPick, useStartBox } from '../start-box/start-box-store'
import { startBoxSearchField, typeIntoStartBox } from '../start-box/start-box-keys'
import { commandBoxComposerKey } from './command-box-composer-keys'
import {
  attachCommandBoxComposer,
  countComposerPills,
  flatComposerText,
  setCommandBoxComposerActive,
  setCommandBoxComposerDraft,
  takeCommandBoxLaunch
} from './command-box-composer-store'
import { useCommandBoxEntry } from './command-box-entry-row'

const NO_OPTIONS_SURFACE: SessionOptionsSurface = {
  getSnapshot: () => [],
  setOption: async () => ({ snapshot: [] }),
  invokeAction: async () => ({ snapshot: [] }),
  subscribe: () => () => {}
}

/** Marks the "Ask" rows, so ⌘Enter finds the first one in the list. */
export const COMMAND_BOX_ASK_ATTR = 'data-command-box-ask'

function useDefaultAgent(worktreeId: string | null): AgentType {
  const chosen = useAppStore((state) =>
    worktreeId ? readAgentLaunchPreferencesForWorktree(state, worktreeId).defaultTuiAgent : null
  )
  return chosen && chosen !== 'blank' ? chosen : 'claude'
}

/** The tab bar's search field the list reads, hidden under this input. */
function listField(): HTMLInputElement | null {
  return startBoxSearchField(
    useStartBox.getState().listSlot?.querySelector('input[role="combobox"]') ?? null
  )
}

function mirrorIntoList(text: string): void {
  const field = listField()
  const flat = flatComposerText(text)
  if (field && field.value !== flat) {
    typeIntoStartBox(field, flat)
  }
}

/** The text and pills now in the input, told to the list. */
function syncDraft(scopeKey: string): void {
  const draft = readNativeChatComposerDraft(scopeKey)
  setCommandBoxComposerDraft(draft.text, countComposerPills(draft.document) + draft.images.length)
  mirrorIntoList(draft.text)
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
      if (field && field === listField()) {
        handleRef.current?.focus({ caretAtEnd: true })
      }
    }
    document.addEventListener('focusin', onFocusIn, true)
    return () => document.removeEventListener('focusin', onFocusIn, true)
  }, [])

  const attach = useCallback((handle: NativeChatComposerHandle | null): void => {
    const first = handle !== null && handleRef.current === null
    handleRef.current = handle
    attachCommandBoxComposer(handle)
    if (first) {
      handle.focus({ caretAtEnd: true })
    }
  }, [])
  useEffect(() => () => attachCommandBoxComposer(null), [])

  const transport = useMemo(
    (): NativeChatStructuredComposerTransport => ({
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
        const result = launch(prompt)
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
    }),
    [runtimeEnvironmentId, scopeKey, worktreeId]
  )
  const launchPrompt = useMemo(
    () => ({
      onEmptySubmit: () => {},
      placeholder: t('fleet.startBox.placeholder', 'Start a task, open a URL or file…')
    }),
    [t]
  )

  const onKeyDownCapture = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (isImeOwnedKeyboardEvent(event.nativeEvent)) {
      return
    }
    const text = readNativeChatComposerDraft(scopeKey).text
    const action = commandBoxComposerKey(event, {
      pickerOpen:
        wrapperRef.current?.querySelector('[aria-expanded="true"][aria-controls]') != null,
      message,
      text,
      mac: isMacPlatform()
    })
    if (action === 'composer') {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const field = listField()
    switch (action) {
      case 'move':
        field?.dispatchEvent(
          new KeyboardEvent('keydown', { key: event.key, bubbles: true, cancelable: true })
        )
        return
      case 'submit':
      case 'background':
        mirrorIntoList(text)
        noteStartBoxPick({ newRoom: event.altKey, background: action === 'background' })
        field?.form?.requestSubmit()
        return
      case 'send': {
        // The first "Ask" row sends the text, whatever row is selected.
        const ask = useStartBox
          .getState()
          .listSlot?.querySelector(`[${COMMAND_BOX_ASK_ATTR}]`)
          ?.closest<HTMLElement>('[role="option"]')
        mirrorIntoList(text)
        noteStartBoxPick({ newRoom: false })
        ask?.click()
        return
      }
      case 'clear':
        updateNativeChatComposerDraft(scopeKey, { text: '', images: [] }, 'immediate')
        handleRef.current = null
        setGeneration((value) => value + 1)
        return
      case 'dismiss':
        dismissStartBox()
    }
  }

  return (
    <div
      ref={wrapperRef}
      data-testid="command-box-composer"
      // Its @ and / menus open below it: there's no room above the top of the sidebar.
      data-composer-menus-below=""
      className="shrink-0 px-1.5 pt-1.5 [&_.native-chat-composer]:max-w-none"
      onKeyDownCapture={onKeyDownCapture}
    >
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
      />
    </div>
  )
}
