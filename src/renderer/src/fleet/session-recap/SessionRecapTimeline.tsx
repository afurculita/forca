// Forca fork: the recap panel's Timeline tab: your prompts, newest first, each with the steps the
// agents took for it. Built from the loaded messages, no model.
import { useMemo } from 'react'
import type React from 'react'
import { Bot, MessageSquare, Wrench } from 'lucide-react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import {
  buildSessionRecapTimeline,
  type SessionRecapStepKind
} from '../../../../shared/fleet/session-recap/session-recap-timeline'
import { sessionRecapAgentColor } from '../../../../shared/fleet/session-recap/session-recap-text'
import type { SessionRecapFacts } from '../../../../shared/fleet/session-recap/session-recap-types'
import { SessionRecapAgentDot } from './SessionRecapParts'

const ICON: Record<SessionRecapStepKind, React.ComponentType<{ className?: string }>> = {
  tool: Wrench,
  subagent: Bot,
  reply: MessageSquare
}

function useClock(): (at: number | null) => string {
  const locale = useIntlLocale()
  const format = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }),
    [locale]
  )
  return (at) => (at ? format.format(at) : '')
}

export function SessionRecapTimeline({
  facts,
  messages
}: {
  facts: SessionRecapFacts
  messages: readonly NativeChatMessage[]
}): React.JSX.Element {
  const t = useTranslate()
  const clock = useClock()
  const turns = useMemo(() => buildSessionRecapTimeline(messages).toReversed(), [messages])
  if (turns.length === 0) {
    return (
      <div className="text-[12.5px] text-muted-foreground">
        {t('fleet.sessionRecap.noSteps', 'Nothing happened yet.')}
      </div>
    )
  }
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {turns.map((turn) => (
        <li key={turn.id}>
          <div className="flex gap-2 text-[12.5px] font-semibold">
            <span className="w-16 shrink-0 whitespace-nowrap font-mono text-[11px] font-normal text-muted-foreground">
              {clock(turn.at)}
            </span>
            <span className="min-w-0">
              {turn.prompt || t('fleet.sessionRecap.earlier', 'Earlier steps')}
            </span>
          </div>
          {turn.hidden > 0 ? (
            <div className="ms-18 text-[11.5px] text-muted-foreground">
              {t('fleet.sessionRecap.hiddenSteps', '{{count}} earlier steps', {
                count: turn.hidden
              })}
            </div>
          ) : null}
          <ul className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0">
            {turn.steps.map((step) => {
              const Icon = ICON[step.kind]
              return (
                <li key={step.id} className="flex items-start gap-2 text-[12px]">
                  <span className="w-16 shrink-0 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                    {clock(step.at)}
                  </span>
                  <SessionRecapAgentDot
                    color={sessionRecapAgentColor(facts, step.agent)}
                    className="mt-1"
                  />
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 break-words">
                    {step.kind === 'subagent'
                      ? t('fleet.sessionRecap.startedSubagent', 'Started subagent: {{job}}', {
                          job: step.text
                        })
                      : step.text}
                  </span>
                </li>
              )
            })}
          </ul>
        </li>
      ))}
    </ol>
  )
}
