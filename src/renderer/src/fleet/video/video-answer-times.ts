// Forca fork: [m:ss] times in a ✦ Ask answer about a video become links that jump the video
// (fleet/plans/youtube.md, step 3). Pure: Markdown in, Markdown out. Code is left alone.
import { parseVideoTime } from '../../../../shared/fleet/video/video-time'

/** The href a time link gets; the answer's click handler reads it back. */
export const VIDEO_TIME_HREF = '#forca-video-t='

const TIME = /\[((?:\d{1,2}:)?\d{1,3}:\d{2})\](?!\()/g

/** Seconds from a time link's href, or null for any other link. */
export function videoTimeFromHref(href: string | null | undefined): number | null {
  // Matched anywhere: a Markdown sanitizer may put a prefix before a #fragment.
  const match = /#(?:[\w-]*-)?forca-video-t=(\d{1,7})$/.exec(href ?? '')
  return match ? Number(match[1]) : null
}

/** Turns each `[m:ss]` outside code into a link to that moment. */
export function linkVideoTimes(markdown: string): string {
  return markdown
    .split(/(```[\s\S]*?```|`[^`\n]*`)/)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part.replace(TIME, (whole, time: string) => {
            const seconds = parseVideoTime(time)
            return seconds === null ? whole : `[${time}](${VIDEO_TIME_HREF}${seconds})`
          })
    )
    .join('')
}
