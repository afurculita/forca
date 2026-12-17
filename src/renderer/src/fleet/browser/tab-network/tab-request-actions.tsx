import { useState } from 'react'
import { Copy, FlaskConical, SquareTerminal } from 'lucide-react'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import type { TabRequestSummary } from '../../../../../shared/fleet/tab-requests'
import { draftFromRequest } from './fake-draft'
import { openTabFakes } from './TabFakesDialog'
import { closeTabRequests } from './tab-requests-store'
import { askReplay, copyAsCurl } from './curl-replay'

// Forca fork (LOCAL-274, LOCAL-275): what a recorded request's right-click menu offers.

export type RequestAction = {
  key: string
  label: string
  icon: React.ReactNode
  run: (request: TabRequestSummary) => void
}

/** Starts a fake from the request's own answer, read while the page still holds it. */
async function fakeFromRequest(browserPageId: string, request: TabRequestSummary): Promise<void> {
  const api = window.api.fleet?.devServer.tabNetwork.requests
  const detail = await api?.detail(browserPageId, request.id).catch(() => null)
  if (!api || !detail) {
    toast.error(translate('fleet.tabRequests.gone', 'This request is no longer kept.'))
    return
  }
  const body = await api.responseBody(browserPageId, request.id).catch(() => null)
  closeTabRequests()
  openTabFakes(browserPageId, draftFromRequest(detail, body?.text ?? null))
}

/** The row actions, and the footer's "include secrets" tick that copy and replay follow. */
export function useRequestActions(browserPageId: string): {
  items: RequestAction[]
  footer: React.ReactNode
} {
  const t = useTranslate()
  const [includeSecrets, setIncludeSecrets] = useState(false)
  return {
    items: [
      {
        key: 'fake',
        label: t('fleet.tabRequests.fake', 'Fake response…'),
        icon: <FlaskConical className="size-3.5" />,
        run: (request) => void fakeFromRequest(browserPageId, request)
      },
      {
        key: 'curl',
        label: t('fleet.tabRequests.copyCurl', 'Copy as curl'),
        icon: <Copy className="size-3.5" />,
        run: (request) => void copyAsCurl(browserPageId, request.id, { includeSecrets })
      },
      {
        key: 'replay',
        label: t('fleet.tabRequests.replay', 'Replay in terminal…'),
        icon: <SquareTerminal className="size-3.5" />,
        run: (request) =>
          void askReplay(browserPageId, request.id, { includeSecrets }).then(
            (asked) => asked && closeTabRequests()
          )
      }
    ],
    footer: (
      <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
        <Checkbox
          checked={includeSecrets}
          data-forca-tab-requests-secrets=""
          onCheckedChange={(checked) => setIncludeSecrets(checked === true)}
        />
        {t(
          'fleet.tabRequests.includeSecrets',
          'Include secrets (cookies, Authorization, API keys)'
        )}
      </label>
    )
  }
}
