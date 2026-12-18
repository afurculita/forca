import { describe, expect, it } from 'vitest'
import { CALM_SITE_IDS } from './calm-rules'
import {
  calmSitesNow,
  moodCalmSwitches,
  parseMoodCalmChanges,
  type CalmSwitches
} from './calm-mood'

const NONE: CalmSwitches = {
  youtube: false,
  x: false,
  reddit: false,
  linkedin: false,
  facebook: false,
  instagram: false
}

function onIds(switches: CalmSwitches): string[] {
  return CALM_SITE_IDS.filter((id) => switches[id])
}

describe('calm per mood', () => {
  it('starts each mood on its default list', () => {
    expect(onIds(moodCalmSwitches('deep', {}))).toEqual([...CALM_SITE_IDS])
    expect(onIds(moodCalmSwitches('write', {}))).toEqual([...CALM_SITE_IDS])
    expect(onIds(moodCalmSwitches('review', {}))).toEqual([
      'x',
      'reddit',
      'linkedin',
      'facebook',
      'instagram'
    ])
    expect(onIds(moodCalmSwitches('learn', {}))).toEqual(['x', 'facebook', 'instagram'])
  })

  it('puts your changes on top of the default list', () => {
    const changes = { learn: { x: false, youtube: true } }
    expect(onIds(moodCalmSwitches('learn', changes))).toEqual(['youtube', 'facebook', 'instagram'])
    expect(onIds(moodCalmSwitches('deep', changes))).toEqual([...CALM_SITE_IDS])
  })

  it('uses only your own switches with no session', () => {
    const own = { ...NONE, reddit: true }
    expect(calmSitesNow(own, null, {})).toEqual(own)
  })

  it('keeps your own switch on during a session whose mood leaves the site open', () => {
    const own = { ...NONE, youtube: true }
    expect(onIds(calmSitesNow(own, { mood: 'learn' }, {}))).toEqual([
      'youtube',
      'x',
      'facebook',
      'instagram'
    ])
  })

  it('adds the running mood list, with your changes, to your own switches', () => {
    const changes = { review: { reddit: false } }
    expect(onIds(calmSitesNow(NONE, { mood: 'review' }, changes))).toEqual([
      'x',
      'linkedin',
      'facebook',
      'instagram'
    ])
  })

  it('reads only known moods and sites from storage', () => {
    expect(
      parseMoodCalmChanges({ deep: { x: false, tiktok: true, reddit: 'yes' }, nap: { x: true } })
    ).toEqual({ deep: { x: false } })
    expect(parseMoodCalmChanges(null)).toEqual({})
  })
})
