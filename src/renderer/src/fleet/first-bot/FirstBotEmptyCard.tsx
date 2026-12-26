// Forca fork: the bots sidebar's "Your AI teammate" card, whose New bot opens the full first-bot
// screen instead of the New bot dialog. Upstream's card is used as it is.
import type { JSX } from 'react'
import { SidebarBotsEmptyState } from '@/components/bots/sidebar/SidebarBotsEmptyState'
import { openFirstBotScreen } from './first-bot-screen-store'

/** Takes the same props as upstream's card; its `onNewBot` (the dialog) is replaced. */
export function FirstBotEmptyCard(_props: { onNewBot: () => void }): JSX.Element {
  return <SidebarBotsEmptyState onNewBot={openFirstBotScreen} />
}
