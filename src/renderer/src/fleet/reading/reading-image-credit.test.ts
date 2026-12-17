import { describe, expect, it } from 'vitest'
import { creditScript, fileTitle, toImageCredit } from './reading-image-credit'

describe('image credit', () => {
  it('reads the file title from a wiki file page link', () => {
    expect(fileTitle('https://en.wikipedia.org/wiki/File:Ada_Lovelace_portrait.jpg')).toBe(
      'File:Ada Lovelace portrait.jpg'
    )
    expect(fileTitle('https://ro.wikipedia.org/wiki/Fi%C8%99ier:Ada.png')).toBe('Fișier:Ada.png')
    expect(fileTitle('https://w.test/w/index.php?title=File:Tower.svg')).toBe('File:Tower.svg')
    expect(fileTitle('https://en.wikipedia.org/wiki/Ada_Lovelace')).toBe('')
    expect(fileTitle('https://news.test/photos/a.jpg')).toBe('')
    expect(fileTitle('not a link')).toBe('')
  })

  it('keeps plain text, and only a web address for the license', () => {
    expect(
      toImageCredit({
        author: '  Antoine\nClaudet ',
        license: 'Public domain',
        licenseUrl: '//creativecommons.org/publicdomain/mark/1.0/'
      })
    ).toEqual({
      author: 'Antoine Claudet',
      license: 'Public domain',
      licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/'
    })
    expect(
      toImageCredit({ author: 'A', license: 'CC BY-SA 4.0', licenseUrl: 'javascript:alert(1)' })
    ).toEqual({ author: 'A', license: 'CC BY-SA 4.0', licenseUrl: '' })
    expect(toImageCredit({ author: 'A', license: '', licenseUrl: 'https://x.test/' })).toEqual({
      author: 'A',
      license: '',
      licenseUrl: ''
    })
    expect(toImageCredit({ author: '', license: '' })).toBeNull()
    expect(toImageCredit(null)).toBeNull()
  })

  it('puts the link and title into the script as safe strings', () => {
    const script = creditScript('https://w.test/wiki/File:A";alert(1);".jpg', 'File:A".jpg')
    expect(script).toContain('var title = "File:A\\".jpg";')
    expect(script).toContain('iiprop=extmetadata')
  })
})
