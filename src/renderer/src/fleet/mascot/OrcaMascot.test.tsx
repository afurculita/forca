// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { OrcaMascot, OrcaNote, type OrcaPose } from './OrcaMascot'

const POSES: readonly OrcaPose[] = ['hello', 'waiting', 'working', 'done', 'stuck']

afterEach(cleanup)

describe('OrcaMascot', () => {
  it.each(POSES)('draws the %s pose as a decorative picture', (pose) => {
    const { container } = render(<OrcaMascot pose={pose} size={100} />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(svg?.getAttribute('data-forca-orca')).toBe(pose)
    expect(svg?.getAttribute('width')).toBe('100')
  })

  it('gives each orca on screen its own gradients', () => {
    const { container } = render(
      <>
        <OrcaMascot pose="hello" size={40} />
        <OrcaMascot pose="hello" size={40} />
      </>
    )
    const ids = Array.from(container.querySelectorAll('linearGradient'), (node) => node.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps a tiny note orca still', () => {
    const { container, getByText } = render(<OrcaNote pose="hello">No chats today</OrcaNote>)
    expect(getByText('No chats today')).toBeTruthy()
    expect(container.querySelector('svg')?.hasAttribute('data-orca-still')).toBe(true)
  })
})
