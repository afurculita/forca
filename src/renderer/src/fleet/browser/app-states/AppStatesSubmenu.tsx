import { useEffect, useState } from 'react'
import { Cookie, Save, Trash2 } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { FleetAppStateSummary } from '../../../../../shared/fleet/app-states'
import {
  deleteAppState,
  listAppStates,
  restoreAppState,
  useAppStatesRevision,
  useSaveStatePrompt
} from './app-states-actions'

type Props = { url: string; browserPageId: string }

/** Read when the submenu opens, and again after a save or delete. */
function StateList({ url, browserPageId }: Props): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const revision = useAppStatesRevision((state) => state.revision)
  const [read, setRead] = useState<{ url: string; states: FleetAppStateSummary[] } | null>(null)
  useEffect(() => {
    let cancelled = false
    void listAppStates(url).then((states) => {
      if (!cancelled) {
        setRead({ url, states })
      }
    })
    return () => {
      cancelled = true
    }
  }, [url, revision])
  // The last list stays up while a new one is read, so a delete does not flash "Reading…".
  const states = read && read.url === url ? read.states : null
  if (!states) {
    return <DropdownMenuItem disabled>{t('fleet.appStates.reading', 'Reading…')}</DropdownMenuItem>
  }
  if (states.length === 0) {
    return (
      <DropdownMenuItem disabled>
        {t('fleet.appStates.none', 'No saved states for this address')}
      </DropdownMenuItem>
    )
  }
  return (
    <>
      {states.map((state) => (
        <DropdownMenuItem
          key={state.id}
          data-forca-app-state={state.name}
          title={t('fleet.appStates.savedAt', 'Saved {{when}}', {
            when: new Date(state.savedAt).toLocaleString(locale)
          })}
          onSelect={() => void restoreAppState(browserPageId, state)}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate">{state.name}</span>
            <span className="truncate text-[11px] text-muted-foreground">
              {t('fleet.appStates.counts', '{{cookies}} cookies · {{items}} stored items', {
                cookies: state.cookies,
                items: state.localItems + state.sessionItems
              })}
            </span>
          </span>
          <button
            type="button"
            data-forca-app-state-delete={state.name}
            aria-label={t('fleet.appStates.delete', 'Delete “{{name}}”', { name: state.name })}
            className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            // The row restores on click: the trash button keeps its own. The row also clicks
            // itself on a pointer-up it did not see go down, so both stay here.
            onPointerDown={(event) => event.stopPropagation()}
            onPointerUp={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              event.preventDefault()
              void deleteAppState(state.id)
            }}
          >
            <Trash2 className="size-3.5" />
          </button>
        </DropdownMenuItem>
      ))}
    </>
  )
}

/**
 * Forca fork (LOCAL-270): the dev badge's "Saved app states": this local address's cookies and
 * storage saved under a name, and put back with one click (the page reloads with them).
 */
export function AppStatesSubmenu(props: Props): React.JSX.Element {
  const t = useTranslate()
  const ask = useSaveStatePrompt((state) => state.ask)
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-forca-app-states="">
        <Cookie />
        {t('fleet.appStates.menu', 'Saved app states')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-72">
        <div className="scrollbar-sleek max-h-80 overflow-y-auto">
          <StateList {...props} />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-forca-app-state-save=""
          onSelect={() => ask({ browserPageId: props.browserPageId, pageUrl: props.url })}
        >
          <Save />
          {t('fleet.appStates.saveCurrent', 'Save current state…')}
        </DropdownMenuItem>
        <p className="px-2 py-1.5 text-[11px] leading-snug text-muted-foreground">
          {t(
            'fleet.appStates.privacy',
            'Saved states hold sign-in cookies. They stay on this Mac, readable only by you, and are never sent anywhere.'
          )}
        </p>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
