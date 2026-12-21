import { describe, expect, it } from 'vitest'
import { parseSpeakerPairs } from './calls-commands'

describe('parseSpeakerPairs', () => {
  it('reads label=name pairs split by ; or new lines', () => {
    expect(parseSpeakerPairs('Speaker 1=Katrina; Speaker 2 = Dan\nSpeaker 3=')).toEqual({
      'Speaker 1': 'Katrina',
      'Speaker 2': 'Dan',
      'Speaker 3': ''
    })
  })
  it('refuses a pair with no label', () => {
    expect(() => parseSpeakerPairs('=Dan')).toThrow('is not "label=name"')
  })
})
