import type { ProjectDetail } from '@shared/types'
import { people, titleOf, type Person } from '../lib/projects'
import { dueInfo, schedule, TONE } from '../lib/schedule'
import { STATUS_STYLE } from '../lib/status'
import { Avatar } from './Avatar'
import { CommitInput } from './CommitInput'
import { Button, buttonClass, Card, cardClass, Checkbox, Dot, pageTitleClass, rowButtonClass } from './ui'

interface Props {
  projects: ProjectDetail[]
  today: number
  /** Name of the person shown; falls back to the busiest */
  selected: string
  onSelect: (name: string) => void
  onRename: (from: string, to: string) => Promise<boolean>
  onToggle: (demandId: number, done: boolean) => void
  onOpen: (projectId: number) => void
}

export function PeopleView({ projects, today, selected, onSelect, onRename, onToggle, onOpen }: Props) {
  const list = people(projects, today)
  const person = list.find((p) => p.name.toLowerCase() === selected.trim().toLowerCase()) ?? list[0]

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className={pageTitleClass}>People</h1>
        <p className="m-0 text-muted-foreground">Everyone who owns, is involved in or is responsible for something in an active project</p>
      </header>
      <div className="flex flex-wrap items-start gap-5">
        <nav aria-label="People" className={`${cardClass} flex min-w-0 flex-[1_1_260px] flex-col gap-0.5 p-1.5`}>
          {list.map((p) => (
            <button
              key={p.name}
              onClick={() => onSelect(p.name)}
              aria-current={p === person ? 'true' : undefined}
              className={`${rowButtonClass} p-2 ${p === person ? 'bg-sidebar-accent' : ''}`}
            >
              <Avatar name={p.name} size="md" />
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground">
                  {p.open} open {p.open === 1 ? 'demand' : 'demands'} · {p.projectCount} {p.projectCount === 1 ? 'project' : 'projects'}
                </span>
              </span>
              {p.overdue > 0 && <span className="rounded-md bg-warn-bg px-2 py-0.5 text-xs font-medium text-warn">{p.overdue} overdue</span>}
            </button>
          ))}
          {list.length === 0 && <p className="m-0 p-3 text-[13px] text-muted-foreground">No people yet. Add an owner or a responsible person to a project.</p>}
        </nav>
        {person && <Detail key={person.name} person={person} today={today} onSelect={onSelect} onRename={onRename} onToggle={onToggle} onOpen={onOpen} />}
      </div>
    </>
  )
}

type DetailProps = Pick<Props, 'today' | 'onSelect' | 'onRename' | 'onToggle' | 'onOpen'> & { person: Person }

function Detail({ person, today, onSelect, onRename, onToggle, onOpen }: DetailProps) {
  const day = (iso: string) => iso || '9999-12-31'
  const demands = [...person.demands].sort(
    (a, b) => Number(a.demand.done) - Number(b.demand.done) || day(a.demand.due).localeCompare(day(b.demand.due))
  )

  return (
    <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3.5">
        <Avatar name={person.name} size="lg" />
        <div className="flex min-w-[220px] flex-1 flex-col gap-0.5">
          <CommitInput
            aria-label="Name"
            value={person.name}
            required
            onCommit={async (name) => {
              if (await onRename(person.name, name)) onSelect(name.trim())
            }}
            className="-ml-[9px] h-10 rounded-lg border border-transparent bg-transparent px-2 text-[22px] font-bold hover:border-input"
          />
          <span className="text-xs text-muted-foreground">Rename to fix a typo everywhere. Using a name that already exists merges the two.</span>
        </div>
      </div>

      <Card title="Responsible for" description={`${person.open} open · ${person.demands.length - person.open} done`}>
        <ul aria-label="Responsible for" className="m-0 list-none px-3 pb-3 pt-2.5">
          {demands.map(({ demand, project }) => {
            const due = dueInfo(demand.due, demand.done, today)
            return (
              <li key={demand.id} className="flex items-center gap-3 p-2">
                <Checkbox checked={demand.done} label={`${demand.done ? 'Mark not done' : 'Mark done'}: ${demand.text}`} onToggle={() => onToggle(demand.id, !demand.done)} />
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className={demand.done ? 'text-faint line-through' : ''}>{demand.text}</span>
                  <button onClick={() => onOpen(project.id)} className={buttonClass('link', 'inline')}>
                    {titleOf(project)}
                  </button>
                </span>
                <span className={`text-xs font-semibold ${TONE[due.tone]}`}>{due.text}</span>
              </li>
            )
          })}
          {demands.length === 0 && <li className="p-2 text-[13px] text-muted-foreground">No demands assigned.</li>}
        </ul>
      </Card>

      <div className="flex flex-wrap gap-4">
        <ProjectLinks title="Owner of" projects={person.owns} today={today} onOpen={onOpen} />
        <ProjectLinks title="Involved in" projects={person.involved} today={today} onOpen={onOpen} />
      </div>
    </div>
  )
}

function ProjectLinks({ title, projects, today, onOpen }: { title: string; projects: ProjectDetail[]; today: number; onOpen: (id: number) => void }) {
  return (
    <Card title={title} className="flex-[1_1_240px]">
      <div className="flex flex-col gap-1.5 px-5 pb-[18px] pt-3.5">
        {projects.map((p) => {
          const when = schedule(p, today)
          return (
            <Button key={p.id} variant="outline" size="sm" className="w-full min-w-0" onClick={() => onOpen(p.id)}>
              <Dot className={STATUS_STYLE[p.status].dot} />
              <span className="min-w-0 flex-1 truncate text-left">{titleOf(p)}</span>
              <span className={`text-[11px] ${when.tone === 'warn' ? 'text-warn' : 'text-muted-foreground'}`}>{when.short}</span>
            </Button>
          )
        })}
        {projects.length === 0 && <span className="text-[13px] text-muted-foreground">No projects.</span>}
      </div>
    </Card>
  )
}
