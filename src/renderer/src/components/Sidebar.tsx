import { STATUSES, type ProjectDetail } from '@shared/types'
import { inFilter, titleOf, weekItems, people, type Filter, type Sort } from '../lib/projects'
import { schedule } from '../lib/schedule'
import { isOnTimeline } from '../lib/timeline'
import { STATUS_STYLE } from '../lib/status'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Button, Dot, inputClass, rowButtonClass, Select, Switch } from './ui'

export type View = 'projects' | 'week' | 'timeline' | 'people'

const VIEWS = [
  { key: 'projects', label: 'Projects', icon: 'list' },
  { key: 'week', label: 'This week', icon: 'calendar' },
  { key: 'timeline', label: 'Timeline', icon: 'timeline' },
  { key: 'people', label: 'People', icon: 'people' }
] as const

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  ...STATUSES.map((s) => ({ key: s, label: s })),
  { key: 'archived', label: 'Archived' }
]

interface Props {
  projects: ProjectDetail[]
  /** The filtered and sorted list to show */
  visible: ProjectDetail[]
  today: number
  view: View
  selectedId: number | null
  query: string
  filter: Filter
  sort: Sort
  dark: boolean
  onView: (view: View) => void
  onSelect: (id: number) => void
  onCreate: () => void
  onQuery: (query: string) => void
  onFilter: (filter: Filter) => void
  onSort: (sort: Sort) => void
  onToggleTheme: () => void
}

const groupLabel = 'm-0 mt-1.5 flex h-7 flex-none items-center px-2 text-xs font-medium text-muted-foreground'

export function Sidebar(props: Props) {
  const { projects, visible, today, view, selectedId, query, filter, sort, dark } = props
  const active = projects.filter((p) => !p.archived)
  const week = weekItems(projects, today)
  const overdue = week.filter((i) => i.day < today).length
  const counts: Record<View, string> = {
    projects: String(active.length),
    week: overdue ? `${overdue} overdue` : String(week.length),
    timeline: String(active.filter((p) => isOnTimeline(p, today)).length),
    people: String(people(projects, today).length)
  }

  return (
    <aside className="flex min-h-0 flex-col gap-2 overflow-y-auto border-r border-border bg-sidebar p-3">
      <div className="flex items-center gap-2.5 px-2 pb-2.5 pt-1.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">D</div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold">Demands</span>
          <span className="text-xs text-muted-foreground">Local workspace</span>
        </div>
      </div>

      <Button size="sm" onClick={props.onCreate}>
        <Icon name="plus" />
        New project
      </Button>

      <p className={groupLabel}>Views</p>
      <nav aria-label="Views" className="flex flex-col gap-0.5">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            onClick={() => props.onView(v.key)}
            aria-current={view === v.key ? 'page' : undefined}
            className={`${rowButtonClass} min-h-8 px-2 py-1.5 text-sm ${view === v.key ? 'bg-sidebar-accent font-medium' : ''}`}
          >
            <Icon name={v.icon} />
            <span>{v.label}</span>
            <span className={`ml-auto text-xs font-medium tabular-nums ${v.key === 'week' && overdue ? 'text-warn' : 'text-muted-foreground'}`}>
              {counts[v.key]}
            </span>
          </button>
        ))}
      </nav>

      <p className={groupLabel}>Projects</p>
      <div className="flex min-w-0 flex-col gap-2 px-0.5">
        <label className="relative block">
          <Icon name="search" size={14} className="absolute left-2.5 top-[9px] opacity-55" />
          <input
            aria-label="Search projects or people"
            value={query}
            onChange={(e) => props.onQuery(e.target.value)}
            placeholder="Search projects or people"
            className={`${inputClass} h-8 w-full bg-card pl-[30px] text-[13px]`}
          />
        </label>
        <div role="group" aria-label="Filter by status" className="-mx-0.5 flex gap-1 overflow-x-auto px-0.5 pb-1.5 pt-0.5 [scrollbar-width:thin]">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              aria-pressed={f.key === filter}
              onClick={() => props.onFilter(f.key)}
              className={`flex h-[26px] flex-none items-center gap-1.5 rounded-md border px-2 text-xs font-medium ${
                f.key === filter ? 'border-input bg-card shadow-xs' : 'border-transparent hover:bg-accent'
              }`}
            >
              {f.key !== 'all' && f.key !== 'archived' && <Dot className={`size-[7px] ${STATUS_STYLE[f.key].dot}`} />}
              {f.label}
              <span className="text-[11px] tabular-nums text-muted-foreground">{projects.filter((p) => inFilter(p, f.key)).length}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Sort by
          <Select wrapperClass="flex-1" className="h-7 px-2.5 text-xs text-foreground" value={sort} onChange={(e) => props.onSort(e.target.value as Sort)}>
            <option value="created">Created</option>
            <option value="due">Due date</option>
            <option value="status">Status</option>
            <option value="updated">Last updated</option>
          </Select>
        </label>
      </div>

      <nav aria-label="Projects" className="mt-1 flex flex-1 flex-col gap-0.5">
        {visible.map((p) => {
          const when = schedule(p, today)
          const current = p.id === selectedId
          return (
            <button
              key={p.id}
              onClick={() => props.onSelect(p.id)}
              aria-current={current ? 'true' : undefined}
              className={`${rowButtonClass} px-2 py-[7px] ${current ? 'bg-sidebar-accent' : ''}`}
            >
              <Dot className={STATUS_STYLE[p.status].dot} />
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className={`truncate text-[13px] ${current ? 'font-semibold' : 'font-medium'}`}>{titleOf(p)}</span>
                <span className={`text-[11px] ${when.tone === 'warn' ? 'text-warn' : 'text-muted-foreground'}`}>
                  {p.status} · {when.short}
                </span>
              </span>
              <Avatar name={p.owner} />
            </button>
          )
        })}
        {visible.length === 0 && (
          <p className="m-0 p-2 text-xs text-muted-foreground">{projects.length === 0 ? 'No projects yet.' : 'No projects match.'}</p>
        )}
      </nav>

      <div className="flex items-center gap-2.5 border-t border-border px-2 pb-1.5 pt-3.5 text-[13px] font-medium">
        <Icon name="moon" />
        <span className="flex-1">Dark mode</span>
        <Switch label="Dark mode" checked={dark} onToggle={props.onToggleTheme} />
      </div>
      <div className="flex items-center gap-2 px-2 pb-1 text-[11px] text-muted-foreground">
        <Icon name="monitor" size={14} />
        All data is saved on this computer
      </div>
    </aside>
  )
}
