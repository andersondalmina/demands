import { useEffect, useState } from 'react'
import { todayNumber } from '@shared/dates'

/** The current day number; moves on at midnight while the app stays open. */
export function useToday(): number {
  const [today, setToday] = useState(() => todayNumber())
  useEffect(() => {
    const timer = setInterval(() => setToday(todayNumber()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return today
}
