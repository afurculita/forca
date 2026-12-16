import { describe, expect, it } from 'vitest'
import type { ComputerListWindowsResult } from '../../../shared/computer/computer-use-runtime-types'
import { parseAppInfo, parseVisibleApps, senderWindowTitle } from './link-sender-parse'

describe('parseVisibleApps', () => {
  it('lists apps front to back with their names', () => {
    const output =
      'ASN:0x0-0xeda7d99-"Forca": ASN:0x0-0xb032027-"Slack": ASN:0x0-0xc3c23b6-"‎WhatsApp": \n'
    expect(parseVisibleApps(output)).toEqual([
      { asn: 'ASN:0x0-0xeda7d99', name: 'Forca' },
      { asn: 'ASN:0x0-0xb032027', name: 'Slack' },
      { asn: 'ASN:0x0-0xc3c23b6', name: 'WhatsApp' }
    ])
  })

  it('gives nothing for empty output', () => {
    expect(parseVisibleApps('')).toEqual([])
  })
})

describe('parseAppInfo', () => {
  it('reads the bundle id and pid', () => {
    const output = `"Slack" ASN:0x0-0xb032027:
    bundleID="com.tinyspeck.slackmacgap"
    bundle path=[ NULL ]
    pid = 64408 !cgsConnection !signalled type=[ NULL ]`
    expect(parseAppInfo(output)).toEqual({ bundleId: 'com.tinyspeck.slackmacgap', pid: 64408 })
  })

  it('gives null without a bundle id', () => {
    expect(parseAppInfo('bundleID=[ NULL ]')).toBeNull()
  })
})

describe('senderWindowTitle', () => {
  const app = { name: 'Slack', bundleId: 'com.tinyspeck.slackmacgap', pid: 64408 }
  const windows = (list: { title: string; isMinimized?: boolean; isOffscreen?: boolean }[]) =>
    ({
      app,
      windows: list.map((window, index) => ({ ...window, app, index, width: 800, height: 600 }))
    }) satisfies ComputerListWindowsResult

  it('takes the first window on screen with a title', () => {
    expect(
      senderWindowTitle(
        windows([
          { title: 'old', isMinimized: true },
          { title: '' },
          { title: ' payments (Channel) - Acme - Slack ' }
        ])
      )
    ).toBe('payments (Channel) - Acme - Slack')
  })

  it('gives null when no window is shown', () => {
    expect(senderWindowTitle(windows([{ title: 'away', isOffscreen: true }]))).toBeNull()
  })
})
