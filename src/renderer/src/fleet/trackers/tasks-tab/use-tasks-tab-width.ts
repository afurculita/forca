// Forca fork (FOR-543): how wide the Tasks tab is. A split pane can be ~500 px wide; below 720 px
// the views drop their side columns under the main one (fleet/plans/tasks-redesign.md).
import { createContext, useContext, useLayoutEffect, useState, type RefObject } from 'react'

export const TASKS_TAB_NARROW_PX = 720

export type TasksTabWidth = { width: number; narrow: boolean }

const WIDE: TasksTabWidth = { width: TASKS_TAB_NARROW_PX, narrow: false }

export const TasksTabWidthContext = createContext<TasksTabWidth>(WIDE)

/** The tab's width, for the views inside it. */
export function useTasksTabWidth(): TasksTabWidth {
  return useContext(TasksTabWidthContext)
}

/** Measures the tab's root; the shell provides the result through TasksTabWidthContext. */
export function useMeasuredTasksTabWidth(ref: RefObject<HTMLElement | null>): TasksTabWidth {
  const [width, setWidth] = useState(TASKS_TAB_NARROW_PX)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) {
      return
    }
    setWidth(element.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      const next = entries.at(-1)?.contentRect.width
      if (next !== undefined) {
        setWidth(next)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  // Whole pixels, so a sub-pixel resize does not redraw every view.
  const rounded = Math.round(width)
  return { width: rounded, narrow: rounded < TASKS_TAB_NARROW_PX }
}
