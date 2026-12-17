import { ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { LinkAction } from './link-actions'
import type { LinkReason } from './route-link'
import { linkReasonText } from './link-reason-text'
import type { LinkSenderClue } from './link-rules'

/**
 * Forca fork (fleet/plans/link-routing.md, "the landing chip"): a link from another app opened
 * somewhere other than the screen you were on. Says where and why, with Undo and Move.
 */

export type LandingPlace = { worktreeId: string; name: string; spaceName: string | null }

export type LandingChipProps = {
  place: LandingPlace
  spaceColor: string | null
  /** Null when no rule or clue placed the link: the chip then only teaches. */
  reason: LinkReason | null
  /** Where you were before the link moved you, offered first by Move. */
  backTo: LandingPlace | null
  /** Recent workspaces Move also offers. */
  recent: readonly LandingPlace[]
  /** Null when the page was already open, so there is nothing to move. */
  onMove: ((worktreeId: string) => void) | null
  /** Null when there is nothing left to take back (a page you used since it landed). */
  onUndo: (() => void) | null
  /**
   * Shown again later from the tab's "Why did this open here?": when it landed and from where.
   * Such a chip stays until closed.
   */
  later?: { minutesAgo: number; sender: LinkSenderClue | null } | null
  /** A review comment, failed run or error: a button that hands the link to an agent (step 5). */
  action?: { kind: LinkAction['kind']; run: () => void } | null
  /** It landed quietly (step 6): the chip says "Sent to", and Show goes there. */
  quiet?: { onShow: () => void } | null
  /** The one profile signed in to the site, which the new tab opened in (step 7). */
  profileName?: string | null
}

function useActionLabel(kind: LinkAction['kind']): string {
  const t = useTranslate()
  switch (kind) {
    case 'review-comment':
      return t('fleet.linkRouting.action.review', 'Ask the agent to fix this')
    case 'ci-run':
      return t('fleet.linkRouting.action.ci', 'Fix the failing check')
    case 'error':
      return t('fleet.linkRouting.action.error', 'Investigate in a new chat')
  }
}

function ActionButton({
  kind,
  run
}: {
  kind: LinkAction['kind']
  run: () => void
}): React.JSX.Element {
  const label = useActionLabel(kind)
  return (
    <Button type="button" variant="default" size="sm-notice" onClick={run}>
      {label}
    </Button>
  )
}

/** "From Slack · #payments · 5 minutes ago", for a chip shown again later. */
function useLaterText(
  later: { minutesAgo: number; sender: LinkSenderClue | null } | null
): string | null {
  const t = useTranslate()
  if (!later) {
    return null
  }
  const minutes = later.minutesAgo
  const [value, unit]: [number, Intl.RelativeTimeFormatUnit] =
    minutes < 60
      ? [minutes, 'minute']
      : minutes < 24 * 60
        ? [Math.round(minutes / 60), 'hour']
        : [Math.round(minutes / (24 * 60)), 'day']
  const ago =
    minutes < 1
      ? t('fleet.linkRouting.justNow', 'just now')
      : new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(-value, unit)
  const sender = later.sender
  if (!sender) {
    return t('fleet.linkRouting.landedAgo', 'Came {{ago}}', { ago })
  }
  const from = sender.title ? `${sender.name} · ${sender.title}` : sender.name
  return t('fleet.linkRouting.landedFrom', 'From {{from}}, {{ago}}', { from, ago })
}

export function placeLabel(place: LandingPlace): string {
  return place.spaceName && place.spaceName !== place.name
    ? `${place.spaceName} · ${place.name}`
    : place.name
}

export function LinkLandingChip({
  place,
  spaceColor,
  reason,
  backTo,
  recent,
  onMove,
  onUndo,
  action,
  quiet,
  profileName,
  later
}: LandingChipProps): React.JSX.Element {
  const t = useTranslate()
  const when = useLaterText(later ?? null)
  const why = reason
    ? linkReasonText(t, reason)
    : t('fleet.linkRouting.why.unsure', 'No rule or clue matched. Move it to teach Forca.')
  return (
    <div
      data-testid="fleet-link-landing-chip"
      className="relative flex w-full flex-col gap-3 rounded-xl border border-[var(--notice-border)] bg-[var(--notice-surface)] p-4 text-popover-foreground shadow-notice"
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[15px] font-semibold leading-[1.3] tracking-[-0.005em] [overflow-wrap:anywhere]">
          {spaceColor ? (
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: spaceColor }}
            />
          ) : null}
          {quiet
            ? t('fleet.linkRouting.sentTo', 'Sent to {{place}}', { place: placeLabel(place) })
            : reason
              ? t('fleet.linkRouting.openedIn', 'Opened in {{place}}', {
                  place: placeLabel(place)
                })
              : t('fleet.linkRouting.openedHere', 'Opened here')}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {why}
        </p>
        {when ? (
          <p
            data-testid="fleet-link-landing-when"
            className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]"
          >
            {when}
          </p>
        ) : null}
        {profileName ? (
          <p
            data-testid="fleet-link-landing-profile"
            className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]"
          >
            {t('fleet.linkRouting.profile', 'In your {{profile}} profile, the one signed in here', {
              profile: profileName
            })}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onMove && (backTo || recent.length > 0) ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost-muted" size="sm-notice">
                {t('fleet.linkRouting.move', 'Move')}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-56">
              {backTo ? (
                <DropdownMenuItem onSelect={() => onMove(backTo.worktreeId)}>
                  {quiet
                    ? t('fleet.linkRouting.moveHere', 'Here, in {{place}}', {
                        place: placeLabel(backTo)
                      })
                    : t('fleet.linkRouting.moveBack', 'Back to {{place}}', {
                        place: placeLabel(backTo)
                      })}
                </DropdownMenuItem>
              ) : null}
              {recent.length > 0 ? (
                <>
                  {backTo ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuLabel>{t('fleet.linkRouting.recent', 'Recent')}</DropdownMenuLabel>
                  {recent.map((target) => (
                    <DropdownMenuItem
                      key={target.worktreeId}
                      onSelect={() => onMove(target.worktreeId)}
                    >
                      {placeLabel(target)}
                    </DropdownMenuItem>
                  ))}
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {onUndo ? (
          <Button
            type="button"
            variant={action || quiet ? 'ghost-muted' : 'default'}
            size="sm-notice"
            onClick={onUndo}
          >
            {t('fleet.linkRouting.undo', 'Undo')}
          </Button>
        ) : null}
        {quiet && !action ? (
          <Button type="button" size="sm-notice" onClick={quiet.onShow}>
            {t('fleet.linkRouting.show', 'Show')}
          </Button>
        ) : null}
        {action ? <ActionButton kind={action.kind} run={action.run} /> : null}
      </div>
    </div>
  )
}

// Each chip gets its own toast id. Reusing one id lets a chip that is still fading out (after Undo
// or Move) take the next link's chip away with it.
let chipCount = 0
let shownChip: string | null = null
let shownOffer: string | null = null

function nextToastId(kind: 'landing' | 'offer'): string {
  chipCount += 1
  return `fleet-link-${kind}-${chipCount}`
}
const CHIP_DURATION_MS = 6000
// A link no rule placed opened where you are; its chip only offers to teach, so it leaves sooner.
const UNSURE_CHIP_DURATION_MS = 4000
// A chip that offers to hand the link to an agent stays longer, so there is time to read it.
const ACTION_CHIP_DURATION_MS = 15_000

/** One chip at a time: a second link's chip replaces the first one's. */
export function showLinkLandingChip(props: LandingChipProps): void {
  if (shownChip) {
    toast.dismiss(shownChip)
  }
  const id = nextToastId('landing')
  shownChip = id
  const close = (run: () => void) => () => {
    toast.dismiss(id)
    run()
  }
  toast.custom(
    () => (
      <LinkLandingChip
        {...props}
        onUndo={props.onUndo ? close(props.onUndo) : null}
        onMove={props.onMove ? (worktreeId) => close(() => props.onMove?.(worktreeId))() : null}
        action={props.action ? { kind: props.action.kind, run: close(props.action.run) } : null}
        quiet={props.quiet ? { onShow: close(props.quiet.onShow) } : null}
      />
    ),
    {
      id,
      className: 'w-[var(--width)]',
      duration: props.later
        ? Number.POSITIVE_INFINITY
        : props.action
          ? ACTION_CHIP_DURATION_MS
          : props.reason
            ? CHIP_DURATION_MS
            : UNSURE_CHIP_DURATION_MS,
      // A chip shown again from the tab menu stays, so it needs its own way to close.
      closeButton: Boolean(props.later),
      dismissible: true
    }
  )
}

/** What the offered rule matches: a site, or the app (and channel) links came from. */
export type RuleOfferWhat =
  | { kind: 'site'; site: string }
  | { kind: 'sender'; app: string; place: string | null }

export type RuleOfferProps = {
  what: RuleOfferWhat
  spaceName: string
  spaceColor: string | null
  onYes: () => void
  onNo: () => void
}

function useOfferText(what: RuleOfferWhat, space: string): string {
  const t = useTranslate()
  if (what.kind === 'site') {
    return t('fleet.linkRouting.offer', 'Always send {{site}} to {{space}}?', {
      site: what.site,
      space
    })
  }
  return what.place
    ? t(
        'fleet.linkRouting.offerSenderPlace',
        'Always send links from {{place}} in {{app}} to {{space}}?',
        { place: what.place, app: what.app, space }
      )
    : t('fleet.linkRouting.offerSenderApp', 'Always send links from {{app}} to {{space}}?', {
        app: what.app,
        space
      })
}

export function RuleOfferChip({
  what,
  spaceName,
  spaceColor,
  onYes,
  onNo
}: RuleOfferProps): React.JSX.Element {
  const t = useTranslate()
  const text = useOfferText(what, spaceName)
  return (
    <div
      data-testid="fleet-link-rule-offer"
      className="relative flex w-full flex-col gap-3 rounded-xl border border-[var(--notice-border)] bg-[var(--notice-surface)] p-4 text-popover-foreground shadow-notice"
    >
      <p className="flex items-center gap-2 text-[15px] font-semibold leading-[1.3] tracking-[-0.005em] [overflow-wrap:anywhere]">
        {spaceColor ? (
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: spaceColor }}
          />
        ) : null}
        {text}
      </p>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost-muted" size="sm-notice" onClick={onNo}>
          {t('fleet.linkRouting.offerNo', 'No')}
        </Button>
        <Button type="button" variant="default" size="sm-notice" onClick={onYes}>
          {t('fleet.linkRouting.offerYes', 'Yes')}
        </Button>
      </div>
    </div>
  )
}

