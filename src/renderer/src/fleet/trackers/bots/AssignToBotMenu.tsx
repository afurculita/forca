// Forca fork: Assign to bot, for the task page's ⋯ menu and the Tasks list's row menu: pick one of
// your bots; its Home chat gets the task's brief and works on it (fleet/plans/tasks-redesign.md).
import { useMemo, useState } from 'react'
import { Bot as BotIcon, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BotAvatar } from '@/components/bots/avatars/BotAvatar'
import { useBots, useBotsEnabled } from '@/lib/bot-catalog'
import { botRefKey } from '@/lib/bot-hosts'
import { isSharedBotHost } from '@/runtime/hosts/shared-bot-hosts/shared-bot-host-catalog'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import type { Bot } from '../../../../../shared/bot-types'
import { sortBotsBySidebarOrder } from '../../../../../shared/bots/workspaces/bot-homes'
import { formatAgentTypeLabel } from '../../../../../shared/agent-status/presentation/agent-type-label'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { errorText } from '../fleet-trackers-client'
import { assignTaskToBot } from './assign-task-to-bot'

export type AssignToBotTask = Pick<FleetTaskSummary, 'ref' | 'key' | 'title'>

export type AssignToBotProps = {
  task: AssignToBotTask
  /** The host the task lives on; this computer when left out. */
  target?: RuntimeClientTarget
  /** After the brief went to the bot's Home, with that chat's session id. */
  onAssigned?: (bot: Bot, sessionId: string) => void
  disabled?: boolean
}

/** Your own bots, in sidebar order; a teammate's shared bot takes no tasks from you. */
function useAssignableBots(): readonly Bot[] {
  const enabled = useBotsEnabled()
  const listed = useBots(enabled)
  return useMemo(
    () => sortBotsBySidebarOrder(listed.filter((bot) => !isSharedBotHost(bot.hostId))),
    [listed]
  )
}

function useAssign({ task, target, onAssigned }: AssignToBotProps) {
  const [busy, setBusy] = useState<string | null>(null)
  const assign = (bot: Bot): void => {
    if (busy) {
      return
    }
    setBusy(botRefKey(bot))
    assignTaskToBot(bot, task.ref, target)
      .then((sessionId) => {
        toast.success(
          translate('fleet.botTasks.assigned', 'Sent {{key}} to {{bot}}', {
            bot: bot.name,
            key: task.key
          })
        )
        onAssigned?.(bot, sessionId)
      })
      .catch((caught: unknown) => {
        toast.error(
          translate('fleet.botTasks.assignFailed', 'Could not assign {{key}}: {{error}}', {
            key: task.key,
            error: errorText(caught)
          })
        )
      })
      .finally(() => setBusy(null))
  }
  return { busy, assign }
}

/** One row per bot; the list a menu or a fixture shows. */
export function AssignToBotItems({
  bots,
  busy,
  onPick
}: {
  bots: readonly Bot[]
  /** The bot whose assign is under way, by `botRefKey`. */
  busy: string | null
  onPick: (bot: Bot) => void
}): React.JSX.Element {
  const t = useTranslate()
  if (bots.length === 0) {
    return <DropdownMenuItem disabled>{t('fleet.botTasks.noBots', 'No bots yet')}</DropdownMenuItem>
  }
  return (
    <>
      {bots.map((bot) => (
        <DropdownMenuItem
          key={botRefKey(bot)}
          disabled={busy !== null || bot.paused}
          onSelect={() => onPick(bot)}
        >
          <BotAvatar bot={bot} className="size-4 shrink-0 rounded text-[9px]" />
          <span className="min-w-0 flex-1 truncate">{bot.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {bot.paused
              ? t('fleet.botTasks.paused', 'Paused')
              : formatAgentTypeLabel(bot.chatAgent ?? bot.agent)}
          </span>
        </DropdownMenuItem>
      ))}
    </>
  )
}

/** "Assign to bot ▸" inside another dropdown menu, such as a ⋯ menu. */
export function AssignToBotSubmenu(props: AssignToBotProps): React.JSX.Element {
  const t = useTranslate()
  const bots = useAssignableBots()
  const { busy, assign } = useAssign(props)
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={props.disabled}>
        <BotIcon />
        {t('fleet.botTasks.assign', 'Assign to bot')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-48">
        <AssignToBotItems bots={bots} busy={busy} onPick={assign} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/** A standalone "Assign to bot ▾" button with its own menu. */
export function AssignToBotMenu(props: AssignToBotProps): React.JSX.Element {
  const t = useTranslate()
  const bots = useAssignableBots()
  const { busy, assign } = useAssign(props)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={props.disabled || busy !== null}>
          <BotIcon />
          {t('fleet.botTasks.assign', 'Assign to bot')}
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <AssignToBotItems bots={bots} busy={busy} onPick={assign} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
