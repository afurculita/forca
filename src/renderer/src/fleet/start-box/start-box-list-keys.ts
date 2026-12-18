// Forca fork (fleet/plans/start-box-results.md, step 1): the keys the Start box's own list handles
// itself. The search field is the tab bar's own, drawn into the sidebar, so these run as native
// listeners on the sidebar layer, ahead of the field's own handlers.
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { dismissStartBox, setStartBoxQuery } from './start-box-store'
import { isInAgentSetupInline } from './agent-setup-inline'

/** Sets a React-owned text field's value the way typing does, so its own change handler runs. */
function typeInto(field: HTMLInputElement, value: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function searchField(target: EventTarget | null): HTMLInputElement | null {
  return target instanceof HTMLInputElement && target.getAttribute('role') === 'combobox'
    ? target
    : null
}

/** The › of the selected result, when that result is an agent with options. */
function selectedAgentOptionsButton(layer: HTMLElement): HTMLButtonElement | null {
  const row = layer.querySelector('[role="option"][aria-selected="true"]')
  return (
    row
      ?.closest('[data-agent-launch-row]')
      ?.querySelector<HTMLButtonElement>('button[aria-label][aria-expanded]') ?? null
  )
}

/** Esc clears the text, then closes the box; → at the end of the text opens an agent's options. */
export function watchStartBoxListKeys(layer: HTMLElement): () => void {
  const onKeyDown = (event: KeyboardEvent): void => {
    const field = searchField(event.target)
    const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
    if (
      !field ||
      !plain ||
      event.defaultPrevented ||
      isImeOwnedKeyboardEvent(event) ||
      isInAgentSetupInline(event.target)
    ) {
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (field.value) {
        typeInto(field, '')
      } else {
        dismissStartBox()
      }
      return
    }
    const atEnd =
      field.selectionStart === field.value.length && field.selectionEnd === field.value.length
    const options = event.key === 'ArrowRight' && atEnd ? selectedAgentOptionsButton(layer) : null
    if (options && options.getAttribute('aria-expanded') !== 'true') {
      event.preventDefault()
      event.stopPropagation()
      options.click()
    }
  }
  const onInput = (event: Event): void => {
    const field = searchField(event.target)
    if (field) {
      setStartBoxQuery(field.value)
    }
  }
  layer.addEventListener('keydown', onKeyDown, true)
  layer.addEventListener('input', onInput, true)
  return () => {
    layer.removeEventListener('keydown', onKeyDown, true)
    layer.removeEventListener('input', onInput, true)
  }
}
