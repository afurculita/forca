import { AppRouteDialog } from '../app-routes/AppRouteDialog'
import { SaveAppStateDialog } from '../app-states/SaveAppStateDialog'
import { TwoUsersDialog } from '../app-states/TwoUsersDialog'
import { ResetSiteDialog } from '../app-states/ResetSiteDialog'
import { PhoneQrDialog } from '../phone-qr/PhoneQrDialog'
import { PublicLinkDialog } from '../public-link/PublicLinkDialog'
import { LighthouseDialog } from '../lighthouse/LighthouseDialog'
import { TabHeadersDialog } from '../tab-network/TabHeadersDialog'
import { TabRequestsDialog } from '../tab-network/TabRequestsDialog'
import { TabFakesDialog } from '../tab-network/TabFakesDialog'
import { TabReplayDialog } from '../tab-network/TabReplayDialog'
import { TabApiRoutesDialog } from '../tab-network/TabApiRoutesDialog'

// Forca fork (fleet/plans/dev-pill.md): the dialogs the dev pill, its panel and the page ⋯ menu
// open. The network ones work on every page; the server ones only where a local server answers.

export function DevPillDialogs({
  url,
  browserTabId,
  browserPageId,
  hasServer
}: {
  url: string
  browserTabId: string
  browserPageId: string
  hasServer: boolean
}): React.JSX.Element {
  return (
    <>
      <TabHeadersDialog browserPageId={browserPageId} url={url} />
      <TabRequestsDialog browserPageId={browserPageId} />
      <TabFakesDialog browserPageId={browserPageId} />
      <TabReplayDialog browserPageId={browserPageId} />
      <TabApiRoutesDialog browserPageId={browserPageId} />
      {hasServer ? (
        <>
          <AppRouteDialog browserPageId={browserPageId} />
          <SaveAppStateDialog browserPageId={browserPageId} />
          <TwoUsersDialog browserTabId={browserTabId} />
          <ResetSiteDialog browserPageId={browserPageId} />
          <PhoneQrDialog browserPageId={browserPageId} />
          <PublicLinkDialog browserPageId={browserPageId} />
          <LighthouseDialog browserPageId={browserPageId} />
        </>
      ) : null}
    </>
  )
}
