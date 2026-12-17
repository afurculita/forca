// Forca fork (fleet/plans/link-routing-next.md, step 4): "Open Links" in the command palette.
import { Route } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import type { CmdJQuickAction } from '@/components/cmd-j/quick-actions'
import { openLinksPage } from './links-page-open'

export function getLinksQuickAction(): CmdJQuickAction {
  return {
    id: 'open-links-page',
    kind: 'action',
    title: translate('fleet.linkRouting.page.paletteTitle', 'Open Links'),
    description: translate(
      'fleet.linkRouting.page.paletteDescription',
      'Where links from other apps went, your link rules by space, and a box to try a link.'
    ),
    icon: Route,
    verbKeywords: [
      translate('fleet.linkRouting.page.paletteVerbRules', 'link rules'),
      translate('fleet.linkRouting.page.paletteVerbRouting', 'link routing')
    ],
    isAvailable: () => ({ available: true }),
    run: async () => {
      openLinksPage()
      return { status: 'ok' }
    }
  }
}
