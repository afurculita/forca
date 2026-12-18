// Forca fork: the transcript read like an article (fleet/plans/youtube.md, "Transcript as an
// article"). Caption pieces are joined into sentences and the sentences into paragraphs under the
// video's chapters. A sentence that starts inside a caption line gets a time from how far into
// the line it starts, so jumps and the "words said so far" underline land close. Pure: lines in,
// sentences and paragraphs out.
import type { VideoChapter } from '../../../../shared/fleet/video/video-time'
import type { VideoLine, VideoPoint } from '../../../../shared/fleet/video/video-summary'

export type VideoSentence = {
  t: number
  /** When the next sentence starts (or the last line ends). */
  end: number
  text: string
  /** Index of the caption line the sentence starts in. */
  line: number
  /** Starts with YouTube's speaker mark (">>"): a new speaker, so a new paragraph. */
  turn: boolean
}

/** Sentence index range `[from, to)`, and the caption lines it holds `[lineFrom, lineTo)`. */
export type VideoParagraph = { from: number; to: number; lineFrom: number; lineTo: number }

export type ArticleSection = { chapter: VideoChapter | null; paragraphs: VideoParagraph[] }

/** Captions with no full stops are cut into "sentences" at a line end once this long. */
const LONGEST_SENTENCE = 220
/** A paragraph ends after at least this many sentences once it is long or slow enough. */
const PARAGRAPH_SENTENCES = 3
const PARAGRAPH_CHARS = 450
const PARAGRAPH_SECONDS = 40
const SENTENCE_END = /[.?!…]+["')\]»”]*(?:\s+|$)/g
const SPEAKER = /^>>\s*/

/** Seconds a line with no next line lasts, from its length. */
function lastLineSeconds(text: string): number {
  return Math.max(2, text.length / 15)
}

export function toSentences(lines: readonly VideoLine[]): VideoSentence[] {
  const out: Omit<VideoSentence, 'end'>[] = []
  let text = ''
  let start = 0
  let line = 0
  const flush = (): void => {
    const clean = text.trim()
    if (clean) {
      const turn = SPEAKER.test(clean)
      out.push({ t: start, text: clean.replace(SPEAKER, ''), line, turn })
    }
    text = ''
  }
  const begin = (at: number, index: number): void => {
    if (!text.trim()) {
      start = at
      line = index
    }
  }
  lines.forEach((current, index) => {
    const said = current.text.replace(/\s+/g, ' ').trim()
    if (!said) {
      return
    }
    const next = lines[index + 1]?.t
    const span = Math.max(0, (next ?? current.t + lastLineSeconds(said)) - current.t)
    const timeAt = (offset: number): number => current.t + (span * offset) / said.length
    // A speaker mark inside a line starts a new sentence there.
    const pieces = said.split(/(?=>>)/)
    let offset = 0
    for (const piece of pieces) {
      if (piece.startsWith('>>')) {
        flush()
      }
      let from = 0
      for (const match of piece.matchAll(SENTENCE_END)) {
        const to = (match.index ?? 0) + match[0].length
        begin(timeAt(offset + from), index)
        text += ` ${piece.slice(from, to)}`
        flush()
        from = to
      }
      const rest = piece.slice(from)
      if (rest.trim()) {
        begin(timeAt(offset + from), index)
        text += ` ${rest}`
      }
      offset += piece.length
    }
    if (text.length > LONGEST_SENTENCE) {
      flush()
    }
  })
  flush()
  const last = lines.at(-1)
  const finish = last ? last.t + lastLineSeconds(last.text) : 0
  return out.map((sentence, index) => ({
    ...sentence,
    end: Math.max(sentence.t, out[index + 1]?.t ?? finish)
  }))
}

/** Sentences in paragraphs, under the chapter each starts in. */
export function toArticle(
  sentences: readonly VideoSentence[],
  chapters: readonly VideoChapter[],
  lineCount: number
): ArticleSection[] {
  const sections: ArticleSection[] = []
  const chapterOf = (t: number): VideoChapter | null => {
    let found: VideoChapter | null = null
    for (const chapter of chapters) {
      if (chapter.start <= t) {
        found = chapter
      }
    }
    return found
  }
  let section: ArticleSection | null = null
  let paragraph: { from: number; chars: number } | null = null
  const close = (to: number): void => {
    if (section && paragraph && to > paragraph.from) {
      section.paragraphs.push({ from: paragraph.from, to, lineFrom: 0, lineTo: 0 })
    }
    paragraph = null
  }
  sentences.forEach((sentence, index) => {
    const chapter = chapterOf(sentence.t)
    if (!section || section.chapter !== chapter) {
      close(index)
      section = { chapter, paragraphs: [] }
      sections.push(section)
    } else if (paragraph) {
      const count = index - paragraph.from
      const seconds = sentence.t - (sentences[paragraph.from]?.t ?? sentence.t)
      const full =
        count >= PARAGRAPH_SENTENCES &&
        (paragraph.chars >= PARAGRAPH_CHARS || seconds >= PARAGRAPH_SECONDS)
      if (sentence.turn || full) {
        close(index)
      }
    }
    paragraph ??= { from: index, chars: 0 }
    paragraph.chars += sentence.text.length
  })
  close(sentences.length)
  // Each caption line goes with the paragraph its first sentence starts in.
  const all = sections.flatMap((one) => one.paragraphs)
  all.forEach((one, index) => {
    one.lineFrom = sentences[one.from]?.line ?? 0
    const next = all[index + 1]
    one.lineTo = next ? (sentences[next.from]?.line ?? lineCount) : lineCount
  })
  all.forEach((one, index) => {
    // Two paragraphs starting in the same line: the line goes to the later one.
    const next = all[index + 1]
    if (next && next.lineFrom === one.lineFrom) {
      one.lineTo = one.lineFrom
    }
  })
  return sections
}

/** Index of the sentence being said at `seconds`, or -1 before the first. */
export function sentenceAt(sentences: readonly VideoSentence[], seconds: number): number {
  let low = 0
  let high = sentences.length - 1
  let found = -1
  while (low <= high) {
    const middle = (low + high) >> 1
    if ((sentences[middle]?.t ?? Infinity) <= seconds) {
      found = middle
      low = middle + 1
    } else {
      high = middle - 1
    }
  }
  return found
}

/** Indexes of the sentences holding every word of `query`, any case. */
export function searchSentences(sentences: readonly VideoSentence[], query: string): number[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return []
  }
  const hits: number[] = []
  sentences.forEach((sentence, index) => {
    const said = sentence.text.toLowerCase()
    if (words.every((word) => said.includes(word))) {
      hits.push(index)
    }
  })
  return hits
}

