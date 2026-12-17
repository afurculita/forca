import { describe, expect, it } from 'vitest'
import { toReadingArticle } from './reading-article'
import { articleImages, coverImages, imageChain, imageOf, wikimediaAt } from './reading-images'
import type { ReadingImage } from './reading-images'

const THUMB = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Ada.jpg/250px-Ada.jpg'
const ORIGINAL = 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Ada.jpg'

describe('wikimediaAt', () => {
  it('asks for the nearest standard thumbnail at least as wide as wanted', () => {
    expect(wikimediaAt(THUMB, 4000, 1280)).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Ada.jpg/1280px-Ada.jpg'
    )
    expect(wikimediaAt(THUMB, 0, 700)).toContain('/960px-Ada.jpg')
    expect(wikimediaAt(THUMB, 0, 5000)).toContain('/1920px-Ada.jpg')
  })

  it('reads an address with the tracking words Wikipedia adds, and drops them', () => {
    const tracked = `${THUMB}?utm_source=en.wikipedia.org&utm_campaign=parser&utm_content=thumbnail`
    expect(wikimediaAt(tracked, 4000, 960)).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Ada.jpg/960px-Ada.jpg'
    )
    expect(wikimediaAt(tracked, 800, 960)).toBe(ORIGINAL)
  })

  it('keeps the thumbnail host Wikipedia uses, and takes originals from the file host', () => {
    const thumbHost = THUMB.replace('upload.wikimedia.org', 'thumb.wikimedia.org')
    expect(wikimediaAt(`${thumbHost}?utm_source=x`, 4000, 960)).toBe(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Ada.jpg/960px-Ada.jpg'
    )
    expect(wikimediaAt(thumbHost, 800, 960)).toBe(ORIGINAL)
  })

  it('uses the original file when it is not wider than wanted', () => {
    expect(wikimediaAt(THUMB, 800, 1280)).toBe(ORIGINAL)
  })

  it('keeps the thumbnail of a small original an image cannot show', () => {
    const tiff =
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Map.tif/250px-Map.tif.jpg'
    expect(wikimediaAt(tiff, 600, 1280)).toBeNull()
    expect(wikimediaAt(tiff, 6000, 1280)).toContain('/1280px-Map.tif.jpg')
  })

  it('leaves other addresses alone', () => {
    expect(wikimediaAt('https://example.com/a/250px-x.jpg', 4000, 1280)).toBeNull()
    expect(wikimediaAt(ORIGINAL, 4000, 1280)).toBeNull()
  })
})

describe('imageOf and articleImages', () => {
  it('prefers a bigger Wikimedia copy, then the page srcset, then the src', () => {
    const wiki = imageOf({ id: 'b1', kind: 'figure', text: 'Ada', src: THUMB, width: 3000, top: 0 })
    expect(wiki).toMatchObject({ key: THUMB, caption: 'Ada', width: 3000 })
    expect(wiki?.shown).toContain('/960px-')
    expect(wiki?.full).toContain('/1920px-')
    const other = imageOf({
      id: 'b2',
      kind: 'figure',
      text: '',
      src: 'https://a.test/s.jpg',
      big: 'https://a.test/l.jpg',
      top: 0
    })
    expect(other).toMatchObject({ shown: 'https://a.test/l.jpg', full: 'https://a.test/l.jpg' })
    expect(imageOf({ id: 'b3', kind: 'figure', text: '', top: 0 })).toBeNull()
  })

  it('lists the images in order without icons or repeats', () => {
    const article = toReadingArticle({
      blocks: [
        { kind: 'para', text: 'Text', top: 0 },
        {
          kind: 'figure',
          src: 'https://a.test/one.jpg',
          width: 800,
          height: 600,
          text: 'One',
          top: 1
        },
        { kind: 'figure', src: 'https://a.test/flag.png', width: 40, height: 20, text: '', top: 2 },
        { kind: 'figure', src: 'https://a.test/one.jpg', text: 'Again', top: 3 },
        { kind: 'figure', src: 'https://a.test/two.jpg', text: 'Two', top: 4 }
      ]
    })
    expect(article).not.toBeNull()
    const images = article ? articleImages(article) : []
    expect(images.map((image) => image.caption)).toEqual(['One', 'Two'])
  })
})

