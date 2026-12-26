// Forca fork (FOR-544, fleet/plans/tasks-redesign.md "Now"): where the Tasks tab opens. What waits
// on you, what runs now, what is in review and what comes next, for the workspace's project.
import { useEffect, useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { checkOf } from '../../../../../../shared/fleet/trackers/task-structured'
import { openChatUrl } from '../../../forca-url/forca-url-places'
import { errorText } from '../../fleet-trackers-client'
import { answerDecision } from '../../sidebar/answer-decision'
import { approveGoal, sendGoalBack } from '../../sidebar/goal-approval-actions'
import { useTasksTab } from '../tasks-tab-context'
import { taskPageKey } from '../tasks-tab-keys'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { NowBody, type NowActions } from './now/NowSections'
import { nowChatIds, nowModel, topDecision } from './now/now-model'
import { isTypingTarget } from './tab-keys'
import {
  recordCheckResult,
  useChatFacts,
  useCommitCounts,
  usePullRequestsByTask
} from './use-task-facts'

const EMPTY: FleetTaskSummary[] = []

export function NowView({ projectId, nav }: TasksTabViewProps): React.JSX.Element {
  const { client, scope, startTask, worktreeId } = useTasksTab()
  const tasks = scope?.tasks ?? EMPTY
  const goals = useMemo(() => scope?.goals ?? [], [scope])
  const chatIds = useMemo(() => nowChatIds(tasks, goals), [goals, tasks])
  const chats = useChatFacts(client.target, chatIds)
  const commits = useCommitCounts(client.target, projectId)
  const pullRequests = usePullRequestsByTask(projectId)
  const model = useMemo(
    () => nowModel({ projectId, tasks, goals, chats, commits, pullRequests }),
    [chats, commits, goals, projectId, pullRequests, tasks]
  )

  const actions = useMemo(
    (): NowActions => ({
      openTask: (task) => nav.openTask(taskPageKey(task)),
      openPlan: nav.openPlan,
      openChat: (sessionId) => void openChatUrl(sessionId, null),
      answer: async (task, option) => {
        const text = task.decision?.options[option]
        if (!text) {
          return false
        }
        try {
          const full = await client.get(task.ref)
          return await answerDecision(client, full, `(${option + 1}) ${text}`)
        } catch (caught) {
          toast.error(errorText(caught))
          return false
        }
      },
      loadSteps: async (task) => {
        if (task.check?.steps.length) {
          return task.check.steps
        }
        const full = await client.get(task.ref)
        return (
          checkOf({ labels: full.labels, description: full.descriptionMarkdown, check: full.check })
            ?.steps ?? []
        )
      },
      checkResult: async (task, outcome, note) => {
        try {
          await recordCheckResult(client.target, task.ref, outcome, note)
          toast.success(
            outcome === 'passed'
              ? translate('fleet.now.checkPassed', 'Marked passed. {{key}} is done.', {
                  key: task.key
                })
              : translate('fleet.now.checkFailed', 'Marked failed. {{key}} is done.', {
                  key: task.key
                })
          )
          return true
        } catch (caught) {
          toast.error(
            translate('fleet.now.checkSaveFailed', 'Could not save the result: {{error}}', {
              error: errorText(caught)
            })
          )
          return false
        }
      },
      approve: (goal) => approveGoal(client, goal),
      sendBack: (goal, note) => sendGoalBack(client, goal, note),
      start: startTask
    }),
    [client, nav, startTask]
  )

  // Number keys answer the top decision while focus is in this tab and not in a field.
  const rootRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<{ task: FleetTaskSummary; options: number } | null>(null)
  const top = topDecision(model.needs)
  topRef.current = top ? { task: top, options: top.decision?.options.length ?? 0 } : null
  const answering = useRef(false)
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const digit = Number(event.key)
      const current = topRef.current
      if (
        !current ||
        !/^[1-9]$/.test(event.key) ||
        digit > current.options ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.repeat ||
        isTypingTarget(event.target) ||
        answering.current
      ) {
        return
      }
      const tab = rootRef.current?.closest('[data-forca-tasks-tab]')
      if (!tab || !tab.contains(document.activeElement)) {
        return
      }
      event.preventDefault()
      answering.current = true
      void actions.answer(current.task, digit - 1).finally(() => {
        answering.current = false
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [actions])

  return (
    <div ref={rootRef} tabIndex={-1} className="outline-none">
      <NowBody model={model} actions={actions} worktreeId={worktreeId} loading={!scope} />
    </div>
  )
}
