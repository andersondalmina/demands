import { useState } from 'react'
import type { ProjectSummary } from '@shared/types'
import { STATUS_STYLE } from '../lib/status'
import { Avatar } from './Avatar'

const FILTERS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'active', label: 'Active', match: (p: ProjectSummary) => p.status !== 'Done' },
  { key: 'blocked', label: 'Blocked', match: (p: ProjectSummary) => p.status === 'Blocked' },
  { key: 'done', label: 'Done', match: (p: ProjectSummary) => p.status === 'Done' }
]

interface Props {
  projects: ProjectSummary[]
  selectedId: number | null
  dark: boolean
  onSelect: (id: number) => void
  onCreate: () => void
  onToggleTheme: () => void
}

export function Sidebar({ projects, selectedId, dark, onSelect, onCreate, onToggleTheme }: Props) {
  const [query, setQuery] = useState('')
  const [filterKey, setFilterKey] = useState('all')

  const filter = FILTERS.find((f) => f.key === filterKey)!
  const needle = query.trim().toLowerCase()
  const visible = projects.filter((p) => filter.match(p) && (!needle || p.title.toLowerCase().includes(needle)))

  return (
    <aside className="flex min-h-0 flex-col gap-3.5 border-r border-line bg-side px-3 py-4">
      <div className="flex items-center gap-2.5 px-1.5">
        <div className="flex size-7 items-center justify-center rounded-[7px] bg-ink text-[13px] font-bold text-bg">D</div>
        <div className="flex flex-col">
          <span className="text-[15px] font-semibold">Demands</span>
          <span className="text-[11px] text-muted">Local workspace · no account</span>
        </div>
      </div>

      <button
        onClick={onCreate}
        className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-ink font-semibold text-bg"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        New project
      </button>

      <label className="flex h-[34px] items-center gap-2 rounded-lg border border-field bg-card px-2.5">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          aria-label="Search projects"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects"
          className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
        />
      </label>

      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            aria-pressed={f.key === filterKey}
            onClick={() => setFilterKey(f.key)}
            className={`h-7 rounded-md border px-2.5 text-xs font-medium ${
              f.key === filterKey ? 'border-field bg-card' : 'border-transparent'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <nav aria-label="Projects" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        {visible.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            aria-current={p.id === selectedId ? 'true' : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-[9px] text-left ${p.id === selectedId ? 'bg-sel' : ''}`}
          >
            <span className={`size-2 flex-none rounded-full ${STATUS_STYLE[p.status].dot}`} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className={`truncate ${p.id === selectedId ? 'font-semibold' : 'font-medium'}`}>{p.title || 'Untitled project'}</span>
              <span className="text-[11px] text-muted">
                {p.status} · {p.openDemands} open
              </span>
            </span>
            <Avatar name={p.owner} />
          </button>
        ))}
        {projects.length === 0 && <p className="m-0 px-2.5 py-2 text-xs text-muted">No projects yet.</p>}
        {projects.length > 0 && visible.length === 0 && <p className="m-0 px-2.5 py-2 text-xs text-muted">No projects match.</p>}
      </nav>

      <button
        onClick={onToggleTheme}
        className="flex h-[34px] items-center gap-2 rounded-lg border border-field bg-card px-2.5 text-xs font-medium text-soft"
      >
        {dark ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
          </svg>
        )}
        {dark ? 'Switch to light theme' : 'Switch to dark theme'}
      </button>

      <div className="flex items-center gap-2 border-t border-line px-1.5 pt-2 text-[11px] text-muted">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </svg>
        All data is saved on this computer
      </div>
    </aside>
  )
}
