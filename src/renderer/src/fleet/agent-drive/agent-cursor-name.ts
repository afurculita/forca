// Forca fork seam for upstream's agent cursor: a name tag that follows the cursor without turning
// with it. The tag's text comes from `--fleet-agent-name`, set on the page by AgentDrivePageOverlay.

const NAME_OFFSET_X = 14
const NAME_OFFSET_Y = 18

export function placeFleetAgentCursorName(
  cursor: HTMLElement,
  point: { x: number; y: number },
  shown: number
): void {
  const layer = cursor.parentElement
  if (!layer) {
    return
  }
  let tag = layer.querySelector<HTMLDivElement>(':scope > .orca-agent-cursor-name')
  if (!tag) {
    tag = document.createElement('div')
    tag.className = 'orca-agent-cursor-name'
    tag.setAttribute('aria-hidden', 'true')
    layer.appendChild(tag)
  }
  const x = Math.round((point.x + NAME_OFFSET_X) * 10) / 10
  const y = Math.round((point.y + NAME_OFFSET_Y) * 10) / 10
  tag.style.transform = `translate3d(${x}px, ${y}px, 0)`
  tag.style.opacity = `${Math.round(shown * 1000) / 1000}`
}
