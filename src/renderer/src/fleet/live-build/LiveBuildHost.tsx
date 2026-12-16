import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type { FleetLiveBuildState, FleetLiveStamp } from '../../../../shared/fleet/live-build'
import { isIdleEnough, liveUpdateFor, type LiveUpdate } from './live-build-model'

// Open dialogs and menus hold an update back: a reload would close them under the person.
// Lists that are always there (the sidebar's worktree listbox) must not count.
const OPEN_SURFACE = '[role="dialog"], [role="alertdialog"], [role="menu"]'

function isSomethingOpen(): boolean {
  return [...document.querySelectorAll(OPEN_SURFACE)].some(
    (element) => element.getClientRects().length > 0
  )
}
const IDLE_CHECK_MS = 5_000

function applyUpdate(update: LiveUpdate): void {
  if (update === 'restart') {
    void window.api.fleet?.liveBuild.restart()
  } else if (update === 'reload') {
    window.location.reload()
  }
}

/**
 * Forca fork: while Forca runs from a build that updates on save (fleet/live.sh --build), a quiet
 * "Update ready" chip once a newer build is in. Clicking it applies the update; so does 30 seconds
 * without a key, click or scroll. Renders nothing otherwise.
 */
export function ForcaLiveBuildHost(): React.JSX.Element | null {
  const t = useTranslate()
  const [update, setUpdate] = useState<LiveUpdate>(null)
  const loaded = useRef<Pick<FleetLiveStamp, 'preload' | 'renderer'> | null>(null)
  const lastActivity = useRef(0)

  useEffect(() => {
    const api = window.api.fleet?.liveBuild
    if (!api) {
      return
    }
    let stopped = false
    const onState = (state: FleetLiveBuildState): void => {
      // The build on disk when this window first asks is the one it drew with.
      loaded.current ??= state.latest
        ? { preload: state.latest.preload, renderer: state.latest.renderer }
        : null
      setUpdate(liveUpdateFor(state, loaded.current))
    }
    void api.state().then((state) => {
      if (!stopped) {
        onState(state)
      }
    })
    const stop = api.onChange(onState)
    return () => {
      stopped = true
      stop()
    }
  }, [])

  useEffect(() => {
    if (!update) {
      return
    }
    const markActive = (): void => {
      lastActivity.current = Date.now()
    }
    // The 30 quiet seconds count from when the update arrives, so it never lands at once.
    markActive()
    const options = { capture: true, passive: true }
    window.addEventListener('keydown', markActive, options)
    window.addEventListener('pointerdown', markActive, options)
    window.addEventListener('wheel', markActive, options)
    const timer = setInterval(() => {
      if (isIdleEnough(Date.now(), lastActivity.current, isSomethingOpen())) {
        applyUpdate(update)
      }
    }, IDLE_CHECK_MS)
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', markActive, options)
      window.removeEventListener('pointerdown', markActive, options)
      window.removeEventListener('wheel', markActive, options)
    }
  }, [update])

  if (!update) {
    return null
  }
  const action =
    update === 'restart'
      ? t('fleet.liveBuild.restart', 'Update ready · Restart')
      : t('fleet.liveBuild.reload', 'Update ready · Reload')
  return (
    <div className="pointer-events-none fixed right-3 bottom-8 z-50">
      <div className="pointer-events-auto">
        <Button
          type="button"
          variant="secondary-pill"
          size="pill"
          data-fleet-live-update={update}
          title={t(
            'fleet.liveBuild.hint',
            'A newer build of Forca is ready. It applies by itself after 30 seconds without typing or clicking.'
          )}
          onClick={() => applyUpdate(update)}
        >
          <RefreshCw aria-hidden />
          <span>{action}</span>
        </Button>
      </div>
    </div>
  )
}
