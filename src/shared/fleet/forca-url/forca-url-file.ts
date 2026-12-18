// Forca fork (FOR-422): local file links, `file:///abs/path#L42` or `#L42C5`. Only absolute
// POSIX paths: Forca's file tabs on macOS and Linux. Windows drive paths are left for later.
import type { ForcaTarget } from './forca-url-types'

type FileTarget = Extract<ForcaTarget, { kind: 'file' }>

const LINE_ANCHOR = /^L(\d{1,7})(?:C(\d{1,5}))?$/

export function parseFileUrl(text: string): FileTarget | null {
  // Why: URL() turns `file:a.txt` into `/a.txt`; only the full `file://` form names a real path.
  if (!text.slice(0, 7).toLowerCase().startsWith('file://')) {
    return null
  }
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return null
  }
  if (url.protocol !== 'file:' || (url.host !== '' && url.host !== 'localhost')) {
    return null
  }
  let path: string
  try {
    path = decodeURIComponent(url.pathname)
  } catch {
    return null
  }
  if (!path.startsWith('/') || path.includes('\0')) {
    return null
  }
  const anchor = LINE_ANCHOR.exec(url.hash.slice(1))
  const line = anchor ? Number(anchor[1]) : null
  const column = anchor?.[2] ? Number(anchor[2]) : null
  return {
    kind: 'file',
    path,
    line: line && line > 0 ? line : null,
    column: line && column && column > 0 ? column : null
  }
}

export function formatFileUrl(target: FileTarget): string {
  const path = target.path.split('/').map(encodeURIComponent).join('/')
  const anchor = target.line ? `#L${target.line}${target.column ? `C${target.column}` : ''}` : ''
  return `file://${path}${anchor}`
}
