import { useCallback, useEffect, useRef, useState } from 'react'
import type { DemandsApi, ProjectDetail } from '@shared/types'
import { errorMessage } from '../lib/format'

export interface Problem {
  title: string
  detail: string
}

/**
 * The project to show after a reload: the current one while it exists, so archiving the project on screen
 * leaves it there. Otherwise (first load, or after a delete) the first active project, or else any.
 */
function keepSelection(list: ProjectDetail[], current: number | null): number | null {
  if (list.some((p) => p.id === current)) return current
  const fallback = list.find((p) => !p.archived) ?? list[0]
  return fallback?.id ?? null
}

/** Loads every project from the API. Every write reloads from the source of truth and reports failures. */
export function useProjects(api: DemandsApi) {
  const [projects, setProjects] = useState<ProjectDetail[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latest.current
    try {
      const list = await api.listProjects()
      if (request !== latest.current) return // a newer reload is on its way
      setProjects(list)
      setSelectedId((current) => keepSelection(list, current))
      setLoaded(true)
    } catch (error) {
      if (request === latest.current) setProblem({ title: 'Couldn’t load your projects', detail: errorMessage(error) })
    }
  }, [api])

  useEffect(() => {
    void reload()
  }, [reload])

  /** Runs a write, then reloads. Resolves to whether the write was saved; never rejects. */
  const write = useCallback(
    async (run: () => Promise<unknown>): Promise<boolean> => {
      try {
        await run()
        return true
      } catch (error) {
        setProblem({ title: 'Couldn’t save your change', detail: errorMessage(error) })
        return false
      } finally {
        await reload()
      }
    },
    [reload]
  )

  const selected = projects.find((p) => p.id === selectedId) ?? null

  return { loaded, projects, selected, select: setSelectedId, write, problem, dismissProblem: () => setProblem(null) }
}
