// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isoOfDay, todayNumber } from '@shared/dates'
import { createStoreApi } from '../test/storeApi'
import { useReminder } from './useReminder'

const sent: { title: string; body?: string }[] = []
class FakeNotification {
  constructor(title: string, options?: NotificationOptions) {
    sent.push({ title, body: options?.body })
  }
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

beforeEach(() => {
  localStorage.clear()
  sent.length = 0
  vi.stubGlobal('Notification', FakeNotification)
  // Only the clock is fake: Thursday 17 Dec 2026, 09:30. Timers stay real.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 17, 9, 30) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useReminder', () => {
  it('notifies once a day about what is due', async () => {
    const api = createStoreApi()
    const { id } = await api.createProject()
    await api.addDemand(id, 'Pay invoice', '', isoOfDay(todayNumber()))

    const first = renderHook(() => useReminder(api))
    await waitFor(() => expect(sent).toEqual([{ title: '1 due today · 0 overdue', body: 'Pay invoice' }]))
    first.unmount()

    renderHook(() => useReminder(api)) // the app opened again the same day
    await settle()
    expect(sent).toHaveLength(1)
  })

  it('sends nothing when nothing is due', async () => {
    const api = createStoreApi()
    const list = vi.spyOn(api, 'listProjects')
    renderHook(() => useReminder(api))
    await waitFor(() => expect(list).toHaveBeenCalled())
    await settle()
    expect(sent).toEqual([])
  })

  it('sends nothing when turned off', async () => {
    const api = createStoreApi()
    const { id } = await api.createProject()
    await api.addDemand(id, 'Pay invoice', '', isoOfDay(todayNumber()))
    localStorage.setItem('reminder', 'off')
    renderHook(() => useReminder(api))
    await settle()
    expect(sent).toEqual([])
  })
})
