// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { createStoreApi } from './test/storeApi'
import type { DemandsApi } from '@shared/types'

let api: DemandsApi
const user = userEvent.setup()

beforeEach(() => {
  api = createStoreApi()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})
afterEach(cleanup)

async function openApp() {
  render(<App api={api} />)
  await screen.findByRole('button', { name: /new project/i })
}

async function createProject(title: string) {
  await user.click(screen.getByRole('button', { name: /new project/i }))
  const input = await screen.findByLabelText('Project title')
  await user.type(input, title)
  await user.tab() // blur commits
}

const sidebar = () => screen.getByRole('navigation', { name: 'Projects' })

describe('App', () => {
  it('shows an empty state with no projects', async () => {
    await openApp()
    expect(screen.getByText(/no projects yet/i)).toBeInTheDocument()
  })

  it('creates a project and shows its title in the sidebar', async () => {
    await openApp()
    await createProject('Supplier portal')
    expect(await within(sidebar()).findByText('Supplier portal')).toBeInTheDocument()
    expect((await api.listProjects())[0].title).toBe('Supplier portal')
  })

  it('persists status, owner and due date', async () => {
    await openApp()
    await createProject('Budget')
    await user.selectOptions(screen.getByLabelText('Status'), 'Blocked')
    await user.type(screen.getByLabelText('Owner'), 'Ana Souza')
    await user.tab()
    await user.type(screen.getByLabelText('Due'), '2026-12-18')
    await user.tab()
    const [p] = await api.listProjects()
    expect(p).toMatchObject({ status: 'Blocked', owner: 'Ana Souza', due: '2026-12-18' })
    expect(await within(sidebar()).findByText(/Blocked/)).toBeInTheDocument()
  })

  it('renders the description as markdown after editing', async () => {
    await openApp()
    await createProject('Docs')
    const editor = screen.getByLabelText('Description in markdown')
    await user.clear(editor)
    await user.type(editor, '## Scope{enter}Use **bold** text')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Scope' })).toBeInTheDocument()
    expect(screen.getByText('bold').tagName).toBe('STRONG')
  })

  it('adds a demand with a responsible person and tracks progress', async () => {
    await openApp()
    await createProject('Migration')
    await user.type(screen.getByLabelText('New demand'), 'Export list')
    await user.type(screen.getByLabelText('Responsible'), 'Bruno Lima')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByText('Export list')).toBeInTheDocument()
    expect(screen.getByText('Bruno Lima')).toBeInTheDocument()
    expect(screen.getByText('0 of 1 demand done')).toBeInTheDocument()
    expect(within(sidebar()).getByText(/1 open/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mark done: Export list' }))
    expect(await screen.findByText('1 of 1 demand done')).toBeInTheDocument()
    expect(within(sidebar()).getByText(/0 open/)).toBeInTheDocument()
  })

  it('does not add an empty demand', async () => {
    await openApp()
    await createProject('Empty')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByText('No demands yet')).toBeInTheDocument()
  })

  it('posts updates newest first and ignores blank ones', async () => {
    await openApp()
    await createProject('Updates')
    await user.click(screen.getByRole('button', { name: 'Post update' }))
    expect(screen.getByText(/no updates yet/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Write an update'), 'First')
    await user.click(screen.getByRole('button', { name: 'Post update' }))
    await user.type(screen.getByLabelText('Write an update'), 'Second')
    await user.click(screen.getByRole('button', { name: 'Post update' }))

    const list = await screen.findByRole('list', { name: 'Updates' })
    const items = await within(list).findAllByRole('listitem')
    expect(items.map((i) => i.textContent)).toEqual([expect.stringContaining('Second'), expect.stringContaining('First')])
  })

  it('filters by search and by status', async () => {
    await openApp()
    await createProject('Alpha')
    await user.selectOptions(screen.getByLabelText('Status'), 'Blocked')
    await createProject('Beta')

    await user.click(screen.getByRole('button', { name: 'Blocked' }))
    expect(within(sidebar()).getByText('Alpha')).toBeInTheDocument()
    expect(within(sidebar()).queryByText('Beta')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'All' }))
    await user.type(screen.getByLabelText('Search projects'), 'bet')
    expect(within(sidebar()).queryByText('Alpha')).toBeNull()
    expect(within(sidebar()).getByText('Beta')).toBeInTheDocument()
  })

  it('switches between projects', async () => {
    await openApp()
    await createProject('One')
    await createProject('Two')
    await user.click(within(sidebar()).getByText('One'))
    expect(await screen.findByLabelText('Project title')).toHaveValue('One')
  })

  it('deletes the selected project after confirmation', async () => {
    await openApp()
    await createProject('Temp')
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false)
    await user.click(screen.getByRole('button', { name: /delete project/i }))
    expect(await api.listProjects()).toHaveLength(1)

    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    await user.click(screen.getByRole('button', { name: /delete project/i }))
    expect(await screen.findByText(/no projects yet/i)).toBeInTheDocument()
    expect(await api.listProjects()).toHaveLength(0)
  })

  it('toggles and remembers the dark theme', async () => {
    await openApp()
    await user.click(screen.getByRole('button', { name: /switch to dark theme/i }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument()
  })
})
