import { useState } from 'react'
import type { ProjectUpdate } from '@shared/types'
import { formatWhen } from '../lib/format'
import { Panel } from './Panel'

interface Props {
  updates: ProjectUpdate[]
  onPost: (text: string) => void
}

export function Updates({ updates, onPost }: Props) {
  const [text, setText] = useState('')

  const post = () => {
    if (!text.trim()) return
    onPost(text)
    setText('')
  }

  return (
    <Panel title="Updates" className="min-w-0 flex-[1_1_300px]">
      <div className="flex flex-col gap-2 border-b border-hair px-3.5 py-3">
        <textarea
          aria-label="Write an update"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What changed?"
          className="min-h-16 w-full resize-y rounded-lg border border-field px-2.5 py-2 text-[13px] leading-normal"
        />
        <div className="flex justify-end">
          <button onClick={post} className="h-8 rounded-lg bg-accent px-3.5 text-[13px] font-semibold text-white">
            Post update
          </button>
        </div>
      </div>
      <ol aria-label="Updates" className="m-0 flex list-none flex-col px-3.5 pb-2 pt-4">
        {updates.map((u, i) => (
          <li key={u.id} className="flex gap-3">
            <div aria-hidden="true" className="flex w-3.5 flex-none flex-col items-center">
              <span className={`mt-[3px] size-2.5 flex-none rounded-full border-2 ${i === 0 ? 'border-accent bg-accent' : 'border-tick bg-card'}`} />
              <span className={`mx-0 my-1 min-h-3 w-0.5 flex-1 ${i === updates.length - 1 ? 'bg-transparent' : 'bg-line'}`} />
            </div>
            <div className="flex min-w-0 flex-col gap-[3px] pb-[18px]">
              <span className={`text-[11px] font-semibold ${i === 0 ? 'text-accent-ink' : 'text-muted'}`}>{formatWhen(u.createdAt)}</span>
              <span className="whitespace-pre-line text-[13px] leading-normal">{u.text}</span>
            </div>
          </li>
        ))}
      </ol>
      {updates.length === 0 && <p className="m-0 px-3.5 pb-3 text-xs text-muted">No updates yet.</p>}
    </Panel>
  )
}
