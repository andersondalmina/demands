import { useState } from 'react'
import { DEFAULT_DESCRIPTION } from '@shared/types'
import { Markdown } from './Markdown'
import { Panel } from './Panel'

interface Props {
  value: string
  onCommit: (value: string) => void
}

/** Remount with `key` per project: local text is the draft, saved on blur. */
export function Description({ value, onCommit }: Props) {
  const [text, setText] = useState(value)
  const [editing, setEditing] = useState(value.trim() === DEFAULT_DESCRIPTION.trim())

  const tab = (active: boolean) => `h-[26px] rounded-[5px] px-2.5 text-xs font-medium ${active ? 'bg-card' : ''}`

  return (
    <Panel
      title="Description"
      aside={
        <div className="flex gap-0.5 rounded-[7px] bg-side p-0.5">
          <button aria-pressed={!editing} onClick={() => setEditing(false)} className={tab(!editing)}>
            Preview
          </button>
          <button aria-pressed={editing} onClick={() => setEditing(true)} className={tab(editing)}>
            Edit markdown
          </button>
        </div>
      }
    >
      {editing ? (
        <>
          <textarea
            aria-label="Description in markdown"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => text !== value && onCommit(text)}
            className="block min-h-[300px] w-full resize-y border-0 bg-well px-4 py-3.5 font-mono text-[13px] leading-relaxed"
          />
          <p className="m-0 border-t border-hair px-4 py-2 text-[11px] text-muted">
            Supports ## headings, **bold**, `code`, - lists, - [ ] checklists and &gt; notes
          </p>
        </>
      ) : (
        <div className="px-[18px] pb-4 pt-2">
          <Markdown source={text} />
        </div>
      )}
    </Panel>
  )
}
