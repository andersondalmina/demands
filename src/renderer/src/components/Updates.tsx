import { useRef, useState } from 'react'
import type { ProjectUpdate } from '@shared/types'
import { formatWhen } from '../lib/format'
import { Button, Card, inputClass } from './ui'

interface Props {
  updates: ProjectUpdate[]
  onPost: (text: string) => Promise<boolean>
  onEdit: (id: number, text: string) => Promise<boolean>
  onDelete: (update: ProjectUpdate) => void
}

const textareaClass = `${inputClass} min-h-16 w-full resize-y bg-transparent py-2 leading-normal`

export function Updates({ updates, onPost, onEdit, onDelete }: Props) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null)
  const latestWritten = updates.find((u) => !u.kind)?.id
  /** The update whose Edit button gets focus back once its editor closes */
  const reopened = useRef<number | null>(null)

  const close = () => {
    reopened.current = editing?.id ?? null
    setEditing(null)
  }

  /** Clears the text only once it is saved, and only if it was not changed meanwhile. */
  const post = async () => {
    const sent = text
    if (!sent.trim()) return
    if (await onPost(sent)) setText((current) => (current === sent ? '' : current))
  }

  /** Closes the editor once the edit is saved. An emptied update is left as it was. */
  const save = async () => {
    if (!editing) return
    const emptied = !editing.text.trim()
    if (emptied || (await onEdit(editing.id, editing.text))) close()
  }

  return (
    <Card title="Updates" description="Status, date and owner changes are logged automatically" className="min-w-0 flex-[1_1_300px]">
      <div className="flex flex-col gap-2 border-b border-border px-5 py-3.5">
        <textarea aria-label="Write an update" value={text} onChange={(e) => setText(e.target.value)} placeholder="What changed?" className={textareaClass} />
        <div className="flex justify-end">
          <Button variant="brand" size="sm" onClick={() => void post()}>
            Post update
          </Button>
        </div>
      </div>
      <ol aria-label="Updates" className="m-0 flex list-none flex-col px-5 pb-2 pt-4">
        {updates.map((u, i) => {
          const latest = u.id === latestWritten
          const when = formatWhen(u.createdAt)
          return (
            <li key={u.id} className="flex gap-3">
              <div aria-hidden="true" className="flex w-3.5 flex-none flex-col items-center">
                <span
                  className={`flex-none rounded-full border-2 ${u.kind ? 'mt-1 size-2' : 'mt-[3px] size-2.5'} ${
                    latest ? 'border-brand bg-brand' : u.kind ? 'border-hollow bg-hollow' : 'border-hollow bg-card'
                  }`}
                />
                <span className={`my-1 min-h-3 w-0.5 flex-1 ${i === updates.length - 1 ? 'bg-transparent' : 'bg-border'}`} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 pb-4">
                <span className="flex items-center gap-2 text-xs">
                  <span className={`font-semibold ${latest ? 'text-accent-ink' : 'text-muted-foreground'}`}>{when}</span>
                  <span className="ml-auto flex gap-0.5">
                    {!u.kind && editing?.id !== u.id && (
                      <Button
                        ref={(el) => {
                          if (el && reopened.current === u.id) {
                            reopened.current = null
                            el.focus()
                          }
                        }}
                        variant="ghost"
                        size="xs"
                        aria-label={`Edit update: ${u.text}`}
                        className="text-muted-foreground"
                        onClick={() => setEditing({ id: u.id, text: u.text })}
                      >
                        Edit
                      </Button>
                    )}
                    <Button variant="ghost" size="xs" aria-label={`Delete update: ${u.text}`} className="text-muted-foreground" onClick={() => onDelete(u)}>
                      Delete
                    </Button>
                  </span>
                </span>
                {editing?.id === u.id ? (
                  <>
                    <textarea autoFocus aria-label="Edit update" value={editing.text} onChange={(e) => setEditing({ id: u.id, text: e.target.value })} className={`${textareaClass} text-[13px]`} />
                    <span className="flex gap-1.5">
                      <Button size="xs" onClick={() => void save()}>
                        Save
                      </Button>
                      <Button variant="outline" size="xs" onClick={close}>
                        Cancel
                      </Button>
                    </span>
                  </>
                ) : (
                  <span className={`whitespace-pre-line leading-normal ${u.kind ? 'text-xs text-muted-foreground' : 'text-[13px]'}`}>{u.text}</span>
                )}
              </div>
            </li>
          )
        })}
        {updates.length === 0 && <li className="pb-3 text-[13px] text-muted-foreground">No updates yet.</li>}
      </ol>
    </Card>
  )
}
