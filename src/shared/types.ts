export const STATUSES = ['In progress', 'Waiting', 'Blocked', 'Done'] as const
export const DEFAULT_DESCRIPTION = '## Goal\n'

export type Status = (typeof STATUSES)[number]

export interface Project {
  id: number
  title: string
  description: string
  status: Status
  owner: string
  /** ISO date (YYYY-MM-DD) or empty string */
  due: string
  createdAt: string
  updatedAt: string
}

export interface ProjectSummary extends Project {
  openDemands: number
}

export interface Demand {
  id: number
  projectId: number
  text: string
  owner: string
  done: boolean
}

export interface ProjectUpdate {
  id: number
  projectId: number
  text: string
  createdAt: string
}

export interface ProjectDetail extends Project {
  demands: Demand[]
  updates: ProjectUpdate[]
}

export type ProjectPatch = Partial<Pick<Project, 'title' | 'description' | 'status' | 'owner' | 'due'>>

/** The contract between renderer and main process. */
export interface DemandsApi {
  listProjects(): Promise<ProjectSummary[]>
  getProject(id: number): Promise<ProjectDetail | null>
  createProject(): Promise<ProjectDetail>
  updateProject(id: number, patch: ProjectPatch): Promise<void>
  deleteProject(id: number): Promise<void>
  addDemand(projectId: number, text: string, owner: string): Promise<Demand>
  setDemandDone(id: number, done: boolean): Promise<void>
  deleteDemand(id: number): Promise<void>
  addUpdate(projectId: number, text: string): Promise<ProjectUpdate>
}

export const API_METHODS = [
  'listProjects',
  'getProject',
  'createProject',
  'updateProject',
  'deleteProject',
  'addDemand',
  'setDemandDone',
  'deleteDemand',
  'addUpdate'
] as const satisfies readonly (keyof DemandsApi)[]

export const channel = (method: (typeof API_METHODS)[number]) => `api:${method}`
