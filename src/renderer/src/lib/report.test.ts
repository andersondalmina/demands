import { describe, expect, it } from 'vitest'
import { dayNumber } from '@shared/dates'
import type { Demand, ProjectDetail, ProjectUpdate } from '@shared/types'
import { statusReport } from './report'

const today = dayNumber('2026-12-17')! // a Thursday
let nextId = 1
const demand = (text: string, owner: string, due: string, done = false): Demand => ({ id: nextId++, projectId: 0, text, owner, due, done, position: 0 })
const update = (text: string, kind: ProjectUpdate['kind'] = ''): ProjectUpdate => ({ id: nextId++, projectId: 0, text, kind, createdAt: '' })
const project = (patch: Partial<ProjectDetail>): ProjectDetail => ({
  id: nextId++, title: '', description: '', status: 'In progress', owner: '', involved: [], start: '', due: '', archived: false,
  createdAt: '', updatedAt: '', demands: [], updates: [], ...patch
})

describe('statusReport', () => {
  it('groups active projects by status, with progress, the latest written update and overdue demands', () => {
    const report = statusReport(
      [
        project({
          title: 'Portal',
          owner: 'Ana',
          due: '2026-12-20',
          demands: [demand('Old task', 'Ana', '2026-12-10', true), demand('Late task', 'Bruno', '2026-12-16')],
          updates: [update('Status changed to In progress', 'status'), update('Kickoff\n  notes'), update('Older note')]
        }),
        project({ title: 'Network', status: 'Blocked', due: '2026-12-15' }),
        project({ title: '', status: 'Waiting' }),
        project({ title: 'Shipped', status: 'Done' }),
        project({ title: 'Hidden', archived: true, demands: [demand('Ghost', 'Ana', '2026-12-01')] })
      ],
      today
    )
    expect(report).toBe(
      [
        'Status report – week of Thu, Dec 17',
        '',
        'IN PROGRESS',
        '• Portal (Ana) – due Dec 20 – 1/2 demands done',
        '  Latest: Kickoff notes',
        '',
        'BLOCKED',
        '• Network – due Dec 15, OVERDUE – 0/0 demands done',
        '',
        'WAITING',
        '• Untitled project – 0/0 demands done',
        '',
        'OVERDUE DEMANDS',
        '• Late task – Bruno (Portal), due Dec 16',
        '',
        'DONE',
        '• Shipped'
      ].join('\n')
    )
  })
})
