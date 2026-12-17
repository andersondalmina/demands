import { dayNumber, shortDate, weekdayDate } from '@shared/dates'
import type { ProjectDetail } from '@shared/types'
import { titleOf } from './projects'

/** Plain-text status report, ready to paste into an email or chat. */
export function statusReport(projects: ProjectDetail[], today: number): string {
  const active = projects.filter((p) => !p.archived)
  const lines = [`Status report – week of ${weekdayDate(today)}`, '']

  for (const status of ['In progress', 'Blocked', 'Waiting'] as const) {
    const group = active.filter((p) => p.status === status)
    if (group.length === 0) continue
    lines.push(status.toUpperCase())
    for (const p of group) {
      const done = p.demands.filter((d) => d.done).length
      const due = dayNumber(p.due)
      const owner = p.owner.trim() ? ` (${p.owner.trim()})` : ''
      const when = due === null ? '' : ` – due ${shortDate(due)}${due < today ? ', OVERDUE' : ''}`
      lines.push(`• ${titleOf(p)}${owner}${when} – ${done}/${p.demands.length} demands done`)
      const latest = p.updates.find((u) => !u.kind)
      if (latest) lines.push(`  Latest: ${latest.text.replace(/\s+/g, ' ')}`)
    }
    lines.push('')
  }

  const overdue = active.flatMap((p) =>
    p.demands.flatMap((d) => {
      const due = dayNumber(d.due)
      if (d.done || due === null || due >= today) return []
      return [`• ${d.text} – ${d.owner.trim() || 'Unassigned'} (${titleOf(p)}), due ${shortDate(due)}`]
    })
  )
  if (overdue.length) lines.push('OVERDUE DEMANDS', ...overdue, '')

  const finished = active.filter((p) => p.status === 'Done')
  if (finished.length) lines.push('DONE', ...finished.map((p) => `• ${titleOf(p)}`))
  return lines.join('\n').trim()
}
