// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useFocusRescue } from './useFocusRescue'

function Rows({ rows }: { rows: string[] }) {
  useFocusRescue()
  return (
    <>
      <button>Before</button>
      <ul>
        {rows.map((row) => (
          <li key={row}>
            <button>{row}</button>
          </li>
        ))}
      </ul>
    </>
  )
}
const button = (name: string) => screen.getByRole('button', { name })
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('useFocusRescue', () => {
  it('moves focus to the next control when the focused one is removed', async () => {
    const { rerender } = render(<Rows rows={['a', 'b', 'c']} />)
    button('b').focus()
    rerender(<Rows rows={['a', 'c']} />)
    await waitFor(() => expect(button('c')).toHaveFocus())
  })

  it('moves focus to a control that took the place of the lost one', async () => {
    const { rerender } = render(<Rows rows={['a', 'b', 'c']} />)
    button('b').focus()
    rerender(<Rows rows={['a', 'b2', 'c']} />)
    await waitFor(() => expect(button('b2')).toHaveFocus())
  })

  it('leaves focus alone unless the focused control was removed', async () => {
    const { rerender } = render(<Rows rows={['a', 'b', 'c']} />)
    button('b').focus()
    button('b').blur()
    rerender(<Rows rows={['a', 'b', 'c', 'd']} />)
    await settle()
    expect(document.body).toHaveFocus()

    button('a').focus()
    rerender(<Rows rows={['a', 'c']} />)
    await settle()
    expect(button('a')).toHaveFocus()
  })
})
