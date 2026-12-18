// Forca fork (FOR-425): ⌘J "Copy Link to This": the forca:// link of what is on screen.
import { Link } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import type { CmdJQuickAction } from '@/components/cmd-j/quick-actions'
import { copyForcaLink } from './tab-link'
import { currentPlaceLink } from './current-place-link'

export const COPY_LINK_TO_THIS_ACTION_ID = 'copy-link-to-this'

export function getCopyLinkQuickAction(): CmdJQuickAction {
  return {
    id: COPY_LINK_TO_THIS_ACTION_ID,
    kind: 'action',
    title: translate('fleet.forcaUrl.copyLinkToThis', 'Copy Link to This'),
    description: translate(
      'fleet.forcaUrl.copyLinkToThisDescription',
      'Copy a link to the page, chat, terminal or file on screen.'
    ),
    icon: Link,
    verbKeywords: [
      translate('fleet.forcaUrl.verbLink', 'link'),
      translate('fleet.forcaUrl.verbCopyLink', 'copy link'),
      translate('fleet.forcaUrl.verbUrl', 'url')
    ],
    isAvailable: () =>
      currentPlaceLink(useAppStore.getState())
        ? { available: true }
        : { available: false, reason: 'no-active-workspace' },
    run: async () => {
      const url = currentPlaceLink(useAppStore.getState())
      if (!url) {
        return { status: 'unavailable', reason: 'no-active-workspace' }
      }
      await copyForcaLink(url)
      return { status: 'ok' }
    }
  }
}
