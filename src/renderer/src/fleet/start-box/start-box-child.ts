// Forca fork (fleet/plans/child-workspaces.md): the Start box's "in a child" switch and where the
// child lives. ⌃Enter or the "+" on Child workspaces turns it on (a new branch of the workspace);
// the places menu beside the "+" picks another repo or a folder; the chip's × turns it off;
// closing the box clears it. Kept apart from start-box-store.ts so the launch code can read it
// without the box's window hooks.
import { create } from 'zustand'

/** Where a new child lives: a new branch of the parent, a new branch in another repo (from that
 *  repo's usual base), or a folder workspace as it is. */
export type ChildPlace =
  | { kind: 'branch' }
  | { kind: 'repo'; repoId: string; name: string }
  | { kind: 'folder'; worktreeId: string; name: string }

const BRANCH: ChildPlace = { kind: 'branch' }

export const useStartBoxChild = create<{ inChild: boolean; place: ChildPlace }>(() => ({
  inChild: false,
  place: BRANCH
}))

/** On: a new child, as a branch of this workspace. Off: the chat starts here. */
export function setStartBoxInChild(inChild: boolean): void {
  const state = useStartBoxChild.getState()
  if (state.inChild !== inChild || state.place !== BRANCH) {
    useStartBoxChild.setState({ inChild, place: BRANCH })
  }
}

/** A new child in the given place. */
export function setStartBoxChildPlace(place: ChildPlace): void {
  useStartBoxChild.setState({ inChild: true, place })
}

/** True while the open box asks for its new chat to start in a child workspace. */
export function startBoxLaunchesInChild(): boolean {
  return useStartBoxChild.getState().inChild
}

/** Where the open box's new chat goes, or null when it starts here. */
export function startBoxChildPlace(): ChildPlace | null {
  const { inChild, place } = useStartBoxChild.getState()
  return inChild ? place : null
}
