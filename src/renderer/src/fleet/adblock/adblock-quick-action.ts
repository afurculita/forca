// Forca fork: "Block an element" in the command palette (fleet/plans/adblock.md, step 5). It picks
// on the browser page on screen.
import { MousePointerClick } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import type { CmdJQuickAction } from '@/components/cmd-j/quick-actions'
import { blockElementOnPage, visibleBrowserPageId } from './block-element'

export const BLOCK_ELEMENT_ACTION_ID = 'adblock-block-element'

export function getBlockElementQuickAction(): CmdJQuickAction {
  return {
    id: BLOCK_ELEMENT_ACTION_ID,
    kind: 'action',
    title: translate('fleet.adblock.paletteTitle', 'Block an element'),
    description: translate(
      'fleet.adblock.paletteDescription',
      'Pick something on the page to hide it there from now on.'
    ),
    icon: MousePointerClick,
    verbKeywords: [
      translate('fleet.adblock.paletteVerbHide', 'hide element'),
      translate('fleet.adblock.paletteVerbBlock', 'block element'),
      translate('fleet.adblock.paletteVerbAd', 'block ad')
    ],
    isAvailable: () =>
      visibleBrowserPageId()
        ? { available: true }
        : { available: false, reason: 'no-active-workspace' },
    run: async () => {
      const pageId = visibleBrowserPageId()
      if (!pageId) {
        return { status: 'unavailable', reason: 'no-active-workspace' }
      }
      // The palette closes first; then the picker takes the page.
      setTimeout(() => void blockElementOnPage(pageId), 0)
      return { status: 'ok' }
    }
  }
}
