import { MAX_DATE, MIN_DATE } from '@shared/dates'
import { STATUSES, type ProjectDetail, type ProjectPatch, type Status } from '@shared/types'
import { progressLabel } from '../lib/format'
import { titleOf } from '../lib/projects'
import { schedule, TONE } from '../lib/schedule'
import { STATUS_STYLE } from '../lib/status'
import { Avatar } from './Avatar'
import { CommitInput } from './CommitInput'
import { Icon } from './Icon'
import { Involved } from './Involved'
import { Badge, Button, Dot, inputClass, labelClass, Select } from './ui'

interface Props {
  project: ProjectDetail
  today: number
  /** False after a change failed to save */
  saved: boolean
  onPatch: (patch: ProjectPatch) => Promise<boolean>
  onDelete: () => void
  onShowTimeline: () => void
}

const field = 'flex flex-col gap-1.5'
const control = `${inputClass} h-8 bg-card text-[13px]`

export function ProjectHeader({ project, today, saved, onPatch, onDelete, onShowTimeline }: Props) {
  const done = project.demands.filter((d) => d.done).length
  const total = project.demands.length
  const percent = total ? Math.round((done * 100) / total) : 0
  const when = schedule(project, today)

  return (
    <header className="flex flex-col gap-3.5">
      {/* The visible title is an input, so screen readers get the page heading from here. */}
      <h1 className="sr-only">{titleOf(project)}</h1>
      <div className="flex flex-wrap items-center gap-2">
        <CommitInput
          aria-label="Project title"
          value={project.title}
          onCommit={(title) => onPatch({ title })}
          placeholder="Project title"
          className="-ml-[9px] h-11 min-w-60 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-2xl font-bold tracking-tight hover:border-input"
        />
        {saved ? (
          <Badge className="border-border text-muted-foreground">
            <Icon name="check" size={12} strokeWidth={2.5} />
            Saved
          </Badge>
        ) : (
          <Badge className="border-destructive text-destructive">
            <Icon name="close" size={12} strokeWidth={2.5} />
            Not saved
          </Badge>
        )}
        <Button variant="outline" size="sm" onClick={onShowTimeline}>
          <Icon name="timeline" />
          Timeline
        </Button>
        <Button variant="outline" size="sm" onClick={() => void onPatch({ archived: !project.archived })}>
          <Icon name="archive" />
          {project.archived ? 'Unarchive' : 'Archive'}
        </Button>
        <Button variant="outline" size="icon" aria-label="Delete project" title="Delete project" onClick={onDelete} className="text-destructive">
          <Icon name="trash" />
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className={field}>
          <span className={labelClass}>Status</span>
          <span className="relative flex">
            <Dot className={`pointer-events-none absolute left-2.5 top-3 z-10 ${STATUS_STYLE[project.status].dot}`} />
            <Select className="h-8 w-[140px] pl-[26px] text-[13px]" value={project.status} onChange={(e) => void onPatch({ status: e.target.value as Status })}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </span>
        </label>
        <label className={field}>
          <span className={labelClass}>Owner</span>
          <span className="relative block">
            <Avatar name={project.owner} className="absolute left-1.5 top-1.5" />
            <CommitInput aria-label="Owner" value={project.owner} list="people-list" onCommit={(owner) => onPatch({ owner })} placeholder="Type a name" className={`${control} w-[170px] pl-8`} />
          </span>
        </label>
        <label className={field}>
          <span className={labelClass}>Start date</span>
          <CommitInput type="date" min={MIN_DATE} max={MAX_DATE} value={project.start} onCommit={(start) => onPatch({ start })} className={`${control} w-[150px]`} />
        </label>
        <label className={field}>
          <span className={labelClass}>Due date</span>
          <CommitInput type="date" min={MIN_DATE} max={MAX_DATE} value={project.due} onCommit={(due) => onPatch({ due })} className={`${control} w-[150px]`} />
        </label>
        <div className={`${field} min-w-[180px] flex-1`}>
          <span className={`${labelClass} flex justify-between gap-2`}>
            <span className={`font-semibold ${TONE[when.tone]}`}>{when.text}</span>
            <span>{progressLabel(done, total)}</span>
          </span>
          <div role="progressbar" aria-label="Demands done" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="my-[13px] h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      <Involved project={project} onChange={(involved) => onPatch({ involved })} />
    </header>
  )
}
