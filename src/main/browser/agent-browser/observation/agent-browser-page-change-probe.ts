// Forca fork: proves in the page that an action changed nothing, so its settle skips the
// accessibility read, which costs about 300 ms on a 400-row table (fleet/plans/fast-browser-actions.md).
import type { WebContents } from 'electron'
import { readRemoteCliAdmittedPage } from '../../routing/input-ownership/remote-cli-page-admission'
import { withTimeout } from '../../../../shared/concurrency/promise-timeout-fallback'

// Clear of the DOM-quiet probe's 1208 and the worlds listed beside it.
const CHANGE_PROBE_WORLD_ID = 1_209
const PROBE_CAP_MS = 250

/**
 * What the accessibility tree can show: visible text (CSS-only changes too), form state and
 * focus. Frames and shadow roots hide their changes from the observer, so they make it null.
 */
const SIGNATURE = `() => {
  if (!document.body || document.querySelector('iframe,frame,object,embed')) return null
  for (const element of document.querySelectorAll('*')) if (element.shadowRoot) return null
  const parts = [location.href, document.title, document.body.innerText]
  for (const field of document.querySelectorAll('input,textarea,select')) {
    parts.push(String(field.value), field.checked ? '1' : '0', String(field.selectedIndex ?? ''))
  }
  const text = parts.join('\\u0001')
  let hash = 0
  for (let i = 0; i < text.length; i += 1) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0
  return text.length + ':' + hash
}`

const ARM = `(() => {
  const signature = ${SIGNATURE}
  globalThis.__forcaChange?.observer.disconnect()
  const state = { mutations: 0, active: document.activeElement, signature: signature() }
  state.observer = new MutationObserver((records) => { state.mutations += records.length })
  state.observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true })
  globalThis.__forcaChange = state
  return true
})()`

const READ = `(() => {
  const signature = ${SIGNATURE}
  const state = globalThis.__forcaChange
  globalThis.__forcaChange = undefined
  if (!state) return false
  const mutations = state.mutations + state.observer.takeRecords().length
  state.observer.disconnect()
  return mutations === 0 && state.signature !== null &&
    document.activeElement === state.active && signature() === state.signature
})()`

// A field that filters or suggests as you type; only those wait out a typing debounce.
const SEARCH_FIELD = `(() => {
  const field = document.activeElement
  if (!field || !(field.matches('input,textarea,[contenteditable],[role=searchbox],[role=combobox]'))) return false
  if (field.type === 'search' || field.matches('[role=searchbox],[role=combobox],[aria-autocomplete],[list]')) return true
  const words = [field.name, field.id, field.placeholder, field.getAttribute('aria-label'), field.className].join(' ')
  return /search|filter|query|find|lookup|autocomplete/i.test(words) || !!field.closest('[role=search],form[role=search]')
})()`

export type ChangeProbe = {
  /** Notes the page as it is; call right before the action. */
  arm: () => Promise<void>
  /** True only when the page provably shows the same thing as when armed. */
  unchanged: () => Promise<boolean>
  /** True when the focused field looks like search-as-you-type. */
  searchField: () => Promise<boolean>
}

export function changeProbe(guest: WebContents): ChangeProbe {
  let armed = false
  const run = async (code: string): Promise<unknown> => {
    if (guest.isDestroyed()) {
      return false
    }
    const probe = readRemoteCliAdmittedPage(guest.id, () =>
      guest.executeJavaScriptInIsolatedWorld(CHANGE_PROBE_WORLD_ID, [{ code }])
    )
    // A dialog blocks the page's scripts; the probe then proves nothing.
    return withTimeout(probe, PROBE_CAP_MS, false).catch(() => false)
  }
  return {
    arm: async () => {
      armed = (await run(ARM)) === true
    },
    unchanged: async () => armed && (await run(READ)) === true,
    searchField: async () => (await run(SEARCH_FIELD)) === true
  }
}
