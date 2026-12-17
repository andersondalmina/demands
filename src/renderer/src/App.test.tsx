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

  it('keeps the rest of the window out of reach while the delete dialog is open', async () => {
    await openApp()
    await createProject('Temp')
    const shell = screen.getByRole('main').parentElement!
    expect(shell).not.toHaveAttribute('inert')

    await user.click(screen.getByRole('button', { name: 'Delete project' }))
    const dialog = screen.getByRole('alertdialog')
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(shell).toHaveAttribute('inert')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(shell).not.toHaveAttribute('inert')
    expect(await api.listProjects()).toHaveLength(1)
  })

  it('keeps showing the project you archive, even one shown before you picked any', async () => {
    for (const title of ['Other', 'Shown']) {
      const { id } = await api.createProject()
      await api.updateProject(id, { title })
    }
    render(<App api={api} />)
    expect(await screen.findByLabelText('Project title')).toHaveValue('Shown')

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(await screen.findByText('This project is archived')).toBeInTheDocument()
    expect(screen.getByLabelText('Project title')).toHaveValue('Shown')
  })

  it('undoes several deletions one at a time, newest first', async () => {
    const { id } = await api.createProject()
    for (const text of ['a', 'b', 'c']) await api.addDemand(id, text, '')
    render(<App api={api} />)
    const texts = async () => (await api.listProjects())[0].demands.map((d) => d.text)

    await user.click(await screen.findByRole('button', { name: 'Delete: a' }))
    await screen.findByText('Deleted demand “a”')
    await user.click(screen.getByRole('button', { name: 'Delete: b' }))
    await screen.findByText('Deleted demand “b”')
    expect(await texts()).toEqual(['c'])

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await screen.findByText('Deleted demand “a”')
    await waitFor(async () => expect(await texts()).toEqual(['b', 'c']))

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(async () => expect(await texts()).toEqual(['a', 'b', 'c']))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('keeps your text and says so when a change cannot be saved', async () => {
    const { id } = await api.createProject()
    await api.updateProject(id, { title: 'Portal' })
    await api.addUpdate(id, 'Draft')
    const fail = async () => {
      throw new Error("Error invoking remote method 'api:x': Error: disk full")
    }
    Object.assign(api, { addUpdate: fail, addDemand: fail, editUpdate: fail, updateProject: fail })
    const dismiss = () => user.click(screen.getByRole('button', { name: 'Dismiss error' }))
    render(<App api={api} />)

    await user.type(await screen.findByLabelText('Write an update'), 'Vendor confirmed')
    await user.click(screen.getByRole('button', { name: 'Post update' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Couldn’t save your change')
    expect(alert).toHaveTextContent('disk full')
    expect(screen.getByLabelText('Write an update')).toHaveValue('Vendor confirmed')
    expect(screen.getByText('Not saved')).toBeInTheDocument()

    await dismiss()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Saved')).toBeInTheDocument()

    await user.type(screen.getByLabelText('New demand'), 'Call vendor{enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('disk full')
    expect(screen.getByLabelText('New demand')).toHaveValue('Call vendor')

    await dismiss()
    await user.type(screen.getByLabelText('Add a person involved'), 'Bia{enter}')
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Add a person involved')).toHaveValue('Bia')

    await dismiss()
    await user.click(screen.getByRole('button', { name: 'Edit update: Draft' }))
    await user.type(screen.getByLabelText('Edit update'), ' v2')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Edit update')).toHaveValue('Draft v2')
  })

  it('ignores blank names and people already on the project', async () => {
    const { id } = await api.createProject()
    await api.updateProject(id, { owner: 'Ana' })
    render(<App api={api} />)
    const input = await screen.findByLabelText('Add a person involved')
    for (const name of ['   ', 'ana']) {
      await user.type(input, `${name}{enter}`)
      await waitFor(() => expect(input).toHaveValue(''))
    }
    expect((await api.getProject(id))!.involved).toEqual([])
  })

  it('keeps your search when a new project cannot be created', async () => {
    await openApp()
    api.createProject = async () => {
      throw new Error('disk full')
    }
    await user.type(screen.getByLabelText('Search projects or people'), 'portal')
    await user.click(newProject())
    expect(await screen.findByRole('alert')).toHaveTextContent('disk full')
    expect(screen.getByLabelText('Search projects or people')).toHaveValue('portal')
  })

  it('names the project page after the project, for screen readers', async () => {
    const { id } = await api.createProject()
    await api.updateProject(id, { title: 'Portal' })
    render(<App api={api} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Portal' })).toBeInTheDocument()
  })

  it('keeps keyboard focus in the list when a demand is deleted', async () => {
    const { id } = await api.createProject()
    for (const text of ['a', 'b']) await api.addDemand(id, text, '')
    render(<App api={api} />)
    ;(await screen.findByRole('button', { name: 'Delete: a' })).focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Mark done: b' })).toHaveFocus())
  })

  it('shows the undo message in a status region that was already there, so screen readers announce it', async () => {
    const { id } = await api.createProject()
    await api.addDemand(id, 'a', '')
    render(<App api={api} />)
    const remove = await screen.findByRole('button', { name: 'Delete: a' })
    const regions = screen.getAllByRole('status')
    await user.click(remove)
    const message = await screen.findByText('Deleted demand “a”')
    expect(regions).toContain(message.closest('[role="status"]'))
  })

  it('puts focus in the update editor, and back on its Edit button when it closes', async () => {
    const { id } = await api.createProject()
    await api.addUpdate(id, 'Draft')
    render(<App api={api} />)
    await user.click(await screen.findByRole('button', { name: 'Edit update: Draft' }))
    expect(screen.getByLabelText('Edit update')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: 'Edit update: Draft' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Edit update: Draft' }))
    await user.type(screen.getByLabelText('Edit update'), ' v2')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit update: Draft v2' })).toHaveFocus())
  })

  it('closes the delete dialog with Escape after a click on its backdrop', async () => {
    await openApp()
    await createProject('Temp')
    await user.click(screen.getByRole('button', { name: 'Delete project' }))
    await user.click(screen.getByRole('alertdialog').parentElement!)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).toBeNull()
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
