// Forca fork: the transcript read like an article (fleet/plans/youtube.md, "Transcript as an
// article"). Paragraphs under the chapters, a time only where a paragraph starts. What was said
// already is grey and the sentence being said is tinted. The summary's key points have a marker
// highlight, sentences with a note are underlined, numbers are bold. A click on a sentence jumps
// there, unless the click ends a text selection (that is for "Save as note").
import type { VideoPoint } from '../../../../shared/fleet/video/video-summary'
import { seekVideo } from './video-actions'
import type { ArticleSection, VideoSentence } from './video-article'
import { VideoTime } from './VideoTime'

const NUMBER = /(\d[\d,.]*\d%?|\d%?)/g

function escape(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Search words marked, numbers bold. */
export function RichText({ text, words }: { text: string; words: string[] }): React.JSX.Element {
  const parts =
    words.length > 0 ? text.split(new RegExp(`(${words.map(escape).join('|')})`, 'gi')) : [text]
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index}>{part}</mark>
        ) : (
          <span key={index}>
            {part.split(NUMBER).map((piece, at) =>
              at % 2 === 1 ? (
                <b key={at} className="font-semibold text-foreground">
                  {piece}
                </b>
              ) : (
                piece
              )
            )}
          </span>
        )
      )}
    </>
  )
}

/** A click that ends a text selection does not jump. */
function selecting(): boolean {
  const selection = window.getSelection()
  return selection !== null && !selection.isCollapsed && selection.toString().trim() !== ''
}

const KEY_MARK =
  'box-decoration-clone bg-[linear-gradient(transparent_58%,rgb(250_204_21/0.38)_58%)] dark:bg-[linear-gradient(transparent_58%,rgb(250_204_21/0.28)_58%)]'

function sentenceClass(heard: boolean, now: boolean, key: boolean, noted: boolean): string {
  const parts = ['cursor-pointer rounded-[3px] transition-colors hover:bg-muted']
  if (heard) {
    parts.push('text-muted-foreground')
  }
  if (now) {
    parts.push('bg-primary/10 text-foreground')
  }
  if (key) {
    parts.push(KEY_MARK)
  }
  if (noted) {
    parts.push('underline decoration-sky-500/70 decoration-2 underline-offset-[3px]')
  }
  return parts.join(' ')
}

export function VideoArticle({
  pageId,
  sentences,
  article,
  current,
  keys,
  noted,
  words,
  translated
}: {
  pageId: string
  sentences: readonly VideoSentence[]
  article: readonly ArticleSection[]
  current: number
  keys: ReadonlyMap<number, VideoPoint>
  noted: ReadonlySet<number>
  words: string[]
  /** Translated caption lines by line index, when the transcript is translated. */
  translated: Readonly<Record<number, string>> | null
}): React.JSX.Element {
  return (
    <div data-video-article="" className="text-[13.5px] leading-[1.6]">
      {article.map((section, sectionIndex) => (
        <section key={section.paragraphs[0]?.from ?? sectionIndex}>
          {section.chapter ? (
            <h3 className="mt-3 mb-1 text-[12.5px] font-semibold first:mt-0">
              {section.chapter.title}
            </h3>
          ) : null}
          {section.paragraphs.map((paragraph) => {
            const first = sentences[paragraph.from]
            const lines = translated
              ? Array.from(
                  { length: paragraph.lineTo - paragraph.lineFrom },
                  (_, at) => translated[paragraph.lineFrom + at]
                )
              : []
            return (
              <div key={paragraph.from} data-video-paragraph="" className="mb-2.5 flex">
                <span className="pt-[2px]">
                  {first ? <VideoTime pageId={pageId} seconds={first.t} /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="m-0">
                    {sentences.slice(paragraph.from, paragraph.to).map((sentence, offset) => {
                      const index = paragraph.from + offset
                      const key = keys.get(index)
                      return (
                        <span key={index}>
                          <span
                            data-video-sentence={index}
                            {...(index === current ? { 'data-now': '' } : {})}
                            {...(key ? { 'data-video-key': '', title: key.text } : {})}
                            {...(noted.has(index) ? { 'data-video-noted': '' } : {})}
                            onClick={() => {
                              if (!selecting()) {
                                seekVideo(pageId, sentence.t)
                              }
                            }}
                            className={sentenceClass(
                              current >= 0 && index < current,
                              index === current,
                              key !== undefined,
                              noted.has(index)
                            )}
                          >
                            <RichText text={sentence.text} words={words} />
                          </span>{' '}
                        </span>
                      )
                    })}
                  </p>
                  {lines.some(Boolean) ? (
                    <p className="m-0 mt-1 text-[12.5px] leading-snug text-muted-foreground">
                      {lines.map((line, at) =>
                        line ? (
                          <span key={at} data-video-translation="">
                            {line}{' '}
                          </span>
                        ) : null
                      )}
                    </p>
                  ) : null}
                </div>
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}
