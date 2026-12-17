import { dayNumber, shortDate, weekdayDate } from '@shared/dates'
import type { Project } from '@shared/types'

export type Tone = 'muted' | 'soft' | 'ink' | 'ok' | 'warn'

export const TONE: Record<Tone, string> = {
  muted: 'text-muted-foreground',
  soft: 'text-soft',
  ink: 'text-foreground',
  ok: 'text-ok',
  warn: 'text-warn'
}

/** How a project stands against its due date: a long label, a short one and a color. */
export function schedule(project: Pick<Project, 'status' | 'due' | 'archived'>, today: number) {
  const due = dayNumber(project.due)
  const same = (text: string, tone: Tone) => ({ text, short: text, tone })
  if (project.archived) return same('Archived', 'muted')
  if (project.status === 'Done') return same('Completed', 'ok')
  if (due === null) return same('No due date', 'muted')
  const left = due - today
  const days = `${Math.abs(left)} ${Math.abs(left) === 1 ? 'day' : 'days'}`
  if (left < 0) return { text: `Overdue by ${days}`, short: `Overdue · ${shortDate(due)}`, tone: 'warn' as Tone }
  if (left === 0) return same('Due today', 'warn')
  return { text: `Due in ${days}`, short: `Due ${shortDate(due)}`, tone: 'muted' as Tone }
}

/** How a demand's due date reads. `alert` marks dates that need attention now. */
export function dueInfo(iso: string, done: boolean, today: number): { text: string; tone: Tone; alert: boolean } {
  const due = dayNumber(iso)
  if (due === null) return { text: 'No date', tone: 'muted', alert: false }
  if (done) return { text: shortDate(due), tone: 'muted', alert: false }
  const left = due - today
  if (left < 0) return { text: `Overdue · ${shortDate(due)}`, tone: 'warn', alert: true }
  if (left === 0) return { text: 'Today', tone: 'warn', alert: true }
  if (left === 1) return { text: 'Tomorrow', tone: 'ink', alert: false }
  return { text: left < 7 ? weekdayDate(due) : shortDate(due), tone: 'soft', alert: false }
}
