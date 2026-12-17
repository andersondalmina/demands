import { describe, expect, it } from 'vitest'
import { dayNumber, shortDate } from '@shared/dates'
import type { ProjectDetail } from '@shared/types'
import { visibleProjects, weekItems } from './projects'
import { shouldRemind } from './reminder'
import { dueInfo, schedule } from './schedule'
import { timelineLayout } from './timeline'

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

describe('shouldRemind', () => {
  const thursday = new Date(2026, 11, 17, 9, 30)
  it('fires once per weekday from the chosen time', () => {
    expect(shouldRemind(thursday, '09:00', null)).toBe(true)
    expect(shouldRemind(thursday, '10:00', null)).toBe(false)
    expect(shouldRemind(thursday, '09:00', String(today))).toBe(false)
    expect(shouldRemind(new Date(2026, 11, 19, 9, 30), '09:00', null)).toBe(false)
  })
})
