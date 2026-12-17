import { dateOfDay, dayNumber } from '@shared/dates'
import type { ProjectDetail } from '@shared/types'

export type Zoom = 'weeks' | 'months'

/** The chart never reaches further from today than this, so old or mistyped dates cannot make it huge. */
export const PAST_DAYS = 2 * 365
export const FUTURE_DAYS = 3 * 365

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

type Dated = Pick<ProjectDetail, 'start' | 'due' | 'archived'>
type Span = { start: number; end: number }

/** A project's first and last day, or null when it has no bar: archived or missing a date. */
function spanOf(project: Dated): Span | null {
  let start = dayNumber(project.start)
  let end = dayNumber(project.due)
  if (project.archived || start === null || end === null) return null
  if (end < start) [start, end] = [end, start]
  return { start, end }
}

const reaches = (span: Span, today: number) => span.end >= today - PAST_DAYS && span.start <= today + FUTURE_DAYS

/** True when the project gets a bar on the chart. */
export function isOnTimeline(project: Dated, today: number): boolean {
  const span = spanOf(project)
  return span !== null && reaches(span, today)
}

/** Pixel layout of the timeline. Bars that run past the chart's edges are cut at them. */
export function timelineLayout(projects: ProjectDetail[], zoom: Zoom, today: number) {
  const perDay = zoom === 'weeks' ? 16 : 7
  const spans = projects.flatMap((project) => {
    const span = spanOf(project)
    return span ? [{ project, ...span }] : []
  })
  const shown = spans.filter((s) => reaches(s, today))

  const low = Math.max(today - PAST_DAYS, Math.min(today - 14, ...shown.map((s) => s.start)))
  const high = Math.min(today + FUTURE_DAYS, Math.max(today + 35, ...shown.map((s) => s.end)))
  // Start on the Monday one week before the earliest date.
  const first = low - ((dateOfDay(low).getUTCDay() + 6) % 7) - 7
  const days = Math.ceil((high + 14 - first) / 7) * 7
  const last = first + days - 1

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
    last,
    width: days * perDay,
    todayX: (today - first) * perDay + perDay / 2,
    ticks,
    weeks,
    months,
    /** `start` and `end` are the project's real days; `x` and `width` are cut to the chart. */
    bars: shown.map((s) => {
      const from = Math.max(s.start, first)
      const to = Math.min(s.end, last)
      return { ...s, x: (from - first) * perDay, width: Math.max(perDay * 2, (to - from + 1) * perDay) }
    }),
    /** Active projects missing a start or due date */
    undated: projects.filter((project) => !project.archived && !spanOf(project)),
    /** Projects with both dates whose bar would fall wholly outside the chart */
    outside: spans.filter((s) => !reaches(s, today)).map((s) => s.project)
  }
}
