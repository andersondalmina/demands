import { useEffect, useState } from 'react'
import { todayNumber } from '@shared/dates'
import type { DemandsApi } from '@shared/types'
import { reminderMessage, shouldRemind } from '../lib/reminder'

export interface Reminder {
  on: boolean
  time: string
  change: (patch: { on?: boolean; time?: string }) => void
}

/** A weekday desktop notification. Runs in the window, so it needs the app to be open. */
export function useReminder(api: DemandsApi): Reminder {
  const [on, setOn] = useState(() => localStorage.getItem('reminder') !== 'off')
  const [time, setTime] = useState(() => localStorage.getItem('reminderTime') ?? '09:00')

  useEffect(() => {
    if (!on) return
    const check = async () => {
      const now = new Date()
      const today = String(todayNumber(now))
      if (!shouldRemind(now, time, localStorage.getItem('reminderSent')) || !('Notification' in window)) return
      const message = reminderMessage(await api.listProjects(), todayNumber(now))
      // Re-check after the await so two overlapping checks cannot both notify.
      if (!message.count || localStorage.getItem('reminderSent') === today) return
      localStorage.setItem('reminderSent', today)
      new Notification(message.title, { body: message.body })
    }
    void check()
    const timer = setInterval(() => void check(), 30_000)
    return () => clearInterval(timer)
  }, [api, on, time])

  return {
    on,
    time,
    change: (patch) => {
      if (patch.on !== undefined) {
        setOn(patch.on)
        localStorage.setItem('reminder', patch.on ? 'on' : 'off')
      }
      if (patch.time !== undefined) {
        setTime(patch.time)
        localStorage.setItem('reminderTime', patch.time)
      }
    }
  }
}
