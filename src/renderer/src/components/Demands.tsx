import { useState } from 'react'
import type { Demand } from '@shared/types'
import { Avatar } from './Avatar'
import { Panel } from './Panel'

interface Props {
  demands: Demand[]
  onAdd: (text: string, owner: string) => void
  onToggle: (id: number, done: boolean) => void
  onDelete: (id: number) => void
}

export function Demands({ demands, onAdd, onToggle, onDelete }: Props) {
  const [text, setText] = useState('')
  const [owner, setOwner] = useState('')
  const open = demands.filter((d) => !d.done).length

  const add = () => {
    if (!text.trim()) return
    onAdd(text, owner)
    setText('')
  }

  return (
    <Panel title="Who does what" aside={<span className="text-xs text-muted">{open} open</span>}>
      <ul className="m-0 list-none py-1 pl-0" aria-label="Demands">
        {demands.map((d) => (
          <li key={d.id} className="group flex items-center gap-3 px-3.5 py-2">
            <button
              onClick={() => onToggle(d.id, !d.done)}
              aria-label={`${d.done ? 'Mark not done' : 'Mark done'}: ${d.text}`}
              className={`flex size-5 flex-none items-center justify-center rounded-[5px] border-[1.5px] p-0 ${
                d.done ? 'border-ok bg-ok' : 'border-box bg-card'
              }`}
            >
              {d.done && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" aria-hidden="true">
                  <path d="m5 12 5 5 9-10" />
                </svg>
              )}
            </button>
            <span className={`min-w-0 flex-1 ${d.done ? 'text-dim line-through' : ''}`}>{d.text}</span>
            <span className="flex flex-none items-center gap-1.5 text-xs text-soft">
              <Avatar name={d.owner} />
              {d.owner || 'Unassigned'}
            </span>
            <button
              onClick={() => onDelete(d.id)}
              aria-label={`Remove demand: ${d.text}`}
              className="flex size-6 flex-none items-center justify-center rounded-md text-muted opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      <form
        className="flex flex-wrap gap-2 border-t border-hair px-3.5 py-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          aria-label="New demand"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a demand…"
          className="h-[34px] min-w-[200px] flex-1 rounded-lg border border-field px-2.5 text-[13px]"
        />
        <label className="flex h-[34px] items-center gap-2 rounded-[17px] border border-field bg-card pl-[5px] pr-2 text-xs">
          <Avatar name={owner} size={24} />
          <span className="text-muted">Responsible</span>
          <input
            aria-label="Responsible"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            placeholder="Any name"
            className="w-[120px] bg-transparent text-xs font-semibold"
          />
        </label>
        <button type="submit" className="h-[34px] rounded-lg border border-ink bg-card px-3.5 text-[13px] font-semibold">
          Add
        </button>
      </form>
    </Panel>
  )
}
