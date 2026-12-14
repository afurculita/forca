// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { OrcaStatusBadge } from './OrcaStatusBadge'

afterEach(cleanup)

describe('OrcaStatusBadge', () => {
  it('shows nothing when no chat works or just finished', () => {
    const { container } = render(<OrcaStatusBadge working={0} done={0} />)
    expect(container.innerHTML).toBe('')
  })

  it('shows a typing orca while chats work, even if others are done', () => {
    const { container, getByText } = render(<OrcaStatusBadge working={2} done={1} />)
    expect(getByText('2 working')).toBeTruthy()
    expect(container.querySelector('[data-forca-orca="working"]')).toBeTruthy()
  })

  it('shows the hoop orca once every chat is done', () => {
    const { container, getByText } = render(<OrcaStatusBadge working={0} done={3} />)
    expect(getByText('3 done')).toBeTruthy()
    expect(container.querySelector('[data-forca-orca="done"]')).toBeTruthy()
  })
})
