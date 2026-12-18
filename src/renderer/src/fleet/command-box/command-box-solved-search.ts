// Forca fork (fleet/plans/command-box.md, step 6): searches memory for the question in the box, a
// moment after typing stops, and keeps the "Solved before" rows for the list to show. The box's
// chat input runs the search once; every reader of the list reads the answer here.
import { useEffect } from 'react'
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import {
  pickSolvedBefore,
  solvedBeforeWords,
  type CommandBoxMemoryHit,
  type CommandBoxSolved
} from './command-box-solved'

const WAIT_MS = 300

/** The rows found, and the question they answer: rows for older text are never shown. */
export const useSolvedBefore = create<{ text: string; rows: CommandBoxSolved[] }>(() => ({
  text: '',
  rows: []
}))

/** The rows for `text`, or none while its search runs. */
export function solvedBeforeFor(
  state: { text: string; rows: readonly CommandBoxSolved[] },
  text: string
): readonly CommandBoxSolved[] {
  return state.text === text.trim() ? state.rows : []
}

export function useSolvedBeforeSearch(text: string, worktreeId: string | null): void {
  useEffect(() => {
    const question = text.trim()
    const words = solvedBeforeWords(question)
    if (!words || !worktreeId) {
      return
    }
    let live = true
    const timer = window.setTimeout(() => {
      callRuntimeRpc<{ hits: CommandBoxMemoryHit[] }>({ kind: 'local' }, 'memory.search', {
        workspaceId: worktreeId,
        scope: 'all',
        query: words.join(' ')
      }).then(
        (found) => {
          if (live) {
            useSolvedBefore.setState({ text: question, rows: pickSolvedBefore(found.hits, words) })
          }
        },
        // No memory, or it could not be read: the list simply has no "Solved before" rows.
        () => {}
      )
    }, WAIT_MS)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
  }, [text, worktreeId])
}
