import { dateOfDay, dayNumber } from '@shared/dates'
import type { ProjectDetail } from '@shared/types'

export type Zoom = 'weeks' | 'months'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Pixel layout of the timeline for the projects that have both dates. */
export function timelineLayout(projects: ProjectDetail[], zoom: Zoom, today: number) {
  const perDay = zoom === 'weeks' ? 16 : 7
  const spans = projects.flatMap((project) => {
    let start = dayNumber(project.start)
    let end = dayNumber(project.due)
    if (project.archived || start === null || end === null) return []
    if (end < start) [start, end] = [end, start]
    return [{ project, start, end }]
  })

  const low = Math.min(today - 14, ...spans.map((s) => s.start))
  const high = Math.max(today + 35, ...spans.map((s) => s.end))
  // Start on the Monday one week before the earliest date.
  const first = low - ((dateOfDay(low).getUTCDay() + 6) % 7) - 7
  const days = Math.ceil((high + 14 - first) / 7) * 7

  const ticks: { x: number; month: boolean }[] = []
  const weeks: { x: number; label: string }[] = []
  const months: { x: number; label: string }[] = []
  for (let i = 0; i < days; i++) {
    const date = dateOfDay(first + i)
    const monthStart = date.getUTCDate() === 1
    const x = i * perDay
    if (monthStart || i === 0) months.push({ x, label: `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}` })
    if (i % 7 === 0) {
      ticks.push({ x, month: false })
      if (zoom === 'weeks') weeks.push({ x, label: String(date.getUTCDate()) })
    }
    if (monthStart) ticks.push({ x, month: true })
  }
  // Drop the leading partial month when its label would collide with the next one.
  if (months.length > 1 && months[1].x - months[0].x < 120) months.shift()

  return {
    first,
    last: first + days - 1,
    width: days * perDay,
    todayX: (today - first) * perDay + perDay / 2,
    ticks,
    weeks,
    months,
    bars: spans.map((s) => ({ ...s, x: (s.start - first) * perDay, width: Math.max(perDay * 2, (s.end - s.start + 1) * perDay) }))
  }
}
