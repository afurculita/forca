// Forca fork: the transcript's Follow view (fleet/plans/youtube.md, "Transcript as an article").
// Like song lyrics: the sentence being said is big in the middle and the sentences around it fade
// out; a taller panel shows more of them. A click on a sentence jumps there.
import { seekVideo } from './video-actions'
import type { VideoSentence } from './video-article'
import { VideoTime } from './VideoTime'

/** Room one faded sentence takes, roughly; the big one takes about three. */
const SENTENCE_PX = 44

/** Sentences shown on each side of the one being said: more when the panel is tall. */
function around(height: number): number {
  return Math.min(8, Math.max(2, Math.floor((height - 3 * SENTENCE_PX) / 2 / SENTENCE_PX)))
}

export function VideoFollowView({
  pageId,
  sentences,
  current,
  height
}: {
  pageId: string
  sentences: readonly VideoSentence[]
  current: number
  /** The room to center in: the scroller's height less the tab's header. */
  height: number
}): React.JSX.Element {
  const at = Math.max(0, current)
  const side = around(height)
  const from = Math.max(0, at - side)
  const shown = sentences.slice(from, at + side + 1)
  return (
    <div
      data-video-follow=""
      style={{ minHeight: Math.max(160, height) }}
      className="flex flex-col justify-center gap-3 py-4"
    >
      {shown.map((sentence, offset) => {
        const index = from + offset
        const distance = Math.abs(index - at)
        if (index === current) {
          return (
            <div
              key={index}
              data-video-sentence={index}
              data-now=""
              onClick={() => seekVideo(pageId, sentence.t)}
              className="cursor-pointer text-[17px] leading-snug font-medium text-foreground"
            >
              <span className="mb-1 block">
                <VideoTime pageId={pageId} seconds={sentence.t} inline />
              </span>
              {sentence.text}
            </div>
          )
        }
        return (
          <div
            key={index}
            data-video-sentence={index}
            onClick={() => seekVideo(pageId, sentence.t)}
            style={{ opacity: Math.max(0.25, 0.8 - distance * 0.18) }}
            className="cursor-pointer text-[13.5px] leading-snug text-muted-foreground hover:text-foreground"
          >
            {sentence.text}
          </div>
        )
      })}
    </div>
  )
}
