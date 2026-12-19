// Forca fork (FOR-430): the Focus page in a tab at forca://focus/<tab>. The address holds the open
// tab, so Now, Rules and Time change the address instead of the Focus window's state.
import { useTranslate } from '@/i18n/use-translate'
import { RailPage } from '@/components/rail-page/RailPage'
import { FocusPageBody, FocusPageTabs } from '@/fleet/focus/FocusPage'
import type { FocusPageTab } from '@/fleet/focus/focus-store'
import { formatForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-format'
import { showPageTabAddress } from './page-tab-address'

export function FocusPageInTab({
  pageId,
  tab
}: {
  pageId: string
  tab: FocusPageTab
}): React.JSX.Element {
  const t = useTranslate()
  const go = (next: FocusPageTab): void =>
    showPageTabAddress(pageId, formatForcaUrl({ kind: 'focus', tab: next }))
  return (
    <RailPage as="main" className="scrollbar-sleek overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-7 pt-5 pb-8" data-forca-focus-page={tab}>
        <div className="mb-4 flex items-center gap-4">
          <h1 className="text-lg font-semibold">{t('fleet.focus.pageTitle', 'Focus')}</h1>
          <FocusPageTabs tab={tab} onTab={go} />
        </div>
        <FocusPageBody tab={tab} onTab={go} />
      </div>
    </RailPage>
  )
}
