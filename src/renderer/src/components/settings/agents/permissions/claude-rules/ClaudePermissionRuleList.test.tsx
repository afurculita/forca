// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ClaudePermissionRuleList } from './ClaudePermissionRuleList'

afterEach(cleanup)

function field(): HTMLInputElement {
  return screen.getByRole('textbox')
}

describe('ClaudePermissionRuleList', () => {
  it('shows an empty state', () => {
    render(<ClaudePermissionRuleList list="ask" rules={[]} onChange={vi.fn()} />)
    expect(screen.getByText('No rules yet.')).toBeTruthy()
  })

  it('adds a trimmed rule and clears the field once saved', async () => {
    const onChange = vi.fn(async () => null)
    render(<ClaudePermissionRuleList list="allow" rules={[]} onChange={onChange} />)
    fireEvent.change(field(), { target: { value: '  Bash(npm test:*) ' } })
    fireEvent.submit(field().closest('form')!)
    expect(onChange).toHaveBeenCalledWith('add', 'Bash(npm test:*)')
    await waitFor(() => expect(field().value).toBe(''))
  })

  it('refuses a malformed rule or a duplicate without saving', () => {
    const onChange = vi.fn(async () => null)
    render(<ClaudePermissionRuleList list="deny" rules={['Bash']} onChange={onChange} />)
    fireEvent.change(field(), { target: { value: 'Bash(' } })
    fireEvent.submit(field().closest('form')!)
    expect(screen.getByRole('alert').textContent).toContain('Use a tool name')
    fireEvent.change(field(), { target: { value: 'Bash' } })
    fireEvent.submit(field().closest('form')!)
    expect(screen.getByRole('alert').textContent).toBe('This rule is already in the list.')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes a rule and shows a refusal from the host', async () => {
    const onChange = vi.fn(async () => 'That rule was already removed.')
    render(<ClaudePermissionRuleList list="allow" rules={['Edit']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Edit' }))
    expect(onChange).toHaveBeenCalledWith('remove', 'Edit')
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('That rule was already removed.')
    )
  })

  it('has no add field or remove buttons when read-only', () => {
    render(<ClaudePermissionRuleList list="deny" rules={['WebFetch']} />)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
