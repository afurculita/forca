// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ChatRoomPartBreak } from './ChatRoomPartBreak'

afterEach(cleanup)

describe('ChatRoomPartBreak', () => {
  it('names the part in plain words on the line (FOR-464)', () => {
    const { container } = render(<ChatRoomPartBreak part={2} />)
    const line = container.querySelector('[data-chat-room-part-break="2"]')
    expect(line?.textContent).toBe('Part 2')
    expect(line?.getAttribute('title')).toBe("These show in part 2 of this chat's screen")
  })
})
