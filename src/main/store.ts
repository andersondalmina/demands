import { DatabaseSync } from 'node:sqlite'
import { DATE_RANGE_ERROR, dayNumber, isAllowedDate, isoOfDay, shortDate, todayNumber } from '../shared/dates'
import {
  DEFAULT_DESCRIPTION,
  STATUSES,
  type Demand,
  type DemandPatch,
  type ProjectDetail,
  type ProjectPatch,
  type ProjectUpdate,
  type UpdateKind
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

/** Columns added after the first release. Only ever additive, so existing databases keep their data. */
const ADDED_COLUMNS = [
  ['projects', 'start', "TEXT NOT NULL DEFAULT ''"],
  ['projects', 'involved', "TEXT NOT NULL DEFAULT '[]'"],
  ['projects', 'archived', 'INTEGER NOT NULL DEFAULT 0'],
  ['demands', 'due', "TEXT NOT NULL DEFAULT ''"],
  ['demands', 'position', 'INTEGER NOT NULL DEFAULT 0'],
  ['updates', 'kind', "TEXT NOT NULL DEFAULT ''"]
] as const

const PATCHABLE = ['title', 'description', 'status', 'owner', 'involved', 'start', 'due', 'archived'] as const
const DEMAND_PATCHABLE = ['text', 'owner', 'due', 'done'] as const
const PROJECT_COLUMNS = `id, title, description, status, owner, involved, start, due, archived,
  created_at AS createdAt, updated_at AS updatedAt`
const DEMAND_COLUMNS = 'id, project_id AS projectId, text, owner, due, done, position'
const UPDATE_COLUMNS = 'id, project_id AS projectId, text, kind, created_at AS createdAt'

type Row = Record<string, unknown>

const now = () => new Date().toISOString()
const fold = (name: string) => name.trim().toLowerCase()

function requireText(value: string): string {
  const text = value.trim()
  if (!text) throw new Error('Text is required')
  return text
}

function requireDate(iso: string): string {
  if (!isAllowedDate(iso)) throw new Error(DATE_RANGE_ERROR)
  return iso
}

const toProject = (row: Row) => ({ ...row, involved: JSON.parse(row.involved as string), archived: row.archived === 1 })
const toDemand = (row: Row) => ({ ...row, done: row.done === 1 }) as unknown as Demand
const toSql = (value: unknown): string | number =>
  Array.isArray(value) ? JSON.stringify(value) : typeof value === 'boolean' ? Number(value) : (value as string)

const dateLog = (label: string, iso: string) => {
  const day = dayNumber(iso)
  return day === null ? `${label} removed` : `${label} set to ${shortDate(day)}`
}

/** All persistence for the app. Pass a file path, or ':memory:' for tests. */
export class Store {
  private db: DatabaseSync

  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec(SCHEMA)
    this.migrate()
  }

  close(): void {
    this.db.close()
  }

  private migrate(): void {
    this.transaction(() => {
      for (const [table, column, type] of ADDED_COLUMNS) {
        const exists = this.db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column)
        if (exists) continue
        this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
        if (column === 'position') this.db.exec('UPDATE demands SET position = id')
      }
    })
  }

  private transaction<T>(run: () => T): T {
    this.db.exec('BEGIN')
    try {
      const result = run()
      this.db.exec('COMMIT')
      return result
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  private touch(projectId: number): void {
    this.db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(now(), projectId)
  }

  /** Adds an automatic entry. Repeating the same kind of change within a minute replaces the last one. */
  private log(projectId: number, kind: UpdateKind, text: string): void {
    const stamp = now()
    const last = this.db.prepare('SELECT id, kind, created_at AS createdAt FROM updates WHERE project_id = ? ORDER BY id DESC LIMIT 1').get(projectId)
    // Completions are separate events about different demands, so they are never merged.
    if (kind !== 'done' && last?.kind === kind && (last.createdAt as string).slice(0, 16) === stamp.slice(0, 16)) {
      this.db.prepare('UPDATE updates SET text = ?, created_at = ? WHERE id = ?').run(text, stamp, last.id as number)
    } else {
      this.db.prepare('INSERT INTO updates (project_id, text, kind, created_at) VALUES (?, ?, ?, ?)').run(projectId, text, kind, stamp)
    }
  }

  private demandsOf(projectId: number): Demand[] {
    return this.db
      .prepare(`SELECT ${DEMAND_COLUMNS} FROM demands WHERE project_id = ? ORDER BY position, id`)
      .all(projectId)
      .map(toDemand)
  }

  private detail(row: Row): ProjectDetail {
    const id = row.id as number
    const updates = this.db.prepare(`SELECT ${UPDATE_COLUMNS} FROM updates WHERE project_id = ? ORDER BY id DESC`).all(id)
    return { ...toProject(row), demands: this.demandsOf(id), updates } as unknown as ProjectDetail
  }

  listProjects(): ProjectDetail[] {
    return this.db
      .prepare(`SELECT ${PROJECT_COLUMNS} FROM projects ORDER BY id DESC`)
      .all()
      .map((row) => this.detail(row))
  }

  getProject(id: number): ProjectDetail | null {
    const row = this.db.prepare(`SELECT ${PROJECT_COLUMNS} FROM projects WHERE id = ?`).get(id)
    return row ? this.detail(row) : null
  }

  createProject(): ProjectDetail {
    const stamp = now()
    const id = this.transaction(() => {
      const { lastInsertRowid } = this.db
        .prepare('INSERT INTO projects (description, start, created_at, updated_at) VALUES (?, ?, ?, ?)')
        .run(DEFAULT_DESCRIPTION, isoOfDay(todayNumber()), stamp, stamp)
      this.log(Number(lastInsertRowid), 'created', 'Project created.')
      return Number(lastInsertRowid)
    })
    return this.getProject(id)!
  }

  updateProject(id: number, patch: ProjectPatch): void {
    if (patch.status !== undefined && !STATUSES.includes(patch.status)) {
      throw new Error(`Invalid status: ${patch.status}`)
    }
    if (patch.start !== undefined) requireDate(patch.start)
    if (patch.due !== undefined) requireDate(patch.due)
    const before = this.getProject(id)
    if (!before) return
    const columns = PATCHABLE.filter((key) => patch[key] !== undefined && toSql(patch[key]) !== toSql(before[key]))
    if (columns.length === 0) return
    const assignments = [...columns.map((c) => `${c} = ?`), 'updated_at = ?'].join(', ')
    const values = [...columns.map((c) => toSql(patch[c])), now(), id]

    this.transaction(() => {
      this.db.prepare(`UPDATE projects SET ${assignments} WHERE id = ?`).run(...values)
      for (const column of columns) {
        if (column === 'status') this.log(id, 'status', `Status changed to ${patch.status}`)
        if (column === 'owner' && fold(patch.owner!) !== fold(before.owner)) {
          this.log(id, 'owner', patch.owner!.trim() ? `Owner changed to ${patch.owner!.trim()}` : 'Owner removed')
        }
        if (column === 'start') this.log(id, 'start', dateLog('Start date', patch.start!))
        if (column === 'due') this.log(id, 'due', dateLog('Due date', patch.due!))
        if (column === 'archived') this.log(id, 'archive', patch.archived ? 'Project archived' : 'Project unarchived')
      }
    })
  }

  deleteProject(id: number): void {
    this.db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  }

  /** Puts a deleted project back exactly as it was, ids included (undo). */
  restoreProject(project: ProjectDetail): void {
    this.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO projects (id, title, description, status, owner, involved, start, due, archived, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          project.id,
          project.title,
          project.description,
          project.status,
          project.owner,
          toSql(project.involved),
          project.start,
          project.due,
          toSql(project.archived),
          project.createdAt,
          project.updatedAt
        )
      for (const demand of project.demands) this.insertDemand(demand)
      for (const update of project.updates) this.restoreUpdate(update)
    })
  }

  addDemand(projectId: number, text: string, owner: string, due = ''): Demand {
    const body = requireText(text)
    const { position } = this.db
      .prepare('SELECT COALESCE(MAX(position), 0) + 1 AS position FROM demands WHERE project_id = ?')
      .get(projectId) as { position: number }
    const demand = { projectId, text: body, owner: owner.trim(), due: requireDate(due), done: false, position }
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO demands (project_id, text, owner, due, position) VALUES (?, ?, ?, ?, ?)')
      .run(projectId, demand.text, demand.owner, demand.due, position)
    this.touch(projectId)
    return { id: Number(lastInsertRowid), ...demand }
  }

  private findDemand(id: number): Demand | null {
    const row = this.db.prepare(`SELECT ${DEMAND_COLUMNS} FROM demands WHERE id = ?`).get(id)
    return row ? toDemand(row) : null
  }

  updateDemand(id: number, patch: DemandPatch): void {
    const before = this.findDemand(id)
    if (!before) return
    const clean: DemandPatch = { ...patch }
    if (clean.text !== undefined) clean.text = requireText(clean.text)
    if (clean.owner !== undefined) clean.owner = clean.owner.trim()
    if (clean.due !== undefined) requireDate(clean.due)
    const columns = DEMAND_PATCHABLE.filter((key) => clean[key] !== undefined && clean[key] !== before[key])
    if (columns.length === 0) return

    this.transaction(() => {
      this.db
        .prepare(`UPDATE demands SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
        .run(...columns.map((c) => toSql(clean[c])), id)
      this.touch(before.projectId)
      if (columns.includes('done')) {
        this.log(before.projectId, 'done', `${clean.done ? 'Completed' : 'Reopened'} “${clean.text ?? before.text}”`)
      }
    })
  }

  moveDemand(id: number, direction: -1 | 1): void {
    const demand = this.findDemand(id)
    if (!demand) return
    const list = this.demandsOf(demand.projectId)
    const from = list.findIndex((d) => d.id === id)
    const to = from + direction
    if (to < 0 || to >= list.length) return
    ;[list[from], list[to]] = [list[to], list[from]]
    this.transaction(() => {
      const place = this.db.prepare('UPDATE demands SET position = ? WHERE id = ?')
      list.forEach((d, index) => place.run(index + 1, d.id))
      this.touch(demand.projectId)
    })
  }

  deleteDemand(id: number): void {
    const demand = this.findDemand(id)
    if (!demand) return
    this.db.prepare('DELETE FROM demands WHERE id = ?').run(id)
    this.touch(demand.projectId)
  }

  /**
   * Puts a deleted demand back in its old place. Moves since the deletion renumber the list, so another demand may
   * hold its old position by now: then that one and the ones after it move down to make room.
   */
  restoreDemand(demand: Demand): void {
    this.transaction(() => {
      const taken = this.db.prepare('SELECT 1 FROM demands WHERE project_id = ? AND position = ?').get(demand.projectId, demand.position)
      if (taken) {
        this.db.prepare('UPDATE demands SET position = position + 1 WHERE project_id = ? AND position >= ?').run(demand.projectId, demand.position)
      }
      this.insertDemand(demand)
    })
  }

  private insertDemand(demand: Demand): void {
    this.db
      .prepare('INSERT INTO demands (id, project_id, text, owner, due, done, position) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(demand.id, demand.projectId, demand.text, demand.owner, demand.due, toSql(demand.done), demand.position)
  }

  addUpdate(projectId: number, text: string): ProjectUpdate {
    const body = requireText(text)
    const createdAt = now()
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO updates (project_id, text, created_at) VALUES (?, ?, ?)')
      .run(projectId, body, createdAt)
    this.touch(projectId)
    return { id: Number(lastInsertRowid), projectId, text: body, kind: '', createdAt }
  }

  /** Only updates written by a person can be edited; the automatic log stays truthful. */
  editUpdate(id: number, text: string): void {
    this.db.prepare("UPDATE updates SET text = ? WHERE id = ? AND kind = ''").run(requireText(text), id)
  }

  deleteUpdate(id: number): void {
    this.db.prepare('DELETE FROM updates WHERE id = ?').run(id)
  }

  restoreUpdate(update: ProjectUpdate): void {
    this.db
      .prepare('INSERT INTO updates (id, project_id, text, kind, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(update.id, update.projectId, update.text, update.kind, update.createdAt)
  }

  /** Renames a person everywhere. Renaming to an existing name merges the two. */
  renamePerson(from: string, to: string): void {
    const old = fold(from)
    const name = to.trim()
    if (!old || !name) return
    const rename = (value: string) => (fold(value) === old ? name : value)

    this.transaction(() => {
      for (const project of this.listProjects()) {
        const owner = rename(project.owner)
        const seen = new Set([fold(owner)])
        const involved = project.involved.map(rename).filter((n) => {
          if (seen.has(fold(n))) return false
          seen.add(fold(n))
          return true
        })
        this.db.prepare('UPDATE projects SET owner = ?, involved = ? WHERE id = ?').run(owner, toSql(involved), project.id)
        for (const demand of project.demands) {
          this.db.prepare('UPDATE demands SET owner = ? WHERE id = ?').run(rename(demand.owner), demand.id)
        }
      }
    })
  }
}
