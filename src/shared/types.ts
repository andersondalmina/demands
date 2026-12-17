export const STATUSES = ['In progress', 'Waiting', 'Blocked', 'Done'] as const
export const DEFAULT_DESCRIPTION = '## Goal\n'

export type Status = (typeof STATUSES)[number]

export interface Project {
  id: number
  title: string
  description: string
  status: Status
  owner: string
  /** People involved besides the owner */
  involved: string[]
  /** ISO date (YYYY-MM-DD) or empty string */
  start: string
  /** ISO date (YYYY-MM-DD) or empty string */
  due: string
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface Demand {
  id: number
  projectId: number
  text: string
  owner: string
  /** ISO date (YYYY-MM-DD) or empty string */
  due: string
  done: boolean
  /** Sort order inside the project */
  position: number
}

/** Empty for an update a person wrote; otherwise what was logged automatically. */
export type UpdateKind = '' | 'created' | 'status' | 'owner' | 'start' | 'due' | 'done' | 'archive'

export interface ProjectUpdate {
  id: number
  projectId: number
  text: string
  kind: UpdateKind
  createdAt: string
}

export interface ProjectDetail extends Project {
  demands: Demand[]
  updates: ProjectUpdate[]
}

export type ProjectPatch = Partial<
  Pick<Project, 'title' | 'description' | 'status' | 'owner' | 'involved' | 'start' | 'due' | 'archived'>
>

export type DemandPatch = Partial<Pick<Demand, 'text' | 'owner' | 'due' | 'done'>>

/** The contract between renderer and main process. */
export interface DemandsApi {
  listProjects(): Promise<ProjectDetail[]>
  getProject(id: number): Promise<ProjectDetail | null>
  createProject(): Promise<ProjectDetail>
  updateProject(id: number, patch: ProjectPatch): Promise<void>
  deleteProject(id: number): Promise<void>
  restoreProject(project: ProjectDetail): Promise<void>
  addDemand(projectId: number, text: string, owner: string, due?: string): Promise<Demand>
  updateDemand(id: number, patch: DemandPatch): Promise<void>
  moveDemand(id: number, direction: -1 | 1): Promise<void>
  deleteDemand(id: number): Promise<void>
  restoreDemand(demand: Demand): Promise<void>
  addUpdate(projectId: number, text: string): Promise<ProjectUpdate>
  editUpdate(id: number, text: string): Promise<void>
  deleteUpdate(id: number): Promise<void>
  restoreUpdate(update: ProjectUpdate): Promise<void>
  renamePerson(from: string, to: string): Promise<void>
}

export const API_METHODS = [
  'listProjects',
  'getProject',
  'createProject',
  'updateProject',
  'deleteProject',
  'restoreProject',
  'addDemand',
  'updateDemand',
  'moveDemand',
  'deleteDemand',
  'restoreDemand',
  'addUpdate',
  'editUpdate',
  'deleteUpdate',
  'restoreUpdate',
  'renamePerson'
] as const satisfies readonly (keyof DemandsApi)[]

export const channel = (method: (typeof API_METHODS)[number]) => `api:${method}`
