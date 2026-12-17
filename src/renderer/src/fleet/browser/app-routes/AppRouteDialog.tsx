import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import {
  fillRoute,
  routeTemplate,
  type FleetAppRoute
} from '../../../../../shared/fleet/app-routes'
import { routeAddress } from './app-routes-model'
import { openInPage, useRoutePrompt } from './app-routes-store'

function RouteForm({
  route,
  onOpen,
  onCancel
}: {
  route: FleetAppRoute
  onOpen: (path: string) => void
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [values, setValues] = useState<Record<string, string>>({})
  const params = route.segments.flatMap((segment) => (segment.kind === 'param' ? [segment] : []))
  const path = fillRoute(route.segments, values)
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        // The dialog sits inside the address bar's form in React's tree: its submit must not
        // reach that form, which would load the bar's address over this one.
        event.stopPropagation()
        if (path) {
          onOpen(path)
        }
      }}
    >
      {params.map((param, index) => (
        <label key={param.name} className="flex flex-col gap-1 text-[12px]">
          <span className="font-mono text-muted-foreground">
            {param.name}
            {param.optional ? ` ${t('fleet.appRoutes.optional', '(optional)')}` : ''}
          </span>
          <Input
            autoFocus={index === 0}
            value={values[param.name] ?? ''}
            placeholder={param.catchAll ? t('fleet.appRoutes.catchAllHint', 'a/b/c') : ''}
            onChange={(event) => setValues({ ...values, [param.name]: event.target.value })}
          />
        </label>
      ))}
      <div className="truncate font-mono text-[12px] text-muted-foreground">{path ?? ' '}</div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('fleet.appRoutes.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={!path}>
          {t('fleet.appRoutes.open', 'Open')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Forca fork (LOCAL-269): asks for the values of a route like `/posts/[id]`, then opens it in the
 * page. Lives beside the dev badge, as its menu closes when a route is picked.
 */
export function AppRouteDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = useRoutePrompt((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  const close = useRoutePrompt((state) => state.close)
  const template = prompt ? routeTemplate(prompt.route.segments) : ''
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-sm" data-forca-route-dialog="">
        <DialogHeader>
          <DialogTitle>
            <span className="font-mono">{template}</span>
          </DialogTitle>
          <DialogDescription>
            {t('fleet.appRoutes.fillIn', 'Fill in the parts of the address to open it.')}
          </DialogDescription>
        </DialogHeader>
        {prompt ? (
          <RouteForm
            key={`${prompt.pageUrl}\0${template}`}
            route={prompt.route}
            onCancel={close}
            onOpen={(path) => {
              const address = routeAddress(prompt.pageUrl, path)
              if (address) {
                openInPage(browserPageId, address)
              }
              close()
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
