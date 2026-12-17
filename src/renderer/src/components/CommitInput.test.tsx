// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CommitInput } from './CommitInput'

const user = userEvent.setup()

describe('CommitInput', () => {
  it('saves on blur or Enter, only when the value changed', async () => {
    const onCommit = vi.fn()
    render(<CommitInput aria-label="Name" value="Ana" onCommit={onCommit} />)
    const input = screen.getByLabelText('Name')
    await user.click(input)
    await user.tab()
    expect(onCommit).not.toHaveBeenCalled()
    await user.type(input, ' Souza{enter}')
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('Ana Souza')
    expect(input).not.toHaveFocus()
  })

  it('puts the saved value back instead of saving an empty required field', async () => {
    const onCommit = vi.fn()
    render(<CommitInput aria-label="Name" value="Ana" required onCommit={onCommit} />)
    const input = screen.getByLabelText('Name')
    await user.clear(input)
    await user.tab()
    expect(input).toHaveValue('Ana')
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('shows changes made elsewhere, except while you are typing', async () => {
    const field = (value: string) => <CommitInput aria-label="Name" value={value} onCommit={() => {}} />
    const { rerender } = render(field('Ana'))
    const input = screen.getByLabelText('Name')
    rerender(field('Bia'))
    expect(input).toHaveValue('Bia')

    await user.clear(input)
    await user.type(input, 'Carla')
    rerender(field('Dani'))
    expect(input).toHaveValue('Carla')
  })
})
