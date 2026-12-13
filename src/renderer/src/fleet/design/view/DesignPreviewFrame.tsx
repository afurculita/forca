import { useLayoutEffect, useRef, useState } from 'react'
import {
  DESIGN_DEVICE_WIDTH,
  type DesignDevice
} from '../../../../../shared/fleet/design/design-artifact'

const STAGE_PADDING = 24

/** The design at its device width, scaled down to fit the pane. Sandboxed: scripts run, but the page can't reach Forca. */
export function DesignPreviewFrame({
  html,
  device,
  title
}: {
  html: string
  device: DesignDevice
  title: string
}): React.JSX.Element {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [stage, setStage] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const element = stageRef.current
    if (!element) {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setStage({ width: entry.contentRect.width, height: entry.contentRect.height })
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const deviceWidth = DESIGN_DEVICE_WIDTH[device]
  const available = Math.max(0, stage.width - STAGE_PADDING * 2)
  const scale = available > 0 ? Math.min(1, available / deviceWidth) : 1
  const frameHeight = Math.max(0, (stage.height - STAGE_PADDING * 2) / scale)
  const framed = device !== 'desktop'

  return (
    <div
      ref={stageRef}
      className="relative min-h-0 flex-1 overflow-hidden bg-muted/40"
      data-design-device={device}
    >
      {stage.width > 0 ? (
        <div
          className="absolute left-1/2 top-0 origin-top"
          style={{
            width: deviceWidth,
            height: frameHeight,
            marginTop: STAGE_PADDING,
            transform: `translateX(-50%) scale(${scale})`
          }}
        >
          <iframe
            title={title}
            srcDoc={html}
            sandbox="allow-scripts"
            className={
              framed
                ? 'h-full w-full rounded-[28px] border-[10px] border-foreground/85 bg-white shadow-xl'
                : 'h-full w-full rounded-md border border-border bg-white shadow-sm'
            }
          />
        </div>
      ) : null}
    </div>
  )
}
