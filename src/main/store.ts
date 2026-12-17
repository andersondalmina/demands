import { DatabaseSync } from 'node:sqlite'
import {
  DEFAULT_DESCRIPTION,
  STATUSES,
  type Demand,
  type ProjectDetail,
  type ProjectPatch,
  type ProjectSummary,
  type ProjectUpdate
} from '../shared/types'

const SCHEMA = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'In progress',
    owner TEXT NOT NULL DEFAULT '',
    due TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS demands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT '',
    done INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS updates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`

const PATCHABLE = ['title', 'description', 'status', 'owner', 'due'] as const
const PROJECT_COLUMNS = `id, title, description, status, owner, due,
  created_at AS createdAt, updated_at AS updatedAt`

const now = () => new Date().toISOString()

function requireText(value: string): string {
  const text = value.trim()
  if (!text) throw new Error('Text is required')
  return text
}

/** All persistence for the app. Pass a file path, or ':memory:' for tests. */
export class Store {
  private db: DatabaseSync

  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec(SCHEMA)
  }

  close(): void {
    this.db.close()
  }

  listProjects(): ProjectSummary[] {
    return this.db
      .prepare(
        `SELECT ${PROJECT_COLUMNS},
           (SELECT COUNT(*) FROM demands d WHERE d.project_id = projects.id AND d.done = 0) AS openDemands
         FROM projects ORDER BY id DESC`
      )
      .all() as unknown as ProjectSummary[]
  }

  getProject(id: number): ProjectDetail | null {
    const project = this.db.prepare(`SELECT ${PROJECT_COLUMNS} FROM projects WHERE id = ?`).get(id)
    if (!project) return null
    const demands = this.db
      .prepare('SELECT id, project_id AS projectId, text, owner, done FROM demands WHERE project_id = ? ORDER BY id')
      .all(id)
      .map((row) => ({ ...row, done: row.done === 1 })) as unknown as Demand[]
    const updates = this.db
      .prepare('SELECT id, project_id AS projectId, text, created_at AS createdAt FROM updates WHERE project_id = ? ORDER BY id DESC')
      .all(id) as unknown as ProjectUpdate[]
    return { ...(project as unknown as ProjectDetail), demands, updates }
  }

  createProject(): ProjectDetail {
    const stamp = now()
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO projects (description, created_at, updated_at) VALUES (?, ?, ?)')
      .run(DEFAULT_DESCRIPTION, stamp, stamp)
    return this.getProject(Number(lastInsertRowid))!
  }

  updateProject(id: number, patch: ProjectPatch): void {
    if (patch.status !== undefined && !STATUSES.includes(patch.status)) {
      throw new Error(`Invalid status: ${patch.status}`)
    }
    const columns = PATCHABLE.filter((key) => patch[key] !== undefined)
    if (columns.length === 0) return
    const assignments = [...columns.map((c) => `${c} = ?`), 'updated_at = ?'].join(', ')
    const values = [...columns.map((c) => patch[c] as string), now(), id]
    this.db.prepare(`UPDATE projects SET ${assignments} WHERE id = ?`).run(...values)
  }

  deleteProject(id: number): void {
    this.db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  }

  addDemand(projectId: number, text: string, owner: string): Demand {
    const demand = { projectId, text: requireText(text), owner: owner.trim(), done: false }
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO demands (project_id, text, owner) VALUES (?, ?, ?)')
      .run(projectId, demand.text, demand.owner)
    return { id: Number(lastInsertRowid), ...demand }
  }

  setDemandDone(id: number, done: boolean): void {
    this.db.prepare('UPDATE demands SET done = ? WHERE id = ?').run(done ? 1 : 0, id)
  }

  deleteDemand(id: number): void {
    this.db.prepare('DELETE FROM demands WHERE id = ?').run(id)
  }

  addUpdate(projectId: number, text: string): ProjectUpdate {
    const body = requireText(text)
    const createdAt = now()
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO updates (project_id, text, created_at) VALUES (?, ?, ?)')
      .run(projectId, body, createdAt)
    return { id: Number(lastInsertRowid), projectId, text: body, createdAt }
  }
}
