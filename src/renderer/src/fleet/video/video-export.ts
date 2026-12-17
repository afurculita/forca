// Forca fork: copy and export from the video panel (fleet/plans/youtube.md, step 1). Markdown
// times are links that open the video at that moment.
import { formatVideoTime, videoTimeLink } from '../../../../shared/fleet/video/video-time'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import { groupByChapter, type VideoInfo } from './video-transcript'
import { frameOf } from './video-frames'

export type VideoNote = { id: string; t: number; text: string; at: number }

function stamp(info: VideoInfo, seconds: number): string {
  return `[${formatVideoTime(seconds)}](${videoTimeLink(info.videoId, seconds)})`
}

function heading(info: VideoInfo): string[] {
  const by = info.channel ? ` · ${info.channel}` : ''
  const link = `https://www.youtube.com/watch?v=${encodeURIComponent(info.videoId)}`
  return [`# ${info.title}`, '', `${link}${by}`, '']
}

/** The transcript as plain text, one `m:ss text` line each. */
export function transcriptText(lines: readonly VideoLine[]): string {
  return lines.map((line) => `${formatVideoTime(line.t)} ${line.text}`).join('\n')
}

/** The transcript as Markdown, under the video's chapters. */
export function transcriptMarkdown(info: VideoInfo, lines: readonly VideoLine[]): string {
  const out = heading(info)
  for (const group of groupByChapter(lines, info.chapters)) {
    if (group.chapter) {
      out.push(`## ${group.chapter.title}`, '')
    }
    for (const line of lines.slice(group.from, group.to)) {
      out.push(`${stamp(info, line.t)} ${line.text}  `)
    }
    out.push('')
  }
  return `${out.join('\n').trimEnd()}\n`
}

/** Notes as Markdown, in time order. */
export function notesMarkdown(info: VideoInfo, notes: readonly VideoNote[]): string {
  const out = heading(info)
  for (const note of [...notes].sort((a, b) => a.t - b.t)) {
    out.push(`- ${stamp(info, note.t)} ${note.text.replace(/\n+/g, ' ')}`.trimEnd())
    const frame = frameOf(note.id)
    if (frame) {
      out.push(`  ![Frame at ${formatVideoTime(note.t)}](${frame})`)
    }
  }
  return `${out.join('\n').trimEnd()}\n`
}
