import { beforeEach, describe, expect, it } from 'vitest'
import { Store } from './store'

let store: Store
beforeEach(() => {
  store = new Store(':memory:')
})

describe('Store projects', () => {
  it('creates an empty project with defaults', () => {
    const p = store.createProject()
    expect(p.id).toBeGreaterThan(0)
    expect(p).toMatchObject({ title: '', status: 'In progress', owner: '', due: '', demands: [], updates: [] })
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

  it('lists projects newest first with open demand counts', () => {
    const a = store.createProject()
    const b = store.createProject()
    store.updateProject(a.id, { title: 'A' })
    store.updateProject(b.id, { title: 'B' })
    const d1 = store.addDemand(a.id, 'one', 'Ana')
    store.addDemand(a.id, 'two', 'Bruno')
    store.setDemandDone(d1.id, true)
    const list = store.listProjects()
    expect(list.map((p) => p.title)).toEqual(['B', 'A'])
    expect(list.find((p) => p.title === 'A')!.openDemands).toBe(1)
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
    expect(demand).toEqual({ id: expect.any(Number), projectId: id, text: 'Write docs', owner: 'Carla', done: false })
  })

  it('rejects empty demand text', () => {
    const { id } = store.createProject()
    expect(() => store.addDemand(id, '   ', 'Ana')).toThrow(/text/i)
  })

  it('toggles done and deletes', () => {
    const { id } = store.createProject()
    const d = store.addDemand(id, 'task', 'Ana')
    store.setDemandDone(d.id, true)
    expect(store.getProject(id)!.demands[0].done).toBe(true)
    store.deleteDemand(d.id)
    expect(store.getProject(id)!.demands).toEqual([])
  })
})

describe('Store updates', () => {
  it('returns updates newest first', () => {
    const { id } = store.createProject()
    store.addUpdate(id, 'older')
    store.addUpdate(id, 'newer')
    expect(store.getProject(id)!.updates.map((u) => u.text)).toEqual(['newer', 'older'])
  })

  it('rejects empty updates', () => {
    const { id } = store.createProject()
    expect(() => store.addUpdate(id, '  ')).toThrow(/text/i)
  })
})
