import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  isTrackerAdapterId,
  type FleetTaskSummary,
  type TrackerAdapterId,
  type TrackerSource,
  type TrackerStatus
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'
import {
  DEFAULT_FILTERS,
  queryFor,
  readSavedFilters,
  writeSavedFilters,
  type SavedFilter,
  type TaskFilters
} from './fleet-task-filters'

const SELECTION_KEY = 'forca.fleetTasks.selection'
const PAGE_SIZE = 50

type Selection = { adapter: TrackerAdapterId | null; sourceId: string | null }

export function readSelection(): Selection {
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

/**
 * Tracker, source, filters and the task list for the fleet Tasks page. `fixed`: one source only,
 * as a workspace's Tasks tab shows its project's (FOR-543); it is not saved as the page's choice.
 */
export function useFleetTaskBrowser(
  target: RuntimeClientTarget,
  fixed?: { adapter: TrackerAdapterId; sourceId: string }
) {
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const [trackers, setTrackers] = useState<TrackerStatus[]>([])
  const [sources, setSources] = useState<TrackerSource[]>([])
  const [selection, setSelection] = useState<Selection>(() => fixed ?? readSelection())
  const isFixed = fixed !== undefined
  const [filters, setFiltersState] = useState<TaskFilters>(DEFAULT_FILTERS)
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(readSavedFilters)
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
          isFixed || usable.some((tracker) => tracker.id === current.adapter)
            ? current
            : { adapter: usable[0]?.id ?? null, sourceId: null }
        )
      })
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, isFixed])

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
          isFixed || list.some((source) => source.id === current.sourceId)
            ? current
            : { ...current, sourceId: list[0]?.id ?? null }
        )
      })
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, selection.adapter, isFixed])

  useEffect(() => {
    if (!isFixed) {
      localStorage.setItem(SELECTION_KEY, JSON.stringify(selection))
    }
  }, [selection, isFixed])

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
          ...queryFor(sourceId, filters),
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
    [client, filters, selection]
  )

  // Typing waits a moment so each key press does not start a search.
  useEffect(() => {
    const timer = setTimeout(() => void load(false, null), filters.text ? 250 : 0)
    return () => clearTimeout(timer)
  }, [load, reloadKey, filters.text])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])
  // Stable, so a view can apply its own search with it in an effect (FOR-543).
  const setFilters = useCallback(
    (patch: Partial<TaskFilters>) => setFiltersState((current) => ({ ...current, ...patch })),
    []
  )

  /** Shows one tracker's source, as when Cmd-J opens a task from it. */
  const show = useCallback((adapter: TrackerAdapterId, sourceId: string) => {
    setSelection({ adapter, sourceId })
    setFiltersState(DEFAULT_FILTERS)
  }, [])

  return {
    client,
    trackers,
    sources,
    selection,
    selectTracker: (adapter: TrackerAdapterId) => {
      setSelection({ adapter, sourceId: null })
      setFiltersState(DEFAULT_FILTERS)
    },
    show,
    selectSource: (sourceId: string) => {
      setSelection((current) => ({ ...current, sourceId }))
      setFiltersState((current) => ({ ...DEFAULT_FILTERS, text: current.text }))
    },
    filters,
    setFilters,
    savedFilters: savedFilters.filter(
      (saved) => saved.adapter === selection.adapter && saved.sourceId === selection.sourceId
    ),
    saveFilter: (name: string) => {
      if (!selection.adapter || !selection.sourceId) {
        return
      }
      const next = [
        ...savedFilters,
        {
          id: `${Date.now().toString(36)}`,
          name,
          adapter: selection.adapter,
          sourceId: selection.sourceId,
          filters
        }
      ]
      writeSavedFilters(next)
      setSavedFilters(next)
    },
    deleteFilter: (id: string) => {
      const next = savedFilters.filter((saved) => saved.id !== id)
      writeSavedFilters(next)
      setSavedFilters(next)
    },
    applyFilter: (saved: SavedFilter) => setFiltersState(saved.filters),
    tasks,
    loading,
    error,
    hasMore: cursor !== null,
    loadMore: () => void load(true, cursor),
    reload
  }
}

export type FleetTaskBrowser = ReturnType<typeof useFleetTaskBrowser>
