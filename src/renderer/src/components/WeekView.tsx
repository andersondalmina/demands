import { useRef, useState } from 'react'
import { isoOfDay, weekdayDate } from '@shared/dates'
import type { ProjectDetail } from '@shared/types'
import type { Reminder } from '../hooks/useReminder'
import { titleOf, weekItems, type WeekItem } from '../lib/projects'
import { statusReport } from '../lib/report'
import { dueInfo, TONE } from '../lib/schedule'
import { STATUS_STYLE } from '../lib/status'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Badge, Button, buttonClass, Card, cardClass, Checkbox, inputClass, labelClass, pageTitleClass, Switch } from './ui'

interface Props {
  projects: ProjectDetail[]
  today: number
  reminder: Reminder
  onOpen: (projectId: number) => void
  onDone: (demandId: number) => void
  onPreviewReminder: () => void
}

export function WeekView({ projects, today, reminder, onOpen, onDone, onPreviewReminder }: Props) {
  const items = weekItems(projects, today)
  const sections = [
    { title: 'Overdue', tone: 'text-warn', items: items.filter((i) => i.day < today) },
    { title: 'Today', tone: '', items: items.filter((i) => i.day === today) },
    { title: 'Next 7 days', tone: '', items: items.filter((i) => i.day > today) }
  ].filter((s) => s.items.length > 0)

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className={pageTitleClass}>This week</h1>
        <p className="m-0 text-muted-foreground">
          {weekdayDate(today)} – {weekdayDate(today + 7)} · overdue or due in the next 7 days
        </p>
      </header>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-4">
          {sections.map((section) => (
            <Card key={section.title}>
              <div className="flex items-center gap-2 px-5 pt-4">
                <h2 className={`m-0 text-[15px] font-semibold leading-tight ${section.tone}`}>{section.title}</h2>
                <Badge className="border-transparent bg-secondary">{section.items.length}</Badge>
              </div>
              <ul aria-label={section.title} className="m-0 list-none px-3 pb-3 pt-2.5">
                {section.items.map((item) => (
                  <Row key={`${item.project.id}-${item.demand?.id ?? 'due'}`} item={item} today={today} onOpen={onOpen} onDone={onDone} />
                ))}
              </ul>
            </Card>
          ))}
          {sections.length === 0 && (
            <div className={`${cardClass} p-10 text-center text-muted-foreground`}>Nothing overdue or due in the next 7 days.</div>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <Report text={statusReport(projects, today)} />
          <Card
            title="Morning reminder"
            description={
              reminder.on
                ? `Every weekday at ${reminder.time}, while Demands is open, you get a desktop notification with what is due today and what is overdue.`
                : 'Off. Turn it on to get a desktop notification each weekday morning.'
            }
            aside={<Switch label="Morning reminder" checked={reminder.on} onToggle={() => reminder.change({ on: !reminder.on })} />}
          >
            <div className="flex items-end gap-2 px-5 pb-[18px] pt-3.5">
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Time</span>
                <input type="time" value={reminder.time} onChange={(e) => e.target.value && reminder.change({ time: e.target.value })} className={`${inputClass} h-8 w-[120px] bg-transparent text-[13px]`} />
              </label>
              <Button variant="outline" size="sm" onClick={onPreviewReminder}>
                Preview
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

function Row({ item, today, onOpen, onDone }: { item: WeekItem; today: number } & Pick<Props, 'onOpen' | 'onDone'>) {
  const { project, demand } = item
  const text = demand ? demand.text : `Project due: ${titleOf(project)}`
  const owner = (demand ? demand.owner : project.owner).trim()
  const due = dueInfo(isoOfDay(item.day), false, today)

  return (
    <li className="flex flex-wrap items-center gap-3 p-2">
      {demand ? (
        <Checkbox checked={false} label={`Mark done: ${demand.text}`} onToggle={() => onDone(demand.id)} />
      ) : (
        <Icon name="flag" strokeWidth={2.2} className={STATUS_STYLE[project.status].text} />
      )}
      <span className="flex min-w-0 flex-[1_1_200px] flex-col items-start gap-0.5">
        <span className={demand ? 'font-medium' : 'font-semibold'}>{text}</span>
        <button onClick={() => onOpen(project.id)} className={buttonClass('link', 'inline')}>
          {demand ? titleOf(project) : `${project.status} · open project`}
        </button>
      </span>
      <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full border border-border pl-[3px] pr-2 text-xs font-medium">
        <Avatar name={owner} />
        {owner || 'Unassigned'}
      </span>
      <span className={`min-w-[100px] text-right text-xs font-semibold ${TONE[due.tone]}`}>{due.text}</span>
    </li>
  )
}

function Report({ text }: { text: string }) {
  const area = useRef<HTMLTextAreaElement>(null)
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const confirm = () => {
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2500)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      confirm()
    } catch {
      area.current?.select()
      if (document.execCommand('copy')) confirm()
    }
  }

  return (
    <Card
      title="Status report"
      description="Ready to paste into an email or chat"
      aside={
        <span role="status">
          {copied && <Badge className="border-transparent bg-secondary">Copied</Badge>}
        </span>
      }
    >
      <div className="flex flex-col gap-3 px-5 pb-[18px] pt-3.5">
        <textarea ref={area} aria-label="Status report text" readOnly value={text} className={`${inputClass} h-[260px] w-full resize-y bg-muted py-2 font-mono text-[11.5px] leading-relaxed`} />
        <Button variant="brand" onClick={() => void copy()}>
          <Icon name="copy" />
          Copy status report
        </Button>
      </div>
    </Card>
  )
}
