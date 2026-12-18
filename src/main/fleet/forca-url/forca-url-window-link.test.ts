import { describe, expect, it, vi } from 'vitest'

const open = vi.fn()
vi.mock('./forca-url-open', () => ({ openForcaUrlInApp: open }))

const { openForcaLinkFromWindow } = await import('./forca-url-window-link')

describe('forca:// links clicked in a Forca window', () => {
  it('go to the router; other links are left to the window rules', async () => {
    expect(openForcaLinkFromWindow('forca://tasks')).toBe(true)
    await vi.waitFor(() => expect(open).toHaveBeenCalledWith('forca://tasks'))
    expect(openForcaLinkFromWindow('https://example.com')).toBe(false)
    expect(openForcaLinkFromWindow('orca://bot/x')).toBe(false)
  })
})
