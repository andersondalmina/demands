// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { isoOfDay, todayNumber } from '@shared/dates'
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
  await screen.findByRole('heading', { name: 'No project selected' })
}

const newProject = () => screen.getAllByRole('button', { name: 'New project' })[0]

async function createProject(title: string) {
  const before = screen.queryByLabelText('Project title')
  await user.click(newProject())
  await waitFor(() => {
    const now = screen.getByLabelText('Project title')
    expect(now).not.toBe(before)
    expect(now).toHaveValue('')
  })
  const input = screen.getByLabelText('Project title')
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
    await user.type(screen.getByLabelText('Due date'), '2026-12-18')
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

    expect(await screen.findByDisplayValue('Export list')).toBeInTheDocument()
    expect(screen.getByLabelText('Responsible for Export list')).toHaveValue('Bruno Lima')
    expect(screen.getByText('0 of 1 demand done')).toBeInTheDocument()
    expect(screen.getByText('1 open · 0 of 1 demand done')).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Mark done: Export list' }))
    expect(await screen.findByText('1 of 1 demand done')).toBeInTheDocument()
  })

  it('does not add an empty demand', async () => {
    await openApp()
    await createProject('Empty')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByText('No demands yet')).toBeInTheDocument()
    expect((await api.listProjects())[0].demands).toEqual([])
  })

  it('posts updates newest first and ignores blank ones', async () => {
    await openApp()
    await createProject('Updates')
    await user.click(screen.getByRole('button', { name: 'Post update' }))
    expect((await api.listProjects())[0].updates).toHaveLength(1) // only "Project created."

    await user.type(screen.getByLabelText('Write an update'), 'First')
    await user.click(screen.getByRole('button', { name: 'Post update' }))
    await user.type(screen.getByLabelText('Write an update'), 'Second')
    await user.click(screen.getByRole('button', { name: 'Post update' }))

    const list = await screen.findByRole('list', { name: 'Updates' })
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(3))
    expect(within(list).getAllByRole('listitem').map((i) => i.textContent)).toEqual([
      expect.stringContaining('Second'),
      expect.stringContaining('First'),
      expect.stringContaining('Project created.')
    ])
  })

  it('filters by search and by status', async () => {
    await openApp()
    await createProject('Alpha')
    await user.selectOptions(screen.getByLabelText('Status'), 'Blocked')
    await createProject('Beta')

    await user.click(screen.getByRole('button', { name: /^Blocked/ }))
    expect(within(sidebar()).getByText('Alpha')).toBeInTheDocument()
    expect(within(sidebar()).queryByText('Beta')).toBeNull()

    await user.click(screen.getByRole('button', { name: /^All/ }))
    await user.type(screen.getByLabelText('Search projects or people'), 'bet')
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

  it('deletes the selected project after confirmation and can undo', async () => {
    await openApp()
    await createProject('Temp')
    await user.click(screen.getByRole('button', { name: 'Delete project' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    expect(await api.listProjects()).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Delete project' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete project' }))
    expect(await screen.findByRole('heading', { name: 'No project selected' })).toBeInTheDocument()
    expect(await api.listProjects()).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await screen.findByLabelText('Project title')).toHaveValue('Temp')
    expect(await api.listProjects()).toHaveLength(1)
  })

  it('edits, reorders, deletes and restores demands', async () => {
    await openApp()
    await createProject('Order')
    for (const text of ['One', 'Two']) {
      await user.type(screen.getByLabelText('New demand'), `${text}{enter}`)
      await screen.findByDisplayValue(text)
    }
    const texts = async () => (await api.listProjects())[0].demands.map((d) => d.text)
    await user.click(screen.getByRole('button', { name: 'Move up: Two' }))
    await waitFor(async () => expect(await texts()).toEqual(['Two', 'One']))

    await user.click(screen.getByRole('button', { name: 'Delete: One' }))
    await waitFor(async () => expect(await texts()).toEqual(['Two']))
    await user.click(await screen.findByRole('button', { name: 'Undo' }))
    await waitFor(async () => expect(await texts()).toEqual(['Two', 'One']))

    const input = screen.getByDisplayValue('One')
    await user.clear(input)
    await user.tab()
    expect(input).toHaveValue('One') // empty text is not saved
    await user.type(input, ' more{enter}')
    await waitFor(async () => expect(await texts()).toEqual(['Two', 'One more']))
  })

  it('archives a project and finds it under the Archived filter', async () => {
    await openApp()
    await createProject('Old')
    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(await screen.findByText('This project is archived')).toBeInTheDocument()
    expect(within(sidebar()).queryByText('Old')).toBeNull()
    await user.click(screen.getByRole('button', { name: /^Archived/ }))
    expect(within(sidebar()).getByText('Old')).toBeInTheDocument()
  })

  it('shows due work in This week, on the timeline and per person', async () => {
    const { id } = await api.createProject()
    await api.updateProject(id, { title: 'Portal', owner: 'Ana', due: isoOfDay(todayNumber() + 3), involved: ['Bia'] })
    await api.addDemand(id, 'Late task', 'Bruno', isoOfDay(todayNumber() - 1))
    render(<App api={api} />)
    const views = await screen.findByRole('navigation', { name: 'Views' })
    await screen.findByLabelText('Project title')

    await user.click(within(views).getByRole('button', { name: /This week/ }))
    expect(within(screen.getByRole('list', { name: 'Overdue' })).getByText('Late task')).toBeInTheDocument()
    expect(screen.getByText('Project due: Portal')).toBeInTheDocument()
    expect((screen.getByLabelText('Status report text') as HTMLTextAreaElement).value).toContain('OVERDUE DEMANDS')

    await user.click(within(views).getByRole('button', { name: /Timeline/ }))
    expect(screen.getByRole('button', { name: /^Open Portal,/ })).toBeInTheDocument()

    await user.click(within(views).getByRole('button', { name: /People/ }))
    const name = screen.getByLabelText('Name')
    expect(name).toHaveValue('Bruno')
    await user.clear(name)
    await user.type(name, 'Ana{enter}')
    await waitFor(async () => expect((await api.listProjects())[0].demands[0].owner).toBe('Ana'))
    expect(await screen.findByDisplayValue('Ana')).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Mark done: Late task' }))
    await waitFor(async () => expect((await api.listProjects())[0].demands[0].done).toBe(true))
  })

  it('toggles and remembers the dark theme', async () => {
    await openApp()
    const toggle = screen.getByRole('switch', { name: 'Dark mode' })
    await user.click(toggle)
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(toggle).toBeChecked()
  })
})
