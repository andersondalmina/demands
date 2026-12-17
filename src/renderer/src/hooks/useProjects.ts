import { useCallback, useEffect, useState } from 'react'
import type { DemandsApi, ProjectDetail, ProjectPatch, ProjectSummary } from '@shared/types'

/** Loads projects from the API and exposes actions; every action reloads from the source of truth. */
export function useProjects(api: DemandsApi) {
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [selected, setSelected] = useState<ProjectDetail | null>(null)
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(
    async (preferredId: number | null) => {
      const list = await api.listProjects()
      const id = list.find((p) => p.id === preferredId)?.id ?? list[0]?.id ?? null
      const detail = id === null ? null : await api.getProject(id)
      setProjects(list)
      setSelected(detail)
      setLoaded(true)
    },
    [api]
  )

  useEffect(() => {
    void load(null)
  }, [load])

  const selectedId = selected?.id ?? null
  /** Runs a write against the current project, then reloads. */
  const mutate = async (write: (projectId: number) => Promise<unknown>) => {
    if (selectedId === null) return
    await write(selectedId)
    await load(selectedId)
  }

  return {
    loaded,
    projects,
    selected,
    select: (id: number) => load(id),
    create: async () => load((await api.createProject()).id),
    remove: () => mutate((id) => api.deleteProject(id)),
    patch: (patch: ProjectPatch) => mutate((id) => api.updateProject(id, patch)),
    addDemand: (text: string, owner: string) => mutate((id) => api.addDemand(id, text, owner)),
    setDemandDone: (demandId: number, done: boolean) => mutate(() => api.setDemandDone(demandId, done)),
    deleteDemand: (demandId: number) => mutate(() => api.deleteDemand(demandId)),
    addUpdate: (text: string) => mutate((id) => api.addUpdate(id, text))
  }
}
