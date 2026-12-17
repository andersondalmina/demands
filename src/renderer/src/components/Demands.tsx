import { useState } from 'react'
import { MAX_DATE, MIN_DATE } from '@shared/dates'
import type { Demand, DemandPatch } from '@shared/types'
import { progressLabel } from '../lib/format'
import { dueInfo, TONE } from '../lib/schedule'
import { Avatar } from './Avatar'
import { CommitInput } from './CommitInput'
import { Icon } from './Icon'
import { Button, Card, Checkbox, inputClass } from './ui'

interface Props {
  demands: Demand[]
  today: number
  onAdd: (text: string, owner: string, due: string) => Promise<boolean>
  onUpdate: (id: number, patch: DemandPatch) => void
  onMove: (id: number, direction: -1 | 1) => void
  onDelete: (demand: Demand) => void
}

export function Demands({ demands, today, onAdd, onUpdate, onMove, onDelete }: Props) {
  const [text, setText] = useState('')
  const [owner, setOwner] = useState('')
  const [due, setDue] = useState('')
  const done = demands.filter((d) => d.done).length

  /** Clears the text only once it is saved, and only if it was not changed meanwhile. */
  const add = async () => {
    const sent = text
    if (!sent.trim()) return
    if (await onAdd(sent, owner, due)) setText((current) => (current === sent ? '' : current))
  }

  return (
    <Card title="Who does what" description={`${demands.length - done} open · ${progressLabel(done, demands.length)}`}>
      <ul className="m-0 list-none px-3 pb-2 pt-2.5" aria-label="Demands">
        {demands.map((d, i) => {
          const info = dueInfo(d.due, d.done, today)
          return (
            <li key={d.id} className="flex flex-wrap items-center gap-2 px-2 py-1">
              <Checkbox checked={d.done} label={`${d.done ? 'Mark not done' : 'Mark done'}: ${d.text}`} onToggle={() => onUpdate(d.id, { done: !d.done })} />
              <CommitInput
                aria-label="Demand"
                value={d.text}
                required
                onCommit={(value) => onUpdate(d.id, { text: value })}
                className={`h-8 min-w-0 flex-[1_1_180px] rounded-lg border border-transparent bg-transparent px-2.5 text-sm hover:border-input ${
                  d.done ? 'text-faint line-through' : ''
                }`}
              />
              <CommitInput
                type="date"
                min={MIN_DATE}
                max={MAX_DATE}
                aria-label={`Due date for ${d.text}`}
                value={d.due}
                onCommit={(value) => onUpdate(d.id, { due: value })}
                className={`${inputClass} h-[30px] w-[136px] text-xs ${info.alert ? `bg-warn-bg ${TONE[info.tone]}` : 'text-soft'}`}
              />
              <span className="relative inline-flex">
                <Avatar name={d.owner} className="absolute left-[5px] top-[5px]" />
                <CommitInput
                  aria-label={`Responsible for ${d.text}`}
                  value={d.owner}
                  list="people-list"
                  placeholder="Unassigned"
                  onCommit={(value) => onUpdate(d.id, { owner: value })}
                  className={`${inputClass} h-[30px] w-[142px] rounded-full pl-[30px] text-xs`}
                />
              </span>
              <span className="flex">
                <Button variant="ghost" size="icon-xs" aria-label={`Move up: ${d.text}`} disabled={i === 0} onClick={() => onMove(d.id, -1)}>
                  <Icon name="chevronUp" size={14} />
                </Button>
                <Button variant="ghost" size="icon-xs" aria-label={`Move down: ${d.text}`} disabled={i === demands.length - 1} onClick={() => onMove(d.id, 1)}>
                  <Icon name="chevronDown" size={14} />
                </Button>
                <Button variant="ghost" size="icon-xs" aria-label={`Delete: ${d.text}`} onClick={() => onDelete(d)}>
                  <Icon name="trash" size={14} />
                </Button>
              </span>
            </li>
          )
        })}
        {demands.length === 0 && <li className="p-2 text-[13px] text-muted-foreground">No demands yet. Add the first one below.</li>}
      </ul>
      <form
        className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-3.5"
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <input aria-label="New demand" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a demand…" className={`${inputClass} h-8 min-w-0 flex-[1_1_200px] bg-transparent text-[13px]`} />
        <input type="date" min={MIN_DATE} max={MAX_DATE} aria-label="Due date for the new demand" value={due} onChange={(e) => setDue(e.target.value)} className={`${inputClass} h-8 w-[140px] bg-transparent text-xs`} />
        <span className="relative inline-flex">
          <Avatar name={owner} className="absolute left-1.5 top-1.5" />
          <input aria-label="Responsible" value={owner} list="people-list" onChange={(e) => setOwner(e.target.value)} placeholder="Responsible" className={`${inputClass} h-8 w-[150px] bg-transparent pl-8 text-[13px]`} />
        </span>
        <Button type="submit" size="sm">
          Add
        </Button>
      </form>
    </Card>
  )
}
