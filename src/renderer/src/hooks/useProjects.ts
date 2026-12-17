import { useCallback, useEffect, useRef, useState } from 'react'
import type { DemandsApi, ProjectDetail } from '@shared/types'

/** Loads every project from the API; every write reloads from the source of truth. */
export function useProjects(api: DemandsApi) {
  const [projects, setProjects] = useState<ProjectDetail[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latest.current
    const list = await api.listProjects()
    if (request !== latest.current) return // a newer reload is on its way
    setProjects(list)
    setLoaded(true)
  }, [api])

  useEffect(() => {
    void reload()
  }, [reload])

  const write = useCallback(
    async (run: () => Promise<unknown>) => {
      try {
        await run()
      } finally {
        await reload()
      }
    },
    [reload]
  )

  const selected = projects.find((p) => p.id === selectedId) ?? projects.find((p) => !p.archived) ?? projects[0] ?? null

  return { loaded, projects, selected, select: setSelectedId, write }
}
