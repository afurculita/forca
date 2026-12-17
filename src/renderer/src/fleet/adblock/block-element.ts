// Forca fork: "Block an element" (fleet/plans/adblock.md, step 5). Runs the picker in a page and
// saves the pick as `site##selector` in My filters, where Settings lists it with Show again.
import { translate } from '@/i18n/i18n'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { withAdblockHideRule } from '../../../../shared/fleet/adblock/adblock-filters'
import { adblockHostOf } from '../../../../shared/fleet/adblock/adblock-types'
import { updateAdblock, useAdblock } from './adblock-store'
import { elementPickerScript, type PickerResult } from './element-picker-script'

/** Pages with a picker open, so a second ask doesn't stack another one. */
const picking = new Set<string>()

/** The browser page on screen: of the visible pages, the largest. Null when none shows. */
export function visibleBrowserPageId(): string | null {
  let best: { id: string; area: number } | null = null
  for (const [id, webview] of webviewRegistry) {
    const rect = webview.getBoundingClientRect()
    const area = rect.width * rect.height
    if (area > 0 && webview.isConnected && (!best || area > best.area)) {
      best = { id, area }
    }
  }
  return best?.id ?? null
}

function labels(): Parameters<typeof elementPickerScript>[0] {
  return {
    hint: translate(
      'fleet.adblock.picker.hint',
      'Click what you want to block. ↑ around it, ↓ inside, Enter blocks, Esc cancels.'
    ),
    around: translate('fleet.adblock.picker.around', 'Around it'),
    inside: translate('fleet.adblock.picker.inside', 'Inside'),
    block: translate('fleet.adblock.picker.block', 'Block'),
    cancel: translate('fleet.adblock.picker.cancel', 'Cancel'),
    count: translate('fleet.adblock.picker.count', '{{count}} elements')
  }
}

/** Lets the person pick an element on the page and hides it there from now on. */
export async function blockElementOnPage(pageId: string): Promise<PickerResult | null> {
  const webview = webviewRegistry.get(pageId)
  if (!webview || picking.has(pageId)) {
    return null
  }
  let url: string
  try {
    url = webview.getURL()
  } catch {
    return null
  }
  const host = adblockHostOf(url)
  if (!host) {
    return null
  }
  picking.add(pageId)
  webview.focus()
  try {
    const result = (await webview
      .executeJavaScript(elementPickerScript(labels()), true)
      .catch(() => null)) as PickerResult | null
    if (result?.selector) {
      // Read fresh from main: the store may be behind an edit made in Settings.
      const fresh = await window.api.fleet?.adblock.state()
      const myFilters =
        fresh?.settings.myFilters ?? useAdblock.getState().state?.settings.myFilters ?? ''
      await updateAdblock({ myFilters: withAdblockHideRule(myFilters, host, result.selector) })
    }
    return result
  } finally {
    picking.delete(pageId)
  }
}