function wordsOf(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])
}

/** How far after its time a key point may sit: the summary's times are runs of about 10 s. */
const POINT_REACH = 14

/**
 * The sentence each key point is about: among the sentences from just before its time to a run
 * later, the one sharing the most words with it; the sentence at its time when none do.
 */
export function keySentences(
  sentences: readonly VideoSentence[],
  points: readonly VideoPoint[]
): Map<number, VideoPoint> {
  const found = new Map<number, VideoPoint>()
  for (const point of points) {
    const at = sentenceAt(sentences, point.t)
    const words = wordsOf(point.text)
    let best = Math.max(0, at)
    let bestScore = 0
    for (let index = Math.max(0, at); index < sentences.length; index += 1) {
      const sentence = sentences[index]
      if (!sentence || sentence.t > point.t + POINT_REACH) {
        break
      }
      let score = 0
      for (const word of wordsOf(sentence.text)) {
        if (words.has(word)) {
          score += 1
        }
      }
      if (score > bestScore) {
        best = index
        bestScore = score
      }
    }
    if (sentences.length > 0 && !found.has(best)) {
      found.set(best, point)
    }
  }
  return found
}

/** How many characters of a sentence are said at `seconds`, cut at a word end. */
export function saidChars(sentence: VideoSentence, seconds: number): number {
  const span = sentence.end - sentence.t
  if (seconds <= sentence.t || span <= 0) {
    return seconds >= sentence.end ? sentence.text.length : 0
  }
  const share = Math.min(1, (seconds - sentence.t) / span)
  const at = Math.round(sentence.text.length * share)
  const space = sentence.text.indexOf(' ', at)
  return space === -1 ? sentence.text.length : space
}
