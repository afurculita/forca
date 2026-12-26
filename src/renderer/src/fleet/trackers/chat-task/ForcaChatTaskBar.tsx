// Forca fork: the chat's task bar at the top of its transcript, its picker, its forms, and what
// `/task`, `#` and Make task ask of it (fleet/plans/tasks-redesign.md, In a chat). It reads the
// chat's own task, so it works with the sidebar closed and without a plan.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type React from 'react'
import { toast } from 'sonner'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { useChatWorkRead } from '../../session-recap/use-chat-work'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'
import { openFleetTaskPage } from '../sidebar/open-in-tasks'
import {
  briefText,
  createChatTask,
  finishTask,
  linkChatToTask,
  markInReview,
  taskBrief,
  unlinkChat
} from './chat-task-actions'
import {
  MAKE_TASK_EVENT,
  notePickedTask,
  registerChatTaskBar,
  updatePickedBrief
} from './chat-task-bridge'
import { ChatTaskBarRow, type ChatTaskFlash } from './ChatTaskBarRow'
import { ChatTaskPicker } from './ChatTaskPicker'
import {
  ChatTaskCreateDialog,
  ChatTaskFinishDialog,
  titleFromMessage,
  type ChatTaskCreateRequest
} from './ChatTaskDialogs'

const FLASH_MS = 6000

type Picking =
  | { mode: 'work' }
  | { mode: 'hash'; insert: (key: string) => void; cancel: () => void }

type Form =
  | { kind: 'finish' }
  | { kind: 'create'; initial: ChatTaskCreateRequest; from: FleetTaskSummary | null }

type Measurable = { getBoundingClientRect: () => DOMRect }

const failed = (caught: unknown) => toast.error(errorText(caught))

/** The workspace whose tabs hold the chat: its project is the picker's when the chat has no task. */
function useChatWorkspace(sessionId: string): string | null {
  return useAppStoreKey('unifiedTabsByWorktree', (byWorktree) => {
    for (const [worktreeId, tabs] of Object.entries(byWorktree)) {
      if (tabs.some((tab) => tab.contentType === 'agent-session' && tab.entityId === sessionId)) {
        return worktreeId
      }
    }
    return null
  })
}

/**
 * Task changes reach it as events (main announces the CLI's), and the recap strip's read while the
 * agent works is shared, so the bar itself never polls.
 */
