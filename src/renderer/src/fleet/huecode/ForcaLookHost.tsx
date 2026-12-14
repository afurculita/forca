import { useEffect } from 'react'
import { applyForcaLook, followOtherWindowsLook, useForcaLook } from './forca-look-store'
import './forca-look.css'

// Why at import: the look lands before the first paint, so the app never flashes grey first.
applyForcaLook(useForcaLook.getState().look, document.documentElement)

/** Forca fork: keeps <html data-forca-look> in step with the chosen look. */
export function ForcaLookHost(): null {
  const look = useForcaLook((state) => state.look)
  useEffect(() => applyForcaLook(look, document.documentElement), [look])
  useEffect(() => followOtherWindowsLook(), [])
  return null
}
