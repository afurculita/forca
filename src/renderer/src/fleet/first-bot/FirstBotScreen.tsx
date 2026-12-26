// Forca fork: "Meet your first bot". Shown after onboarding to a user with no bots, and from the
// bots sidebar's New bot before any bot exists. Two clicks to a bot that talks: pick what powers
// it (a ready agent is picked already), then Create. No account needed.
import { useCallback, useEffect, useMemo, useState, type JSX } from 'react'
import { toast } from 'sonner'
import { LoaderCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/class-names'
import { createBot } from '@/lib/bot-catalog'
import { BotAvatarTile } from '@/components/bots/avatars/BotAvatar'
import { BOT_MASCOT_URLS } from '@/components/bots/avatars/bot-mascots'
import { openCreatedBot } from '@/components/bots/create/bot-create-open'
import { botCreateErrorMessage } from '@/components/bots/core/bot-presentation'
import { useNewBotAgentMenu } from '@/components/bots/settings-view/use-bot-agent-choices'
import { appStoreActions } from '@/store/actions'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import { BOT_NAME_MAX_LENGTH } from '../../../../shared/bot-types'
import { BOT_PURPOSE_MAX_LENGTH } from '../../../../shared/bots/create/bot-proposal'
import { firstBotAgentRows } from './first-bot-brains'
import { FREE_KEY, firstBotCreateParams, type BrainKey } from './first-bot-create'
import {
  EMPTY_FIRST_BOT_DRAFT,
  FIRST_BOT_STARTERS,
  matchingStarterId,
  starterDraft,
  type FirstBotDraft
} from './first-bot-starters'
import {
  FirstBotAgentBrainRow,
  FirstBotFreeBrainRow,
  type FirstBotBrainStatus
} from './FirstBotBrainRows'
import { closeFirstBotScreen } from './first-bot-screen-store'

type BrainReporter = (status: FirstBotBrainStatus) => void

/** Hands out one reporter per brain and keeps it, so each brain's reporter stays the same. */
function reporterCache(
  report: (key: BrainKey, status: FirstBotBrainStatus) => void
): (key: BrainKey) => BrainReporter {
  const cache = new Map<BrainKey, BrainReporter>()
  return (key) => {
    let reporter = cache.get(key)
    if (!reporter) {
      reporter = (status) => report(key, status)
      cache.set(key, reporter)
    }
    return reporter
  }
}

export function FirstBotScreen(): JSX.Element {
  const menu = useNewBotAgentMenu(LOCAL_EXECUTION_HOST_ID, true)
  const rows = useMemo(
    () => firstBotAgentRows(menu.model, menu.defaultAgent),
    [menu.model, menu.defaultAgent]
  )
  const openCode = rows.find((row) => row.agent === 'opencode')
  // The free row stands for OpenCode until it is installed; installed, it is also a row of its own.
  const agentRows = rows.filter((row) => row.agent !== 'opencode' || row.ready)
  const [statuses, setStatuses] = useState<Partial<Record<BrainKey, FirstBotBrainStatus>>>({})
  const report = useCallback((key: BrainKey, status: FirstBotBrainStatus) => {
    setStatuses((current) => {
      const previous = current[key]
      return previous &&
        previous.visible === status.visible &&
        previous.creatable === status.creatable &&
        previous.model === status.model &&
        previous.blockedReason === status.blockedReason
        ? current
        : { ...current, [key]: status }
    })
  }, [])
  // One stable reporter per brain, so a row's status effect does not re-run on every render.
  const reporterFor = useMemo(() => reporterCache(report), [report])

  const [picked, setPicked] = useState<BrainKey | null>(null)
  // Until the user picks, a ready agent is picked for them, else the free models.
  const fallbackPick: BrainKey | null =
    agentRows.find((row) => row.ready)?.agent ?? (statuses[FREE_KEY]?.visible ? FREE_KEY : null)
  const brain = picked !== null && statuses[picked]?.visible !== false ? picked : fallbackPick
  const brainStatus = brain ? statuses[brain] : undefined

  const [draft, setDraft] = useState<FirstBotDraft>(EMPTY_FIRST_BOT_DRAFT)
  const starterId = matchingStarterId(draft)
  const [creating, setCreating] = useState(false)
  const name = draft.name.trim()
  const blockedReason =
    menu.model.state === 'loading'
      ? 'Checking which AI agents this computer has…'
      : !brain
        ? 'Pick what powers your bot.'
        : brainStatus && !brainStatus.creatable
          ? (brainStatus.blockedReason ?? 'Not ready yet.')
          : !name
            ? 'Give your bot a name.'
            : name.length > BOT_NAME_MAX_LENGTH
              ? `Keep the name under ${BOT_NAME_MAX_LENGTH} characters.`
              : draft.purpose.length > BOT_PURPOSE_MAX_LENGTH
                ? 'Make the purpose a little shorter.'
                : null

  const skip = (): void => closeFirstBotScreen(true)
  // App tours wait while this screen is open, so two first-run guides never show at once.
  useEffect(() => {
    appStoreActions.setContextualToursBlockingSurfaceVisible(true)
    return () => appStoreActions.setContextualToursBlockingSurfaceVisible(false)
  }, [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !creating) {
        event.preventDefault()
        closeFirstBotScreen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [creating])

  const create = async (): Promise<void> => {
    if (blockedReason || !brain || creating) {
      return
    }
    setCreating(true)
    try {
      const bot = await createBot(
        LOCAL_EXECUTION_HOST_ID,
        firstBotCreateParams(brain, brainStatus, draft)
      )
      closeFirstBotScreen(false)
      void openCreatedBot(bot)
    } catch (error) {
      setCreating(false)
      toast.error(botCreateErrorMessage(error, draft.purpose.trim() || undefined, 'This computer'))
    }
  }

  const noBrains =
    menu.model.state === 'settled' &&
    !agentRows.some((row) => statuses[row.agent]?.visible !== false) &&
    statuses[FREE_KEY]?.visible === false

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-bot-title"
        className="relative flex h-[calc(100vh-2rem)] max-h-[860px] w-[calc(100vw-2rem)] max-w-[1000px] flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-[0_10px_24px_rgba(0,0,0,0.18)]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-8 sm:px-8">
          <div>
            <div className="mb-2 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
              Your AI teammate
            </div>
            <h1
              id="first-bot-title"
              className="text-[30px] leading-[1.15] font-semibold tracking-tight"
            >
              Meet your first bot
            </h1>
            <p className="mt-3 max-w-[620px] text-[15px] leading-relaxed text-muted-foreground">
              A bot keeps its own chat, memory and schedule. Pick what powers it and what it should
              help with. You can change all of this later.
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Skip" onClick={skip}>
            <X />
          </Button>
        </div>

        <div className="scrollbar-sleek mt-6 grid min-h-0 flex-1 gap-8 overflow-y-auto px-6 pb-6 sm:px-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-labelledby="first-bot-brain">
            <h2 id="first-bot-brain" className="mb-3 text-sm font-semibold">
              What powers it
            </h2>
            <div
              role="radiogroup"
              aria-labelledby="first-bot-brain"
              className="flex flex-col gap-2"
            >
              {menu.model.state === 'loading' ? (
                <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
                  <LoaderCircle className="size-4 animate-spin" />
                  Checking this computer…
                </div>
              ) : null}
              {agentRows.map((row) => (
                <FirstBotAgentBrainRow
                  key={row.agent}
                  row={row}
                  selected={brain === row.agent}
                  onSelect={() => setPicked(row.agent)}
                  onStatus={reporterFor(row.agent)}
                />
              ))}
              {menu.model.state === 'settled' ? (
                <FirstBotFreeBrainRow
                  openCode={openCode}
                  selected={brain === FREE_KEY}
                  onSelect={() => setPicked(FREE_KEY)}
                  onStatus={reporterFor(FREE_KEY)}
                />
              ) : null}
              {noBrains ? (
                <p className="text-sm text-muted-foreground">
                  No AI agent is ready here, and Forca can’t download one right now. Install one
                  from Settings › Agents, then come back to Bots.
                </p>
              ) : null}
            </div>
          </section>

          <section aria-labelledby="first-bot-what">
            <h2 id="first-bot-what" className="mb-3 text-sm font-semibold">
              What should it help with?
            </h2>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
              {FIRST_BOT_STARTERS.map((starter) => {
                const chosen = starterId === starter.id
                return (
                  <button
                    key={starter.id}
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => setDraft(chosen ? EMPTY_FIRST_BOT_DRAFT : starterDraft(starter))}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                      chosen
                        ? 'border-foreground/40 bg-accent/60 ring-1 ring-foreground/20'
                        : 'border-border hover:bg-accent/40'
                    )}
                  >
                    <BotAvatarTile
                      src={BOT_MASCOT_URLS[starter.mascot]}
                      fallback=""
                      className="size-7 rounded-md"
                      style={{ backgroundColor: starter.color }}
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{starter.name}</span>
                      <span className="block text-[11px] text-muted-foreground">
                        {starter.group === 'work' ? 'Work' : 'Everyday'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            <label
              className="mt-5 block text-xs font-medium text-muted-foreground"
              htmlFor="first-bot-name"
            >
              Name
            </label>
            <Input
              id="first-bot-name"
              className="mt-1.5"
              value={draft.name}
              maxLength={BOT_NAME_MAX_LENGTH + 20}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void create()
                }
              }}
            />
            <label
              className="mt-4 block text-xs font-medium text-muted-foreground"
              htmlFor="first-bot-purpose"
            >
              What it’s for <span className="font-normal">(optional)</span>
            </label>
            <Textarea
              id="first-bot-purpose"
              className="mt-1.5 min-h-[84px]"
              placeholder="For example: keeps my week planned and reminds me what’s next."
              value={draft.purpose}
              onChange={(event) => setDraft({ ...draft, purpose: event.target.value })}
            />
          </section>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4 sm:px-8">
          <span
            className="min-w-0 flex-1 truncate text-sm text-muted-foreground"
            aria-live="polite"
          >
            {blockedReason ?? 'Your bot says hello as soon as it starts.'}
          </span>
          <Button type="button" variant="ghost" onClick={skip}>
            Skip for now
          </Button>
          <Button
            type="button"
            disabled={blockedReason !== null || creating}
            onClick={() => void create()}
          >
            {creating ? <LoaderCircle className="animate-spin" /> : null}
            {creating ? 'Creating…' : 'Create bot'}
          </Button>
        </div>
      </div>
    </div>
  )
}
