import { beforeEach, describe, expect, it, vi } from 'vitest'

const { appendSwitch } = vi.hoisted(() => ({ appendSwitch: vi.fn() }))
vi.mock('electron', () => ({ app: { commandLine: { appendSwitch } } }))

import { keepRendererPriorityWhenHidden } from './keep-renderer-priority'

describe('keepRendererPriorityWhenHidden', () => {
  beforeEach(() => appendSwitch.mockReset())

  it('turns off Chromium renderer backgrounding', () => {
    keepRendererPriorityWhenHidden()
    expect(appendSwitch).toHaveBeenCalledWith('disable-renderer-backgrounding')
  })
})
