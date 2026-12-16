// Forca fork: what ✦ Ask sends about a video (fleet/plans/youtube.md, step 3). In place of the
// page's text: the transcript with its [m:ss] times, the chapters and where the video is playing.
// The answer then points at moments as [m:ss], which the chat draws as times that jump the video.
import { formatVideoTime, type VideoChapter } from '../../../../shared/fleet/video/video-time'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import { transcriptLine } from '../../../../shared/fleet/video/video-summary'
import {
  TAB_CHAT_BODY_CHARS,
  type TabChatContext
} from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { lineAt, type VideoInfo } from './video-transcript'

/** The fact that marks a video context; the chip and the answer read it. */
export const VIDEO_FACT = 'Video'
export const VIDEO_AT_FACT = 'Playing at'
const CHANNEL_FACT = 'Channel'
const HOW_FACT = 'Point at moments'

/**
 * The transcript lines that fit in `max` characters. A long video keeps the lines around the
 * moment playing, so a question about "this part" has what it needs.
 */
export function transcriptAround(lines: readonly VideoLine[], now: number, max: number): string {
  const texts = lines.map(transcriptLine)
  const total = texts.reduce((sum, text) => sum + text.length + 1, 0)
  if (total <= max) {
    return texts.join('\n')
  }
  let from = Math.max(0, lineAt(lines, now))
  let to = from
  let size = (texts[from]?.length ?? 0) + 1
  // Grow both ways in turn until the next line would not fit.
  for (let grew = true; grew;) {
    grew = false
    const after = texts[to + 1]
    if (after !== undefined && size + after.length + 1 <= max) {
      to += 1
      size += after.length + 1
      grew = true
    }
    const before = texts[from - 1]
    if (before !== undefined && size + before.length + 1 <= max) {
      from -= 1
      size += before.length + 1
      grew = true
    }
  }
  return texts.slice(from, to + 1).join('\n')
}

function chaptersText(chapters: readonly VideoChapter[]): string {
  return chapters.map((chapter) => `${formatVideoTime(chapter.start)} ${chapter.title}`).join('\n')
}

export function buildVideoAskContext(input: {
  info: VideoInfo
  lines: readonly VideoLine[]
  now: number
  url: string
}): TabChatContext {
  const { info, lines, now } = input
  const chapters = info.chapters.length > 0 ? `Chapters:\n${chaptersText(info.chapters)}\n\n` : ''
  const head = `${chapters}Transcript, each line starting with the [m:ss] time it is said:\n`
  const transcript =
    lines.length > 0
      ? transcriptAround(lines, now, TAB_CHAT_BODY_CHARS - head.length)
      : '(this video has no transcript)'
  return {
    kind: 'page',
    title: info.title.slice(0, 500),
    location: input.url.slice(0, 500),
    body: `${head}${transcript}`.slice(0, TAB_CHAT_BODY_CHARS),
    facts: {
      [VIDEO_FACT]: `YouTube video, ${formatVideoTime(info.lengthSeconds)} long. The content is its transcript.`,
      [CHANNEL_FACT]: info.channel.slice(0, 200),
      [VIDEO_AT_FACT]: formatVideoTime(now),
      [HOW_FACT]:
        'When you mention a moment, write its time from the transcript as [m:ss], like [3:34]. The person can click it to jump there.'
    }
  }
}

/** The chip over ✦ Ask's input for a video: "▶︎ Channel · transcript · at 3:34". */
export function videoChipLabel(context: TabChatContext): string | null {
  const facts = context.facts
  if (!facts?.[VIDEO_FACT]) {
    return null
  }
  const by = facts[CHANNEL_FACT] ? `${facts[CHANNEL_FACT]} · ` : ''
  return `▶︎ ${by}transcript · at ${facts[VIDEO_AT_FACT] ?? '0:00'}`
}
