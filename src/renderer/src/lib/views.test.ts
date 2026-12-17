import { describe, expect, it } from 'vitest'
import { dayNumber, shortDate } from '@shared/dates'
import type { Demand, ProjectDetail } from '@shared/types'
import { visibleProjects, weekItems } from './projects'
import { reminderMessage, shouldRemind } from './reminder'
import { dueInfo, schedule } from './schedule'
import { FUTURE_DAYS, isOnTimeline, PAST_DAYS, timelineLayout } from './timeline'

const today = dayNumber('2026-12-17')!
const project = (patch: Partial<ProjectDetail>): ProjectDetail => ({
  id: 1, title: 'P', description: '', status: 'In progress', owner: '', involved: [], start: '', due: '', archived: false,
  createdAt: '', updatedAt: '', demands: [], updates: [], ...patch
})

describe('schedule and due labels', () => {
  it('describes overdue, today and upcoming', () => {
    expect(schedule(project({ due: '2026-12-16' }), today).text).toBe('Overdue by 1 day')
    expect(schedule(project({ due: '2026-12-17' }), today).text).toBe('Due today')
    expect(schedule(project({ due: '2026-12-20' }), today).short).toBe('Due Dec 20')
    expect(dueInfo('2026-12-18', false, today).text).toBe('Tomorrow')
    expect(dueInfo('2026-12-21', false, today).text).toBe('Mon, Dec 21')
    expect(dueInfo('2026-12-01', true, today)).toMatchObject({ text: 'Dec 1', alert: false })
  })
})

describe('project lists', () => {
  const list = [
    project({ id: 1, title: 'Later', due: '2027-01-30', involved: ['Bia'] }),
    project({ id: 2, title: 'Undated' }),
    project({ id: 3, title: 'Soon', due: '2026-12-18' }),
    project({ id: 4, title: 'Gone', due: '2026-12-18', archived: true })
  ]
  it('sorts by due date with undated last, and searches people', () => {
    expect(visibleProjects(list, 'all', '', 'due').map((p) => p.title)).toEqual(['Soon', 'Later', 'Undated'])
    expect(visibleProjects(list, 'all', 'bia', 'created').map((p) => p.title)).toEqual(['Later'])
    expect(visibleProjects(list, 'archived', '', 'created').map((p) => p.title)).toEqual(['Gone'])
  })
  it('keeps only work due within a week for This week', () => {
    expect(weekItems(list, today).map((i) => i.project.title)).toEqual(['Soon'])
    expect(weekItems([project({ status: 'Done', due: '2026-12-18' })], today)).toEqual([])
  })
})

describe('timelineLayout', () => {
  it('places bars on whole weeks starting on a Monday', () => {
    const layout = timelineLayout([project({ start: '2026-12-14', due: '2026-12-15' }), project({ id: 2 })], 'weeks', today)
    expect(layout.bars).toHaveLength(1)
    expect(new Date(layout.first * 86_400_000).getUTCDay()).toBe(1)
    expect(layout.bars[0].x).toBe((layout.bars[0].start - layout.first) * 16)
    expect(layout.bars[0].width).toBe(32)
    expect(shortDate(layout.bars[0].start)).toBe('Dec 14')
  })
})

describe('timeline limits', () => {
  const typo = project({ id: 1, start: '0202-12-01', due: '2026-12-20' })
  const farAway = project({ id: 2, start: '2040-01-01', due: '2040-02-01' })
  const endless = project({ id: 3, start: '2026-12-01', due: '2099-12-31' })
  // The window, plus up to a week to start on a Monday, two weeks of margin and rounding to whole weeks.
  const maxWidth = (PAST_DAYS + FUTURE_DAYS + 30) * 16

  it('cuts bars that run far into the past or future at the chart edges', () => {
    const layout = timelineLayout([typo, endless], 'weeks', today)
    expect(layout.width).toBeLessThanOrEqual(maxWidth)
    const [cut, long] = layout.bars
    expect(cut).toMatchObject({ x: 0, start: dayNumber('0202-12-01') }) // the label still shows the real dates
    expect(long.x + long.width).toBeLessThanOrEqual(layout.width)
  })

  it('lists projects dated wholly outside the chart instead of drawing them', () => {
    const layout = timelineLayout([farAway, typo], 'months', today)
    expect(layout.bars.map((b) => b.project.id)).toEqual([1])
    expect(layout.outside.map((p) => p.id)).toEqual([2])
    expect(isOnTimeline(typo, today)).toBe(true)
    expect(isOnTimeline(farAway, today)).toBe(false)
    expect(isOnTimeline(project({ start: '2026-12-01', due: '' }), today)).toBe(false)
  })

  it('lists active projects missing a date, so they can be given one', () => {
    const noDue = project({ id: 4, start: '2026-12-01' })
    const archived = project({ id: 5, due: '2026-12-20', archived: true })
    expect(timelineLayout([noDue, archived, typo], 'weeks', today).undated.map((p) => p.id)).toEqual([4])
  })
})

describe('reminderMessage', () => {
  const demand = (id: number, text: string, due: string, done = false): Demand => ({ id, projectId: 1, text, owner: '', due, done, position: id })

  it('counts what is due today or overdue and names the first three', () => {
    const p = project({
      title: 'Portal',
      due: '2026-12-17',
      demands: [
        demand(1, 'Late', '2026-12-15'),
        demand(2, 'Call', '2026-12-17'),
        demand(3, 'Email', '2026-12-17'),
        demand(4, 'Tomorrow', '2026-12-18'),
        demand(5, 'Finished', '2026-12-16', true)
      ]
    })
    expect(reminderMessage([p], today)).toEqual({ count: 4, title: '3 due today · 1 overdue', body: 'Late · Call · Email' })
  })

  it('says when nothing is due', () => {
    expect(reminderMessage([], today)).toEqual({ count: 0, title: '0 due today · 0 overdue', body: 'Nothing due today.' })
  })
})

describe('shouldRemind', () => {
  const thursday = new Date(2026, 11, 17, 9, 30)
  it('fires once per weekday from the chosen time', () => {
    expect(shouldRemind(thursday, '09:00', null)).toBe(true)
    expect(shouldRemind(thursday, '10:00', null)).toBe(false)
    expect(shouldRemind(thursday, '09:00', String(today))).toBe(false)
    expect(shouldRemind(new Date(2026, 11, 19, 9, 30), '09:00', null)).toBe(false)
  })
})
