// Forca fork (fleet/plans/child-workspaces.md): the Start box's "in a child" switch. ⌃Enter or the
// "+" on Child workspaces turns it on; the chip's × turns it off; closing the box clears it. Kept
// apart from start-box-store.ts so the launch code can read it without the box's window hooks.
import { create } from 'zustand'

export const useStartBoxChild = create<{ inChild: boolean }>(() => ({ inChild: false }))

export function setStartBoxInChild(inChild: boolean): void {
  if (useStartBoxChild.getState().inChild !== inChild) {
    useStartBoxChild.setState({ inChild })
  }
}

/** True while the open box asks for its new chat to start in a child workspace. */
export function startBoxLaunchesInChild(): boolean {
  return useStartBoxChild.getState().inChild
}
