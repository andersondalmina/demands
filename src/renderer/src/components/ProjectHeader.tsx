import { STATUSES, type ProjectDetail, type ProjectPatch, type Status } from '@shared/types'
import { progressLabel } from '../lib/format'
import { STATUS_STYLE } from '../lib/status'
import { Avatar } from './Avatar'
import { CommitInput } from './CommitInput'

interface Props {
  project: ProjectDetail
  onPatch: (patch: ProjectPatch) => void
  onDelete: () => void
}

export function ProjectHeader({ project, onPatch, onDelete }: Props) {
  const done = project.demands.filter((d) => d.done).length
  const style = STATUS_STYLE[project.status]

  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <CommitInput
          aria-label="Project title"
          value={project.title}
          onCommit={(title) => onPatch({ title })}
          placeholder="Project title"
          className="-ml-1.5 min-w-60 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-2xl font-bold"
        />
        <span className="flex items-center gap-1.5 text-xs text-ok">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="m5 12 5 5 9-10" />
          </svg>
          Saved locally
        </span>
        <button onClick={onDelete} className="h-8 rounded-lg border border-field px-3 text-xs font-medium text-soft">
          Delete project
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <label className={`flex h-8 items-center gap-1.5 rounded-2xl pl-2.5 pr-1 text-xs font-semibold ${style.pill}`}>
          <span className={`size-[7px] rounded-full ${style.dot}`} />
          <select
            aria-label="Status"
            value={project.status}
            onChange={(e) => onPatch({ status: e.target.value as Status })}
            className="border-0 bg-transparent text-xs font-semibold"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="flex h-8 items-center gap-2 rounded-2xl border border-field bg-card pl-1 pr-1.5 text-xs">
          <Avatar name={project.owner} size={24} />
          <span className="text-muted">Owner</span>
          <CommitInput
            aria-label="Owner"
            value={project.owner}
            onCommit={(owner) => onPatch({ owner })}
            placeholder="Type a name"
            className="w-32 bg-transparent text-xs font-semibold"
          />
        </label>

        <label className="flex h-8 items-center gap-2 rounded-2xl border border-field bg-card px-2.5 text-xs">
          <span className="text-muted">Due</span>
          <CommitInput
            type="date"
            aria-label="Due"
            value={project.due}
            onCommit={(due) => onPatch({ due })}
            className="bg-transparent text-xs font-semibold"
          />
        </label>

        <span className="text-xs text-muted">{progressLabel(done, project.demands.length)}</span>
      </div>
    </header>
  )
}