describe('fallbacks and the cover', () => {
  it('tries the wanted copy, then the original file, then the page copy', () => {
    const image = imageOf({ id: 'b1', kind: 'figure', text: '', src: THUMB, top: 0 })
    expect(image && imageChain(image, 'full')).toEqual([
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Ada.jpg/1920px-Ada.jpg',
      ORIGINAL,
      THUMB
    ])
    expect(image?.thumb).toContain('/500px-Ada.jpg')
    const plain = imageOf({
      id: 'b2',
      kind: 'figure',
      text: '',
      src: 'https://a.test/s.jpg',
      top: 0
    })
    expect(plain && imageChain(plain, 'shown')).toEqual(['https://a.test/s.jpg'])
  })

  const pic = (key: string, width: number): ReadingImage => ({
    key,
    shown: key,
    full: key,
    thumb: key,
    caption: '',
    link: '',
    width,
    height: 0
  })

  it('makes a cover of the lead and up to two large pictures', () => {
    const covered = coverImages([
      pic('lead', 0),
      pic('small', 300),
      pic('a', 900),
      pic('b', 0),
      pic('c', 2000)
    ])
    expect(covered.map((image) => image.key)).toEqual(['lead', 'a', 'b'])
    expect(coverImages([pic('lead', 250), pic('a', 900)])).toEqual([])
    expect(coverImages([])).toEqual([])
  })

  it('puts the infobox picture first, sized by its file', () => {
    const article = toReadingArticle({
      blocks: [{ kind: 'para', text: 'Text', top: 0 }],
      wiki: {
        facts: {
          image: THUMB,
          caption: 'Ada',
          imageWidth: 900,
          imageLink: 'https://en.wikipedia.org/wiki/File:Ada.jpg',
          rows: []
        }
      }
    })
    const images = article ? articleImages(article) : []
    expect(images[0]).toMatchObject({
      key: THUMB,
      caption: 'Ada',
      width: 900,
      shown: ORIGINAL,
      link: 'https://en.wikipedia.org/wiki/File:Ada.jpg'
    })
  })

  it('drops an infobox picture link that is not a web address', () => {
    const article = toReadingArticle({
      blocks: [{ kind: 'para', text: 'Text', top: 0 }],
      wiki: { facts: { image: THUMB, caption: '', imageLink: 'javascript:alert(1)', rows: [] } }
    })
    expect(article?.wiki?.facts?.imageLink).toBeUndefined()
    expect(article ? articleImages(article)[0]?.link : 'none').toBe('')
  })
})

describe('figure data from the page', () => {
  it('keeps a sane size and only web addresses for the bigger copy and the link', () => {
    const article = toReadingArticle({
      blocks: [
        { kind: 'para', text: 'Text', top: 0 },
        {
          kind: 'figure',
          src: 'https://a.test/s.jpg',
          width: 1200.4,
          height: 900,
          big: 'javascript:alert(1)',
          link: 'https://a.test/File:S.jpg',
          text: '',
          top: 0
        },
        {
          kind: 'figure',
          src: 'https://a.test/t.jpg',
          width: -5,
          height: 9e9,
          big: 'https://a.test/T.jpg',
          text: '',
          top: 1
        }
      ]
    })
    expect(article?.blocks[1]).toMatchObject({
      width: 1200,
      height: 900,
      link: 'https://a.test/File:S.jpg'
    })
    expect(article?.blocks[1]?.big).toBeUndefined()
    expect(article?.blocks[2]?.width).toBeUndefined()
    expect(article?.blocks[2]?.big).toBe('https://a.test/T.jpg')
  })
})
