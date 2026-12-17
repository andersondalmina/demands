import { useState } from 'react'
import { DEFAULT_DESCRIPTION } from '@shared/types'
import { Markdown } from './Markdown'
import { Card, inputClass, Tabs } from './ui'

interface Props {
  value: string
  onCommit: (value: string) => void
}

/** Remount with `key` per project: local text is the draft, saved on blur. */
export function Description({ value, onCommit }: Props) {
  const [text, setText] = useState(value)
  const [editing, setEditing] = useState(value.trim() === DEFAULT_DESCRIPTION.trim())

  return (
    <Card
      title="Description"
      description="Written in markdown"
      aside={
        <Tabs
          label="Description mode"
          value={editing ? 'edit' : 'preview'}
          options={[
            { value: 'preview', label: 'Preview' },
            { value: 'edit', label: 'Edit' }
          ]}
          onChange={(mode) => setEditing(mode === 'edit')}
        />
      }
    >
      <div className="px-5 pb-[18px] pt-3.5">
        {editing ? (
          <>
            <textarea
              aria-label="Description in markdown"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => text !== value && onCommit(text)}
              className={`${inputClass} block min-h-80 w-full resize-y bg-transparent py-2 font-mono text-[13px] leading-relaxed`}
            />
            <p className="m-0 mt-2 text-xs text-muted-foreground">
              ## headings · **bold** · `code` · [link](https://…) · - lists · 1. numbered · - [ ] checklists · | tables | · &gt; notes
            </p>
          </>
        ) : (
          <Markdown source={text} />
        )}
      </div>
    </Card>
  )
}
