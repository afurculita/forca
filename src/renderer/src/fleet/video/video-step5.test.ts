// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { loadCommentsInGuest, readCommentsInGuest, toComments } from './video-comments-guest'
import { nextBatch } from './video-translate-batch'

const entry = (texts: number[] = [], failed: number[] = []) => ({
  texts: Object.fromEntries(texts.map((index) => [index, `t${index}`])),
  failed: Object.fromEntries(failed.map((index) => [index, true as const])),
  busy: false
})

describe('which lines to translate next', () => {
  it('starts a little before the line playing and takes up to 40', () => {
    expect(nextBatch(entry(), 500, 100)).toEqual({ start: 95, end: 135 })
    expect(nextBatch(entry(), 12, 0)).toEqual({ start: 0, end: 12 })
  })

  it('skips done and failed lines, and stops at the next done one', () => {
    expect(nextBatch(entry([0, 1, 2], [3]), 500, 0)).toEqual({ start: 4, end: 44 })
    expect(nextBatch(entry([10]), 500, 0)).toEqual({ start: 0, end: 10 })
  })

  it('has nothing to do when the lines near the video are done', () => {
    const done = Array.from({ length: 70 }, (_, index) => index)
    expect(nextBatch(entry(done), 500, 0)).toBeNull()
  })
})

function thread(text: string, likes: string): string {
  return `<ytd-comment-thread-renderer><span id="content-text">${text}</span><span id="vote-count-middle">${likes}</span></ytd-comment-thread-renderer>`
}

describe('reading comments in the page', () => {
  it('reads text and likes, with K and M counts', () => {
    document.body.innerHTML = `<div id="comments">${thread(' Great video ', '1.2K')}${thread('Thanks', '')}${thread('', '5')}${thread('Wow', '2M')}</div>`
    expect(readCommentsInGuest(document)).toEqual({
      comments: [
        { text: 'Great video', likes: 1200 },
        { text: 'Thanks', likes: 0 },
        { text: 'Wow', likes: 2_000_000 }
      ]
    })
  })

  it('does not scroll when enough comments are there', async () => {
    document.body.innerHTML = `<div id="comments">${Array.from({ length: 5 }, (_, index) => thread(`c${index}`, '1')).join('')}</div>`
    const read = await loadCommentsInGuest(document, readCommentsInGuest)
    expect(read.comments).toHaveLength(5)
  })

  it('cleans what comes back from the page', () => {
    expect(
      toComments({ comments: [{ text: ' a ', likes: -1 }, { text: 3 }, { text: 'b', likes: 9 }] })
    ).toEqual([
      { text: 'a', likes: 0 },
      { text: 'b', likes: 9 }
    ])
    expect(toComments(null)).toEqual([])
  })
})
