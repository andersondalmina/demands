import { useLayoutEffect, useRef } from 'react'
import { shortDate } from '@shared/dates'
import { STATUSES, type ProjectDetail } from '@shared/types'
import { titleOf } from '../lib/projects'
import { schedule } from '../lib/schedule'
import { STATUS_STYLE } from '../lib/status'
import { timelineLayout, type Zoom } from '../lib/timeline'
import { Avatar } from './Avatar'
import { Badge, Button, Card, cardClass, Dot, pageTitleClass, Tabs } from './ui'

interface Props {
  /** The side menu's filtered and sorted list */
  projects: ProjectDetail[]
  today: number
  selectedId: number | null
  zoom: Zoom
  onZoom: (zoom: Zoom) => void
  onOpen: (projectId: number) => void
}

const NAME_WIDTH = 240

export function TimelineView({ projects, today, selectedId, zoom, onZoom, onOpen }: Props) {
  const layout = timelineLayout(projects, zoom, today)
  const scroller = useRef<HTMLElement>(null)

  // Old or mistyped dates can start the chart years back. When today would be off screen or near the
  // right edge, open with it a third of the way across. Only on opening and zooming, so later edits
  // do not move what you are looking at.
  useLayoutEffect(() => {
    const el = scroller.current
    const track = el ? el.clientWidth - NAME_WIDTH : 0
    if (el && layout.todayX > track * 0.75) el.scrollLeft = layout.todayX - track / 3
  }, [zoom])
  const offChart = [
    ...projects.filter((p) => !p.archived && !(p.start && p.due)).map((project) => ({ project, hint: 'Set dates' })),
    ...layout.outside.map((project) => ({ project, hint: 'Check dates' }))
  ]

  return (
    <>
      <header className="flex flex-wrap items-end gap-4">
        <div className="flex min-w-[220px] flex-1 flex-col gap-1">
          <h1 className={pageTitleClass}>Timeline</h1>
          <p className="m-0 text-muted-foreground">
            {layout.bars.length} scheduled · {shortDate(layout.first, today)} – {shortDate(layout.last, today)}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <Badge key={s}>
              <Dot className={STATUS_STYLE[s].dot} />
              {s}
            </Badge>
          ))}
        </div>
        <Tabs
          label="Zoom"
          value={zoom}
          options={[
            { value: 'weeks', label: 'Weeks' },
            { value: 'months', label: 'Months' }
          ]}
          onChange={onZoom}
        />
      </header>

      <section ref={scroller} aria-label="Project timeline" className={`${cardClass} flex-none overflow-x-auto`}>
        <div className="relative min-w-full" style={{ width: NAME_WIDTH + layout.width }}>
          <div className="flex h-14 border-b border-border">
            <div className="sticky left-0 z-20 flex flex-[0_0_240px] items-end border-r border-border bg-card px-4 pb-2.5 text-xs font-medium text-muted-foreground">
              Project
            </div>
            <div className="relative" style={{ flex: `0 0 ${layout.width}px` }}>
              {/* Month names stay readable beside the Project column while their month is in view. */}
              {layout.months.map((m, i) => (
                <span key={m.x} className="absolute top-2.5" style={{ left: m.x, width: (layout.months[i + 1]?.x ?? layout.width) - m.x }}>
                  <span className="sticky left-[240px] block w-max whitespace-nowrap pl-2 text-xs font-semibold">{m.label}</span>
                </span>
              ))}
              {layout.weeks.map((w) => (
                <span key={w.x} className="absolute top-[34px] whitespace-nowrap pl-1.5 text-[11px] text-muted-foreground" style={{ left: w.x }}>
                  {w.label}
                </span>
              ))}
              <span className="absolute top-[30px] z-10 flex h-[18px] -translate-x-1/2 items-center rounded-md bg-brand px-1.5 text-[10px] font-medium text-white" style={{ left: layout.todayX }}>
                Today
              </span>
            </div>
          </div>
          <div className="relative">
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: NAME_WIDTH, width: layout.width }}>
              {layout.ticks.map((t) => (
                <span key={`${t.x}-${t.month}`} className={`absolute inset-y-0 w-px ${t.month ? 'bg-tick-month' : 'bg-tick'}`} style={{ left: t.x }} />
              ))}
              <span className="absolute inset-y-0 -ml-px w-0.5 bg-brand" style={{ left: layout.todayX }} />
            </div>
            {layout.bars.map(({ project, start, end, x, width }) => {
              const style = STATUS_STYLE[project.status]
              const when = schedule(project, today)
              const range = `${shortDate(start, today)} – ${shortDate(end, today)}`
              const current = project.id === selectedId
              const extra = project.involved.length
              return (
                <div key={project.id} className="relative flex h-14 border-b border-border">
                  <button
                    onClick={() => onOpen(project.id)}
                    className={`sticky left-0 z-20 flex flex-[0_0_240px] items-center gap-2 border-r border-border px-4 text-left ${current ? 'bg-sidebar-accent' : 'bg-card hover:bg-accent'}`}
                  >
                    <Dot className={style.dot} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[13px] font-medium">{titleOf(project)}</span>
                      <span className={`truncate text-[11px] ${when.tone === 'warn' ? 'text-warn' : 'text-muted-foreground'}`}>
                        {project.owner.trim() || 'Unassigned'}
                        {extra ? ` +${extra}` : ''} · {when.short}
                      </span>
                    </span>
                  </button>
                  <div className="relative" style={{ flex: `0 0 ${layout.width}px` }}>
                    <button
                      onClick={() => onOpen(project.id)}
                      title={`${titleOf(project)}: ${range}`}
                      aria-label={`Open ${titleOf(project)}, ${range}`}
                      className={`absolute top-3 flex h-8 items-center overflow-clip rounded-lg border px-1.5 text-xs shadow-xs ${style.bar} ${
                        current ? `outline-2 outline-offset-2 outline-solid ${style.ring}` : ''
                      } ${project.status === 'Done' ? 'opacity-70' : ''}`}
                      style={{ left: x, width }}
                    >
                      {/* Pinned beside the Project column, so a bar that starts off screen still shows its dates. */}
                      <span className="sticky left-[246px] flex min-w-0 items-center gap-[7px]">
                        <Avatar name={project.owner} />
                        <span className="truncate font-semibold">{range}</span>
                      </span>
                    </button>
                  </div>
                </div>
              )
            })}
            {layout.bars.length === 0 && (
              <p className="sticky left-0 m-0 px-4 py-[18px] text-[13px] text-muted-foreground">
                No scheduled projects match. Give a project a start and due date to see it here.
              </p>
            )}
          </div>
        </div>
      </section>

      {offChart.length > 0 && (
        <Card
          title="Not on the timeline"
          description={layout.outside.length ? 'Missing a start or due date, or dated too far from today' : 'Missing a start or due date'}
        >
          <div className="flex flex-wrap gap-2 px-5 pb-[18px] pt-3.5">
            {offChart.map(({ project: p, hint }) => (
              <Button key={p.id} variant="outline" size="sm" className="border-dashed" onClick={() => onOpen(p.id)}>
                <Dot className={STATUS_STYLE[p.status].dot} />
                {titleOf(p)}
                <span className="text-xs text-muted-foreground">{hint}</span>
              </Button>
            ))}
          </div>
        </Card>
      )}
    </>
  )
}
