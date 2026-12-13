import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  isTrackerAdapterId,
  type FleetTaskSummary,
  type TaskStatusCategory,
  type TrackerAdapterId,
  type TrackerSource,
  type TrackerStatus
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'

export type CategoryFilter = 'open' | 'all' | 'done'

const SELECTION_KEY = 'forca.fleetTasks.selection'
const PAGE_SIZE = 50

type Selection = { adapter: TrackerAdapterId | null; sourceId: string | null }

function readSelection(): Selection {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SELECTION_KEY) ?? 'null')
    if (parsed && typeof parsed === 'object' && 'adapter' in parsed && 'sourceId' in parsed) {
      const adapter = isTrackerAdapterId(parsed.adapter) ? parsed.adapter : null
      const sourceId = typeof parsed.sourceId === 'string' ? parsed.sourceId : null
      return { adapter, sourceId }
    }
  } catch {
    // A bad saved value just means no saved choice.
  }
  return { adapter: null, sourceId: null }
}

function categoriesFor(filter: CategoryFilter): TaskStatusCategory[] | undefined {
  return filter === 'open' ? ['todo', 'doing'] : filter === 'done' ? ['done'] : undefined
}

/** Tracker, source, filters and the task list for the fleet Tasks page. */
export function useFleetTaskBrowser(target: RuntimeClientTarget) {
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const [trackers, setTrackers] = useState<TrackerStatus[]>([])
  const [sources, setSources] = useState<TrackerSource[]>([])
  const [selection, setSelection] = useState<Selection>(readSelection)
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<CategoryFilter>('open')
  const [tasks, setTasks] = useState<FleetTaskSummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const requestId = useRef(0)

  useEffect(() => {
    let live = true
    client
      .status()
      .then((statuses) => {
        if (!live) {
          return
        }
        const usable = statuses.filter((status) => status.connected)
        setTrackers(usable)
        setSelection((current) =>
          usable.some((tracker) => tracker.id === current.adapter)
            ? current
            : { adapter: usable[0]?.id ?? null, sourceId: null }
        )
      })
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client])

  useEffect(() => {
    if (!selection.adapter) {
      setSources([])
      return
    }
    let live = true
    client
      .sources(selection.adapter)
      .then((list) => {
        if (!live) {
          return
        }
        setSources(list)
        setSelection((current) =>
          list.some((source) => source.id === current.sourceId)
            ? current
            : { ...current, sourceId: list[0]?.id ?? null }
        )
      })
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, selection.adapter])

  useEffect(() => {
    localStorage.setItem(SELECTION_KEY, JSON.stringify(selection))
  }, [selection])

  const load = useCallback(
    async (append: boolean, after: string | null) => {
      const { adapter, sourceId } = selection
      if (!adapter || !sourceId) {
        setTasks([])
        return
      }
      const id = ++requestId.current
      setLoading(true)
      setError(null)
      try {
        const page = await client.search(adapter, {
          sourceId,
          text: text.trim() || undefined,
          categories: categoriesFor(filter),
          cursor: after,
          limit: PAGE_SIZE
        })
        if (id === requestId.current) {
          setTasks((previous) => (append ? [...previous, ...page.tasks] : page.tasks))
          setCursor(page.nextCursor)
        }
      } catch (caught) {
        if (id === requestId.current) {
          setError(errorText(caught))
          if (!append) {
            setTasks([])
          }
        }
      }
      // No finally: the React compiler cannot compile try/finally.
      if (id === requestId.current) {
        setLoading(false)
      }
    },
    [client, filter, selection, text]
  )

  // Typing waits a moment so each key press does not start a search.
  useEffect(() => {
    const timer = setTimeout(() => void load(false, null), text ? 250 : 0)
    return () => clearTimeout(timer)
  }, [load, reloadKey, text])

  return {
    client,
    trackers,
    sources,
    selection,
    selectTracker: (adapter: TrackerAdapterId) => setSelection({ adapter, sourceId: null }),
    selectSource: (sourceId: string) => setSelection((current) => ({ ...current, sourceId })),
    text,
    setText,
    filter,
    setFilter,
    tasks,
    loading,
    error,
    hasMore: cursor !== null,
    loadMore: () => void load(true, cursor),
    reload: () => setReloadKey((key) => key + 1)
  }
}

export type FleetTaskBrowser = ReturnType<typeof useFleetTaskBrowser>
