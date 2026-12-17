import { dayNumber } from '@shared/dates'
import type { Demand, ProjectDetail, Status } from '@shared/types'

export type Filter = 'all' | Status | 'archived'
export type Sort = 'created' | 'due' | 'status' | 'updated'

const STATUS_ORDER: Record<Status, number> = { 'In progress': 0, Blocked: 1, Waiting: 2, Done: 3 }
const fold = (name: string) => name.trim().toLowerCase()

export const titleOf = (project: { title: string }) => project.title || 'Untitled project'

export const inFilter = (project: ProjectDetail, filter: Filter) =>
  filter === 'archived' ? project.archived : !project.archived && (filter === 'all' || project.status === filter)

/** The side menu (and timeline) list: status filter, search over title and people, then sort. */
export function visibleProjects(projects: ProjectDetail[], filter: Filter, query: string, sort: Sort): ProjectDetail[] {
  const needle = fold(query)
  const found = projects.filter(
    (p) => inFilter(p, filter) && (!needle || [p.title, p.owner, ...p.involved].some((x) => x.toLowerCase().includes(needle)))
  )
  const due = (p: ProjectDetail) => dayNumber(p.due) ?? Number.MAX_SAFE_INTEGER
  if (sort === 'due') found.sort((a, b) => due(a) - due(b))
  if (sort === 'status') found.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
  if (sort === 'updated') found.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return found
}

/** Every name in use, one spelling each. */
export function allNames(projects: ProjectDetail[]): string[] {
  const seen = new Map<string, string>()
  for (const p of projects) {
    for (const name of [p.owner, ...p.involved, ...p.demands.map((d) => d.owner)]) {
      const key = fold(name)
      if (key && !seen.has(key)) seen.set(key, name.trim())
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

export interface Person {
  name: string
  owns: ProjectDetail[]
  involved: ProjectDetail[]
  demands: { demand: Demand; project: ProjectDetail }[]
  open: number
  overdue: number
  projectCount: number
}

/** Everyone in an active (not archived) project, busiest first. */
export function people(projects: ProjectDetail[], today: number): Person[] {
  const map = new Map<string, Pick<Person, 'name' | 'owns' | 'involved' | 'demands'>>()
  const get = (name: string) => {
    const key = fold(name)
    if (!key) return null
    if (!map.has(key)) map.set(key, { name: name.trim(), owns: [], involved: [], demands: [] })
    return map.get(key)!
  }
  for (const project of projects) {
    if (project.archived) continue
    get(project.owner)?.owns.push(project)
    for (const name of project.involved) {
      const person = get(name)
      if (person && !person.involved.includes(project)) person.involved.push(project)
    }
    for (const demand of project.demands) get(demand.owner)?.demands.push({ demand, project })
  }
  return [...map.values()]
    .map((person) => {
      const open = person.demands.filter(({ demand }) => !demand.done)
      return {
        ...person,
        open: open.length,
        overdue: open.filter(({ demand }) => (dayNumber(demand.due) ?? today) < today).length,
        projectCount: new Set([...person.owns, ...person.involved, ...person.demands.map((d) => d.project)]).size
      }
    })
    .sort((a, b) => b.open - a.open || a.name.localeCompare(b.name))
}

export interface WeekItem {
  day: number
  project: ProjectDetail
  /** null when the item is the project's own due date */
  demand: Demand | null
}

/** Open demands and unfinished projects that are overdue or due within 7 days, earliest first. */
export function weekItems(projects: ProjectDetail[], today: number): WeekItem[] {
  const items: WeekItem[] = []
  const add = (iso: string, project: ProjectDetail, demand: Demand | null) => {
    const day = dayNumber(iso)
    if (day !== null && day <= today + 7) items.push({ day, project, demand })
  }
  for (const project of projects) {
    if (project.archived) continue
    for (const demand of project.demands) if (!demand.done) add(demand.due, project, demand)
    if (project.status !== 'Done') add(project.due, project, null)
  }
  return items.sort((a, b) => a.day - b.day)
}
