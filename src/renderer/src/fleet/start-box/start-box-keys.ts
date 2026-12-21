// Forca fork (fleet/plans/start-box-results.md, step 2): every key and click the open Start box
// handles itself, in one place. The search field and results are the tab bar's own, so these run
// as window listeners in the capture phase, ahead of the field's own handlers.
//
//   Enter      open the selected result where the box says (under the view on screen)
//   ⌥/⌘Enter   open it in a new room
//   ⇧Enter     open it in the background: the view on screen stays, the box stays open
//   ⌃Enter     send the typed text to an agent in a new child workspace (fleet/plans/child-workspaces.md)
//   ⌥ held     the box says "Opens in a new room"
//   Esc        own list only: clear the text, then close the box
//   →          own list only: at the end of the text, open the selected agent's options
//
// A click on a result works the same way with ⌥ (new room) or ⇧ (background) held.
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { isMacPlatform } from '@/components/native-chat/pane/routing/native-chat-shortcut'
import {
  dismissStartBox,
  noteStartBoxPick,
  setStartBoxAlt,
  setStartBoxQuery
} from './start-box-store'
import { setStartBoxInChild } from './start-box-child'
import { isChildEnter, startBoxPickFor } from './start-box-pick'
import { isInAgentSetupInline } from './agent-setup-inline'
import {
  focusCommandBoxComposer,
  useCommandBoxComposer
} from '../command-box/command-box-composer-store'

/** Marks the sidebar layer that holds the own list. */
export const START_BOX_LIST_ATTR = 'data-start-box-list'
/** Marks controls in the box that open nothing, like the agent chip, so no pick is noted. */
export const START_BOX_NO_PICK_ATTR = 'data-start-box-no-pick'

/** Marks an "Ask <agent>" row's icon, so a key can find the first one in the list. */
export const START_BOX_ASK_ATTR = 'data-command-box-ask'

/** Clicks the first "Ask <agent>" row in `scope`. False when the list has none. */
export function clickFirstAskRow(scope: ParentNode | null | undefined): boolean {
  const row = scope
    ?.querySelector(`[${START_BOX_ASK_ATTR}="agent"]`)
    ?.closest<HTMLElement>('[role="option"]')
  if (!row) {
    return false
  }
  row.click()
  return true
}

function inBox(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest(`[role="menu"], [${START_BOX_LIST_ATTR}]`) !== null &&
    target.closest(`[${START_BOX_NO_PICK_ATTR}]`) === null &&
    !isInAgentSetupInline(target)
  )
}

function inList(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>(`[${START_BOX_LIST_ATTR}]`) : null
}

/** The box's search field, not an agent options panel's model search (also a combobox). */
export function startBoxSearchField(target: EventTarget | null): HTMLInputElement | null {
  return target instanceof HTMLInputElement &&
    target.getAttribute('role') === 'combobox' &&
    !isInAgentSetupInline(target)
    ? target
    : null
}

function isResultRow(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[role="option"]') !== null
}

/** Sets a React-owned text field's value the way typing does, so its own change handler runs. */
export function typeIntoStartBox(field: HTMLInputElement, value: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

/** The › of the selected result, when that result is an agent with options. */
export function selectedAgentOptionsButton(list: ParentNode): HTMLButtonElement | null {
  const row = list.querySelector('[role="option"][aria-selected="true"]')
  return (
    row
      ?.closest('[data-agent-launch-row]')
      ?.querySelector<HTMLButtonElement>('button[aria-label][aria-expanded]') ?? null
  )
}

function stop(event: Event): void {
  event.preventDefault()
  event.stopPropagation()
}

/** The own list's Esc and →. True when the key was handled. */
function ownListKey(event: KeyboardEvent, field: HTMLInputElement, list: HTMLElement): boolean {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false
  }
  if (event.key === 'Escape') {
    stop(event)
    if (field.value) {
      typeIntoStartBox(field, '')
    } else {
      dismissStartBox()
    }
    return true
  }
  const atEnd =
    field.selectionStart === field.value.length && field.selectionEnd === field.value.length
  const options = event.key === 'ArrowRight' && atEnd ? selectedAgentOptionsButton(list) : null
  if (options && options.getAttribute('aria-expanded') !== 'true') {
    stop(event)
    options.click()
    return true
  }
  return false
}

/**
 * With the command box, ← in an agent's empty model search closes its options from here: the
 * panel's own ← handler does not reliably get the key there. True when the key was handled.
 */
function closeAgentOptionsKey(event: KeyboardEvent): boolean {
  const target = event.target
  if (
    event.key !== 'ArrowLeft' ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    !useCommandBoxComposer.getState().active ||
    !(target instanceof HTMLInputElement) ||
    !target.matches('[cmdk-input]') ||
    target.value !== '' ||
    !isInAgentSetupInline(target)
  ) {
    return false
  }
  const options = inList(target)?.querySelector<HTMLButtonElement>(
    '[data-agent-launch-row] button[aria-label][aria-expanded="true"]'
  )
  if (!options) {
    return false
  }
  stop(event)
  options.click()
  focusCommandBoxComposer()
  return true
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Alt') {
    setStartBoxAlt(true)
  }
  if (closeAgentOptionsKey(event)) {
    return
  }
  if (event.defaultPrevented || isImeOwnedKeyboardEvent(event) || !inBox(event.target)) {
    return
  }
  const field = startBoxSearchField(event.target)
  const list = inList(event.target)
  if (field && list && ownListKey(event, field, list)) {
    return
  }
  if (event.key !== 'Enter') {
    return
  }
  // ⌃Enter from the plain search field; the chat input handles its own (CommandBoxComposer).
  if (field && field.value.trim() && isChildEnter(event, isMacPlatform())) {
    stop(event)
    setStartBoxInChild(true)
    noteStartBoxPick({ newRoom: false })
    if (!clickFirstAskRow(field.closest(`[role="menu"], [${START_BOX_LIST_ATTR}]`))) {
      setStartBoxInChild(false)
    }
    return
  }
  const pick = startBoxPickFor(event, field !== null)
  noteStartBoxPick(pick)
  // The search field's form does not submit by itself with a modifier held, so submit it here.
  if ((pick.newRoom || pick.background) && field?.form) {
    stop(event)
    field.form.requestSubmit()
  }
}

function onKeyUp(event: KeyboardEvent): void {
  if (event.key === 'Alt') {
    setStartBoxAlt(false)
  }
}

function onClick(event: MouseEvent): void {
  if (inBox(event.target)) {
    noteStartBoxPick(startBoxPickFor(event, isResultRow(event.target)))
  }
}

function onInput(event: Event): void {
  const field = startBoxSearchField(event.target)
  if (field && inBox(field)) {
    setStartBoxQuery(field.value)
  }
}

/** Listens while the box is open; returns the function that stops listening. */
export function watchStartBoxKeys(): () => void {
  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('keyup', onKeyUp, true)
  window.addEventListener('click', onClick, true)
  window.addEventListener('input', onInput, true)
  return () => {
    window.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('keyup', onKeyUp, true)
    window.removeEventListener('click', onClick, true)
    window.removeEventListener('input', onInput, true)
  }
}
