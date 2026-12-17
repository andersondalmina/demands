// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { DemandsApi, ProjectDetail } from '@shared/types'
import { useProjects } from './useProjects'

const project = (id: number, title: string) => ({ id, title, archived: false }) as ProjectDetail
const archived = (id: number) => ({ ...project(id, `P${id}`), archived: true })

describe('useProjects', () => {
  it('ignores a reload that finishes after a newer one', async () => {
    const pending: ((list: ProjectDetail[]) => void)[] = []
    const api = { listProjects: () => new Promise<ProjectDetail[]>((resolve) => pending.push(resolve)) } as unknown as DemandsApi
    const { result } = renderHook(() => useProjects(api))
    expect(pending).toHaveLength(1) // the first load

    let saved!: Promise<boolean>
    act(() => {
      saved = result.current.write(async () => undefined)
    })
    await waitFor(() => expect(pending).toHaveLength(2))
    await act(async () => {
      pending[1]([project(2, 'Newer')])
      await saved
    })
    await act(async () => pending[0]([project(1, 'Older')]))

    expect(result.current.projects.map((p) => p.title)).toEqual(['Newer'])
    expect(result.current.selected?.title).toBe('Newer')
  })

  it('reports a failed write instead of throwing, and still reloads', async () => {
    const listProjects = vi.fn(async () => [project(1, 'P')])
    const api = { listProjects } as unknown as DemandsApi // stable, as in the app
    const { result } = renderHook(() => useProjects(api))
    await waitFor(() => expect(result.current.loaded).toBe(true))

    let saved: boolean | undefined
    await act(async () => {
      saved = await result.current.write(async () => {
        throw new Error("Error invoking remote method 'api:addUpdate': Error: disk full")
      })
    })
    expect(saved).toBe(false)
    expect(result.current.problem).toEqual({ title: 'Couldn’t save your change', detail: 'disk full' })
    expect(listProjects).toHaveBeenCalledTimes(2)

    act(() => result.current.dismissProblem())
    expect(result.current.problem).toBeNull()
  })

  it.each([
    ['the first active project', [archived(1), project(2, 'P2')], 'P2'],
    ['the first project when all are archived', [archived(1), archived(2)], 'P1']
  ])('shows %s at first', async (_, list, shown) => {
    const api = { listProjects: async () => list } as unknown as DemandsApi
    const { result } = renderHook(() => useProjects(api))
    await waitFor(() => expect(result.current.selected?.title).toBe(shown))
  })

  it('reports a failed load', async () => {
    const listProjects = async () => {
      throw new Error('database is locked')
    }
    const api = { listProjects } as unknown as DemandsApi
    const { result } = renderHook(() => useProjects(api))
    await waitFor(() => expect(result.current.problem).toEqual({ title: 'Couldn’t load your projects', detail: 'database is locked' }))
    expect(result.current.loaded).toBe(false)
  })
})
