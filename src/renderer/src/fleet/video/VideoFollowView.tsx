// Forca fork: the transcript's Follow view (fleet/plans/youtube.md, "Transcript as an article").
// Like song lyrics: the sentence being said is big in the middle and its words are underlined as
// they are said; the sentences around it fade out. A click on a sentence jumps there.
import { seekVideo } from './video-actions'
import { saidChars, type VideoSentence } from './video-article'
import { VideoTime } from './VideoTime'

const BEFORE = 2
const AFTER = 3

export function VideoFollowView({
  pageId,
  sentences,
  current,
  now,
  height
}: {
  pageId: string
  sentences: readonly VideoSentence[]
  current: number
  now: number
  /** The room to center in: the scroller's height less the tab's header. */
  height: number
}): React.JSX.Element {
  const at = Math.max(0, current)
  const from = Math.max(0, at - BEFORE)
  const shown = sentences.slice(from, at + AFTER + 1)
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
          const said = saidChars(sentence, now)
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
              <span className="underline decoration-primary/70 decoration-2 underline-offset-[5px]">
                {sentence.text.slice(0, said)}
              </span>
              <span className="text-foreground/55">{sentence.text.slice(said)}</span>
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