export function ForcaChatTaskBar({
  pane
}: {
  pane: { target: RuntimeClientTarget; sessionId: string }
}): React.JSX.Element {
  const t = useTranslate()
  const { target, sessionId } = pane
  const worktreeId = useChatWorkspace(sessionId)
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const work = useChatWorkRead({ target, chatId: sessionId, working: false })
  const bar = work
    ? (work.bar ?? (work.current ? { task: work.current, phase: null } : null))
    : null
  const task = bar?.task ?? null
  const projectId =
    task?.ref.adapter === 'local'
      ? task.ref.sourceId
      : worktreeId
        ? getRepoIdFromWorktreeId(worktreeId)
        : null
  const rootRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<Measurable>({ getBoundingClientRect: () => new DOMRect() })
  const [picking, setPicking] = useState<Picking | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [flash, setFlash] = useState<ChatTaskFlash | null>(null)

  useEffect(() => {
    if (!flash) {
      return
    }
    const timer = setTimeout(() => setFlash(null), FLASH_MS)
    return () => clearTimeout(timer)
  }, [flash])

  const showMade = useCallback((made: FleetTaskSummary) => {
    setFlash({ task: made, open: () => openFleetTaskPage(made.ref, made.key) })
  }, [])

  const makeTask = useCallback(
    async (request: ChatTaskCreateRequest, from: FleetTaskSummary | null) => {
      if (!projectId) {
        return
      }
      const made = await createChatTask(client, {
        projectId,
        title: request.title,
        body: request.body,
        chatId: sessionId,
        from,
        start: request.start
      })
      showMade(made)
    },
    [client, projectId, sessionId, showMade]
  )

  // `/task`, `#` and Make task reach the bar through the chat's id.
  const live = useRef({ task, makeTask, ready: work !== undefined && work !== null && !!projectId })
  live.current = { task, makeTask, ready: work !== undefined && work !== null && !!projectId }
  useEffect(
    () =>
      registerChatTaskBar(sessionId, {
        makeTask: (title) => {
          if (!live.current.ready) {
            toast.message(
              translate('fleet.chatTask.unavailable', 'Tasks are not available in this chat.')
            )
            return
          }
          void live.current
            .makeTask({ title, body: '', start: false }, live.current.task)
            .catch(failed)
        },
        pickTask: (insert, cancel) => {
          const composer = rootRef.current
            ?.closest('[data-native-chat-root="true"]')
            ?.querySelector('[data-native-chat-composer-scope]')
          if (!live.current.ready || !composer) {
            cancel()
            return
          }
          anchorRef.current = composer
          setPicking({ mode: 'hash', insert, cancel })
        }
      }),
    [sessionId]
  )

  useEffect(() => {
    const root = rootRef.current?.closest('[data-native-chat-root="true"]')
    if (!root) {
      return
    }
    const onMake = (event: Event): void => {
      const detail: unknown = event instanceof CustomEvent ? event.detail : null
      const text =
        detail && typeof detail === 'object' && 'text' in detail && typeof detail.text === 'string'
          ? detail.text
          : null
      if (!live.current.ready || text === null) {
        return
      }
      event.preventDefault()
      setForm({
        kind: 'create',
        from: live.current.task,
        initial: { title: titleFromMessage(text), body: text, start: false }
      })
    }
    root.addEventListener(MAKE_TASK_EVENT, onMake)
    return () => root.removeEventListener(MAKE_TASK_EVENT, onMake)
  }, [])

  if (work === undefined || work === null) {
    // Nothing until the host answers; a host without tasks never shows the bar.
    return <div ref={rootRef} data-forca-chat-task-bar="" className="contents" />
  }

  const openPicker = (): void => {
    if (rootRef.current) {
      anchorRef.current = rootRef.current
    }
    setPicking({ mode: 'work' })
  }
  const closePicker = (): void => {
    if (picking?.mode === 'hash') {
      picking.cancel()
    }
    setPicking(null)
  }
  const pick = (chosen: FleetTaskSummary): void => {
    const was = picking
    setPicking(null)
    if (was?.mode === 'hash') {
      const brief = briefText(chosen, '', null)
      notePickedTask(sessionId, {
        key: chosen.key,
        brief,
        link: () => void linkChatToTask(client, chosen, sessionId, false).catch(failed)
      })
      void taskBrief(client, chosen).then((full) => updatePickedBrief(sessionId, chosen.key, full))
      was.insert(chosen.key)
      return
    }
    void linkChatToTask(client, chosen, sessionId, true).catch(failed)
  }

  const actions = {
    open: () => task && openFleetTaskPage(task.ref, task.key),
    work: openPicker,
    unlink: () => task && void unlinkChat(client, task.ref, sessionId).catch(failed),
    review: () =>
      task &&
      void markInReview(client, task.ref, sessionId)
        .then((moved) => {
          if (!moved) {
            toast.message(t('fleet.chatTask.noReview', 'This tracker has no review status.'))
          }
        })
        .catch(failed),
    finish: () => setForm({ kind: 'finish' }),
    followUp: () =>
      setForm({ kind: 'create', from: task, initial: { title: '', body: '', start: false } })
  }

  return (
    <div ref={rootRef} data-forca-chat-task-bar="" className="shrink-0">
      <Popover open={picking !== null} onOpenChange={(open) => !open && closePicker()}>
        <PopoverAnchor virtualRef={anchorRef} />
        <ChatTaskBarRow bar={bar} canPick={projectId !== null} actions={actions} flash={flash} />
        {picking && projectId ? (
          <PopoverContent
            align="start"
            side={picking.mode === 'hash' ? 'top' : 'bottom'}
            className="w-[min(440px,calc(100vw-48px))] p-0"
          >
            <ChatTaskPicker
              client={client}
              projectId={projectId}
              currentKey={task?.key ?? null}
              placeholder={
                picking.mode === 'hash'
                  ? t('fleet.chatTask.pickerHash', 'Name a task in your message…')
                  : t('fleet.chatTask.pickerWork', 'Work on a task…')
              }
              onPick={pick}
              onClose={closePicker}
              {...(picking.mode === 'work'
                ? {
                    onNew: (title: string) => {
                      setPicking(null)
                      setForm({
                        kind: 'create',
                        from: null,
                        initial: { title, body: '', start: true }
                      })
                    }
                  }
                : {})}
            />
          </PopoverContent>
        ) : null}
      </Popover>
      {form?.kind === 'finish' && task ? (
        <ChatTaskFinishDialog
          task={task}
          onClose={() => setForm(null)}
          onFinish={async (note) => {
            const done = await finishTask(client, task.ref, sessionId, note)
            if (!done) {
              throw new Error(t('fleet.chatTask.noDone', 'This tracker has no done status.'))
            }
            setForm(null)
          }}
        />
      ) : null}
      {form?.kind === 'create' ? (
        <ChatTaskCreateDialog
          initial={form.initial}
          from={form.from}
          onClose={() => setForm(null)}
          onCreate={async (request) => {
            await makeTask(request, form.from)
            setForm(null)
          }}
        />
      ) : null}
    </div>
  )
}

/**
 * The seam: upstream's banner above a chat's messages, then the task bar under it
 * (NativeChatWorkerAutoCloseBanner.tsx exports its banner through this).
 */
export function withForcaChatTaskBar<
  P extends { pane: { target: RuntimeClientTarget; sessionId: string } }
>(Banner: (props: P) => React.JSX.Element | null): (props: P) => React.JSX.Element {
  return function BannerWithTaskBar(props: P) {
    return (
      <>
        <Banner {...props} />
        <ForcaChatTaskBar pane={props.pane} />
      </>
    )
  }
}
