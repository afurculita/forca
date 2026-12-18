// Forca fork: params for `fleetVideo.summarize` (the video panel's AI summary) and
// `fleetVideo.findMoments` ("Find a moment" in its transcript search), and `fleetVideo.segments`
// (sponsor skip), `fleetVideo.translate` and `fleetVideo.comments` (step 5),
// `fleetVideo.readHidden` and `fleetVideo.playlist` (step 6), and `fleetVideo.notesRead` /
// `fleetVideo.notesWrite` (notes in a file per video).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  VIDEO_DESCRIPTION_CHARS,
  VIDEO_LABEL_CHARS,
  VIDEO_LINE_CHARS,
  VIDEO_MAX_LINES
} from '../../fleet/video/video-summary'
import { VIDEO_QUESTION_CHARS } from '../../fleet/video/video-moments'
import { VIDEO_LANGUAGE_CHARS, VIDEO_TRANSLATE_BATCH } from '../../fleet/video/video-translate'
import { VIDEO_COMMENT_CHARS, VIDEO_MAX_COMMENTS } from '../../fleet/video/video-comments'
import { VIDEO_PLAYLIST_MAX } from '../../fleet/video/video-playlist'

const seconds = z.number().min(0).max(1_000_000)

const lines = () =>
  z
    .array(z.object({ t: seconds, text: z.string().max(VIDEO_LINE_CHARS) }))
    .min(1)
    .max(VIDEO_MAX_LINES)

export const FleetVideoSummarizeParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    videoId: z.string().min(1).max(40),
    title: z.string().max(VIDEO_LABEL_CHARS),
    channel: z.string().max(VIDEO_LABEL_CHARS),
    lengthSeconds: seconds,
    description: z.string().max(VIDEO_DESCRIPTION_CHARS),
    chapters: z
      .array(z.object({ start: seconds, title: z.string().max(VIDEO_LABEL_CHARS) }))
      .max(200),
    lines: lines(),
    language: z.string().min(1).max(VIDEO_LANGUAGE_CHARS)
  })
)

export const FleetVideoFindMomentsParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    videoId: z.string().min(1).max(40),
    title: z.string().max(VIDEO_LABEL_CHARS),
    lengthSeconds: seconds,
    question: z.string().min(1).max(VIDEO_QUESTION_CHARS),
    lines: lines()
  })
)

export const FleetVideoSegmentsParams = lazyZodSchema(() =>
  z.object({ videoId: z.string().regex(/^[\w-]{6,20}$/) })
)

export const FleetVideoTranslateParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    videoId: z.string().min(1).max(40),
    language: z.string().min(1).max(VIDEO_LANGUAGE_CHARS),
    lines: z.array(z.string().max(VIDEO_LINE_CHARS)).min(1).max(VIDEO_TRANSLATE_BATCH)
  })
)

export const FleetVideoCommentsParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    videoId: z.string().min(1).max(40),
    title: z.string().max(VIDEO_LABEL_CHARS),
    comments: z
      .array(
        z.object({
          text: z.string().min(1).max(VIDEO_COMMENT_CHARS),
          likes: z.number().min(0).max(1_000_000_000)
        })
      )
      .min(1)
      .max(VIDEO_MAX_COMMENTS),
    language: z.string().min(1).max(VIDEO_LANGUAGE_CHARS)
  })
)

const videoId = () => z.string().regex(/^[\w-]{6,20}$/)

export const FleetVideoReadHiddenParams = lazyZodSchema(() =>
  z.object({
    partition: z.string().regex(/^persist:orca-browser(?:-[\w-]{1,120})?$/),
    videoId: videoId()
  })
)

export const FleetVideoPlaylistParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    title: z.string().max(VIDEO_LABEL_CHARS),
    language: z.string().min(1).max(VIDEO_LANGUAGE_CHARS),
    videos: z
      .array(
        z.object({
          videoId: videoId(),
          title: z.string().max(VIDEO_LABEL_CHARS),
          short: z.string().max(2000)
        })
      )
      .min(2)
      .max(VIDEO_PLAYLIST_MAX)
  })
)

const note = () =>
  z.object({
    id: z.string().min(1).max(100),
    t: seconds,
    text: z.string().max(20_000),
    at: z.number().min(0)
  })

/** `fleetVideo.notesRead` and `fleetVideo.notesWrite`: a video's notes kept in a file. */
export const FleetVideoNotesReadParams = lazyZodSchema(() => z.object({ videoId: videoId() }))

export const FleetVideoNotesWriteParams = lazyZodSchema(() =>
  z.object({ videoId: videoId(), notes: z.array(note()).max(5000) })
)
