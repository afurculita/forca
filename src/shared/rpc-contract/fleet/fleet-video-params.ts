// Forca fork: params for `fleetVideo.summarize` (the video panel's AI summary) and
// `fleetVideo.findMoments` ("Find a moment" in its transcript search), and `fleetVideo.segments`
// (sponsor skip), `fleetVideo.translate` and `fleetVideo.comments` (step 5).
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
