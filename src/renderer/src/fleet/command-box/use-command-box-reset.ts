// Forca fork (fleet/plans/command-box.md): what the Start box's chat input shares and undoes. Rows
// that leave the box open (a `/model` pick) empty it with the input's own clear; a model picked
// for the next send ends with the box.
import { useEffect } from 'react'
import { registerCommandBoxClear } from './command-box-composer-store'
import { pickCommandBoxModel } from './command-box-model-pick'

export function useCommandBoxReset(clear: () => void): void {
  useEffect(() => {
    registerCommandBoxClear(clear)
    return () => registerCommandBoxClear(null)
  }, [clear])
  useEffect(() => () => pickCommandBoxModel(null), [])
}
