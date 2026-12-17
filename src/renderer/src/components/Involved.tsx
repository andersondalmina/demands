import { useState } from 'react'
import type { ProjectDetail } from '@shared/types'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Button, inputClass, labelClass } from './ui'

const fold = (name: string) => name.trim().toLowerCase()

/** People involved besides the owner, with suggestions from the project's demands. */
export function Involved({ project, onChange }: { project: ProjectDetail; onChange: (involved: string[]) => Promise<boolean> }) {
  const [name, setName] = useState('')
  const taken = new Set([project.owner, ...project.involved].map(fold))

  const suggestions = new Map<string, string>()
  for (const d of project.demands) {
    const key = fold(d.owner)
    if (key && !taken.has(key)) suggestions.set(key, d.owner.trim())
  }

  /** Resolves to false when the change could not be saved. Empty names and names already listed count as added. */
  const add = async (value: string) => {
    const person = value.trim()
    if (!person || taken.has(fold(person))) return true
    return onChange([...project.involved, person])
  }

  const submit = async () => {
    const sent = name
    if (await add(sent)) setName((current) => (current === sent ? '' : current))
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`${labelClass} mr-1.5`}>Involved</span>
      {project.involved.map((person) => (
        <span key={person} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-card pl-[3px] pr-0.5 text-xs font-medium">
          <Avatar name={person} />
          {person}
          <Button variant="ghost" size="round" aria-label={`Remove ${person}`} onClick={() => void onChange(project.involved.filter((n) => n !== person))}>
            <Icon name="close" size={12} strokeWidth={2.5} />
          </Button>
        </span>
      ))}
      {project.involved.length === 0 && <span className="text-xs text-muted-foreground">Nobody else yet</span>}
      <form
        className="relative inline-flex items-center"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <Avatar name={name} className="absolute left-1" />
        <input
          aria-label="Add a person involved"
          value={name}
          list="people-list"
          onChange={(e) => setName(e.target.value)}
          placeholder="Add person"
          className={`${inputClass} h-7 w-[168px] rounded-full border-dashed bg-card pl-7 pr-[30px] text-[13px]`}
        />
        <Button type="submit" variant="secondary" size="round" aria-label="Add person" className="absolute right-[3px]">
          <Icon name="plus" size={12} strokeWidth={2.5} />
        </Button>
      </form>
      {[...suggestions.values()].map((person) => (
        <Button key={person} variant="ghost" size="xs" title="Responsible for a demand in this project" onClick={() => void add(person)} className="text-brand-ink">
          + {person}
        </Button>
      ))}
    </div>
  )
}
