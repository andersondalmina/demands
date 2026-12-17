import { todayNumber } from '@shared/dates'
import type { ProjectDetail } from '@shared/types'
import { titleOf, weekItems } from './projects'

/** True on a weekday, from the chosen time on, if nothing was sent yet today. */
export function shouldRemind(now: Date, time: string, sentDay: string | null): boolean {
  const weekend = now.getDay() === 0 || now.getDay() === 6
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return !weekend && clock >= time && sentDay !== String(todayNumber(now))
}

export function reminderMessage(projects: ProjectDetail[], today: number) {
  const due = weekItems(projects, today).filter((i) => i.day <= today)
  const overdue = due.filter((i) => i.day < today).length
  return {
    count: due.length,
    title: `${due.length - overdue} due today · ${overdue} overdue`,
    body:
      due
        .slice(0, 3)
        .map((i) => i.demand?.text ?? `Project due: ${titleOf(i.project)}`)
        .join(' · ') || 'Nothing due today.'
  }
}
