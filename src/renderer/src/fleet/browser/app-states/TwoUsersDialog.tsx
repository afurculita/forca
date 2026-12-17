import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { localStateOrigin, type FleetAppStateSummary } from '../../../../../shared/fleet/app-states'
import { listAppStates } from './app-states-actions'
import { openTwoUsers, userSides, useTwoUsersPrompt } from './two-users-actions'

// Radix Select needs a non-empty value for "no saved state".
const OWN = 'own'

function SidePicker({
  label,
  states,
  value,
  onChange
}: {
  label: string
  states: FleetAppStateSummary[]
  value: string
  onChange: (value: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <label className="flex items-center justify-between gap-3 text-[13px]">
      <span className="font-medium">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          size="sm"
          className="w-56"
          aria-label={label}
          data-forca-two-users-side={label}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="end">
          <SelectItem value={OWN}>{t('fleet.twoUsers.own', 'Its own sign-in')}</SelectItem>
          {states.map((state) => (
            <SelectItem key={state.id} value={state.id}>
              {state.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  )
}

function TwoUsersForm({
  pageUrl,
  onOpen,
  onCancel
}: {
  pageUrl: string
  onOpen: (states: [FleetAppStateSummary | null, FleetAppStateSummary | null]) => void
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [states, setStates] = useState<FleetAppStateSummary[]>([])
  const [picked, setPicked] = useState<[string, string]>([OWN, OWN])
  useEffect(() => {
    let cancelled = false
    void listAppStates(pageUrl).then((list) => {
      if (!cancelled) {
        setStates(list)
      }
    })
    return () => {
      cancelled = true
    }
  }, [pageUrl])
  const [sideA, sideB] = userSides()
  const stateOf = (id: string): FleetAppStateSummary | null =>
    states.find((state) => state.id === id) ?? null
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        // The dialog sits inside the address bar's form in React's tree: keep the submit here.
        event.stopPropagation()
        onOpen([stateOf(picked[0]), stateOf(picked[1])])
      }}
    >
      <SidePicker
        label={sideA.name}
        states={states}
        value={picked[0]}
        onChange={(value) => setPicked([value, picked[1]])}
      />
      <SidePicker
        label={sideB.name}
        states={states}
        value={picked[1]}
        onChange={(value) => setPicked([picked[0], value])}
      />
      <p className="text-[12px] text-muted-foreground">
        {t(
          'fleet.twoUsers.ownHint',
          '“Its own sign-in” keeps whatever that side was signed in as last time. Save states from the dev badge to start a side as someone.'
        )}
      </p>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('fleet.twoUsers.cancel', 'Cancel')}
        </Button>
        <Button type="submit">{t('fleet.twoUsers.open', 'Open side by side')}</Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Forca fork (LOCAL-271): picks how each user starts, then opens the page twice side by side.
 * Lives beside the dev badge, as its menu closes when "Open as two users…" is picked.
 */
export function TwoUsersDialog({ browserTabId }: { browserTabId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = useTwoUsersPrompt((state) =>
    state.prompt?.browserTabId === browserTabId ? state.prompt : null
  )
  const close = useTwoUsersPrompt((state) => state.close)
  const origin = prompt ? (localStateOrigin(prompt.pageUrl) ?? prompt.pageUrl) : ''
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md" data-forca-two-users-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.twoUsers.title', 'Two users side by side')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.twoUsers.body',
              'Opens {{origin}} twice, side by side. Each side has its own cookies and storage, so you can be signed in as two people at once.',
              { origin }
            )}
          </DialogDescription>
        </DialogHeader>
        {prompt ? (
          <TwoUsersForm
            key={prompt.pageUrl}
            pageUrl={prompt.pageUrl}
            onCancel={close}
            onOpen={(states) => {
              close()
              void openTwoUsers(prompt, states)
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

/** The dev badge's menu item that asks how each user starts (LOCAL-271). */
export function TwoUsersMenuItem(props: {
  worktreeId: string
  browserTabId: string
  url: string
}): React.JSX.Element {
  const t = useTranslate()
  const ask = useTwoUsersPrompt((state) => state.ask)
  return (
    <DropdownMenuItem
      data-forca-two-users=""
      onSelect={() =>
        ask({ worktreeId: props.worktreeId, browserTabId: props.browserTabId, pageUrl: props.url })
      }
    >
      <Users />
      {t('fleet.twoUsers.menu', 'Open as two users…')}
    </DropdownMenuItem>
  )
}
