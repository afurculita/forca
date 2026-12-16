import { describe, expect, it } from 'vitest'
import { appLinkFor } from './app-links'

describe('appLinkFor', () => {
  it('turns a Zoom meeting link into the Zoom app link, with its passcode', () => {
    expect(appLinkFor('https://acme.zoom.us/j/81234567890?pwd=abc.1&from=addon')).toEqual({
      app: 'zoom',
      appUrl: 'zoommtg://acme.zoom.us/join?action=join&confno=81234567890&pwd=abc.1'
    })
    expect(appLinkFor('https://zoom.us/wc/join/81234567890')).toEqual({
      app: 'zoom',
      appUrl: 'zoommtg://zoom.us/join?action=join&confno=81234567890'
    })
    expect(appLinkFor('https://zoom.us/pricing')).toBeNull()
  })

  it('knows Meet links, but not other Google pages', () => {
    expect(appLinkFor('https://meet.google.com/abc-defg-hij?authuser=1')).toEqual({ app: 'meet' })
    expect(appLinkFor('https://meet.google.com/')).toBeNull()
    expect(appLinkFor('https://calendar.google.com/abc-defg-hij')).toBeNull()
  })

  it('opens Figma files and boards in the app, keeping the node', () => {
    expect(appLinkFor('https://www.figma.com/design/KEY123/Home?node-id=1-2#c')).toEqual({
      app: 'figma',
      appUrl: 'figma://design/KEY123/Home?node-id=1-2#c'
    })
    expect(appLinkFor('https://www.figma.com/pricing')).toBeNull()
    expect(appLinkFor('https://www.figma.com/files/recent')).toBeNull()
  })

  it('opens Slack messages, channels and people when the workspace id is known', () => {
    const teams = { acme: 'T029ADFQF' }
    expect(appLinkFor('https://acme.slack.com/archives/C0123/p1700000000123456', teams)).toEqual({
      app: 'slack',
      appUrl: 'slack://channel?team=T029ADFQF&id=C0123&message=1700000000.123456'
    })
    expect(
      appLinkFor(
        'https://acme.slack.com/archives/C0123/p1700000000123456?thread_ts=1699999999.000100&cid=C0123',
        teams
      )
    ).toEqual({
      app: 'slack',
      appUrl:
        'slack://channel?team=T029ADFQF&id=C0123&message=1700000000.123456&thread_ts=1699999999.000100'
    })
    expect(appLinkFor('https://acme.slack.com/team/U0456', teams)).toEqual({
      app: 'slack',
      appUrl: 'slack://user?team=T029ADFQF&id=U0456'
    })
    expect(appLinkFor('https://app.slack.com/client/T999/C0123', {})).toEqual({
      app: 'slack',
      appUrl: 'slack://channel?team=T999&id=C0123'
    })
  })

  it('leaves Slack links of unknown workspaces to the browser', () => {
    expect(appLinkFor('https://other.slack.com/archives/C0123', { acme: 'T1' })).toBeNull()
    expect(appLinkFor('https://slack.com/pricing')).toBeNull()
  })
})
