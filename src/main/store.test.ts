import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Store } from './store'

let store: Store
beforeEach(() => {
  store = new Store(':memory:')
})

describe('Store projects', () => {
  it('creates an empty project with defaults', () => {
    const p = store.createProject()
    expect(p.id).toBeGreaterThan(0)
    expect(p).toMatchObject({ title: '', status: 'In progress', owner: '', due: '', demands: [] })
    expect(p.start).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(p).toMatchObject({ archived: false, involved: [] })
    expect(p.updates.map((u) => [u.kind, u.text])).toEqual([['created', 'Project created.']])
    expect(p.description).toBe('## Goal\n')
  })

  it('updates only the fields in the patch and bumps updatedAt', () => {
    const { id, updatedAt } = store.createProject()
    store.updateProject(id, { title: 'Portal', status: 'Blocked' })
    const p = store.getProject(id)!
    expect(p.title).toBe('Portal')
    expect(p.status).toBe('Blocked')
    expect(p.owner).toBe('')
    expect(p.updatedAt >= updatedAt).toBe(true)
  })

  it('rejects an invalid status', () => {
    const { id } = store.createProject()
    expect(() => store.updateProject(id, { status: 'Nope' as never })).toThrow(/status/i)
  })

  it('ignores unknown patch keys instead of building SQL from them', () => {
    const { id } = store.createProject()
    store.updateProject(id, { title: 'ok', ['id; DROP TABLE projects']: 1 } as never)
    expect(store.getProject(id)!.title).toBe('ok')
  })

  it('returns null for a missing project', () => {
    expect(store.getProject(999)).toBeNull()
  })

  it('lists projects newest first with their demands', () => {
    const a = store.createProject()
    const b = store.createProject()
    store.updateProject(a.id, { title: 'A' })
    store.updateProject(b.id, { title: 'B' })
    const d1 = store.addDemand(a.id, 'one', 'Ana')
    store.addDemand(a.id, 'two', 'Bruno')
    store.updateDemand(d1.id, { done: true })
    const list = store.listProjects()
    expect(list.map((p) => p.title)).toEqual(['B', 'A'])
    expect(list.find((p) => p.title === 'A')!.demands.filter((d) => !d.done)).toHaveLength(1)
  })

  it('deletes a project with its demands and updates', () => {
    const { id } = store.createProject()
    store.addDemand(id, 'x', 'Ana')
    store.addUpdate(id, 'hello')
    store.deleteProject(id)
    expect(store.getProject(id)).toBeNull()
    expect(store.listProjects()).toEqual([])
  })
})

describe('Store demands', () => {
  it('adds demands in order, trimmed, with owner', () => {
    const { id } = store.createProject()
    store.addDemand(id, '  first  ', ' Ana Souza ')
    store.addDemand(id, 'second', '')
    const { demands } = store.getProject(id)!
    expect(demands.map((d) => [d.text, d.owner, d.done])).toEqual([
      ['first', 'Ana Souza', false],
      ['second', '', false]
    ])
  })

  it('returns the created demand', () => {
    const { id } = store.createProject()
    const demand = store.addDemand(id, 'Write docs', 'Carla')
    expect(demand).toEqual({ id: expect.any(Number), projectId: id, text: 'Write docs', owner: 'Carla', due: '', done: false, position: 1 })
  })

  it('rejects empty demand text', () => {
    const { id } = store.createProject()
    expect(() => store.addDemand(id, '   ', 'Ana')).toThrow(/text/i)
  })

  it('toggles done and deletes', () => {
    const { id } = store.createProject()
    const d = store.addDemand(id, 'task', 'Ana')
    store.updateDemand(d.id, { done: true })
    expect(store.getProject(id)!.demands[0].done).toBe(true)
    store.deleteDemand(d.id)
    expect(store.getProject(id)!.demands).toEqual([])
  })
})

describe('Store demand order', () => {
  it('puts an undone deletion back in its place, even after the list was reordered', () => {
    const { id } = store.createProject()
    const added = ['a', 'b', 'c', 'd', 'e'].map((text) => store.addDemand(id, text, ''))
    const d = added[3]
    store.deleteDemand(d.id)
    store.moveDemand(added[4].id, -1) // e moves up past c: a b e c
    store.restoreDemand(d)

    const demands = store.getProject(id)!.demands
    expect(demands.map((x) => x.text)).toEqual(['a', 'b', 'e', 'd', 'c'])
    expect(new Set(demands.map((x) => x.position)).size).toBe(demands.length)
  })
})

describe('Store updates', () => {
  it('returns updates newest first', () => {
    const { id } = store.createProject()
    store.addUpdate(id, 'older')
    store.addUpdate(id, 'newer')
    expect(store.getProject(id)!.updates.map((u) => u.text)).toEqual(['newer', 'older', 'Project created.'])
  })

  it('rejects empty updates', () => {
    const { id } = store.createProject()
    expect(() => store.addUpdate(id, '  ')).toThrow(/text/i)
  })
})