const OFFER_DURATION_MS = 12_000

/**
 * "Always send linear.app/acme to Acme?" or "Always send links from payments in Slack to Acme?":
 * a rule offer after the same move twice.
 */
export function showRuleOffer(props: RuleOfferProps): void {
  if (shownOffer) {
    toast.dismiss(shownOffer)
  }
  const id = nextToastId('offer')
  shownOffer = id
  const close = (run: () => void) => () => {
    toast.dismiss(id)
    run()
  }
  toast.custom(
    () => <RuleOfferChip {...props} onYes={close(props.onYes)} onNo={close(props.onNo)} />,
    {
      id,
      className: 'w-[var(--width)]',
      duration: OFFER_DURATION_MS,
      closeButton: false,
      dismissible: true
    }
  )
}

export type HandoffChipProps = {
  /** The app's name, or null for "your other browser" (Meet). */
  appName: string | null
  reason: LinkReason
  onOpenHere: () => void
}

/** "Opened in Zoom", with a way to open the page in Forca instead (step 4). */
export function HandoffChip({ appName, reason, onOpenHere }: HandoffChipProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-testid="fleet-link-handoff-chip"
      className="relative flex w-full flex-col gap-3 rounded-xl border border-[var(--notice-border)] bg-[var(--notice-surface)] p-4 text-popover-foreground shadow-notice"
    >
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-[1.3] tracking-[-0.005em] [overflow-wrap:anywhere]">
          {appName
            ? t('fleet.linkRouting.handoff.openedInApp', 'Opened in {{app}}', { app: appName })
            : t('fleet.linkRouting.handoff.openedInBrowser', 'Opened in your other browser')}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {linkReasonText(t, reason)}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost-muted" size="sm-notice" onClick={onOpenHere}>
          {t('fleet.linkRouting.handoff.openHere', 'Open here instead')}
        </Button>
      </div>
    </div>
  )
}

/** Replaces the landing chip, like a second link's chip would. */
export function showHandoffChip(props: HandoffChipProps): void {
  if (shownChip) {
    toast.dismiss(shownChip)
  }
  const id = nextToastId('landing')
  shownChip = id
  toast.custom(
    () => (
      <HandoffChip
        {...props}
        onOpenHere={() => {
          toast.dismiss(id)
          props.onOpenHere()
        }}
      />
    ),
    {
      id,
      className: 'w-[var(--width)]',
      duration: CHIP_DURATION_MS,
      closeButton: false,
      dismissible: true
    }
  )
}
