import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const settings: { botsEnabled?: boolean } = {}
vi.mock('@/store', () => ({ useAppStore: { getState: () => ({ settings }) } }))
vi.mock('@/lib/bot-catalog-snapshot', () => ({ readHasBot: () => null }))
vi.mock('./first-bot-root', () => ({ mountFirstBotRoot: vi.fn() }))

import {
  closeFirstBotScreen,
  isFirstBotScreenOpen,
  requestFirstBotScreen
} from './first-bot-screen-store'

beforeEach(() => {
  vi.useFakeTimers()
  delete settings.botsEnabled
})

afterEach(() => {
  closeFirstBotScreen(false)
  vi.useRealTimers()
})

describe('requestFirstBotScreen', () => {
  it('opens for a user with no bots, and Skip runs onboarding’s own step', () => {
    const fallback = vi.fn()
    expect(requestFirstBotScreen(fallback, () => false)).toBe(true)
    expect(isFirstBotScreenOpen()).toBe(true)
    expect(fallback).not.toHaveBeenCalled()
    closeFirstBotScreen(true)
    expect(fallback).toHaveBeenCalledOnce()
  })

  it('does not run onboarding’s step when a bot is created', () => {
    const fallback = vi.fn()
    requestFirstBotScreen(fallback, () => false)
    closeFirstBotScreen(false)
    expect(fallback).not.toHaveBeenCalled()
    expect(isFirstBotScreenOpen()).toBe(false)
  })

  it('goes straight to onboarding’s step for a user who has bots', () => {
    const fallback = vi.fn()
    requestFirstBotScreen(fallback, () => true)
    expect(fallback).toHaveBeenCalledOnce()
    expect(isFirstBotScreenOpen()).toBe(false)
  })

  it('waits for the bot lists, then gives up after a while', () => {
    const fallback = vi.fn()
    let answer: boolean | null = null
    requestFirstBotScreen(fallback, () => answer)
    vi.advanceTimersByTime(1_000)
    expect(fallback).not.toHaveBeenCalled()
    answer = false
    vi.advanceTimersByTime(300)
    expect(isFirstBotScreenOpen()).toBe(true)

    closeFirstBotScreen(false)
    const late = vi.fn()
    requestFirstBotScreen(late, () => null)
    vi.advanceTimersByTime(6_500)
    expect(late).toHaveBeenCalledOnce()
    expect(isFirstBotScreenOpen()).toBe(false)
  })

  it('stays out of the way when bots are turned off', () => {
    settings.botsEnabled = false
    expect(requestFirstBotScreen(vi.fn(), () => false)).toBe(false)
  })
})