describe('Store history and undo', () => {
  const texts = (id: number) => store.getProject(id)!.updates.map((u) => u.text)

  it('logs status, owner, date, archive and completion changes', () => {
    const { id } = store.createProject()
    store.updateProject(id, { status: 'Blocked', owner: 'Ana', due: '2026-12-18', archived: true })
    const d = store.addDemand(id, 'task', 'Ana')
    store.updateDemand(d.id, { done: true })
    expect(texts(id)).toEqual([
      'Completed “task”',
      'Project archived',
      'Due date set to Dec 18',
      'Owner changed to Ana',
      'Status changed to Blocked',
      'Project created.'
    ])
  })

  it('logs nothing when a value does not change, and merges quick repeats', () => {
    const { id } = store.createProject()
    store.updateProject(id, { status: 'In progress', involved: [] })
    expect(texts(id)).toHaveLength(1)
    vi.useFakeTimers({ now: new Date('2026-12-17T10:00:05Z') })
    store.updateProject(id, { status: 'Blocked' })
    store.updateProject(id, { status: 'Waiting' })
    vi.useRealTimers()
    expect(texts(id)).toEqual(['Status changed to Waiting', 'Project created.'])
  })

  it('edits written updates but not the automatic log', () => {
    const { id } = store.createProject()
    const written = store.addUpdate(id, 'draft')
    const logged = store.getProject(id)!.updates[1]
    store.editUpdate(written.id, 'final')
    store.editUpdate(logged.id, 'rewritten')
    expect(texts(id)).toEqual(['final', 'Project created.'])
  })

  it('restores a deleted project, demand and update exactly', () => {
    const { id } = store.createProject()
    store.updateProject(id, { title: 'P', involved: ['Bia'], archived: true })
    store.addDemand(id, 'a', 'Ana', '2026-12-20')
    store.addDemand(id, 'b', '')
    store.addUpdate(id, 'note')
    const before = store.getProject(id)!

    store.deleteProject(id)
    store.restoreProject(before)
    expect(store.getProject(id)).toEqual(before)

    store.deleteDemand(before.demands[0].id)
    store.restoreDemand(before.demands[0])
    store.deleteUpdate(before.updates[0].id)
    store.restoreUpdate(before.updates[0])
    const after = store.getProject(id)!
    expect(after.demands).toEqual(before.demands)
    expect(after.updates).toEqual(before.updates)
  })

  it('reorders demands and ignores moves past either end', () => {
    const { id } = store.createProject()
    const a = store.addDemand(id, 'a', '')
    store.addDemand(id, 'b', '')
    const order = () => store.getProject(id)!.demands.map((d) => d.text)
    store.moveDemand(a.id, 1)
    expect(order()).toEqual(['b', 'a'])
    store.moveDemand(a.id, 1)
    expect(order()).toEqual(['b', 'a'])
    store.moveDemand(a.id, -1)
    expect(order()).toEqual(['a', 'b'])
  })

  it('renames a person everywhere and merges duplicates', () => {
    const { id } = store.createProject()
    store.updateProject(id, { owner: 'Ana', involved: ['ana s', 'Bia'] })
    store.addDemand(id, 'x', 'ANA S')
    store.renamePerson('Ana S', 'Ana')
    const p = store.getProject(id)!
    expect(p.involved).toEqual(['Bia'])
    expect(p.demands[0].owner).toBe('Ana')
  })
})

describe('Store migration', () => {
  it('upgrades a database from the first release without losing data', () => {
    const dir = mkdtempSync(join(tmpdir(), 'demands-migrate-'))
    const path = join(dir, 'old.db')
    const old = new DatabaseSync(path)
    old.exec(`
      CREATE TABLE projects (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'In progress', owner TEXT NOT NULL DEFAULT '', due TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE demands (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        text TEXT NOT NULL, owner TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE updates (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        text TEXT NOT NULL, created_at TEXT NOT NULL);
      INSERT INTO projects (title, owner, created_at, updated_at) VALUES ('Legacy', 'Ana', 'x', 'x');
      INSERT INTO demands (project_id, text) VALUES (1, 'first'), (1, 'second');
      INSERT INTO updates (project_id, text, created_at) VALUES (1, 'hello', 'x');
    `)
    old.close()

    new Store(path).close()
    const upgraded = new Store(path) // opening twice must be harmless
    const p = upgraded.getProject(1)!
    expect(p).toMatchObject({ title: 'Legacy', owner: 'Ana', start: '', archived: false, involved: [] })
    expect(p.demands.map((d) => [d.text, d.due, d.position])).toEqual([['first', '', 1], ['second', '', 2]])
    expect(p.updates.map((u) => [u.text, u.kind])).toEqual([['hello', '']])
    upgraded.close()
    rmSync(dir, { recursive: true })
  })
})

describe('Store dates', () => {
  it('accepts real dates from 1970 to 2099, and no date', () => {
    const { id } = store.createProject()
    store.updateProject(id, { start: '1970-01-01', due: '2099-12-31' })
    store.updateProject(id, { start: '' })
    expect(store.getProject(id)).toMatchObject({ start: '', due: '2099-12-31' })
  })

  it.each(['0202-12-01', '20266-01-01', '1969-12-31', '2100-01-01', '2026-02-30', '2026-1-5', 'soon'])(
    'rejects %s wherever a date is saved',
    (bad) => {
      const { id } = store.createProject()
      const demand = store.addDemand(id, 'task', '', '2026-12-20')
      const error = 'Dates must be between 1970 and 2099'
      expect(() => store.updateProject(id, { start: bad })).toThrow(error)
      expect(() => store.updateProject(id, { title: 'kept?', due: bad })).toThrow(error)
      expect(() => store.addDemand(id, 'other', '', bad)).toThrow(error)
      expect(() => store.updateDemand(demand.id, { due: bad })).toThrow(error)
      const p = store.getProject(id)!
      expect(p.title).toBe('')
      expect(p.demands.map((d) => d.due)).toEqual(['2026-12-20'])
    }
  )
})
