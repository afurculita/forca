// Forca fork (FOR-545): everything a task page shows, loaded for one task and kept current.
import { useEffect, useState } from 'react'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import type {
  FleetTask,
  FleetTaskRef,
  TaskComment,
  TrackerCapability
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../../../fleet-trackers-client'
import { onFleetTasksChanged } from '../../../work/fleet-task-change-events'
import { isLiveChat, taskChatIds } from './task-page-model'
import { loadChatFacts } from './task-page-rpc'

/** A live chat's last step changes as it works. */
const LIVE_CHAT_POLL_MS = 20_000

export function useTaskPageData(client: FleetTrackersClient, taskRef: FleetTaskRef) {
  const [task, setTask] = useState<FleetTask | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [comments, setComments] = useState<TaskComment[]>([])
  const [commits, setCommits] = useState<TaskCommits | null>(null)
  const [chats, setChats] = useState<ChatFacts[]>([])
  const [capabilities, setCapabilities] = useState<TrackerCapability[]>([])
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((key) => key + 1)

  useEffect(() => onFleetTasksChanged(() => setReloadKey((key) => key + 1)), [])

  const adapter = taskRef.adapter
  useEffect(() => {
    let live = true
    client
      .status()
      .then((statuses) => {
        if (live) {
          setCapabilities(statuses.find((status) => status.id === adapter)?.capabilities ?? [])
        }
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [adapter, client])

  useEffect(() => {
    let live = true
    client
      .get(taskRef)
      .then((next) => {
        if (live) {
          setTask(next)
          setError(null)
        }
      })
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, taskRef, reloadKey])

  const canComment = capabilities.includes('comments')
  useEffect(() => {
    if (!canComment) {
      return
    }
    let live = true
    client
      .comments(taskRef)
      .then((list) => live && setComments(list))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [canComment, client, taskRef, reloadKey])

  const local = adapter === 'local'
  useEffect(() => {
    if (!local) {
      return
    }
    let live = true
    client
      .commits(taskRef)
      .then((next) => live && setCommits(next))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [client, local, taskRef, reloadKey])

  const chatKey = task ? taskChatIds(task).join('\n') : ''
  const anyLive = chats.some(isLiveChat)
  useEffect(() => {
    const ids = chatKey ? chatKey.split('\n') : []
    let live = true
    const load = () =>
      loadChatFacts(client, ids)
        .then((facts) => live && setChats(facts))
        .catch(() => undefined)
    void load()
    const timer = anyLive ? window.setInterval(() => void load(), LIVE_CHAT_POLL_MS) : null
    return () => {
      live = false
      if (timer !== null) {
        window.clearInterval(timer)
      }
    }
  }, [anyLive, chatKey, client])

  return { task, setTask, error, comments, setComments, commits, chats, capabilities, reload }
}
