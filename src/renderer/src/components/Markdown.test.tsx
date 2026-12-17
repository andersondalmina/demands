// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from './Markdown'

describe('Markdown', () => {
  it('renders headings, bold, inline code and lists', () => {
    render(<Markdown source={'## Goal\nMove to **portal** using `csv`\n\n- one\n- two'} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Goal' })).toBeInTheDocument()
    expect(screen.getByText('portal').tagName).toBe('STRONG')
    expect(screen.getByText('csv').tagName).toBe('CODE')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('renders task lists with checked state', () => {
    render(<Markdown source={'- [x] done\n- [ ] todo'} />)
    const boxes = screen.getAllByRole('checkbox')
    expect(boxes.map((b) => (b as HTMLInputElement).checked)).toEqual([true, false])
  })

  it('renders blockquotes', () => {
    render(<Markdown source={'> Go-live depends on finance'} />)
    expect(screen.getByText('Go-live depends on finance').closest('blockquote')).not.toBeNull()
  })

  it('does not render raw HTML', () => {
    const { container } = render(<Markdown source={'<script>alert(1)</script><img src=x onerror=alert(1)>hi'} />)
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  it('drops javascript: links but keeps https links safe for external opening', () => {
    render(<Markdown source={'[bad](javascript:alert(1)) [ok](https://example.com)'} />)
    expect(screen.getByText('bad').closest('a')?.getAttribute('href') ?? '').not.toContain('javascript')
    const ok = screen.getByRole('link', { name: 'ok' })
    expect(ok).toHaveAttribute('href', 'https://example.com')
    expect(ok).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('shows a hint when empty', () => {
    render(<Markdown source={'  '} />)
    expect(screen.getByText(/no description/i)).toBeInTheDocument()
  })
})
