// Forca fork (FOR-547): the Decisions log's entries: an open question with its options, an answered
// question, and a "Decided" note saved to memory from a chat.
import { useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { MemoryDecision } from '../../../../../../shared/fleet/trackers/decision-log-types'
import { askingChat } from '../../../../../../shared/fleet/trackers/decision-answer'
import type { FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { taskPageKey } from '../tasks-tab-keys'
import { ActorBadge, KindIcon, actorName } from '../ui/task-glyphs'

const DECIDE_PREFIX = /^\s*(?:decide|decision)\s*:\s*/i

/** The question without a "Decide:" word: the ◆ already says it is one. */
export function questionOf(task: Pick<FleetTaskSummary, 'title'>): string {
  const rest = task.title.replace(DECIDE_PREFIX, '')
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : task.title
}

/** The answer as picked: the option's text, or what was written. */
export function answerOf(task: FleetTaskSummary): string | null {
  const answer = task.decision?.answer
  if (!answer) {
    return null
  }
  const picked = answer.option !== undefined ? task.decision?.options[answer.option] : undefined
  return picked ?? answer.text.replace(/^\s*\([0-9a-z]\)\s*/i, '')
}

/** The chat that asked and who it was: the `asked` event, else the task's first chat. */
export function askerOf(
  task: FleetTaskSummary,
  chats: ReadonlyMap<string, ChatFacts>
): { actor: TaskActor | null; sessionId: string | null } {
  const asked = task.history?.findLast((event) => event.kind === 'asked')
  const sessionId =
    (asked?.actor.type === 'agent' ? asked.actor.sessionId : undefined) ?? askingChat(task)
  if (asked && asked.actor.type !== 'person') {
    return { actor: asked.actor, sessionId: sessionId ?? null }
  }
  const agent = sessionId ? chats.get(sessionId)?.agent : null
  return {
    actor: agent ? { type: 'agent', agent, ...(sessionId ? { sessionId } : {}) } : null,
    sessionId: sessionId ?? null
  }
}

function Meta({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-muted-foreground">
      {children}
    </div>
  )
}

function keyAndPlan(key: string | null, plan: FleetGoal | null): string | null {
  return [key, plan?.name].filter(Boolean).join(' · ') || null
}

/** `asked by Claude in "Chat"`, `saved to memory in "Chat"`, as far as it is known. */
function bySentence(
  t: ReturnType<typeof useTranslate>,
  verb: 'asked' | 'saved',
  actor: TaskActor | null,
  chatTitle: string | null
): string {
  const agent = actor && actor.type !== 'person' ? actorName(actor) : null
  const chat = chatTitle ?? ''
  if (verb === 'asked') {
    if (agent && chatTitle) {
      return t('fleet.tasksTab.decisions.askedByIn', 'asked by {{agent}} in "{{chat}}"', {
        agent,
        chat
      })
    }
    if (agent) {
      return t('fleet.tasksTab.decisions.askedBy', 'asked by {{agent}}', { agent })
    }
    return chatTitle
      ? t('fleet.tasksTab.decisions.askedIn', 'asked in "{{chat}}"', { chat })
      : t('fleet.tasksTab.decisions.asked', 'asked')
  }
  if (agent && chatTitle) {
    return t('fleet.tasksTab.decisions.savedByIn', 'saved to memory by {{agent}} in "{{chat}}"', {
      agent,
      chat
    })
  }
  return chatTitle
    ? t('fleet.tasksTab.decisions.savedIn', 'saved to memory in "{{chat}}"', { chat })
    : t('fleet.tasksTab.decisions.saved', 'saved to memory')
}

const ROW =
  'flex w-full min-w-0 items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'

export function AskedEntry({
  task,
  plan,
  chats,
  onOpenTask
}: {
  task: FleetTaskSummary
  plan: FleetGoal | null
  chats: ReadonlyMap<string, ChatFacts>
  onOpenTask: (key: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const answer = answerOf(task)
  const asker = askerOf(task, chats)
  const answeredBy = task.decision?.answer?.actor ?? null
  const label = keyAndPlan(task.key, plan)
  return (
    <li>
      <button
        type="button"
        data-forca-decision-entry="asked"
        onClick={() => onOpenTask(taskPageKey(task))}
        className={ROW}
      >
        <KindIcon kind="decision" open={false} className="mt-0.5 text-status-warning" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-foreground">{questionOf(task)}</span>
          {answer ? (
            <span className="mt-0.5 flex gap-1.5 text-foreground/85">
              <span aria-hidden className="shrink-0 text-status-success">
                →
              </span>
              <span className="min-w-0">{answer}</span>
            </span>
          ) : null}
          <Meta>
            {label ? <span>{label}</span> : null}
            {task.decision?.answer ? (
              <span className="inline-flex items-center gap-1">
                <ActorBadge actor={answeredBy} className="size-3.5 text-3xs" />
                {answeredBy?.type === 'person' || !answeredBy
                  ? t('fleet.tasksTab.decisions.you', 'you')
                  : actorName(answeredBy)}
              </span>
            ) : (
              <span>{t('fleet.tasksTab.decisions.closed', 'closed without an answer')}</span>
            )}
            <span>
              {bySentence(
                t,
                'asked',
                asker.actor,
                asker.sessionId ? (chats.get(asker.sessionId)?.title ?? null) : null
              )}
            </span>
          </Meta>
        </span>
      </button>
    </li>
  )
}

export function MemoryEntry({
  decision,
  plan,
  chats,
  onOpenTask,
  onOpenChat
}: {
  decision: MemoryDecision
  plan: FleetGoal | null
  chats: ReadonlyMap<string, ChatFacts>
  onOpenTask: (key: string) => void
  onOpenChat: (sessionId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const facts = decision.sessionId ? chats.get(decision.sessionId) : undefined
  const actor: TaskActor | null = facts?.agent ? { type: 'agent', agent: facts.agent } : null
  const label = keyAndPlan(decision.taskKey, plan)
  const target = decision.taskKey ?? decision.sessionId
  const body = (
    <>
      <span
        aria-hidden
        className="inline-grid w-4 shrink-0 place-items-center pt-0.5 text-2xs text-muted-foreground"
      >
        ❝
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-foreground/90">{decision.text}</span>
        <Meta>
          {label ? <span>{label}</span> : null}
          <span>{bySentence(t, 'saved', actor, decision.chatTitle ?? facts?.title ?? null)}</span>
        </Meta>
      </span>
    </>
  )
  return (
    <li>
      {target ? (
        <button
          type="button"
          data-forca-decision-entry="memory"
          onClick={() =>
            decision.taskKey
              ? onOpenTask(decision.taskKey)
              : decision.sessionId && onOpenChat(decision.sessionId)
          }
          className={ROW}
        >
          {body}
        </button>
      ) : (
        <div data-forca-decision-entry="memory" className={cn(ROW, 'hover:bg-transparent')}>
          {body}
        </div>
      )}
    </li>
  )
}

export function OpenDecision({
  task,
  plan,
  chats,
  onOpenTask,
  onAnswer
}: {
  task: FleetTaskSummary
  plan: FleetGoal | null
  chats: ReadonlyMap<string, ChatFacts>
  onOpenTask: (key: string) => void
  onAnswer: (task: FleetTaskSummary, option: number) => Promise<boolean>
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState<number | null>(null)
  const asker = askerOf(task, chats)
  const options = task.decision?.options ?? []
  const recommended = task.decision?.recommended
  const label = keyAndPlan(task.key, plan)
  const answer = async (option: number): Promise<void> => {
    setBusy(option)
    await onAnswer(task, option)
    setBusy(null)
  }
  return (
    <li
      data-forca-decision-entry="open"
      className="flex items-start gap-2.5 border-s-2 border-status-warning px-3 py-2.5 not-first:border-t not-first:border-t-border"
    >
      <KindIcon kind="decision" className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpenTask(taskPageKey(task))}
          className="text-left text-sm font-medium text-foreground hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {questionOf(task)}
        </button>
        <Meta>
          {label ? <span>{label}</span> : null}
          <span>
            {bySentence(
              t,
              'asked',
              asker.actor,
              asker.sessionId ? (chats.get(asker.sessionId)?.title ?? null) : null
            )}
          </span>
        </Meta>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {options.length > 0 ? (
            options.map((option, index) => (
              <Button
                key={index}
                variant="outline"
                size="xs"
                disabled={busy !== null}
                onClick={() => void answer(index)}
                className="h-auto min-h-6 max-w-full justify-start py-1 text-left font-normal whitespace-normal"
              >
                {busy === index ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <span className="font-mono text-2xs text-muted-foreground">{index + 1}</span>
                )}
                <span className="min-w-0">{option}</span>
                {recommended === index ? (
                  <span className="text-2xs text-muted-foreground">
                    {t('fleet.decision.recommended', 'recommended')}
                  </span>
                ) : null}
              </Button>
            ))
          ) : (
            <Button variant="outline" size="xs" onClick={() => onOpenTask(taskPageKey(task))}>
              {t('fleet.tasksTab.decisions.answer', 'Answer…')}
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}
